import { DurableObject } from "cloudflare:workers";
import type { DurableObjectState } from "@cloudflare/workers-types";
import { DAFTAR_SQL_SEED, DAFTAR_SQL_SKEMA } from "./sql-bundle.ts";
import { MIGRASI } from "./sql-migrasi.ts";

interface ItemQuery {
  sql: string;
  params?: unknown[];
  mode?: "all" | "first" | "run";
}

interface TabelDump {
  name: string;
  cols: string[];
  rows: unknown[][];
}

const adalahTrigger = (stmt: string) => /^\s*CREATE\s+TRIGGER\b/i.test(stmt);

function kutipId(nama: string): string {
  return `"${nama.replace(/"/g, '""')}"`;
}

/**
 * Cloudflare SQLite-backed Durable Object (`MagflowSqliteDO`):
 * - Menjalankan engine SQLite native Cloudflare (`ctx.storage.sql`) dengan 69 tabel, indeks, & trigger.
 * - Mendukung eksekusi `/batch` agar `Promise.all` (10–20 query halaman Panel Kantor) tuntas dalam 1 perjalanan.
 * - Mendukung auto-migrasi sekali jalan dari instans lama (`magflow-utama`) ke instans Asia-Pacific (`magflow-apac-v1`)
 *   yang ditempatkan dekat Indonesia (`locationHint: "apac"`).
 */
export class MagflowSqliteDO extends DurableObject<CloudflareEnv> {
  protected declare ctx: DurableObjectState;
  private skemaDasarSiap = false;
  private apacSiap = false;
  private janjiMigrasi: Promise<void> | null = null;

  constructor(ctx: DurableObjectState, env: CloudflareEnv) {
    super(ctx, env);
  }

  private migrasiSiap = false;

  /**
   * Migrasi bertahap (0002+): setiap berkas dijalankan sekali per instans dan dicatat di `_magflow_meta`.
   * Pernyataannya idempoten (IF NOT EXISTS) sehingga aman bila terputus di tengah lalu diulang.
   */
  private terapkanMigrasi() {
    if (this.migrasiSiap) return;
    const sql = this.ctx.storage.sql;
    sql.exec("CREATE TABLE IF NOT EXISTS _magflow_meta (k TEXT PRIMARY KEY, v TEXT);");
    const sudah = new Set(
      sql
        .exec<{ k: string }>("SELECT k FROM _magflow_meta WHERE k LIKE 'migrasi:%'")
        .toArray()
        .map((r) => r.k),
    );
    for (const m of MIGRASI) {
      if (sudah.has(`migrasi:${m.id}`)) continue;
      this.ctx.storage.transactionSync(() => {
        for (const stmt of m.sql) sql.exec(stmt);
        sql.exec("INSERT OR REPLACE INTO _magflow_meta (k, v) VALUES (?, ?)", `migrasi:${m.id}`, new Date().toISOString());
      });
    }
    this.migrasiSiap = true;
  }

  /** Inisialisasi instans standar (`magflow-utama`) bila belum ada tabel. */
  private pastikanSkemaUtama() {
    if (this.skemaDasarSiap) return;
    const sql = this.ctx.storage.sql;
    try {
      sql.exec("PRAGMA foreign_keys = ON;");
    } catch {
      // Abaikan bila runtime sudah mengatur bawaan
    }

    const cek = sql
      .exec<{ ada: number }>(
        "SELECT COUNT(*) AS ada FROM sqlite_master WHERE type = 'table' AND name = 'profil_perusahaan'",
      )
      .toArray();

    if ((cek[0]?.ada ?? 0) === 0) {
      this.ctx.storage.transactionSync(() => {
        for (const stmt of DAFTAR_SQL_SKEMA) {
          sql.exec(stmt);
        }
        for (const stmt of DAFTAR_SQL_SEED) {
          sql.exec(stmt);
        }
      });
    }
    this.skemaDasarSiap = true;
  }

  /**
   * Inisialisasi instans Asia-Pacific (`magflow-apac-v1`):
   * Menyalin seluruh data produksi dari `magflow-utama` sebelum memasang trigger penjaga,
   * atau mengisi `DAFTAR_SQL_SEED` bila `magflow-utama` kosong/tidak ada.
   */
  private async pastikanSkemaDanMigrasiApac(): Promise<void> {
    if (this.apacSiap) return;
    if (this.janjiMigrasi) return this.janjiMigrasi;

    this.janjiMigrasi = (async () => {
      const sql = this.ctx.storage.sql;
      sql.exec("CREATE TABLE IF NOT EXISTS _magflow_meta (k TEXT PRIMARY KEY, v TEXT);");
      const meta = sql
        .exec<{ v: string }>("SELECT v FROM _magflow_meta WHERE k = 'migrated_utama_v1'")
        .toArray();

      if (meta.length > 0) {
        try {
          sql.exec("PRAGMA foreign_keys = ON;");
        } catch {
          // Abaikan
        }
        this.apacSiap = true;
        return;
      }

      // 1. Pasang seluruh tabel & indeks terlebih dahulu (tanpa trigger agar impor baris dikunci tidak ditolak).
      try {
        sql.exec("PRAGMA foreign_keys = OFF;");
      } catch {
        // Abaikan
      }
      this.ctx.storage.transactionSync(() => {
        for (const stmt of DAFTAR_SQL_SKEMA) {
          if (!adalahTrigger(stmt)) sql.exec(stmt);
        }
      });

      // 2. Tarik seluruh baris dari instans `magflow-utama` bila tersedia.
      let berhasilSalin = false;
      try {
        if (this.env?.SQLITE_DO) {
          const stubLama = this.env.SQLITE_DO.get(this.env.SQLITE_DO.idFromName("magflow-utama"));
          const res = await stubLama.fetch("http://sqlite-do/dump");
          if (res.ok) {
            const paket = (await res.json()) as { ok: boolean; tables?: TabelDump[] };
            const daftarTabel = paket.tables ?? [];
            const totalBaris = daftarTabel.reduce((n, t) => n + t.rows.length, 0);
            if (paket.ok && totalBaris > 0) {
              this.ctx.storage.transactionSync(() => {
                for (const t of daftarTabel) {
                  if (t.cols.length === 0) continue;
                  const namaTabel = kutipId(t.name);
                  sql.exec(`DELETE FROM ${namaTabel}`);
                  if (t.rows.length === 0) continue;
                  const daftarKol = t.cols.map(kutipId).join(", ");
                  const tandaTanya = t.cols.map(() => "?").join(", ");
                  const sqlIns = `INSERT INTO ${namaTabel} (${daftarKol}) VALUES (${tandaTanya})`;
                  for (const baris of t.rows) {
                    sql.exec(sqlIns, ...baris);
                  }
                }
              });
              berhasilSalin = true;
            }
          }
        }
      } catch {
        // Bila gagal menghubungi instans lama, gunakan seed bawaan agar layanan tetap berjalan normal.
      }

      // 3. Bila instans lama belum berisi data, jalankan seed awal, lalu pasang seluruh trigger penjaga.
      this.ctx.storage.transactionSync(() => {
        if (!berhasilSalin) {
          const jmlPegawai = sql.exec<{ n: number }>("SELECT COUNT(*) AS n FROM employees").toArray()[0]?.n ?? 0;
          if (jmlPegawai === 0) {
            for (const stmt of DAFTAR_SQL_SEED) {
              sql.exec(stmt);
            }
          }
        }
        for (const stmt of DAFTAR_SQL_SKEMA) {
          if (adalahTrigger(stmt)) sql.exec(stmt);
        }
        sql.exec(
          "INSERT OR REPLACE INTO _magflow_meta (k, v) VALUES ('migrated_utama_v1', ?)",
          new Date().toISOString(),
        );
      });

      try {
        sql.exec("PRAGMA foreign_keys = ON;");
      } catch {
        // Abaikan
      }
      this.apacSiap = true;
    })();

    try {
      await this.janjiMigrasi;
    } finally {
      this.janjiMigrasi = null;
    }
  }

  private buatDump(): TabelDump[] {
    const sql = this.ctx.storage.sql;
    const tabel = sql
      .exec<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name NOT IN ('_magflow_meta', '_rate_limits') ORDER BY name",
      )
      .toArray();

    const hasil: TabelDump[] = [];
    for (const { name } of tabel) {
      // Hanya kolom biasa (`hidden = 0`), abaikan kolom GENERATED ALWAYS (`hidden = 2` atau `3`).
      const info = sql
        .exec<{ name: string; hidden: number }>(`PRAGMA table_xinfo(${kutipId(name)})`)
        .toArray();
      const cols = info.filter((c) => Number(c.hidden) === 0).map((c) => c.name);
      if (cols.length === 0) continue;
      const proyeksi = cols.map(kutipId).join(", ");
      const objekBaris = sql
        .exec(`SELECT ${proyeksi} FROM ${kutipId(name)}`)
        .toArray();
      const rows = objekBaris.map((r) => cols.map((k) => (r[k] === undefined ? null : r[k])));
      hasil.push({ name, cols, rows });
    }
    return hasil;
  }

  private cekBatasLajuSqlite(kunci: string, maks: number, jendelaMs: number): boolean {
    const sql = this.ctx.storage.sql;
    sql.exec(
      "CREATE TABLE IF NOT EXISTS _rate_limits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, sampai INTEGER NOT NULL);",
    );
    const kini = Date.now();
    // Bersihkan entri kedaluwarsa sesekali tanpa membebani setiap panggilan
    if (Math.random() < 0.05) {
      sql.exec("DELETE FROM _rate_limits WHERE sampai < ?", kini);
    }
    const baris = sql
      .exec<{ n: number; sampai: number }>("SELECT n, sampai FROM _rate_limits WHERE k = ?", kunci)
      .toArray()[0];
    if (!baris || Number(baris.sampai) < kini) {
      sql.exec("INSERT OR REPLACE INTO _rate_limits (k, n, sampai) VALUES (?, 1, ?)", kunci, kini + jendelaMs);
      return true;
    }
    const baru = Number(baris.n) + 1;
    sql.exec("UPDATE _rate_limits SET n = ? WHERE k = ?", baru, kunci);
    return baru <= maks;
  }

  private jalankanSatu(item: ItemQuery) {
    const normParams = (item.params ?? []).map((p) => {
      if (p === undefined) return null;
      if (p instanceof Uint8Array) {
        return p.buffer.slice(p.byteOffset, p.byteOffset + p.byteLength);
      }
      return p;
    });

    const cursor = this.ctx.storage.sql.exec(item.sql, ...normParams);
    if (item.mode === "run") {
      cursor.toArray();
      return { ok: true as const, changes: cursor.rowsWritten };
    }
    const rows = cursor.toArray();
    if (item.mode === "first") {
      return { ok: true as const, row: rows[0] ?? null };
    }
    return { ok: true as const, results: rows };
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const modeApac = request.headers.get("X-Magflow-Target") === "apac-v1";

    if (url.pathname === "/dump") {
      if (modeApac) {
        await this.pastikanSkemaDanMigrasiApac();
        this.terapkanMigrasi();
      } else {
        this.pastikanSkemaUtama();
        this.terapkanMigrasi();
      }
      return Response.json({ ok: true, tables: this.buatDump() });
    }

    if (url.pathname === "/ratelimit") {
      if (modeApac) {
        await this.pastikanSkemaDanMigrasiApac();
        this.terapkanMigrasi();
      } else {
        this.pastikanSkemaUtama();
        this.terapkanMigrasi();
      }
      const body = (await request.json().catch(() => ({}))) as {
        kunci?: string;
        maks?: number;
        jendelaMs?: number;
      };
      const diizinkan = this.cekBatasLajuSqlite(
        String(body.kunci ?? "anon"),
        Number(body.maks ?? 8),
        Number(body.jendelaMs ?? 600_000),
      );
      return Response.json({ ok: true, diizinkan });
    }

    if (modeApac) {
      await this.pastikanSkemaDanMigrasiApac();
      this.terapkanMigrasi();
    } else {
      this.pastikanSkemaUtama();
      this.terapkanMigrasi();
    }

    try {
      this.ctx.storage.sql.exec("PRAGMA foreign_keys = ON;");
    } catch {
      // Abaikan
    }

    if (url.pathname === "/batch") {
      try {
        const body = (await request.json()) as { queries?: ItemQuery[] };
        const daftar = body.queries ?? [];
        const items = daftar.map((q) => {
          try {
            return this.jalankanSatu(q);
          } catch (e) {
            const pesan = e instanceof Error ? e.message : String(e);
            return { ok: false as const, error: `D1_ERROR: ${pesan}` };
          }
        });
        return Response.json({ ok: true, items });
      } catch (e) {
        const pesan = e instanceof Error ? e.message : String(e);
        return Response.json({ ok: false, error: `D1_ERROR: ${pesan}` }, { status: 400 });
      }
    }

    try {
      const body = (await request.json()) as ItemQuery;
      return Response.json(this.jalankanSatu(body));
    } catch (e) {
      const pesan = e instanceof Error ? e.message : String(e);
      return Response.json({ ok: false, error: `D1_ERROR: ${pesan}` }, { status: 400 });
    }
  }
}
