/** Bentuk bersama form "kelola data" panel (server menyusun isian, klien menampilkannya). */

export type JenisKelola =
  | "insiden" | "izin_kerja" | "padam" | "toolbox" | "inspeksi"
  | "temuan" | "itp" | "bast" | "notulen" | "risiko"
  | "prospek" | "penawaran" | "tender"
  | "kontrak" | "kontrak_item" | "tagihan" | "mutasi_bank" | "hutang" | "opname" | "po" | "jaminan" | "nomor_surat" | "dana"
  | "alat" | "sewa" | "surat_jalan" | "permintaan" | "vendor_penawaran" | "kendaraan"
  | "pengajuan" | "kasbon" | "karyawan" | "pelatihan" | "kinerja" | "pengumuman" | "lowongan" | "pelamar"
  | "proyek" | "site" | "timesheet" | "survei"
  | "tiket" | "perawatan" | "aset" | "plts" | "template_uji"
  | "stok" | "kontrak_ubah" | "surat_karyawan"
  | "jurnal_manual" | "aset_tetap" | "pajak_potong";

export interface IsianKelola {
  /** Nama kolom di database. */
  nama: string;
  label: string;
  tipe?: "teks" | "panjang" | "angka" | "desimal" | "rupiah" | "tanggal" | "waktu" | "pilih" | "email" | "hp" | "centang" | "banyak" | "baris" | "sembunyi";
  opsi?: { nilai: string; label: string }[];
  /** Pilihan diambil dari data panel sesuai peran. */
  sumber?: "site" | "proyek" | "karyawan";
  /** Sub-isian untuk tipe "baris". */
  kolom?: IsianKelola[];
  tambah?: string;
  wajib?: boolean;
  /** "kini", "hari-ini", dan "saya" diisi server. */
  bawaan?: string;
  petunjuk?: string;
  lebar?: "penuh";
  maks?: number;
  min?: number;
  maksAngka?: number;
  /** Pilihan disimpan sebagai angka. */
  bilangan?: boolean;
  /** Kosong disimpan sebagai 0, bukan kosong. */
  kosongNol?: boolean;
  hanyaBuat?: boolean;
}

export interface DataKelola {
  sebutan: string;
  judul: string | null;
  isian: IsianKelola[];
  nilai: Record<string, unknown>;
  kunciUbah: string | null;
  kunciHapus: string | null;
  bisaHapus: boolean;
  /** Tulisan tombol untuk mengembalikan status satu tahap; null bila tidak ada atau tidak berhak. */
  mundur: string | null;
}
