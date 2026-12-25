/** Rincian barang di penawaran, PO, dan pekerjaan tambah kurang, serta hitungan retensi dan umur piutang (murni, tanpa I/O). */

export const KATEGORI_BARANG = { material: "Material", upah: "Upah", subkon: "Subkon", alat: "Alat", operasional: "Operasional", lainnya: "Lainnya" } as const;
export type KategoriBarang = keyof typeof KATEGORI_BARANG;
export const OPSI_KATEGORI = Object.entries(KATEGORI_BARANG).map(([nilai, label]) => ({ nilai, label }));

export interface BarisPenawaran {
  nama: string;
  uraian?: string | null;
  kategori: KategoriBarang;
  qty: number;
  satuan: string;
  harga: number;
  /** Biaya kita per satuan. Tidak pernah tampil di dokumen klien. */
  modal: number;
}

export interface BarisPesanan {
  nama: string;
  qty: number;
  satuan: string;
  /** Kosong bila vendor hanya memberi harga borongan. */
  harga?: number | null;
}

export interface BarisUbah {
  jenis: "tambah" | "kurang";
  nama: string;
  qty: number;
  satuan: string;
  harga: number;
}

const kali = (qty: unknown, harga: unknown) => Math.round((Number(qty) || 0) * (Number(harga) || 0));

export const nilaiBaris = (b: { qty: unknown; harga?: unknown }) => kali(b.qty, b.harga);
export const totalHarga = (r: { qty: unknown; harga?: unknown }[]) => r.reduce((n, b) => n + nilaiBaris(b), 0);
export const totalModal = (r: { qty: unknown; modal?: unknown }[]) => r.reduce((n, b) => n + kali(b.qty, b.modal), 0);
export const totalUbah = (r: BarisUbah[]) => r.reduce((n, b) => n + (b.jenis === "kurang" ? -1 : 1) * nilaiBaris(b), 0);

/** Angka jumlah tanpa ekor pecahan biner: 0.1 + 0.2 menjadi 0,3. */
export const rapikanQty = (n: number) => Math.round(n * 1e4) / 1e4;
export const tulisQty = (n: unknown) => rapikanQty(Number(n) || 0).toLocaleString("id-ID", { maximumFractionDigits: 4 });

export function ringkasBarang(r: { nama: string; qty: number; satuan: string }[], maks = 500): string {
  const s = r.map((b) => `${tulisQty(b.qty)} ${b.satuan} ${b.nama}`).join(", ");
  return s.length > maks ? `${s.slice(0, maks - 1).trimEnd()}…` : s;
}

/** Rincian penawaran menjadi butir RAB, senilai biaya kita. */
export const butirRab = (r: BarisPenawaran[] | null | undefined) =>
  (r ?? []).map((b) => ({ kategori: b.kategori, uraian: `${b.nama} (${tulisQty(b.qty)} ${b.satuan})`.slice(0, 200), nilai: kali(b.qty, b.modal) })).filter((b) => b.nilai > 0);

/** Yang sudah datang per baris pesanan. */
export function hitungTerima(rincian: BarisPesanan[] | null | undefined, terima: { baris: unknown; qty: unknown }[]) {
  const baris = (rincian ?? []).map((b, i) => {
    const datang = rapikanQty(terima.filter((t) => Number(t.baris) === i).reduce((n, t) => n + Number(t.qty), 0));
    return { ...b, baris: i, datang, sisa: Math.max(0, rapikanQty(Number(b.qty) - datang)) };
  });
  const lengkap = baris.length > 0 && baris.every((b) => b.sisa === 0);
  const sebagian = !lengkap && baris.some((b) => b.datang > 0);
  return { baris, lengkap, sebagian };
}

/** Harga rata-rata barang yang tersisa di gudang, dari semua yang pernah masuk dan keluar. */
export function hargaRata(mutasi: { jumlah: unknown; harga: unknown }[]): number {
  let qty = 0;
  let nilai = 0;
  for (const m of mutasi) {
    qty += Number(m.jumlah);
    nilai += Number(m.jumlah) * Number(m.harga);
  }
  return qty > 0.00001 && nilai > 0 ? nilai / qty : 0;
}

export const nilaiRetensi = (total: number, persen: unknown) => Math.round((total * (Number(persen) || 0)) / 100);

export const KELOMPOK_UMUR = [
  { kunci: "belum", label: "Belum jatuh tempo", batas: 0 },
  { kunci: "h30", label: "1–30 hari", batas: 30 },
  { kunci: "h60", label: "31–60 hari", batas: 60 },
  { kunci: "h90", label: "61–90 hari", batas: 90 },
  { kunci: "lebih", label: "Lebih dari 90 hari", batas: Infinity },
] as const;
export type KunciUmur = (typeof KELOMPOK_UMUR)[number]["kunci"];

export function umurHari(jatuhTempo: string, hariIni: string): number {
  return Math.round((Date.parse(`${hariIni}T00:00:00Z`) - Date.parse(`${jatuhTempo.slice(0, 10)}T00:00:00Z`)) / 86_400_000);
}
export function kelompokUmur(hariLewat: number): KunciUmur {
  return KELOMPOK_UMUR.find((k) => hariLewat <= k.batas)!.kunci;
}

export interface UmurKlien {
  klien: string;
  total: number;
  terlama: number;
  per: Record<KunciUmur, number>;
  invoice: { id: string; nomor: string; sisa: number; jatuhTempo: string; hari: number }[];
}

/** Piutang per klien menurut lama lewat tempo; yang paling lama lewat di atas. */
export function susunUmur(tagihan: { id: string; klien: string; nomor: string; sisa: number; jatuhTempo: string }[], hariIni: string): UmurKlien[] {
  const peta = new Map<string, UmurKlien>();
  for (const t of tagihan) {
    if (t.sisa <= 0) continue;
    const kunci = t.klien.trim().toLowerCase().replace(/^pt\.?\s+/, "").replace(/\s+/g, " ");
    let k = peta.get(kunci);
    if (!k) peta.set(kunci, (k = { klien: t.klien.trim(), total: 0, terlama: 0, per: { belum: 0, h30: 0, h60: 0, h90: 0, lebih: 0 }, invoice: [] }));
    const hari = umurHari(t.jatuhTempo, hariIni);
    k.total += t.sisa;
    k.per[kelompokUmur(hari)] += t.sisa;
    k.terlama = Math.max(k.terlama, hari);
    k.invoice.push({ id: t.id, nomor: t.nomor, sisa: t.sisa, jatuhTempo: t.jatuhTempo.slice(0, 10), hari });
  }
  for (const k of peta.values()) k.invoice.sort((a, b) => b.hari - a.hari);
  return [...peta.values()].sort((a, b) => b.terlama - a.terlama || b.total - a.total);
}

/** "Chrome di Windows", dari pengenal peramban. */
export function namaPerangkat(ua: string | null | undefined): string {
  const s = ua ?? "";
  const peramban = /Edg\//.test(s) ? "Edge" : /OPR\/|Opera/.test(s) ? "Opera" : /SamsungBrowser/.test(s) ? "Samsung Internet" : /Firefox\//.test(s) ? "Firefox" : /Chrome\/|CriOS/.test(s) ? "Chrome" : /Safari\//.test(s) ? "Safari" : "Peramban";
  const alat = /iPhone/.test(s) ? "iPhone" : /iPad/.test(s) ? "iPad" : /Android/.test(s) ? "Android" : /Windows/.test(s) ? "Windows" : /Mac OS X|Macintosh/.test(s) ? "Mac" : /CrOS/.test(s) ? "Chromebook" : /Linux/.test(s) ? "Linux" : "";
  return alat ? `${peramban} di ${alat}` : peramban;
}
