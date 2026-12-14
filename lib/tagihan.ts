/**
 * Perhitungan dan format dokumen penagihan klien (murni, tanpa I/O).
 * Contoh acuan: PO Rp596.250.000, progres 19,62025% → Rp116.984.250,
 * DPP 11/12 → Rp107.235.563, PPN 12% → Rp12.868.268, total Rp129.852.518.
 */

export interface ItemKontrak {
  qty: number;
  hargaSatuan: number;
}

export interface Pajak {
  ppnPersen: number;
  dppPembilang: number;
  dppPenyebut: number;
}

export interface HasilTermin {
  persen: number;
  nilaiProgres: number;
  dpp: number;
  ppn: number;
  total: number;
}

export function totalKontrak(item: ItemKontrak[]): number {
  return item.reduce((n, i) => n + Math.round(i.qty * i.hargaSatuan), 0);
}

/** Nilai termin, DPP, PPN, dan grand total. `nilai` boleh diisi langsung (menimpa persen). */
export function hitungTermin(total: number, pajak: Pajak, opsi: { persen?: number; nilai?: number }): HasilTermin {
  const nilaiProgres = opsi.nilai ?? Math.round((total * (opsi.persen ?? 0)) / 100);
  const persen = opsi.nilai != null ? (total > 0 ? Math.round(((opsi.nilai / total) * 100) * 1e5) / 1e5 : 0) : (opsi.persen ?? 0);
  const dpp = Math.round((nilaiProgres * pajak.dppPembilang) / pajak.dppPenyebut);
  const ppn = Math.round((dpp * pajak.ppnPersen) / 100);
  return { persen, nilaiProgres, dpp, ppn, total: nilaiProgres + ppn };
}

const SATUAN = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];

function terbilangDasar(n: number): string {
  if (n < 12) return SATUAN[n];
  if (n < 20) return `${SATUAN[n - 10]} Belas`;
  if (n < 100) return `${SATUAN[Math.floor(n / 10)]} Puluh ${terbilangDasar(n % 10)}`.trim();
  if (n < 200) return `Seratus ${terbilangDasar(n - 100)}`.trim();
  if (n < 1000) return `${SATUAN[Math.floor(n / 100)]} Ratus ${terbilangDasar(n % 100)}`.trim();
  if (n < 2000) return `Seribu ${terbilangDasar(n - 1000)}`.trim();
  const tingkat: [number, string][] = [
    [1e12, "Triliun"],
    [1e9, "Miliar"],
    [1e6, "Juta"],
    [1e3, "Ribu"],
  ];
  for (const [b, nama] of tingkat) {
    if (n >= b) return `${terbilangDasar(Math.floor(n / b))} ${nama} ${terbilangDasar(n % b)}`.trim();
  }
  return "";
}

/** Angka ke kata (bahasa Indonesia), huruf awal kapital. 0 → "Nol". */
export function terbilang(n: number): string {
  const b = Math.floor(Math.abs(n));
  if (b === 0) return "Nol";
  return terbilangDasar(b).replace(/\s+/g, " ");
}

export function terbilangRupiah(n: number): string {
  return `${terbilang(n)} Rupiah`;
}

const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export function bulanRomawi(bulan1: number): string {
  return ROMAWI[bulan1 - 1] ?? "";
}

/** 161/MEP-SEI/INV2/XII/2026 */
export function nomorInvoice(urut: number, kodeKlien: string, progresKe: number, tanggalIso: string): string {
  const [th, bl] = tanggalIso.split("-").map(Number);
  return `${urut}/MEP-${kodeKlien}/INV${progresKe}/${bulanRomawi(bl)}/${th}`;
}

/** Angka urut di depan nomor invoice ("161/MEP-…" → 161). */
export function urutDariNomor(nomor: string): number | null {
  const m = /^(\d{1,6})\//.exec(nomor);
  return m ? Number(m[1]) : null;
}

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const BULAN_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function pecah(iso: string): [number, number, number] {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return [y, m, d];
}

/** 09 Desember 2026 */
export function tanggalSurat(iso: string): string {
  const [y, m, d] = pecah(iso);
  return `${String(d).padStart(2, "0")} ${BULAN[m - 1]} ${y}`;
}

/** 09-Dec-26 (gaya invoice) */
export function tanggalInvoice(iso: string): string {
  const [y, m, d] = pecah(iso);
  return `${String(d).padStart(2, "0")}-${BULAN_EN[m - 1]}-${String(y).slice(2)}`;
}

/** Rp129.852.518,00 */
export function rupiahDokumen(n: number): string {
  return `Rp${Math.round(n).toLocaleString("id-ID")},00`;
}

/** 596.250.000 */
export function angkaDokumen(n: number, desimal = 0): string {
  return n.toLocaleString("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal });
}

/** 19,62% */
export function persenDokumen(n: number, desimal = 2): string {
  return `${angkaDokumen(n, desimal)}%`;
}

/** Label jenis dokumen arsip penagihan. */
export const JENIS_ARSIP: Record<string, string> = {
  po_klien: "PO klien bertanda tangan",
  faktur_pajak: "Faktur pajak",
  bapp: "BAPP bertanda tangan",
  progres: "Lembar progres bertanda tangan",
  bukti_transfer: "Bukti transfer",
  kontrak: "Kontrak / SPK",
  surat: "Surat",
  lainnya: "Lainnya",
};
