import { z } from "zod";

/** Benar bila teks YYYY-MM-DD (boleh diikuti jam) memang ada di kalender, jadi 31 Februari dan bulan 13 ditolak. */
export function tanggalSah(v: unknown): boolean {
  const s = String(v ?? "");
  if (!/^\d{4}-\d{2}-\d{2}(T([01]\d|2[0-3]):[0-5]\d)?$/.test(s)) return false;
  const d = new Date(`${s.slice(0, 10)}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s.slice(0, 10);
}
export const zTanggal = z.string().refine((v) => v.length === 10 && tanggalSah(v), "Tanggal tidak valid");
export const zWaktu = (pesan: string) => z.string().refine((v) => v.length === 16 && tanggalSah(v), pesan);
