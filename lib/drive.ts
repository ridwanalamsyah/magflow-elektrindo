/** Aturan arsip Google Drive: kelompok yang disalin, nama folder, dan nama berkas. Tanpa akses jaringan. */

export const KELOMPOK_DRIVE = {
  keuangan: { label: "Keuangan", ket: "Invoice lengkap, purchase order, dan dokumen klien" },
  penjualan: { label: "Penjualan", ket: "Penawaran yang sudah dikirim" },
  proyek: { label: "Proyek", ket: "BAST dan pekerjaan tambah kurang, per proyek" },
  foto: { label: "Foto lapangan", ket: "Foto dari laporan harian, per proyek dan bulan" },
  gudang: { label: "Gudang", ket: "Surat jalan" },
  k3: { label: "K3", ket: "Laporan insiden yang sudah ditutup" },
  perusahaan: { label: "Dokumen perusahaan", ket: "Legalitas dan sertifikat perusahaan" },
  karyawan: { label: "Karyawan", ket: "Slip gaji, surat karyawan, dan sertifikat. Berisi data pribadi dan gaji" },
  database: { label: "Cadangan database", ket: "Salinan harian seluruh isi panel, termasuk gaji" },
} as const;
export type KelompokDrive = keyof typeof KELOMPOK_DRIVE;
export const SEMUA_KELOMPOK = Object.keys(KELOMPOK_DRIVE) as KelompokDrive[];
/** Yang berisi gaji dan data pribadi tidak ikut sebelum direktur mencentangnya. */
export const KELOMPOK_AWAL = SEMUA_KELOMPOK.filter((k) => k !== "karyawan" && k !== "database");

/** Nama folder atau berkas yang aman di Drive dan di Windows. */
export function namaAman(s: string, maks = 120): string {
  const b = s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-").replace(/\s+/g, " ").trim().replace(/^\.+|[.\s]+$/g, "");
  return (b || "Tanpa nama").slice(0, maks).trim();
}
export const jalurFolder = (...bagian: (string | null | undefined)[]) => bagian.filter((b): b is string => Boolean(b?.trim())).map((b) => namaAman(b, 80)).join("/");

/** Folder tujuan untuk ekspor Excel, menurut jenisnya. */
const FOLDER_EKSPOR: Record<string, string> = {
  karyawan: "Karyawan", absensi: "Karyawan/Absensi", payroll: "Karyawan/Payroll", bpjs: "Karyawan/BPJS", kasbon: "Karyawan/Kasbon",
  pelatihan: "Karyawan/Pelatihan", kinerja: "Karyawan/Kinerja", surat_karyawan: "Karyawan/Surat", rekrutmen: "Karyawan/Rekrutmen",
  proyek: "Proyek", jadwal: "Proyek/Jadwal", biaya_proyek: "Proyek/Biaya", laporan_harian: "Proyek/Laporan harian", mutu: "Proyek/Mutu",
  permintaan: "Gudang", kendaraan: "Gudang", gudang: "Gudang", surat: "Gudang/Surat jalan",
  tender: "Penjualan", penjualan: "Penjualan", layanan: "Layanan", smk3: "K3", k3: "K3", dokumen: "Dokumen perusahaan",
  buku: "Keuangan/Pembukuan", jurnal: "Keuangan/Pembukuan", pajak: "Keuangan/Pajak", pajak_tahunan: "Keuangan/Pajak",
};
const FOLDER_DOKUMEN: Record<string, string> = {
  penawaran: "Penjualan/Penawaran", po: "Keuangan/Purchase order", invoice: "Keuangan/Invoice", kontrak_ubah: "Proyek/Tambah kurang",
  bast: "Proyek/BAST", surat_jalan: "Gudang/Surat jalan", insiden: "K3/Insiden", proyek: "Proyek/Laporan kemajuan", plts: "Layanan/Produksi PLTS",
  surat_karyawan: "Karyawan/Surat",
};

export interface TujuanManual {
  folder: string;
  /** Sama dengan kunci arsip otomatis, supaya satu dokumen tidak menjadi dua berkas. */
  kunci: string | null;
}
const ID = "[0-9a-f-]{36}";
/** Alamat unduhan yang boleh disimpan ke Drive lewat tombol. Selain daftar ini ditolak. */
export function tujuanManual(href: string): TujuanManual | null {
  if (!/^\/api\/[\w/-]+(\?[\w=&%.-]*)?$/.test(href) || href.includes("//")) return null;
  const [jalur, q = ""] = href.split("?");
  const p = new URLSearchParams(q);
  let m: RegExpExecArray | null;
  if ((m = new RegExp(`^/api/dokumen/([a-z_]+)/(${ID})$`, "i").exec(jalur)) && Object.hasOwn(FOLDER_DOKUMEN, m[1])) {
    const otomatis = ["penawaran", "po", "kontrak_ubah", "bast", "surat_jalan", "insiden", "surat_karyawan"].includes(m[1]);
    return { folder: FOLDER_DOKUMEN[m[1]], kunci: otomatis ? `${m[1]}:${m[2].toLowerCase()}` : null };
  }
  if ((m = new RegExp(`^/api/kantor/tagihan/(${ID})/pdf$`, "i").exec(jalur))) return { folder: "Keuangan/Invoice", kunci: (p.get("dok") ?? "paket") === "paket" ? `invoice:${m[1].toLowerCase()}` : null };
  if ((m = /^\/api\/kantor\/ekspor\/([a-z0-9_]+)$/.exec(jalur))) return { folder: Object.hasOwn(FOLDER_EKSPOR, m[1]) ? FOLDER_EKSPOR[m[1]] : "Keuangan", kunci: null };
  if (jalur === "/api/kantor/payroll/slip") return { folder: "Karyawan/Slip gaji", kunci: p.get("employee") || !/^\d{4}-\d{2}$/.test(p.get("bulan") ?? "") ? null : `slip:${p.get("bulan")}` };
  if (/^\/api\/kantor\/pajak\/[a-z0-9_]+$/.test(jalur)) return { folder: "Keuangan/Pajak", kunci: null };
  return null;
}

/** Nama berkas dari kepala Content-Disposition, mendahulukan bentuk UTF-8. */
export function namaDariKepala(cd: string | null, cadangan: string): string {
  const utf = /filename\*=UTF-8''([^;]+)/i.exec(cd ?? "")?.[1];
  if (utf) {
    try {
      return namaAman(decodeURIComponent(utf), 160);
    } catch {
      // Lanjut ke bentuk biasa.
    }
  }
  return namaAman(/filename="([^"]+)"/i.exec(cd ?? "")?.[1] ?? cadangan, 160);
}
