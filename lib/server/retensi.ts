import type { D1Database, R2Bucket } from "@cloudflare/workers-types";

const HARI = 24 * 60 * 60 * 1000;
export const RETENSI_FOTO_ABSEN_HARI = 90;

/**
 * Foto absen dihapus setelah 90 hari (UU Pelindungan Data Pribadi). Tautan di database dikosongkan hanya untuk foto
 * yang benar-benar sudah dihapus, jadi yang belum sempat diproses dilanjutkan pada hari berikutnya.
 */
export async function hapusFotoAbsenLama(db: D1Database, media: R2Bucket, maksPutaran = 20): Promise<number> {
  const batasMs = Date.now() - RETENSI_FOTO_ABSEN_HARI * HARI;
  const batasIso = new Date(batasMs).toISOString();
  let n = 0;

  for (let i = 0; i < maksPutaran; i++) {
    const { results } = await db
      .prepare("SELECT id, foto_url FROM attendance WHERE foto_url IS NOT NULL AND created_at < ? LIMIT 80")
      .bind(batasIso)
      .all<{ id: string; foto_url: string }>();
    if (!results?.length) break;
    const kunci = results.map((r) => r.foto_url).filter((k) => k.startsWith("absen/"));
    if (kunci.length) await media.delete(kunci);
    await db
      .prepare(`UPDATE attendance SET foto_url = NULL WHERE id IN (${results.map(() => "?").join(", ")})`)
      .bind(...results.map((r) => r.id))
      .run();
    n += kunci.length;
  }

  // Foto yang tidak lagi tercatat di database (misalnya absennya gagal terkirim) ikut dihapus.
  let cursor: string | undefined;
  for (let i = 0; i < maksPutaran; i++) {
    const h = await media.list({ prefix: "absen/", limit: 1000, cursor });
    const lama = h.objects.filter((o) => o.uploaded.getTime() < batasMs).map((o) => o.key);
    if (lama.length) await media.delete(lama);
    n += lama.length;
    if (!h.truncated) break;
    cursor = h.cursor;
  }
  return n;
}
