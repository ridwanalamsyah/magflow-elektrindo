import type { D1Database } from "@cloudflare/workers-types";
import { buatTokenAcak } from "./jwt.ts";

/**
 * Kunci penanda tangan sesi dan tautan berkas.
 *
 * Kode sumber proyek ini terbuka, jadi tidak boleh ada kunci cadangan yang tertulis di dalamnya.
 * Bila AUTH_SECRET belum dipasang (atau masih contoh dari dokumentasi), kunci acak dibuat sekali
 * lalu disimpan di `_magflow_meta`, tabel yang tidak ikut ke berkas cadangan.
 */
const PERNAH_TERTULIS = new Set([
  "magflow-dev-secret-cloudflare-lokal-minimal-32-byte",
  "ganti-dengan-kunci-acak-minimal-32-karakter-produksi",
]);

export function kunciLayak(nilai: string | undefined | null): string | null {
  const k = nilai?.trim() ?? "";
  return k.length >= 32 && !PERNAH_TERTULIS.has(k) ? k : null;
}

const NAMA = "rahasia_sesi";
let janji: Promise<string> | null = null;

async function bacaAtauBuat(db: D1Database): Promise<string> {
  const baca = () => db.prepare("SELECT v FROM _magflow_meta WHERE k = ? LIMIT 1").bind(NAMA).first<{ v: string }>();
  const ada = kunciLayak((await baca())?.v);
  if (ada) return ada;
  // Dua server bisa membuatnya bersamaan: yang pertama tersimpan yang dipakai keduanya.
  await db.prepare("INSERT OR IGNORE INTO _magflow_meta (k, v) VALUES (?, ?)").bind(NAMA, buatTokenAcak(48)).run();
  const jadi = kunciLayak((await baca())?.v);
  if (!jadi) throw new Error("Kunci sesi tidak dapat disiapkan.");
  return jadi;
}

export function kunciDariDatabase(db: D1Database): Promise<string> {
  janji ??= bacaAtauBuat(db).catch((e) => {
    janji = null;
    throw e;
  });
  return janji;
}
