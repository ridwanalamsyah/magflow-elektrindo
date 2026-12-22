import { naikkanVersiMutasi } from "../cloudflare/bindings.ts";
import { ekstrakBindingDariEnv } from "../cloudflare/env.ts";

export type SumberBackup = "cron-harian" | "unduh-direktur" | "sebelum-pulih";

export interface RingkasanBackup {
  key: string;
  tanggal: string;
  dibuatPada: string;
  sumber: SumberBackup;
  jumlahTabel: number;
  jumlahBaris: number;
  ukuranByte: number;
}

interface TabelDump {
  name: string;
  cols: string[];
  rows: unknown[][];
}

async function kompresGzip(teks: string): Promise<Uint8Array> {
  const bytes = new TextEncoder().encode(teks);
  if (typeof CompressionStream === "undefined") return bytes;
  const cs = new CompressionStream("gzip");
  const writer = cs.writable.getWriter();
  void writer.write(bytes);
  void writer.close();
  const buf = await new Response(cs.readable).arrayBuffer();
  return new Uint8Array(buf);
}

export function tanggalWibHariIni(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

/**
 * Mengambil snapshot penuh seluruh tabel dari `MagflowSqliteDO` (`magflow-apac-v1`),
 * memampatkannya dengan Gzip, menyimpannya ke `MEDIA_KV` / R2 (`backup/db-YYYY-MM-DD.json.gz`),
 * serta membersihkan arsip cadangan yang berusia lebih dari 14 hari.
 */
export async function buatDanSimpanBackup(
  env: CloudflareEnv,
  sumber: SumberBackup,
): Promise<{ jsonTeks: string; gzipBytes: Uint8Array; ringkasan: RingkasanBackup }> {
  if (!env.SQLITE_DO) {
    throw new Error("Binding SQLITE_DO tidak tersedia untuk pencadangan.");
  }
  const { media } = ekstrakBindingDariEnv(env);
  const id = env.SQLITE_DO.idFromName("magflow-apac-v1");
  const stub = env.SQLITE_DO.get(id, { locationHint: "apac" });

  const res = await stub.fetch("http://sqlite-do/dump", {
    headers: { "X-Magflow-Target": "apac-v1" },
  });
  if (!res.ok) {
    throw new Error(`Gagal mengekspor database (${res.status}).`);
  }
  const paket = (await res.json()) as { ok: boolean; tables?: TabelDump[] };
  const tables = paket.tables ?? [];
  const dibuatPada = new Date().toISOString();
  const tanggal = tanggalWibHariIni();
  const jumlahTabel = tables.length;
  const jumlahBaris = tables.reduce((n, t) => n + t.rows.length, 0);

  const jsonTeks = JSON.stringify({
    versi: 1,
    perusahaan: "PT. Magflow Elektrindo Persada",
    sumber,
    tanggal,
    dibuatPada,
    jumlahTabel,
    jumlahBaris,
    tables,
  });

  const gzipBytes = await kompresGzip(jsonTeks);
  // Cadangan sebelum pemulihan punya nama sendiri supaya tidak tertimpa cadangan harian.
  const key = sumber === "sebelum-pulih" ? `backup/db-sebelum-pulih-${dibuatPada.replace(/[:.]/g, "-")}.json.gz` : `backup/db-${tanggal}.json.gz`;

  await media.put(key, gzipBytes, {
    httpMetadata: { contentType: "application/gzip" },
  });

  const ringkasan: RingkasanBackup = {
    key,
    tanggal,
    dibuatPada,
    sumber,
    jumlahTabel,
    jumlahBaris,
    ukuranByte: gzipBytes.byteLength,
  };

  await media.put("backup/terakhir.json", new TextEncoder().encode(JSON.stringify(ringkasan)), {
    httpMetadata: { contentType: "application/json" },
  });

  // Retensi otomatis 14 hari untuk berkas backup harian agar penyimpanan tetap ramping.
  const batasMs = Date.now() - 14 * 24 * 60 * 60 * 1000;
  const daftar = await media.list({ prefix: "backup/db-", limit: 100 });
  const kedaluwarsa = daftar.objects
    .filter((o) => o.uploaded.getTime() < batasMs && o.key !== key)
    .map((o) => o.key);
  if (kedaluwarsa.length > 0) {
    await media.delete(kedaluwarsa);
  }

  return { jsonTeks, gzipBytes, ringkasan };
}

export interface PaketCadangan {
  versi: number;
  dibuatPada: string;
  tables: TabelDump[];
}

/** Membaca berkas .json.gz (atau .json) buatan buatDanSimpanBackup dan memastikan bentuknya benar. */
export async function bacaPaketCadangan(isi: Uint8Array): Promise<PaketCadangan> {
  const gz = isi[0] === 0x1f && isi[1] === 0x8b;
  const teks = gz ? await new Response(new Blob([isi as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"))).text() : new TextDecoder().decode(isi);
  const p = JSON.parse(teks) as PaketCadangan;
  const sah =
    p?.versi === 1 &&
    typeof p.dibuatPada === "string" &&
    Array.isArray(p.tables) &&
    p.tables.every((t) => typeof t.name === "string" && Array.isArray(t.cols) && Array.isArray(t.rows) && t.rows.every((r) => Array.isArray(r) && r.length === t.cols.length)) &&
    ["employees", "auth_users", "user_roles"].every((n) => p.tables.some((t) => t.name === n && t.rows.length > 0));
  if (!sah) throw new Error("bukan cadangan");
  return p;
}

export async function pulihkanDatabase(env: CloudflareEnv, tables: TabelDump[]): Promise<{ ok: boolean; baris: number; dilewati: string[] }> {
  if (!env.SQLITE_DO) return { ok: false, baris: 0, dilewati: [] };
  const stub = env.SQLITE_DO.get(env.SQLITE_DO.idFromName("magflow-apac-v1"), { locationHint: "apac" });
  const r = await stub.fetch("http://sqlite-do/restore", {
    method: "POST",
    headers: { "X-Magflow-Target": "apac-v1", "Content-Type": "application/json" },
    body: JSON.stringify({ tables }),
  });
  const j = (await r.json().catch(() => ({}))) as { ok?: boolean; baris?: number; dilewati?: string[]; error?: string };
  if (!j.ok) console.error("[pulihkan]", j.error);
  naikkanVersiMutasi();
  return { ok: Boolean(j.ok), baris: j.baris ?? 0, dilewati: j.dilewati ?? [] };
}
