/**
 * Hak karyawan yang dihitung dari masa kerja: THR (Permenaker 6/2016) dan uang kompensasi akhir kontrak
 * (PP 35/2021 Pasal 15 dan 16), serta batas bulan untuk hitungan PPh 21 masa pajak terakhir (PMK 168/2023).
 */

const urai = (iso: string) => iso.slice(0, 10).split("-").map(Number) as [number, number, number];
const hari = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / 86_400_000;
const iso = (h: number) => new Date(h * 86_400_000).toISOString().slice(0, 10);
export const geserHari = (tanggal: string, n: number) => iso(hari(tanggal) + n);
export const selisihHari = (dari: string, ke: string) => hari(ke) - hari(dari);

/** Bulan penuh dan sisa hari dari `mulai` sampai tepat sebelum `akhir`. */
export function masaKerja(mulai: string, akhir: string): { bulan: number; hari: number } {
  if (akhir <= mulai) return { bulan: 0, hari: 0 };
  const [y1, m1, d1] = urai(mulai);
  const [y2, m2] = urai(akhir);
  // Mulai tanggal 31 di bulan yang pendek jatuh di hari terakhir bulan itu.
  const jatuh = (k: number) => {
    const terakhir = new Date(Date.UTC(y1, m1 - 1 + k + 1, 0)).getUTCDate();
    return Date.UTC(y1, m1 - 1 + k, Math.min(d1, terakhir)) / 86_400_000;
  };
  let bulan = (y2 - y1) * 12 + m2 - m1;
  if (jatuh(bulan) > hari(akhir)) bulan -= 1;
  return { bulan, hari: hari(akhir) - jatuh(bulan) };
}

/** Masa kerja genap 12 bulan mendapat satu bulan upah, di bawahnya sebanding, di bawah satu bulan belum berhak. */
export function hitungThr(upah: number, mulaiKerja: string, hariRaya: string) {
  const masa = Math.min(12, masaKerja(mulaiKerja, hariRaya).bulan);
  return { masa, nominal: Math.round((Math.max(0, upah) * masa) / 12) };
}

/** `sampai` adalah hari kerja terakhir. Sisa hari dihitung per tiga puluh; di bawah satu bulan belum berhak. */
export function hitungKompensasi(upah: number, mulai: string, sampai: string) {
  const m = masaKerja(mulai, geserHari(sampai, 1));
  const masa = m.bulan < 1 ? 0 : m.bulan + Math.min(m.hari, 29) / 30;
  return { masa: Math.round(masa * 100) / 100, nominal: Math.round((Math.max(0, upah) * masa) / 12) };
}

/** Bulan payroll (YYYY-MM) tempat sebuah tanggal dibayar, mengikuti tanggal tutup buku payroll. */
export function bulanGaji(tanggal: string, mulaiTanggal = 1) {
  const [y, m, d] = urai(tanggal);
  const geser = mulaiTanggal > 1 && d >= mulaiTanggal ? 1 : 0;
  return new Date(Date.UTC(y, m - 1 + geser, 1)).toISOString().slice(0, 7);
}

/** THR paling lambat H-7, sedangkan gaji dibayar di akhir bulan, jadi ikut payroll bulan sebelum tenggat itu. */
export function bulanBayarThr(hariRaya: string) {
  const [y, m] = urai(geserHari(hariRaya, -7));
  return new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
}

/** Tanggal dari SKB libur nasional. Lebaran tahun berikutnya diketik sendiri setelah pemerintah menetapkan. */
export const HARI_RAYA = [
  { nama: "Idulfitri", tanggal: "2027-03-10" },
  { nama: "Natal", tanggal: "2027-12-25" },
] as const;

/** Hari pengingat akhir kontrak; kontrak yang sudah lewat diingatkan tiap Senin sampai datanya diperbarui. */
export const ingatKontrak = (sisa: number, senin: boolean) => [30, 14, 7, 1].includes(sisa) || (sisa < 0 && senin);

/** Karyawan kontrak (termasuk harian) yang menerima kompensasi saat masa kontraknya berakhir. */
export const berkontrak = (status: unknown) => status === "pkwt" || status === "harian";

export interface PajakAkhir { terakhir: boolean; tidakTetap: boolean; bulanMulai: number; kurang: number[] }

/**
 * Masa pajak terakhir seorang karyawan adalah Desember atau bulan ia berhenti. Hitungannya memakai penghasilan
 * sejak ia mulai bekerja di tahun itu, jadi semua bulan sebelumnya harus sudah tercatat.
 */
export function pajakAkhir(p: { bulan: string; mulaiKerja: string | null; berhenti: string | null; mulaiTanggal: number; tidakTetap: boolean; tercatat: number[] }): PajakAkhir {
  const tahun = p.bulan.slice(0, 4);
  const ke = Number(p.bulan.slice(5, 7));
  const awal = p.mulaiKerja ? bulanGaji(p.mulaiKerja, p.mulaiTanggal) : null;
  const bulanMulai = awal && awal.startsWith(tahun) ? Math.min(ke, Number(awal.slice(5))) : 1;
  const terakhir = !p.tidakTetap && (ke === 12 || Boolean(p.berhenti && bulanGaji(p.berhenti, p.mulaiTanggal) === p.bulan.slice(0, 7)));
  const kurang: number[] = [];
  for (let b = bulanMulai; b < ke; b++) if (!p.tercatat.includes(b)) kurang.push(b);
  return { terakhir, tidakTetap: p.tidakTetap, bulanMulai, kurang };
}
