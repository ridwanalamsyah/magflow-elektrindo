import { akhirBulan, geserBulan, tanggalBill, tanggalInvoice, dipungutPembeli } from "./buku.ts";

/** Pajak bulanan dan kertas kerja PPh badan. Tarif menurut UU HPP, PP 9/2022, PMK 131/2024, dan PMK 81/2024. */

type R = Record<string, unknown>;
const n = (v: unknown) => Number(v ?? 0) || 0;

export const PPH_KLIEN = {
  belum: { label: "Belum dipastikan", jenis: null, tarif: 0 },
  pph23: { label: "PPh 23 jasa, 2%", jenis: "pph23", tarif: 2 },
  final_175: { label: "PPh final konstruksi 1,75% (sertifikat kecil)", jenis: "pph4_2", tarif: 1.75 },
  final_265: { label: "PPh final konstruksi 2,65% (sertifikat menengah, besar, spesialis)", jenis: "pph4_2", tarif: 2.65 },
  final_400: { label: "PPh final konstruksi 4% (tanpa sertifikat)", jenis: "pph4_2", tarif: 4 },
  tidak: { label: "Klien tidak memotong", jenis: null, tarif: 0 },
} as const;
export type PphKlien = keyof typeof PPH_KLIEN;
export const pphKlienSah = (v: unknown): v is PphKlien => typeof v === "string" && Object.hasOwn(PPH_KLIEN, v);

/** Objek pajak yang lazim dibayar ke vendor: kode Coretax, sebutan, tarif, jenis. */
export const OBJEK = [
  ["24-104-01", "Jasa teknik", 2, "pph23"],
  ["24-104-02", "Jasa manajemen", 2, "pph23"],
  ["24-104-03", "Jasa konsultan", 2, "pph23"],
  ["24-104-06", "Jasa akuntansi dan pembukuan", 2, "pph23"],
  ["24-104-07", "Jasa hukum", 2, "pph23"],
  ["24-104-28", "Jasa instalasi mesin, listrik, dan peralatan", 2, "pph23"],
  ["24-104-29", "Jasa perawatan dan perbaikan mesin, listrik, dan peralatan", 2, "pph23"],
  ["24-104-30", "Jasa perawatan kendaraan", 2, "pph23"],
  ["24-104-56", "Jasa pengangkutan dan ekspedisi", 2, "pph23"],
  ["24-100-02", "Sewa alat, kendaraan, atau harta lain", 2, "pph23"],
  ["28-403-02", "Sewa tanah, kantor, atau gudang", 10, "pph4_2"],
  ["28-409-22", "Konstruksi, sertifikat kualifikasi kecil", 1.75, "pph4_2"],
  ["28-409-24", "Konstruksi, sertifikat menengah, besar, atau spesialis", 2.65, "pph4_2"],
  ["28-409-23", "Konstruksi, tanpa sertifikat", 4, "pph4_2"],
  ["28-409-25", "Konstruksi terintegrasi, bersertifikat", 2.65, "pph4_2"],
  ["28-409-26", "Konstruksi terintegrasi, tanpa sertifikat", 4, "pph4_2"],
  ["28-409-27", "Konsultansi konstruksi, bersertifikat", 3.5, "pph4_2"],
  ["28-409-28", "Konsultansi konstruksi, tanpa sertifikat", 6, "pph4_2"],
] as const;

/** Bila tenggat jatuh di Sabtu atau Minggu, bergeser ke Senin. Libur nasional tidak dihitung di sini. */
function hariKerja(t: string) {
  const d = new Date(`${t}T00:00:00Z`);
  while (d.getUTCDay() % 6 === 0) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
export const JENIS_LAPOR = { ppn: "PPN", pph21: "PPh 21", unifikasi: "PPh 23 dan PPh 4(2)", pph25: "PPh 25" } as const;
export type JenisLapor = keyof typeof JENIS_LAPOR;
export function tenggat(masa: string, jenis: JenisLapor) {
  const depan = geserBulan(masa, 1);
  if (jenis === "ppn") return { setor: hariKerja(akhirBulan(depan)), lapor: hariKerja(akhirBulan(depan)) };
  return { setor: hariKerja(`${depan}-15`), lapor: jenis === "pph25" ? null : hariKerja(`${depan}-20`) };
}

export const hargaInvoice = (i: R) => n(i.nominal) - n(i.ppn);
export const nilaiPotong = (dpp: number, tarif: number) => Math.round((dpp * tarif) / 100);
export const masaMasukan = (v: R) => (v.tanggal_faktur ? String(v.tanggal_faktur) : tanggalBill(v)).slice(0, 7);

export interface PpnMasa { masa: string; keluaran: number; dipungut: number; masukan: number; kompensasi: number; bayar: number; lebih: number }
/** Lebih bayar satu bulan mengurangi bulan berikutnya. */
export function ppnBeruntun(bulan: string[], d: { invoices: R[]; bills: R[]; pkp: boolean; awal: number }): PpnMasa[] {
  let sisa = d.awal;
  return bulan.map((masa) => {
    const inv = d.pkp ? d.invoices.filter((i) => i.status !== "draf" && n(i.ppn) && tanggalInvoice(i).startsWith(masa)) : [];
    const keluaran = inv.reduce((s, i) => s + n(i.ppn), 0);
    const dipungut = inv.filter(dipungutPembeli).reduce((s, i) => s + n(i.ppn), 0);
    const masukan = d.pkp ? d.bills.filter((v) => n(v.ppn) && v.ppn_kredit !== 0 && v.ppn_kredit !== false && masaMasukan(v) === masa).reduce((s, v) => s + n(v.ppn), 0) : 0;
    const kompensasi = sisa;
    const net = keluaran - dipungut - masukan - kompensasi;
    sisa = net < 0 ? -net : 0;
    return { masa, keluaran, dipungut, masukan, kompensasi, bayar: Math.max(0, net), lebih: sisa };
  });
}

export interface MasukanBadan {
  labaSebelumPajak: number;
  peredaran: number;
  /** Pendapatan yang sudah kena PPh final. */
  peredaranFinal: number;
  dendaPajak: number;
  koreksiPositif: number;
  koreksiNegatif: number;
  kompensasiRugi: number;
  kreditPph23: number;
  kreditPph25: number;
}
/** PPh badan 22% dengan keringanan Pasal 31E (separuh tarif untuk bagian omzet sampai Rp4,8 miliar bila omzet tidak lebih dari Rp50 miliar). */
export function pphBadan(m: MasukanBadan) {
  const porsiFinal = m.peredaran > 0 ? Math.min(1, m.peredaranFinal / m.peredaran) : 0;
  // Laba dari pekerjaan yang kena PPh final dikeluarkan sebanding dengan porsi pendapatannya.
  const labaFinal = Math.round(m.labaSebelumPajak * porsiFinal);
  const fiskal = m.labaSebelumPajak - labaFinal + m.dendaPajak + m.koreksiPositif - m.koreksiNegatif;
  const pkp = Math.max(0, Math.floor((fiskal - m.kompensasiRugi) / 1000) * 1000);
  const batas = 4_800_000_000;
  const fasilitas = m.peredaran > 50_000_000_000 ? 0 : m.peredaran <= batas ? pkp : Math.round((batas / m.peredaran) * pkp);
  const pajak = Math.round(fasilitas * 0.11 + (pkp - fasilitas) * 0.22);
  const kurang = pajak - m.kreditPph23 - m.kreditPph25;
  return { labaFinal, fiskal, pkp, fasilitas, pajak, kurang, angsuran25: Math.max(0, Math.round((pajak - m.kreditPph23) / 12)) };
}
