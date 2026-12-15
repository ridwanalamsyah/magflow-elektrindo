import { cache } from "react";

// SEMENTARA-UKUR: pencatat waktu per permintaan untuk mencari sumber lambat panel. Dihapus setelah diukur.
const mulaiProses = Date.now();
export const catatanWaktu = cache(() => ({ t0: performance.now(), baris: [] as string[] }));
export async function ukur<T>(label: string, p: Promise<T> | (() => Promise<T>)): Promise<T> {
  const c = catatanWaktu();
  const a = performance.now();
  const h = await (typeof p === "function" ? p() : p);
  c.baris.push(`${label}: mulai ${Math.round(a - c.t0)} lama ${Math.round(performance.now() - a)}`);
  return h;
}
export function laporanWaktu() {
  const c = catatanWaktu();
  return JSON.stringify({ umurProsesDetik: Math.round((Date.now() - mulaiProses) / 1000), total: Math.round(performance.now() - c.t0), baris: c.baris });
}
