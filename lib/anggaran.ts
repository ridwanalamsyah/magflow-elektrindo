/** Kapan biaya proyek perlu diperhatikan, dibanding RAB-nya. Dipakai panel dan pengingat pagi. */

export const BATAS_HAMPIR = 80;

export interface AnggaranProyek {
  id: string;
  kode: string;
  nama: string;
  rab: number;
  biaya: number;
}
export type TingkatAnggaran = "aman" | "hampir" | "lewat";

export const serapan = (a: Pick<AnggaranProyek, "rab" | "biaya">) => (a.rab > 0 ? (a.biaya / a.rab) * 100 : 0);
export function tingkatAnggaran(a: Pick<AnggaranProyek, "rab" | "biaya">): TingkatAnggaran {
  if (a.rab <= 0) return "aman";
  return a.biaya > a.rab ? "lewat" : serapan(a) >= BATAS_HAMPIR ? "hampir" : "aman";
}
/** Dibulatkan ke bawah supaya 99,6% tidak terbaca 100% padahal belum lewat; kelebihan sekecil apa pun tertulis di atas 100%. */
export const persenSerapan = (a: Pick<AnggaranProyek, "rab" | "biaya">) => (a.biaya > a.rab ? Math.max(101, Math.round(serapan(a))) : Math.floor(serapan(a)));

/** Opname subkon mencatat nama proyek sebagai teks bebas. */
export function cocokProyek(teks: unknown, p: { kode: string; nama: string }) {
  const t = String(teks ?? "").trim().toLowerCase();
  if (!t) return false;
  const nama = p.nama.toLowerCase();
  return t.includes(p.kode.toLowerCase()) || t.includes(nama) || nama.includes(t);
}
