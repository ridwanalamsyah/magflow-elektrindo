/** Judul panjang memakai nama pendek perusahaan supaya tidak terpotong di hasil pencarian Google. */
export function judulTab(judul: string): string | { absolute: string } {
  return judul.length > 34 ? { absolute: `${judul} · Magflow` } : judul;
}
