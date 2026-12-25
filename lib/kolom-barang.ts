import { OPSI_KATEGORI } from "@/lib/barang";
import type { KolomBaris } from "@/lib/baris-form";

const nama: KolomBaris = { nama: "nama", label: "Nama barang atau jasa", wajib: true };
const qty: KolomBaris = { nama: "qty", label: "Jumlah", tipe: "desimal", wajib: true, bawaan: "1" };
const satuan: KolomBaris = { nama: "satuan", label: "Satuan", wajib: true, bawaan: "unit" };

export const KOLOM_PENAWARAN: KolomBaris[] = [
  nama,
  { nama: "kategori", label: "Jenis biaya", tipe: "pilih", wajib: true, bawaan: "material", opsi: OPSI_KATEGORI },
  qty,
  satuan,
  { nama: "harga", label: "Harga ke klien (Rp)", tipe: "rupiah", wajib: true },
  { nama: "modal", label: "Biaya kita (Rp)", tipe: "rupiah", wajib: true },
];
export const KOLOM_PESANAN: KolomBaris[] = [nama, qty, satuan, { nama: "harga", label: "Harga satuan (Rp)", tipe: "rupiah", wajib: true }];
export const KOLOM_UBAH: KolomBaris[] = [
  { ...nama, label: "Pekerjaan" },
  { nama: "jenis", label: "Tambah/kurang", tipe: "pilih", wajib: true, bawaan: "tambah", opsi: [{ nilai: "tambah", label: "Tambah" }, { nilai: "kurang", label: "Kurang" }] },
  qty,
  satuan,
  { nama: "harga", label: "Harga satuan (Rp)", tipe: "rupiah", wajib: true },
];
