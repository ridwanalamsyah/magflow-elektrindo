import { ekstrakBindingDariEnv } from "../cloudflare/env.ts";

export interface RingkasanBackup {
  key: string;
  tanggal: string;
  dibuatPada: string;
  sumber: "cron-harian" | "unduh-direktur";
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
  sumber: "cron-harian" | "unduh-direktur",
): Promise<{ jsonTeks: string; gzipBytes: Uint8Array; ringkasan: RingkasanBackup }> {
  if (!env.SQLITE_DO) {
    throw new Error("Binding SQLITE_DO tidak tersedia untuk pencadangan.");
  }
  const { media } = ekstrakBindingDariEnv(env);
  const id = env.SQLITE_DO.idFromName("magflow-apac-v1");
  const stub = (() => {
    try {
      return env.SQLITE_DO.get(id, { locationHint: "apac" });
    } catch {
      return env.SQLITE_DO.get(id);
    }
  })();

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
  const key = `backup/db-${tanggal}.json.gz`;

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
