import type { D1Database } from "@cloudflare/workers-types";
import { cekIzinTulis, filterBacaTabel, type KonteksAktor } from "./akses.ts";
import {
  AksesDitolakError,
  AturanBisnisError,
  catatAudit,
  jalankanRpc,
  kaitSebelumInsert,
  kaitSebelumUpdate,
  kaitSesudahInsert,
  kaitSesudahUpdate,
} from "./rpc.ts";
import { cariRelasi, hidrasiBaris, keNilaiSqlite, SKEMA_TABEL } from "./skema.ts";

export interface GalatDbHasil {
  message: string;
  code?: string;
}

export interface HasilQuery<T = Record<string, unknown>> {
  data: T | null;
  error: GalatDbHasil | null;
  count?: number | null;
}

function validIdSql(nama: string): string {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(nama)) {
    throw new Error(`Nama pengenal SQL tidak sah: ${nama}`);
  }
  return nama;
}

const PESAN_TRIGGER_BISNIS = [
  "Peran direktur tidak bisa dicabut dari aplikasi",
  "Peran direktur terakhir tidak bisa dicabut.",
  "Hak akses direktur tidak bisa dicabut",
  "Data absen tidak bisa diubah, hanya status persetujuannya",
  "Sertifikat AK3 kedaluwarsa, penugasan ke site diblokir",
  "BAST sudah ditandatangani dan tidak dapat diubah.",
  "Nama dan tanda tangan penandatangan wajib diisi.",
  "Alat lewat kalibrasi tidak bisa dipinjam",
  "Alat lewat kalibrasi tidak boleh disewakan ke pihak lain",
  "Periode payroll sudah dikunci",
  "Stok barang tidak cukup",
  "Barang ini sudah dipakai dari gudang",
  "Jumlah diterima melebihi pesanan",
  "Hanya pemasang gembok yang bisa menandai dicabut",
  "Di luar area kerja: alasan wajib diisi",
  "Akurasi GPS terlalu rendah (> 100 m). Pindah ke area terbuka lalu coba lagi.",
];

export function petakanGalatSqlite(e: unknown): GalatDbHasil {
  if (e instanceof AksesDitolakError) {
    return { code: "42501", message: e.message };
  }
  if (e instanceof AturanBisnisError) {
    return { code: "P0001", message: e.message };
  }
  const mentah = e instanceof Error ? e.message : String(e);
  if (/UNIQUE constraint failed/i.test(mentah)) {
    return { code: "23505", message: mentah };
  }
  for (const p of PESAN_TRIGGER_BISNIS) {
    if (mentah.includes(p)) {
      return { code: "P0001", message: p };
    }
  }
  const bersih = mentah.replace(/^D1_ERROR:\s*/i, "").replace(/:\s*SQLITE_[A-Z_]+.*$/i, "").trim();
  return { code: "40000", message: bersih || "Operasi database gagal." };
}

/* -----------------------------------------------------------------------
 * Parser spesifikasi `.select(...)` bergaya PostgREST (termasuk embed relasi)
 * --------------------------------------------------------------------- */

interface SpekRelasi {
  kunciOutput: string;
  namaRelasi: string;
  inner: boolean;
  spekAnak: string;
}

interface SpekSelect {
  semuaKolom: boolean;
  kolom: string[];
  relasi: SpekRelasi[];
}

function pecahTingkatAtas(teks: string): string[] {
  const hasil: string[] = [];
  let kedalaman = 0;
  let mulai = 0;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (c === "(") kedalaman++;
    else if (c === ")") kedalaman--;
    else if (c === "," && kedalaman === 0) {
      const potong = teks.slice(mulai, i).trim();
      if (potong) hasil.push(potong);
      mulai = i + 1;
    }
  }
  const sisa = teks.slice(mulai).trim();
  if (sisa) hasil.push(sisa);
  return hasil;
}

function uraiSelect(teks = "*"): SpekSelect {
  const token = pecahTingkatAtas(teks.trim() || "*");
  let semuaKolom = false;
  const kolom: string[] = [];
  const relasi: SpekRelasi[] = [];

  for (const t of token) {
    if (t === "*") {
      semuaKolom = true;
      continue;
    }
    const idxKurung = t.indexOf("(");
    if (idxKurung !== -1 && t.endsWith(")")) {
      const kepala = t.slice(0, idxKurung).trim();
      const isi = t.slice(idxKurung + 1, -1).trim();
      // Format kepala: `sites`, `sites!inner`, `employees!payroll_lines_employee_id_fkey`, `alias:sites`
      const [bagianAlias, bagianRel] = kepala.includes(":") ? kepala.split(":", 2) : [null, kepala];
      const inner = bagianRel.includes("!inner");
      const bersihRel = bagianRel.replace(/!inner/g, "");
      const namaDasar = bersihRel.split("!")[0];
      relasi.push({
        kunciOutput: (bagianAlias ?? namaDasar).trim(),
        namaRelasi: bersihRel.trim(),
        inner,
        spekAnak: isi || "*",
      });
    } else {
      kolom.push(validIdSql(t));
    }
  }

  return { semuaKolom, kolom, relasi };
}

/* -----------------------------------------------------------------------
 * Parser ekspresi `.or("...")` bergaya PostgREST
 * Contoh:
 *   `project_id.is.null,project_id.eq.${id}`
 *   `invoice_id.eq.${invId},and(kontrak_id.eq.${kid},invoice_id.is.null)`
 *   `nama.ilike.%foo%,nik.ilike.%foo%`
 * --------------------------------------------------------------------- */

function bangunKondisiOr(tabel: string, ekspresi: string): { sql: string; params: unknown[] } {
  const bagian = pecahTingkatAtas(ekspresi);
  const sqlList: string[] = [];
  const params: unknown[] = [];

  for (const b of bagian) {
    if (b.startsWith("and(") && b.endsWith(")")) {
      const sub = bangunKondisiAndOr(tabel, b.slice(4, -1), "AND");
      sqlList.push(`(${sub.sql})`);
      params.push(...sub.params);
    } else if (b.startsWith("or(") && b.endsWith(")")) {
      const sub = bangunKondisiAndOr(tabel, b.slice(3, -1), "OR");
      sqlList.push(`(${sub.sql})`);
      params.push(...sub.params);
    } else {
      const satu = uraiAtomFilter(tabel, b);
      sqlList.push(satu.sql);
      params.push(...satu.params);
    }
  }
  return { sql: `(${sqlList.join(" OR ")})`, params };
}

function bangunKondisiAndOr(
  tabel: string,
  ekspresi: string,
  penghubung: "AND" | "OR",
): { sql: string; params: unknown[] } {
  const bagian = pecahTingkatAtas(ekspresi);
  const sqlList: string[] = [];
  const params: unknown[] = [];
  for (const b of bagian) {
    if (b.startsWith("and(") && b.endsWith(")")) {
      const sub = bangunKondisiAndOr(tabel, b.slice(4, -1), "AND");
      sqlList.push(`(${sub.sql})`);
      params.push(...sub.params);
    } else if (b.startsWith("or(") && b.endsWith(")")) {
      const sub = bangunKondisiAndOr(tabel, b.slice(3, -1), "OR");
      sqlList.push(`(${sub.sql})`);
      params.push(...sub.params);
    } else {
      const satu = uraiAtomFilter(tabel, b);
      sqlList.push(satu.sql);
      params.push(...satu.params);
    }
  }
  return { sql: sqlList.join(` ${penghubung} `), params };
}

function uraiAtomFilter(tabel: string, atom: string): { sql: string; params: unknown[] } {
  const idx1 = atom.indexOf(".");
  const idx2 = atom.indexOf(".", idx1 + 1);
  if (idx1 === -1 || idx2 === -1) throw new Error(`Ekspresi filter tidak sah: ${atom}`);
  const kol = validIdSql(atom.slice(0, idx1));
  const op = atom.slice(idx1 + 1, idx2);
  const mentah = atom.slice(idx2 + 1);

  if (op === "is") {
    const v = mentah.toLowerCase();
    if (v === "null") return { sql: `${tabel}.${kol} IS NULL`, params: [] };
    if (v === "true") return { sql: `${tabel}.${kol} = 1`, params: [] };
    if (v === "false") return { sql: `${tabel}.${kol} = 0`, params: [] };
  }
  const param = keNilaiSqlite(tabel, kol, mentah);
  switch (op) {
    case "eq":
      return { sql: `${tabel}.${kol} = ?`, params: [param] };
    case "neq":
      return { sql: `${tabel}.${kol} != ?`, params: [param] };
    case "gt":
      return { sql: `${tabel}.${kol} > ?`, params: [param] };
    case "gte":
      return { sql: `${tabel}.${kol} >= ?`, params: [param] };
    case "lt":
      return { sql: `${tabel}.${kol} < ?`, params: [param] };
    case "lte":
      return { sql: `${tabel}.${kol} <= ?`, params: [param] };
    case "like":
      return { sql: `${tabel}.${kol} LIKE ?`, params: [String(mentah)] };
    case "ilike":
      return { sql: `lower(${tabel}.${kol}) LIKE lower(?)`, params: [String(mentah)] };
    default:
      throw new Error(`Operator filter '${op}' tidak didukung.`);
  }
}

/* -----------------------------------------------------------------------
 * Query Builder D1 Kompatibel PostgREST
 * --------------------------------------------------------------------- */

interface FilterItem {
  sql: string;
  params: unknown[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BarisDefault = Record<string, any>;

type HapusKurung<S extends string> = S extends `${infer Pre}(${infer Inner})${infer Post}`
  ? Inner extends `${infer I1}(${string}`
    ? HapusKurung<`${Pre}(${I1}${Post}`>
    : HapusKurung<`${Pre}${Post}`>
  : S;

type BersihNamaKolom<T extends string> = T extends ` ${infer R}`
  ? BersihNamaKolom<R>
  : T extends `${infer L} `
    ? BersihNamaKolom<L>
    : T extends `\n${infer R}`
      ? BersihNamaKolom<R>
      : T extends `${infer L}\n`
        ? BersihNamaKolom<L>
        : T extends `${infer Alias}:${string}`
          ? BersihNamaKolom<Alias>
          : T extends `${infer Rel}!${string}`
            ? BersihNamaKolom<Rel>
            : T;

type PecahKolom<S extends string> = S extends `${infer A},${infer B}`
  ? BersihNamaKolom<A> | PecahKolom<B>
  : BersihNamaKolom<S>;

type KunciSelect<S extends string> = string extends S
  ? never
  : Exclude<PecahKolom<HapusKurung<S>>, "" | "*">;

export type BarisSelect<S extends string> = [KunciSelect<S>] extends [never]
  ? BarisDefault
  : // eslint-disable-next-line @typescript-eslint/no-explicit-any
    { [K in KunciSelect<S>]: any } & BarisDefault;

export class D1QueryBuilder<Row = BarisDefault, Result = Row[]> implements PromiseLike<HasilQuery<Result>> {
  private operasi: "SELECT" | "INSERT" | "UPDATE" | "UPSERT" | "DELETE" = "SELECT";
  private spekSelectStr = "*";
  private kembalikanSelect = false;
  private hitungCount = false;
  private hanyaHead = false;
  private nilaiTulis: Record<string, unknown> | Record<string, unknown>[] | null = null;
  private opsiUpsert: { onConflict?: string; ignoreDuplicates?: boolean } = {};
  private filters: FilterItem[] = [];
  private filterRelasi: { relasi: string; kolom: string; op: "eq" | "in"; nilai: unknown }[] = [];
  private orders: string[] = [];
  private batasLimit: number | null = null;
  private batasOffset: number | null = null;
  private modeTunggal: "none" | "single" | "maybeSingle" = "none";

  private readonly db: D1Database;
  private readonly tabel: string;
  private readonly aktor: KonteksAktor | null;
  private readonly modeAdmin: boolean;

  constructor(
    db: D1Database,
    tabel: string,
    aktor: KonteksAktor | null,
    modeAdmin: boolean,
  ) {
    this.db = db;
    this.tabel = tabel;
    this.aktor = aktor;
    this.modeAdmin = modeAdmin;
    validIdSql(tabel);
  }

  select<S extends string = "*">(
    kolom?: S,
    opsi?: { count?: "exact" | "planned" | "estimated"; head?: boolean },
  ): D1QueryBuilder<BarisSelect<S>, BarisSelect<S>[]> {
    this.spekSelectStr = kolom ?? "*";
    if (this.operasi !== "SELECT") {
      this.kembalikanSelect = true;
    }
    if (opsi?.count) this.hitungCount = true;
    if (opsi?.head) this.hanyaHead = true;
    return this as unknown as D1QueryBuilder<BarisSelect<S>, BarisSelect<S>[]>;
  }

  insert(nilai: Record<string, unknown> | Record<string, unknown>[]): this {
    this.operasi = "INSERT";
    this.nilaiTulis = nilai;
    return this;
  }

  update(nilai: Record<string, unknown>): this {
    this.operasi = "UPDATE";
    this.nilaiTulis = nilai;
    return this;
  }

  upsert(
    nilai: Record<string, unknown> | Record<string, unknown>[],
    opsi?: { onConflict?: string; ignoreDuplicates?: boolean },
  ): this {
    this.operasi = "UPSERT";
    this.nilaiTulis = nilai;
    this.opsiUpsert = opsi ?? {};
    return this;
  }

  delete(): this {
    this.operasi = "DELETE";
    return this;
  }

  eq(kolom: string, nilai: unknown): this {
    if (kolom.includes(".")) {
      const [rel, kol] = kolom.split(".", 2);
      this.filterRelasi.push({ relasi: rel, kolom: validIdSql(kol), op: "eq", nilai });
      return this;
    }
    const k = validIdSql(kolom);
    if (nilai === null) return this.is(k, null);
    this.filters.push({ sql: `${this.tabel}.${k} = ?`, params: [keNilaiSqlite(this.tabel, k, nilai)] });
    return this;
  }

  neq(kolom: string, nilai: unknown): this {
    const k = validIdSql(kolom);
    if (nilai === null) {
      this.filters.push({ sql: `${this.tabel}.${k} IS NOT NULL`, params: [] });
      return this;
    }
    this.filters.push({
      sql: `(${this.tabel}.${k} IS NULL OR ${this.tabel}.${k} != ?)`,
      params: [keNilaiSqlite(this.tabel, k, nilai)],
    });
    return this;
  }

  in(kolom: string, daftar: readonly unknown[]): this {
    if (kolom.includes(".")) {
      const [rel, kol] = kolom.split(".", 2);
      this.filterRelasi.push({ relasi: rel, kolom: validIdSql(kol), op: "in", nilai: daftar });
      return this;
    }
    const k = validIdSql(kolom);
    if (!daftar || daftar.length === 0) {
      this.filters.push({ sql: "0 = 1", params: [] });
      return this;
    }
    this.filters.push({
      sql: `${this.tabel}.${k} IN (${daftar.map(() => "?").join(", ")})`,
      params: daftar.map((v) => keNilaiSqlite(this.tabel, k, v)),
    });
    return this;
  }

  is(kolom: string, nilai: null | boolean): this {
    const k = validIdSql(kolom);
    if (nilai === null) {
      this.filters.push({ sql: `${this.tabel}.${k} IS NULL`, params: [] });
    } else {
      this.filters.push({ sql: `${this.tabel}.${k} = ?`, params: [nilai ? 1 : 0] });
    }
    return this;
  }

  gt(kolom: string, nilai: unknown): this {
    const k = validIdSql(kolom);
    this.filters.push({ sql: `${this.tabel}.${k} > ?`, params: [keNilaiSqlite(this.tabel, k, nilai)] });
    return this;
  }

  gte(kolom: string, nilai: unknown): this {
    const k = validIdSql(kolom);
    this.filters.push({ sql: `${this.tabel}.${k} >= ?`, params: [keNilaiSqlite(this.tabel, k, nilai)] });
    return this;
  }

  lt(kolom: string, nilai: unknown): this {
    const k = validIdSql(kolom);
    this.filters.push({ sql: `${this.tabel}.${k} < ?`, params: [keNilaiSqlite(this.tabel, k, nilai)] });
    return this;
  }

  lte(kolom: string, nilai: unknown): this {
    const k = validIdSql(kolom);
    this.filters.push({ sql: `${this.tabel}.${k} <= ?`, params: [keNilaiSqlite(this.tabel, k, nilai)] });
    return this;
  }

  like(kolom: string, pola: string): this {
    const k = validIdSql(kolom);
    this.filters.push({ sql: `${this.tabel}.${k} LIKE ?`, params: [pola] });
    return this;
  }

  ilike(kolom: string, pola: string): this {
    const k = validIdSql(kolom);
    this.filters.push({ sql: `lower(${this.tabel}.${k}) LIKE lower(?)`, params: [pola] });
    return this;
  }

  not(kolom: string, op: string, nilai: unknown): this {
    const k = validIdSql(kolom);
    if (op === "is" && nilai === null) {
      this.filters.push({ sql: `${this.tabel}.${k} IS NOT NULL`, params: [] });
      return this;
    }
    const atom = uraiAtomFilter(this.tabel, `${k}.${op}.${String(nilai)}`);
    this.filters.push({ sql: `NOT (${atom.sql})`, params: atom.params });
    return this;
  }

  or(ekspresi: string): this {
    const kond = bangunKondisiOr(this.tabel, ekspresi);
    this.filters.push(kond);
    return this;
  }

  order(kolom: string, opsi?: { ascending?: boolean; nullsFirst?: boolean }): this {
    const k = validIdSql(kolom);
    const arah = opsi?.ascending === false ? "DESC" : "ASC";
    this.orders.push(`${this.tabel}.${k} ${arah}`);
    return this;
  }

  limit(n: number): this {
    this.batasLimit = Math.max(0, Math.floor(n));
    return this;
  }

  range(dari: number, sampai: number): this {
    this.batasOffset = Math.max(0, Math.floor(dari));
    this.batasLimit = Math.max(0, Math.floor(sampai - dari + 1));
    return this;
  }

  single(): D1QueryBuilder<Row, Row> {
    this.modeTunggal = "single";
    return this as unknown as D1QueryBuilder<Row, Row>;
  }

  maybeSingle(): D1QueryBuilder<Row, Row> {
    this.modeTunggal = "maybeSingle";
    return this as unknown as D1QueryBuilder<Row, Row>;
  }

  then<TResult1 = HasilQuery<Result>, TResult2 = never>(
    onfulfilled?: ((value: HasilQuery<Result>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.eksekusi().then(onfulfilled, onrejected);
  }

  private bangunWhere(): { sql: string; params: unknown[] } {
    const klausa: string[] = [];
    const params: unknown[] = [];

    if (!this.modeAdmin) {
      const akses = filterBacaTabel(this.tabel, this.aktor);
      if (akses) {
        klausa.push(`(${akses.sql})`);
        params.push(...akses.params);
      }
    }

    for (const f of this.filters) {
      klausa.push(f.sql);
      params.push(...f.params);
    }

    for (const fr of this.filterRelasi) {
      const metaRel = cariRelasi(this.tabel, fr.relasi);
      if (!metaRel) throw new Error(`Relasi '${fr.relasi}' pada '${this.tabel}' tidak ditemukan.`);
      if (fr.op === "eq") {
        klausa.push(
          `EXISTS (SELECT 1 FROM ${metaRel.target} _fr WHERE _fr.${metaRel.kolomTarget} = ${this.tabel}.${metaRel.kolomAsal} AND _fr.${fr.kolom} = ?)`,
        );
        params.push(keNilaiSqlite(metaRel.target, fr.kolom, fr.nilai));
      } else if (fr.op === "in") {
        const arr = (fr.nilai as unknown[]) ?? [];
        if (arr.length === 0) {
          klausa.push("0 = 1");
        } else {
          klausa.push(
            `EXISTS (SELECT 1 FROM ${metaRel.target} _fr WHERE _fr.${metaRel.kolomTarget} = ${this.tabel}.${metaRel.kolomAsal} AND _fr.${fr.kolom} IN (${arr.map(() => "?").join(", ")}))`,
          );
          params.push(...arr.map((v) => keNilaiSqlite(metaRel.target, fr.kolom, v)));
        }
      }
    }

    return {
      sql: klausa.length > 0 ? ` WHERE ${klausa.join(" AND ")}` : "",
      params,
    };
  }

  private async eksekusi(): Promise<HasilQuery<Result>> {
    try {
      switch (this.operasi) {
        case "SELECT":
          return await this.eksekusiSelect();
        case "INSERT":
          return await this.eksekusiInsert();
        case "UPDATE":
          return await this.eksekusiUpdate();
        case "UPSERT":
          return await this.eksekusiUpsert();
        case "DELETE":
          return await this.eksekusiDelete();
      }
    } catch (e) {
      return { data: null, error: petakanGalatSqlite(e) };
    }
  }

  private async eksekusiSelect(): Promise<HasilQuery<Result>> {
    const spek = uraiSelect(this.spekSelectStr);
    const where = this.bangunWhere();

    // Tambahkan syarat EXISTS untuk relasi `!inner` yang belum terwakili filterRelasi.
    const innerSql: string[] = [];
    for (const r of spek.relasi) {
      if (!r.inner) continue;
      const metaRel = cariRelasi(this.tabel, r.namaRelasi);
      if (metaRel) {
        innerSql.push(
          `EXISTS (SELECT 1 FROM ${metaRel.target} _in WHERE _in.${metaRel.kolomTarget} = ${this.tabel}.${metaRel.kolomAsal})`,
        );
      }
    }
    const wherePenuh =
      innerSql.length > 0
        ? where.sql
          ? `${where.sql} AND ${innerSql.join(" AND ")}`
          : ` WHERE ${innerSql.join(" AND ")}`
        : where.sql;

    let totalCount: number | null = null;
    if (this.hitungCount) {
      const cRow = await this.db
        .prepare(`SELECT COUNT(*) AS jml FROM ${this.tabel}${wherePenuh}`)
        .bind(...where.params)
        .first<{ jml: number }>();
      totalCount = Number(cRow?.jml ?? 0);
      if (this.hanyaHead) {
        return { data: null, error: null, count: totalCount };
      }
    }

    // Pastikan kolom kunci asing untuk relasi ikut diambil, lalu dihapus bila tak diminta eksplisit.
    const kolomTambahan = new Set<string>();
    const daftarKolomSql: string[] = [];
    if (spek.semuaKolom || (spek.kolom.length === 0 && spek.relasi.length === 0)) {
      daftarKolomSql.push(`${this.tabel}.*`);
    } else {
      const diminta = new Set(spek.kolom);
      for (const k of diminta) daftarKolomSql.push(`${this.tabel}.${k}`);
      for (const r of spek.relasi) {
        const metaRel = cariRelasi(this.tabel, r.namaRelasi);
        if (metaRel && !diminta.has(metaRel.kolomAsal)) {
          kolomTambahan.add(metaRel.kolomAsal);
          daftarKolomSql.push(`${this.tabel}.${metaRel.kolomAsal}`);
        }
      }
      if (daftarKolomSql.length === 0) daftarKolomSql.push(`${this.tabel}.*`);
    }

    let sql = `SELECT ${daftarKolomSql.join(", ")} FROM ${this.tabel}${wherePenuh}`;
    if (this.orders.length > 0) sql += ` ORDER BY ${this.orders.join(", ")}`;
    if (this.batasLimit !== null) sql += ` LIMIT ${this.batasLimit}`;
    if (this.batasOffset !== null) sql += ` OFFSET ${this.batasOffset}`;

    const { results } = await this.db
      .prepare(sql)
      .bind(...where.params)
      .all<Record<string, unknown>>();
    const baris = (results ?? []).map((r) => hidrasiBaris(this.tabel, r));

    // Muat seluruh relasi bersarang secara batch (tanpa N+1 query).
    if (spek.relasi.length > 0 && baris.length > 0) {
      await this.muatRelasi(this.tabel, baris, spek.relasi);
    }

    if (kolomTambahan.size > 0) {
      for (const b of baris) {
        for (const k of kolomTambahan) delete b[k];
      }
    }

    return this.formatKeluaran(baris, totalCount);
  }

  private async muatRelasi(
    tabelInduk: string,
    barisInduk: Record<string, unknown>[],
    daftarRelasi: SpekRelasi[],
  ): Promise<void> {
    await Promise.all(
      daftarRelasi.map(async (r) => {
        const metaRel = cariRelasi(tabelInduk, r.namaRelasi);
        if (!metaRel) return;

        const nilaiKunci = [
          ...new Set(
            barisInduk
              .map((b) => b[metaRel.kolomAsal])
              .filter((v): v is string | number => v !== null && v !== undefined),
          ),
        ];

        if (nilaiKunci.length === 0) {
          for (const b of barisInduk) {
            b[r.kunciOutput] = metaRel.jenis === "o2m" ? [] : null;
          }
          return;
        }

        const spekAnak = uraiSelect(r.spekAnak);
        const tambahanAnak = new Set<string>();
        const kolomAnakSql: string[] = [];
        if (spekAnak.semuaKolom || (spekAnak.kolom.length === 0 && spekAnak.relasi.length === 0)) {
          kolomAnakSql.push(`${metaRel.target}.*`);
        } else {
          const diminta = new Set(spekAnak.kolom);
          for (const k of diminta) kolomAnakSql.push(`${metaRel.target}.${k}`);
          if (!diminta.has(metaRel.kolomTarget)) {
            tambahanAnak.add(metaRel.kolomTarget);
            kolomAnakSql.push(`${metaRel.target}.${metaRel.kolomTarget}`);
          }
          for (const sub of spekAnak.relasi) {
            const mSub = cariRelasi(metaRel.target, sub.namaRelasi);
            if (mSub && !diminta.has(mSub.kolomAsal) && !tambahanAnak.has(mSub.kolomAsal)) {
              tambahanAnak.add(mSub.kolomAsal);
              kolomAnakSql.push(`${metaRel.target}.${mSub.kolomAsal}`);
            }
          }
        }

        const sqlAnak = `SELECT ${kolomAnakSql.join(", ")} FROM ${metaRel.target} WHERE ${metaRel.target}.${metaRel.kolomTarget} IN (${nilaiKunci.map(() => "?").join(", ")})`;
        const { results: anakMentah } = await this.db
          .prepare(sqlAnak)
          .bind(...nilaiKunci)
          .all<Record<string, unknown>>();
        const barisAnak = (anakMentah ?? []).map((x) => hidrasiBaris(metaRel.target, x));

        if (spekAnak.relasi.length > 0 && barisAnak.length > 0) {
          await this.muatRelasi(metaRel.target, barisAnak, spekAnak.relasi);
        }

        if (metaRel.jenis === "m2o") {
          const peta = new Map<unknown, Record<string, unknown>>();
          for (const a of barisAnak) {
            const k = a[metaRel.kolomTarget];
            const salin = { ...a };
            for (const t of tambahanAnak) delete salin[t];
            peta.set(k, salin);
          }
          for (const b of barisInduk) {
            b[r.kunciOutput] = peta.get(b[metaRel.kolomAsal]) ?? null;
          }
        } else {
          const peta = new Map<unknown, Record<string, unknown>[]>();
          for (const a of barisAnak) {
            const k = a[metaRel.kolomTarget];
            const salin = { ...a };
            for (const t of tambahanAnak) delete salin[t];
            const list = peta.get(k) ?? [];
            list.push(salin);
            peta.set(k, list);
          }
          for (const b of barisInduk) {
            b[r.kunciOutput] = peta.get(b[metaRel.kolomAsal]) ?? [];
          }
        }
      }),
    );
  }

  private siapkanBarisInsert(mentah: Record<string, unknown>): Record<string, unknown> {
    const meta = SKEMA_TABEL[this.tabel];
    const b: Record<string, unknown> = {};
    const generated = new Set(meta?.generated ?? []);
    for (const [k, v] of Object.entries(mentah)) {
      if (v === undefined || generated.has(k)) continue;
      b[validIdSql(k)] = v;
    }
    if (meta?.autoUuid && typeof meta.pk === "string" && !b[meta.pk]) {
      b[meta.pk] = crypto.randomUUID();
    }
    return b;
  }

  private async eksekusiInsert(): Promise<HasilQuery<Result>> {
    const daftarInput = Array.isArray(this.nilaiTulis)
      ? this.nilaiTulis
      : this.nilaiTulis
        ? [this.nilaiTulis]
        : [];
    const hasilBaris: Record<string, unknown>[] = [];

    for (const item of daftarInput) {
      let baris = this.siapkanBarisInsert(item);
      if (!this.modeAdmin) {
        const izin = cekIzinTulis(this.tabel, "INSERT", this.aktor, baris);
        if (!izin.boleh) throw new AksesDitolakError(izin.pesan);
      }
      baris = await kaitSebelumInsert(this.db, this.tabel, baris);

      const kolom = Object.keys(baris);
      const sql =
        kolom.length > 0
          ? `INSERT INTO ${this.tabel} (${kolom.join(", ")}) VALUES (${kolom.map(() => "?").join(", ")}) RETURNING *`
          : `INSERT INTO ${this.tabel} DEFAULT VALUES RETURNING *`;
      const bindVals = kolom.map((k) => keNilaiSqlite(this.tabel, k, baris[k]));
      const inserted = await this.db
        .prepare(sql)
        .bind(...bindVals)
        .first<Record<string, unknown>>();
      const hidrasi = inserted ? hidrasiBaris(this.tabel, inserted) : baris;
      await kaitSesudahInsert(this.db, this.tabel, hidrasi);
      await catatAudit(this.db, this.tabel, "INSERT", this.aktor?.employeeId ?? null, null, hidrasi);
      hasilBaris.push(hidrasi);
    }

    if (!this.kembalikanSelect) {
      return { data: null, error: null };
    }
    return this.proyeksiDanFormat(hasilBaris);
  }

  private async eksekusiUpdate(): Promise<HasilQuery<Result>> {
    const mentah = (this.nilaiTulis as Record<string, unknown>) ?? {};
    const where = this.bangunWhere();
    const syarat = where.sql.replace(/^\s*WHERE\s/, " AND ");
    const { results: targetLama } = await this.db
      .prepare(`SELECT * FROM ${this.tabel}${where.sql}`)
      .bind(...where.params)
      .all<Record<string, unknown>>();

    const meta = SKEMA_TABEL[this.tabel];
    const generated = new Set(meta?.generated ?? []);
    const pkCols = Array.isArray(meta?.pk) ? meta.pk : [meta?.pk ?? "id"];
    const hasilBaris: Record<string, unknown>[] = [];

    for (const lamaMentah of targetLama ?? []) {
      const lama = hidrasiBaris(this.tabel, lamaMentah);
      let perubahan: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(mentah)) {
        if (v === undefined || generated.has(k)) continue;
        perubahan[validIdSql(k)] = v;
      }

      if (!this.modeAdmin) {
        const izin = cekIzinTulis(this.tabel, "UPDATE", this.aktor, perubahan, lama);
        if (!izin.boleh) throw new AksesDitolakError(izin.pesan);
      }

      perubahan = await kaitSebelumUpdate(this.tabel, perubahan, lama, this.aktor);
      const kolom = Object.keys(perubahan);
      if (kolom.length === 0) {
        hasilBaris.push(lama);
        continue;
      }

      const setSql = kolom.map((k) => `${k} = ?`).join(", ");
      const pkWhere = pkCols.map((pk) => `${pk} = ?`).join(" AND ");
      // Syarat aslinya (misalnya status = 'menunggu') diperiksa lagi saat menulis. Tanpa ini dua permintaan yang
      // datang bersamaan sama-sama membaca status lama dan keduanya berhasil.
      const sql = `UPDATE ${this.tabel} SET ${setSql} WHERE ${pkWhere}${syarat} RETURNING *`;
      const bindVals = [
        ...kolom.map((k) => keNilaiSqlite(this.tabel, k, perubahan[k])),
        ...pkCols.map((pk) => lamaMentah[pk]),
        ...where.params,
      ];

      const updated = await this.db
        .prepare(sql)
        .bind(...bindVals)
        .first<Record<string, unknown>>();
      if (!updated) continue;
      const baru = hidrasiBaris(this.tabel, updated);
      await kaitSesudahUpdate(this.db, this.tabel, baru, lama);
      await catatAudit(this.db, this.tabel, "UPDATE", this.aktor?.employeeId ?? null, lama, baru);
      hasilBaris.push(baru);
    }

    if (!this.kembalikanSelect) {
      return { data: null, error: null };
    }
    return this.proyeksiDanFormat(hasilBaris);
  }

  private async eksekusiUpsert(): Promise<HasilQuery<Result>> {
    const daftarInput = Array.isArray(this.nilaiTulis)
      ? this.nilaiTulis
      : this.nilaiTulis
        ? [this.nilaiTulis]
        : [];
    const meta = SKEMA_TABEL[this.tabel];
    const pkDefault = Array.isArray(meta?.pk) ? meta.pk : [meta?.pk ?? "id"];
    const konflikKolom = this.opsiUpsert.onConflict
      ? this.opsiUpsert.onConflict.split(",").map((s) => validIdSql(s.trim()))
      : pkDefault;

    const hasilBaris: Record<string, unknown>[] = [];

    for (const item of daftarInput) {
      const baris = this.siapkanBarisInsert(item);
      if (!this.modeAdmin) {
        const izin = cekIzinTulis(this.tabel, "INSERT", this.aktor, baris);
        if (!izin.boleh) throw new AksesDitolakError(izin.pesan);
      }

      const kolom = Object.keys(baris);
      const nonKonflik = kolom.filter((k) => !konflikKolom.includes(k));
      const aksiKonflik =
        this.opsiUpsert.ignoreDuplicates || nonKonflik.length === 0
          ? "DO NOTHING"
          : `DO UPDATE SET ${nonKonflik.map((k) => `${k} = excluded.${k}`).join(", ")}`;

      const sql = `INSERT INTO ${this.tabel} (${kolom.join(", ")}) VALUES (${kolom.map(() => "?").join(", ")}) ON CONFLICT (${konflikKolom.join(", ")}) ${aksiKonflik} RETURNING *`;
      const bindVals = kolom.map((k) => keNilaiSqlite(this.tabel, k, baris[k]));
      const row = await this.db
        .prepare(sql)
        .bind(...bindVals)
        .first<Record<string, unknown>>();
      if (row) {
        const hidrasi = hidrasiBaris(this.tabel, row);
        await catatAudit(this.db, this.tabel, "INSERT", this.aktor?.employeeId ?? null, null, hidrasi);
        hasilBaris.push(hidrasi);
      }
    }

    if (!this.kembalikanSelect) {
      return { data: null, error: null };
    }
    return this.proyeksiDanFormat(hasilBaris);
  }

  private async eksekusiDelete(): Promise<HasilQuery<Result>> {
    const where = this.bangunWhere();
    const syarat = where.sql.replace(/^\s*WHERE\s/, " AND ");
    const { results: targetLama } = await this.db
      .prepare(`SELECT * FROM ${this.tabel}${where.sql}`)
      .bind(...where.params)
      .all<Record<string, unknown>>();

    const meta = SKEMA_TABEL[this.tabel];
    const pkCols = Array.isArray(meta?.pk) ? meta.pk : [meta?.pk ?? "id"];
    const hasilBaris: Record<string, unknown>[] = [];

    for (const lamaMentah of targetLama ?? []) {
      const lama = hidrasiBaris(this.tabel, lamaMentah);
      if (!this.modeAdmin) {
        const izin = cekIzinTulis(this.tabel, "DELETE", this.aktor, undefined, lama);
        if (!izin.boleh) throw new AksesDitolakError(izin.pesan);
      }
      const pkWhere = pkCols.map((pk) => `${pk} = ?`).join(" AND ");
      const terhapus = await this.db
        .prepare(`DELETE FROM ${this.tabel} WHERE ${pkWhere}${syarat} RETURNING ${pkCols[0]}`)
        .bind(...pkCols.map((pk) => lamaMentah[pk]), ...where.params)
        .first();
      if (!terhapus) continue;
      await catatAudit(this.db, this.tabel, "DELETE", this.aktor?.employeeId ?? null, lama, null);
      hasilBaris.push(lama);
    }

    if (!this.kembalikanSelect) {
      return { data: null, error: null };
    }
    return this.proyeksiDanFormat(hasilBaris);
  }

  private proyeksiDanFormat(baris: Record<string, unknown>[]): HasilQuery<Result> {
    const spek = uraiSelect(this.spekSelectStr);
    const diproyeksi =
      spek.semuaKolom || spek.kolom.length === 0
        ? baris
        : baris.map((b) => Object.fromEntries(spek.kolom.map((k) => [k, b[k]])));
    return this.formatKeluaran(diproyeksi, null);
  }

  private formatKeluaran(baris: Record<string, unknown>[], count: number | null): HasilQuery<Result> {
    if (this.modeTunggal === "single") {
      if (baris.length === 0) {
        return { data: null, error: { code: "PGRST116", message: "Data tidak ditemukan." }, count };
      }
      return { data: baris[0] as unknown as Result, error: null, count };
    }
    if (this.modeTunggal === "maybeSingle") {
      return { data: (baris[0] ?? null) as unknown as Result, error: null, count };
    }
    return { data: baris as unknown as Result, error: null, count };
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class D1RpcBuilder<T = any> implements PromiseLike<HasilQuery<T>> {
  private modeTunggal: "none" | "single" | "maybeSingle" = "none";
  private readonly db: D1Database;
  private readonly nama: string;
  private readonly args: Record<string, unknown>;
  private readonly aktor: KonteksAktor | null;
  private readonly modeAdmin: boolean;

  constructor(
    db: D1Database,
    nama: string,
    args: Record<string, unknown>,
    aktor: KonteksAktor | null,
    modeAdmin: boolean,
  ) {
    this.db = db;
    this.nama = nama;
    this.args = args;
    this.aktor = aktor;
    this.modeAdmin = modeAdmin;
  }

  single(): this {
    this.modeTunggal = "single";
    return this;
  }

  maybeSingle(): this {
    this.modeTunggal = "maybeSingle";
    return this;
  }

  then<TResult1 = HasilQuery<T>, TResult2 = never>(
    onfulfilled?: ((value: HasilQuery<T>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.eksekusi().then(onfulfilled, onrejected);
  }

  private async eksekusi(): Promise<HasilQuery<T>> {
    try {
      const hasil = await jalankanRpc(this.db, this.nama, this.args, this.aktor, this.modeAdmin);
      if (this.modeTunggal !== "none" && Array.isArray(hasil)) {
        return { data: (hasil[0] ?? null) as unknown as T, error: null };
      }
      return { data: hasil as T, error: null };
    } catch (e) {
      return { data: null, error: petakanGalatSqlite(e) };
    }
  }
}
