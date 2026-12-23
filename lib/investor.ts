/** Aturan hitung Portal Investor. Murni, tanpa database, supaya bisa diuji sendiri. */

export type SkemaBagi = "laba_proyek" | "tetap_tahunan" | "lainnya";
export type PeriodeBagi = "bulanan" | "triwulan" | "semester" | "tahunan" | "akhir_proyek";

export const LABEL_PERIODE: Record<PeriodeBagi, string> = {
  bulanan: "setiap bulan",
  triwulan: "setiap tiga bulan",
  semester: "setiap enam bulan",
  tahunan: "setiap tahun",
  akhir_proyek: "setelah proyek selesai",
};
export const LABEL_KELOMPOK_UMUM: Record<string, string> = {
  material: "Material",
  alat: "Alat",
  upah: "Upah",
  operasional: "Operasional",
  kantor: "Kantor",
  lainnya: "Lainnya",
};

const persenTeks = (p: number) => `${p.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;

export function kalimatBagiHasil(i: { skema: SkemaBagi; persen: number | null; periode: PeriodeBagi }): string {
  const kapan = `dibayar ${LABEL_PERIODE[i.periode]}`;
  if (i.skema === "laba_proyek") return `${persenTeks(i.persen ?? 0)} dari laba proyek yang didanai, ${kapan}`;
  if (i.skema === "tetap_tahunan") return `${persenTeks(i.persen ?? 0)} per tahun dari modal, ${kapan}`;
  return `Mengikuti ketentuan di perjanjian, ${kapan}`;
}

export interface Penempatan {
  project_id: string | null;
  nominal: number;
}
export interface Pindah {
  dari_project: string | null;
  ke_project: string | null;
  nominal: number;
}

export const UMUM = "umum";

/** Posisi modal per proyek (kunci `umum` untuk perusahaan) setelah semua perpindahan yang selesai. */
export function posisiModal(alokasi: Penempatan[], pindah: Pindah[]): Map<string, number> {
  const m = new Map<string, number>();
  const tambah = (p: string | null, n: number) => m.set(p ?? UMUM, (m.get(p ?? UMUM) ?? 0) + n);
  for (const a of alokasi) tambah(a.project_id, a.nominal);
  for (const p of pindah) {
    tambah(p.dari_project, -p.nominal);
    tambah(p.ke_project, p.nominal);
  }
  for (const [k, v] of m) if (v <= 0) m.delete(k);
  return m;
}

/**
 * Perkiraan laba akhir. Selama proyek berjalan, tiap kelompok biaya memakai angka terbesar antara rencana dan
 * yang sudah terpakai, jadi kelebihan biaya langsung terlihat dan sisa anggaran belum dianggap untung.
 * Tanpa rencana biaya, laba tidak bisa diperkirakan.
 */
export function perkiraanLaba(o: { kontrak: number; selesai: boolean; biaya: { rencana: number; terpakai: number }[] }): { rencana: number | null; sekarang: number | null } {
  const rencana = o.biaya.reduce((s, b) => s + b.rencana, 0);
  const terpakai = o.biaya.reduce((s, b) => s + b.terpakai, 0);
  if (!o.kontrak) return { rencana: null, sekarang: null };
  if (o.selesai) return { rencana: rencana ? o.kontrak - rencana : null, sekarang: terpakai ? o.kontrak - terpakai : null };
  if (!rencana) return { rencana: null, sekarang: null };
  return { rencana: o.kontrak - rencana, sekarang: o.kontrak - o.biaya.reduce((s, b) => s + Math.max(b.rencana, b.terpakai), 0) };
}

const HARI = 86_400_000;

/** Bagi hasil tetap yang sudah terkumpul sejak tanggal tiap setoran sampai `sampai` (365 hari setahun). */
export function hasilTetap(setoran: { tanggal: string; nominal: number }[], persen: number, sampai: string): number {
  const akhir = Date.parse(`${sampai}T00:00:00Z`);
  return Math.round(
    setoran.reduce((s, d) => s + (d.nominal * persen * Math.max(0, (akhir - Date.parse(`${d.tanggal}T00:00:00Z`)) / HARI)) / 36_500, 0),
  );
}

/** Bagian investor dari laba; rugi tidak menjadi tagihan ke investor. */
export const bagianLaba = (laba: number | null, persen: number): number | null => (laba === null ? null : Math.max(0, Math.round((laba * persen) / 100)));
