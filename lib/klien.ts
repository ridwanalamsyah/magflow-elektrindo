/** Klien yang pernah ditagih atau dikerjakan, dipakai untuk mengisi form otomatis. */
export interface ItemPesanan {
  judul: string;
  uraian: string;
  qty: number;
  satuan: string;
  harga: number;
}
export interface PesananLama {
  id: string;
  label: string;
  judul: string;
  pekerjaan: string;
  lokasi: string;
  item: ItemPesanan[];
}
export interface BelumBayar {
  id: string;
  nomor: string;
  nominal: number;
  jatuhTempo: string;
  lewat: boolean;
}
export interface KlienTersimpan {
  nama: string;
  /** Kosong bila klien baru dikenal dari proyek atau penawaran, belum pernah ditagih. */
  kode: string;
  alamat: string;
  npwp: string;
  kontakNama: string;
  kontakHp: string;
  ppn: number | null;
  dppA: number | null;
  dppB: number | null;
  hari: number | null;
  projectId: string;
  pesanan: PesananLama[];
  belumBayar: BelumBayar[];
}

/** "PT. Siemens Energy Indonesia" dan "pt siemens energy indonesia" dianggap klien yang sama. */
export const kunciKlien = (nama: string) =>
  nama
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(pt|cv|tbk|persero|ud|pd)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Kode untuk nomor invoice dari nama klien: "PT. Siemens Energy Indonesia" → "SEI". */
export function saranKode(nama: string): string {
  const kata = kunciKlien(nama).split(" ").filter(Boolean);
  if (!kata.length) return "";
  const kode = kata.length === 1 ? kata[0].slice(0, 3) : kata.map((k) => k[0]).join("").slice(0, 5);
  return kode.length < 2 ? "" : kode.toUpperCase();
}
