/** Kalender bersama: jenis acara dan susunan kotak sebulan. */

export const JENIS_ACARA = {
  proyek: "Proyek",
  cuti: "Cuti dan izin",
  kontrak: "Kontrak karyawan",
  sertifikat: "Sertifikat dan pelatihan",
  pajak: "Pajak",
  alat: "Alat dan kendaraan",
  layanan: "Perawatan klien",
  tagihan: "Jatuh tempo",
  dokumen: "Dokumen dan tender",
} as const;
export type JenisAcara = keyof typeof JENIS_ACARA;
export const jenisAcaraSah = (v: unknown): v is JenisAcara => typeof v === "string" && Object.hasOwn(JENIS_ACARA, v);

export interface Acara {
  jenis: JenisAcara;
  judul: string;
  ket?: string;
  mulai: string;
  /** Hari terakhir; sama dengan `mulai` untuk acara satu hari. */
  selesai: string;
  href?: string;
}

const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
/** Semua tanggal yang tampil di kotak sebulan, dimulai hari Senin dan selalu minggu penuh. */
export function kotakBulan(bulan: string): string[] {
  const [y, m] = bulan.split("-").map(Number);
  const awal = Date.UTC(y, m - 1, 1);
  const akhir = Date.UTC(y, m, 0);
  const geser = (new Date(awal).getUTCDay() + 6) % 7;
  const banyak = Math.ceil((geser + (akhir - awal) / 86_400_000 + 1) / 7) * 7;
  return Array.from({ length: banyak }, (_, i) => iso(awal + (i - geser) * 86_400_000));
}
export const padaHari = (a: Acara[], t: string) => a.filter((x) => x.mulai <= t && x.selesai >= t);
