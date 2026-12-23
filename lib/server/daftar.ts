import type { D1QueryBuilder } from "@/lib/cloudflare/d1";

/** Gabungkan daftar terbaru dengan semua baris terbuka tanpa kembar; urutan query dipertahankan. */
export function gabungDaftar<Row>(terbaru: Row[], terbuka: Row[]): Row[] {
  const ada = new Set(terbaru.map((r) => (r as { id: unknown }).id));
  return [...terbaru, ...terbuka.filter((r) => !ada.has((r as { id: unknown }).id))];
}

/**
 * Daftar yang dibatasi ke sejumlah baris terbaru, tetapi semua baris yang masih perlu dikerjakan selalu ikut.
 * Pakai ini setiap kali sebuah daftar berbatas juga dihitung angkanya atau punya tombol keputusan: dengan
 * `.limit()` saja, baris lama yang belum selesai hilang dari halaman dan dari angkanya.
 * `buat` dipanggil dua kali karena query builder menyimpan saringannya sendiri; kolom `id` wajib dipilih.
 */
export async function terbukaDanTerbaru<Row>(
  buat: () => D1QueryBuilder<Row, Row[]>,
  terbuka: (q: D1QueryBuilder<Row, Row[]>) => D1QueryBuilder<Row, Row[]>,
  batas: number,
): Promise<{ data: Row[] }> {
  const [baru, buka] = await Promise.all([buat().limit(batas), terbuka(buat())]);
  return { data: gabungDaftar(baru.data ?? [], buka.data ?? []) };
}
