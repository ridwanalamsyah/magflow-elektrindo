import { z } from "zod";
import { zTanggal } from "@/lib/tanggal-sah";
import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import { kunciKlien, saranKode } from "@/lib/klien";
import type { JenisKelola } from "@/lib/kelola";
import type { Peran } from "@/lib/peran";
import { SKEMA_LANJUTAN } from "@/lib/server/aksi-lanjutan";
import { SKEMA_ERP } from "@/lib/server/aksi-erp";
import { SKEMA_TAGIHAN, urutBerikutnya } from "@/lib/server/aksi-tagihan";
import { punya } from "@/lib/server/kantor";
import { bacaKelola, periksaKelola, tabelKelola } from "@/lib/server/kelola-data";
import { muatKlienTersimpan } from "@/lib/server/klien-tersimpan";
import { GalatApi, wajibPeran, type Konteks } from "@/lib/server/konteks";
import { SKEMA } from "@/lib/server/mutasi";
import { hitungTermin, nomorInvoice, totalKontrak } from "@/lib/tagihan";

/**
 * Tindakan yang boleh disiapkan Asisten AI.
 *
 * Asisten tidak pernah menyimpan sendiri: ia mengusulkan, server memeriksa isian dan menyusun rinciannya dari data
 * yang benar-benar akan disimpan, lalu orangnya menekan Jalankan. Penyimpanannya lewat rute mutasi biasa, dengan hak
 * orang itu. Akun, peran, kata sandi, gaji, dan investor sengaja tidak ada di daftar ini.
 */

type Baris = Record<string, unknown>;
export interface Usulan {
  aksi: string;
  payload: Baris;
  judul: string;
  rincian: { label: string; nilai: string }[];
  /** Menyangkut uang keluar, penghapusan, atau keputusan yang sulit ditarik. */
  peka: boolean;
  halaman: string;
  /** Masih ada langkah berikutnya setelah tindakan ini. Bila tidak, asisten tidak perlu dipanggil lagi. */
  lanjut?: boolean;
}

interface Tindakan {
  judul: string;
  peran: Peran[];
  halaman: string | ((d: Baris) => string);
  /** Tabel yang ditunjuk isian `id`, untuk menampilkan nama datanya. */
  tabel?: string | ((d: Baris) => string);
  peka?: boolean;
  catatan?: string;
}

const P: Peran[] = ["pm", "direktur"];
const U: Peran[] = ["finance", "direktur"];
const J: Peran[] = ["pm", "finance", "direktur"];
const S: Peran[] = ["hr", "direktur"];
const K: Peran[] = ["hse", "pm", "direktur"];
const proyek = (tab: string) => (d: Baris) => `/kantor/proyek/${d.projectId}?tab=${tab}`;

const TINDAKAN: Record<string, Tindakan> = {
  // Keputusan
  pengajuan_putuskan: { judul: "Putuskan pengajuan", peran: ["hr", "pm", "hse", "finance", "direktur"], halaman: "/kantor", tabel: (d) => String(d.objek), peka: true, catatan: "requests=cuti/izin/dinas/lembur, attendance=absen luar area, reimbursements, devices=pindah HP" },
  laporan_periksa: { judul: "Periksa laporan harian", peran: ["pm", "site_lead", "direktur"], halaman: "/kantor", tabel: "daily_reports" },
  po_putuskan: { judul: "Putuskan PO", peran: U, halaman: "/kantor/keuangan?tab=po", tabel: "purchase_orders", peka: true },
  subkon_setujui: { judul: "Setujui opname subkon", peran: P, halaman: "/kantor/keuangan?tab=hutang", tabel: "subcon_opnames", peka: true },
  kasbon_putuskan: { judul: "Putuskan kasbon", peran: ["hr", "finance", "direktur"], halaman: "/kantor/payroll?tab=kasbon", tabel: "kasbon", peka: true },
  dana_putuskan: { judul: "Putuskan dana operasional", peran: J, halaman: "/kantor/dana", tabel: "dana_operasional", peka: true },
  permintaan_putuskan: { judul: "Putuskan permintaan barang", peran: P, halaman: "/kantor/gudang?tab=permintaan", tabel: "material_requests", peka: true },
  // Proyek
  proyek_buat: { judul: "Buat proyek", peran: ["direktur"], halaman: "/kantor/proyek", catatan: "nilaiKontrak rupiah penuh, 0 bila belum diketahui" },
  proyek_ubah: { judul: "Ubah proyek", peran: P, halaman: (d) => `/kantor/proyek/${d.id}`, tabel: "projects", catatan: "kirim semua isian, termasuk yang tidak berubah" },
  proyek_status: { judul: "Ubah status proyek", peran: P, halaman: (d) => `/kantor/proyek/${d.id}`, tabel: "projects" },
  site_buat: { judul: "Tambah site", peran: P, halaman: proyek("tim"), catatan: "minta koordinat dari pengguna, jangan dikira-kira" },
  penugasan_tambah: { judul: "Tugaskan karyawan ke site", peran: ["hr", "pm", "direktur"], halaman: "/kantor/tim" },
  jadwal_simpan: { judul: "Simpan pekerjaan jadwal", peran: P, halaman: proyek("jadwal"), tabel: "project_tasks", catatan: "tanpa id = pekerjaan baru; bobot persen" },
  jadwal_progres: { judul: "Ubah progres pekerjaan", peran: P, halaman: "/kantor/proyek", tabel: "project_tasks" },
  rab_simpan: { judul: "Simpan butir RAB", peran: J, halaman: proyek("biaya"), tabel: "project_budget" },
  notulen_buat: { judul: "Buat notulen", peran: K, halaman: proyek("rapat") },
  risiko_buat: { judul: "Catat risiko", peran: K, halaman: proyek("rapat"), catatan: "kemungkinan dan dampak 1-5" },
  risiko_status: { judul: "Ubah status risiko", peran: K, halaman: "/kantor/proyek", tabel: "project_risks" },
  itp_buat: { judul: "Tambah butir ITP", peran: P, halaman: proyek("mutu"), catatan: "titik H=Hold, W=Witness" },
  bast_ajukan: { judul: "Ajukan BAST ke klien", peran: P, halaman: proyek("keuangan"), peka: true },
  ncr_tutup: { judul: "Tutup temuan mutu", peran: K, halaman: "/kantor/proyek", tabel: "quality_findings" },
  // Penjualan
  prospek_buat: { judul: "Catat prospek", peran: J, halaman: "/kantor/penjualan" },
  prospek_status: { judul: "Ubah status prospek", peran: P, halaman: "/kantor/penjualan", tabel: "prospects" },
  penawaran_buat: { judul: "Buat penawaran", peran: J, halaman: "/kantor/penjualan?tab=penawaran", catatan: "isi rincian per barang (harga = ke klien, modal = biaya kita) ATAU subtotal sebelum PPN dan hpp; tanyakan modal atau hpp bila belum disebut" },
  penawaran_status: { judul: "Ubah status penawaran", peran: J, halaman: "/kantor/penjualan?tab=penawaran", tabel: "quotations", peka: true },
  penawaran_tindak: { judul: "Catat tindak lanjut penawaran", peran: J, halaman: "/kantor/penjualan?tab=penawaran", tabel: "quotations", catatan: "berikut = tanggal menghubungi lagi" },
  tender_buat: { judul: "Catat tender", peran: J, halaman: "/kantor/penjualan?tab=tender" },
  tender_status: { judul: "Ubah status tender", peran: J, halaman: "/kantor/penjualan?tab=tender", tabel: "tenders" },
  // Keuangan
  invoice_status: { judul: "Ubah status invoice", peran: U, halaman: "/kantor/keuangan", tabel: "invoices", peka: true, catatan: "terkirim = klien dapat melihatnya di portal" },
  tagihan_batal: { judul: "Batalkan invoice", peran: U, halaman: "/kantor/keuangan", tabel: "invoices", peka: true },
  termin_hapus: { judul: "Hapus invoice permanen", peran: U, halaman: "/kantor/keuangan", tabel: "invoices", peka: true, catatan: "yang lunas harus dikembalikan statusnya dulu" },
  tagihan_mundur: { judul: "Kembalikan status invoice", peran: U, halaman: "/kantor/keuangan", tabel: "invoices", peka: true },
  tagihan_aktifkan: { judul: "Aktifkan lagi invoice", peran: U, halaman: "/kantor/keuangan", tabel: "invoices", peka: true },
  termin_buat: { judul: "Buat invoice termin dari kontrak PO", peran: U, halaman: (d) => `/kantor/keuangan/kontrak/${d.kontrakId}`, catatan: "isi persen ATAU nilai; urut = nomor urut invoice berikutnya" },
  hutang_buat: { judul: "Catat hutang vendor", peran: U, halaman: "/kantor/keuangan?tab=hutang" },
  hutang_status: { judul: "Ubah status hutang vendor", peran: U, halaman: "/kantor/keuangan?tab=hutang", tabel: "vendor_bills", peka: true },
  po_buat: { judul: "Buat PO ke vendor", peran: J, halaman: "/kantor/keuangan?tab=po", catatan: "utamakan rincian per barang; tanpa rincian isi uraian dan nominal; tanpa projectId = untuk stok gudang" },
  po_terima: { judul: "Catat barang PO datang", peran: ["pm", "finance", "hse", "direktur"], halaman: "/kantor/keuangan?tab=po", catatan: "baca rincian PO dulu; baris dihitung dari 0" },
  ubah_buat: { judul: "Buat pekerjaan tambah kurang", peran: U, halaman: (d) => `/kantor/keuangan/kontrak/${d.kontrakId}` },
  ubah_ajukan: { judul: "Ajukan tambah kurang ke klien", peran: U, halaman: "/kantor/keuangan?tab=tagihan", tabel: "kontrak_ubah", peka: true },
  dana_buat: { judul: "Ajukan dana operasional", peran: ["pm", "site_lead", "finance", "direktur"], halaman: "/kantor/dana" },
  dana_cairkan: { judul: "Cairkan dana operasional", peran: U, halaman: "/kantor/dana", tabel: "dana_operasional", peka: true },
  kasbon_buat: { judul: "Catat kasbon", peran: ["hr", "finance", "direktur"], halaman: "/kantor/payroll?tab=kasbon", catatan: "tenor dalam bulan" },
  jaminan_buat: { judul: "Catat jaminan atau asuransi", peran: U, halaman: "/kantor/keuangan?tab=jaminan" },
  surat_nomor: { judul: "Ambil nomor surat", peran: ["hr", "finance", "pm", "hse", "direktur"], halaman: "/kantor/dokumen?tab=surat" },
  // SDM
  surat_karyawan_buat: { judul: "Buat surat karyawan", peran: S, halaman: "/kantor/tim?tab=surat", peka: true, catatan: "tugas butuh tempat dan mulai; peringatan butuh tingkat 1-3 dan isi" },
  pelatihan_buat: { judul: "Jadwalkan pelatihan", peran: ["hr", "hse", "direktur"], halaman: "/kantor/tim?tab=pelatihan" },
  pelatihan_status: { judul: "Ubah status pelatihan", peran: ["hr", "hse", "direktur"], halaman: "/kantor/tim?tab=pelatihan", tabel: "trainings" },
  pengumuman_buat: { judul: "Kirim pengumuman ke karyawan", peran: ["hr", "hse", "pm", "direktur"], halaman: "/kantor/tim?tab=pengumuman", peka: true },
  lowongan_buat: { judul: "Buka lowongan", peran: S, halaman: "/kantor/rekrutmen", catatan: "tampil di situs publik", peka: true },
  lowongan_aktif: { judul: "Buka atau tutup lowongan", peran: S, halaman: "/kantor/rekrutmen", tabel: "job_openings" },
  pelamar_status: { judul: "Ubah status pelamar", peran: S, halaman: "/kantor/rekrutmen", tabel: "daily_worker_applications" },
  // Gudang dan kendaraan
  alat_buat: { judul: "Tambah alat", peran: ["hse", "pm", "finance", "direktur"], halaman: "/kantor/gudang" },
  alat_kalibrasi: { judul: "Perbarui kalibrasi alat", peran: ["hse", "pm", "finance", "direktur"], halaman: "/kantor/gudang", tabel: "equipment_assets" },
  sewa_alat: { judul: "Catat sewa alat", peran: J, halaman: "/kantor/gudang?tab=sewa" },
  sewa_kembali: { judul: "Tandai alat sewa kembali", peran: J, halaman: "/kantor/gudang?tab=sewa", tabel: "equipment_rentals" },
  mutasi_surat_jalan: { judul: "Buat surat jalan", peran: K, halaman: "/kantor/gudang?tab=surat" },
  stok_catat: { judul: "Catat stok gudang", peran: ["pm", "finance", "hse", "direktur"], halaman: "/kantor/gudang?tab=stok", catatan: "opname = jumlah hasil hitung fisik; keluar dan kembali menyebut projectId" },
  permintaan_buat: { judul: "Ajukan permintaan barang", peran: ["hse", "pm", "direktur"], halaman: "/kantor/gudang?tab=permintaan", catatan: "barangTeks: satu barang per baris, contoh '10 m kabel NYY 4x16'" },
  kendaraan_pakai: { judul: "Catat pemakaian kendaraan", peran: ["hse", "pm", "finance", "direktur"], halaman: "/kantor/gudang?tab=kendaraan" },
  // Layanan dan K3
  tiket_tangani: { judul: "Ubah status tiket klien", peran: P, halaman: "/kantor/layanan", tabel: "service_tickets" },
  perawatan_buat: { judul: "Jadwalkan perawatan berkala", peran: P, halaman: "/kantor/layanan?tab=perawatan" },
  insiden_status: { judul: "Ubah status insiden", peran: ["hse", "direktur"], halaman: "/kantor/k3", tabel: "incidents", peka: true },
  sos_status: { judul: "Ubah status SOS", peran: K, halaman: "/kantor/k3", tabel: "sos_events", peka: true },
  izin_kerja_cabut: { judul: "Cabut izin kerja", peran: ["hse", "direktur"], halaman: "/kantor/k3?tab=izin", tabel: "work_permits", peka: true },
};

/** Data yang bisa dibuat, diubah, atau dihapus lewat mekanisme "kelola". */
const KELOLA: Partial<Record<JenisKelola, string>> = {
  insiden: "/kantor/k3", izin_kerja: "/kantor/k3?tab=izin", padam: "/kantor/k3?tab=izin", toolbox: "/kantor/k3?tab=harian", inspeksi: "/kantor/k3?tab=harian",
  temuan: "/kantor/proyek", itp: "/kantor/proyek", bast: "/kantor/proyek", notulen: "/kantor/proyek", risiko: "/kantor/proyek",
  prospek: "/kantor/penjualan", penawaran: "/kantor/penjualan?tab=penawaran", tender: "/kantor/penjualan?tab=tender",
  tagihan: "/kantor/keuangan", hutang: "/kantor/keuangan?tab=hutang", opname: "/kantor/keuangan?tab=hutang", po: "/kantor/keuangan?tab=po", jaminan: "/kantor/keuangan?tab=jaminan",
  dana: "/kantor/dana", alat: "/kantor/gudang", sewa: "/kantor/gudang?tab=sewa", surat_jalan: "/kantor/gudang?tab=surat", permintaan: "/kantor/gudang?tab=permintaan", stok: "/kantor/gudang?tab=stok", kontrak_ubah: "/kantor/keuangan?tab=tagihan", surat_karyawan: "/kantor/tim?tab=surat", kendaraan: "/kantor/gudang?tab=kendaraan",
  kasbon: "/kantor/payroll?tab=kasbon", pelatihan: "/kantor/tim?tab=pelatihan", pengumuman: "/kantor/tim?tab=pengumuman", lowongan: "/kantor/rekrutmen",
  proyek: "/kantor/proyek", tiket: "/kantor/layanan", perawatan: "/kantor/layanan?tab=perawatan", aset: "/kantor/layanan?tab=aset",
};

/** Invoice tanpa PO: alamat, NPWP, pajak, dan nomor urut dilengkapi server dari catatan klien. */
const SKEMA_INVOICE = z.object({
  klienNama: z.string().trim().min(1).max(160),
  judul: z.string().trim().min(1).max(200),
  item: SKEMA_TAGIHAN.tagihan_langsung.shape.item,
  klienAlamat: z.string().trim().max(500).optional(),
  klienKode: z.string().trim().toUpperCase().max(10).optional(),
  klienNpwp: z.string().trim().max(30).optional(),
  kontakNama: z.string().trim().max(120).optional(),
  kontakHp: z.string().trim().max(40).optional(),
  pekerjaan: z.string().trim().max(400).optional(),
  lokasi: z.string().trim().max(200).optional(),
  referensi: z.string().trim().max(80).optional(),
  tanggal: zTanggal.optional(),
  terminHari: z.number().int().min(0).max(365).optional(),
  ppnPersen: z.number().min(0).max(100).optional(),
});

const skemaDari = (aksi: string): z.ZodType | undefined =>
  ({ ...SKEMA, ...SKEMA_LANJUTAN, ...SKEMA_TAGIHAN, ...SKEMA_ERP } as Record<string, z.ZodType>)[aksi];

type Js = { type?: string; enum?: unknown[]; properties?: Record<string, Js>; required?: string[]; items?: Js; anyOf?: Js[]; pattern?: string; format?: string };
/** Tanda tangan ringkas satu tindakan: `nama, klien, mulai?:tanggal`. */
function ringkasSkema(j: Js): string {
  const tipe = (v: Js): string => {
    if (v.anyOf) return tipe(v.anyOf.find((x) => x.type !== "null") ?? {});
    if (v.enum) return v.enum.filter((x) => x !== "").join("|");
    if (v.type === "array") return `[${v.items?.properties ? `{${ringkasSkema(v.items)}}` : tipe(v.items ?? {})}]`;
    if (v.type === "integer" || v.type === "number") return "angka";
    if (v.type === "boolean") return "true|false";
    if (v.pattern?.includes("T\\d{2}")) return "YYYY-MM-DDTHH:mm";
    if (v.pattern?.includes("-01$")) return "YYYY-MM-01";
    if (v.pattern?.startsWith("^\\d{4}-\\d{2}-\\d{2}")) return "YYYY-MM-DD";
    if (v.format === "guid" || v.format === "uuid") return "id";
    return "";
  };
  return Object.entries(j.properties ?? {})
    .map(([n, v]) => `${n}${j.required?.includes(n) ? "" : "?"}${tipe(v) ? `:${tipe(v)}` : ""}`)
    .join(", ");
}

const tandaTangan = new Map<string, string>();
function isianTindakan(aksi: string): string {
  let t = tandaTangan.get(aksi);
  if (t === undefined) {
    const s = aksi === "invoice_buat" ? SKEMA_INVOICE : skemaDari(aksi);
    t = s ? ringkasSkema(z.toJSONSchema(s, { io: "input", unrepresentable: "any" }) as Js) : "";
    tandaTangan.set(aksi, t);
  }
  return t;
}

/** Daftar tindakan untuk instruksi asisten, hanya yang sesuai peran pengguna. */
export function daftarTindakan(ctx: Konteks): string {
  const baris = Object.entries(TINDAKAN)
    .filter(([, t]) => punya(ctx, t.peran))
    .map(([a, t]) => `- ${a}: ${t.judul} {${isianTindakan(a)}}${t.catatan ? ` (${t.catatan})` : ""}`);
  if (punya(ctx, U)) baris.push(`- invoice_buat: Buat draf invoice langsung tanpa PO {${isianTindakan("invoice_buat")}} (untuk klien yang pernah ditagih, alamat dan pajak terisi sendiri; harga sebelum PPN)`);
  baris.push(`- kelola_buat {jenis, nilai}, kelola_ubah {jenis, id, nilai}, kelola_hapus {jenis, id}, kelola_mundur {jenis, id} (membatalkan keputusan terakhir: status mundur satu tahap): jenis = ${Object.keys(KELOLA).join(", ")}. Panggil lihat_isian dulu untuk tahu isiannya. Untuk mengubah, kirim hanya isian yang berubah.`);
  return baris.join("\n");
}

export async function lihatIsian(ctx: Konteks, jenis: string, id?: string | null) {
  if (!Object.hasOwn(KELOLA, jenis)) throw new GalatApi(422, `Jenis tidak dikenal. Yang ada: ${Object.keys(KELOLA).join(", ")}.`, "data_tidak_valid");
  const d = await bacaKelola(ctx, jenis, id || null);
  return {
    judul: d.judul,
    terkunci: d.kunciUbah,
    tidak_bisa_dihapus: d.kunciHapus,
    isian: d.isian.map((i) => ({ nama: i.nama, label: i.label, tipe: i.tipe ?? "teks", wajib: Boolean(i.wajib), petunjuk: i.petunjuk, opsi: i.opsi?.slice(0, 60), kolom: i.kolom?.map((k) => k.nama), nilai: d.nilai[i.nama] })),
  };
}

/* ------------------------------------------------------------- Rincian yang ditampilkan */

const LABEL: Record<string, string> = {
  id: "Data", projectId: "Proyek", siteId: "Site", employeeId: "Karyawan", assetId: "Alat", vehicleId: "Kendaraan", kontrakId: "Kontrak", prospectId: "Prospek",
  noHp: "Nomor HP", nilaiKontrak: "Nilai kontrak", estimasiNilai: "Perkiraan nilai", nilaiHps: "Nilai HPS", hpp: "Perkiraan HPP", subtotal: "Nilai sebelum PPN", jatuhTempo: "Jatuh tempo",
  terminHari: "Tempo (hari)", terminPersen: "Termin (%)", persen: "Persen", ppnPersen: "PPN (%)", klienNama: "Klien", klienKode: "Kode klien", klienAlamat: "Alamat", klienNpwp: "NPWP", kontakNama: "Kontak", kontakHp: "HP kontak",
  barangTeks: "Barang", tarifHarian: "Tarif per hari", hari: "Lama (hari)", tenor: "Cicilan (bulan)", kalibrasiSampai: "Kalibrasi sampai", kodeAset: "Kode alat", syaratAk3: "Wajib AK3", jenisKontrak: "Jenis kontrak",
  intervalBulan: "Setiap (bulan)", siap: "Siap", lat: "Lintang", lng: "Bujur", radius: "Radius (m)", jamMasuk: "Jam masuk", jamPulang: "Jam pulang", teknisiNama: "Teknisi", setuju: "Keputusan", aktif: "Dibuka", item: "Rincian", objek: "Jenis",
  poId: "PO", stokId: "Barang", keGudang: "Masuk ke stok gudang", barang: "Barang", berikut: "Hubungi lagi", retensi: "Tagih retensi", retensiPersen: "Retensi (%)", retensiSampai: "Retensi ditagih mulai", hariTambah: "Tambahan waktu (hari)", dibutuhkan: "Dibutuhkan", ujiUlang: "Uji ulang", tingkat: "Tingkat SP", isi: "Isi",
};
const NILAI: Record<string, string> = {
  requests: "Pengajuan karyawan", attendance: "Absen luar area", reimbursements: "Reimburse", devices: "Pindah HP", pm: "PM", H: "Hold", W: "Witness", menunggu_direktur: "Menunggu direktur",
};
const RUPIAH = /^(nilai|nominal|nilaiKontrak|estimasiNilai|nilaiHps|subtotal|hpp|tarifHarian|premi|biaya|harga|modal|hargaSatuan)$/;
const TAUTAN: Record<string, string> = { projectId: "projects", siteId: "sites", employeeId: "employees", assetId: "equipment_assets", vehicleId: "vehicles", kontrakId: "kontrak_klien", prospectId: "prospects", poId: "purchase_orders", stokId: "stok_barang" };
/** Kolom yang menyusun nama sebuah data. */
const NAMA: Record<string, string> = {
  projects: "kode, nama", sites: "nama", employees: "nama", equipment_assets: "kode_aset, nama", vehicles: "nopol, nama", kontrak_klien: "klien_nama, judul", prospects: "nama, perusahaan",
  invoices: "nomor, keterangan, nominal", quotations: "nomor, klien, total", tenders: "nama, pemberi", vendor_bills: "nomor, vendor, nominal", purchase_orders: "nomor, vendor, nominal", subcon_opnames: "subkon, pekerjaan, nominal_termin",
  kasbon: "employees!kasbon_employee_id_fkey(nama), nominal, alasan", dana_operasional: "keperluan, nominal", material_requests: "nomor, catatan", requests: "employees!requests_employee_id_fkey(nama), jenis, mulai, selesai, alasan", reimbursements: "employees!reimbursements_employee_id_fkey(nama), kategori, nominal, keterangan",
  attendance: "employees!attendance_employee_id_fkey(nama), jenis, waktu_server, alasan_luar_area", devices: "employees(nama), nama_perangkat, alasan_pindah", daily_reports: "employees!daily_reports_employee_id_fkey(nama), tanggal, uraian",
  project_tasks: "nama", project_budget: "uraian, nilai", project_risks: "risiko", quality_findings: "nomor, judul", trainings: "judul", job_openings: "judul, lokasi", daily_worker_applications: "nama", equipment_rentals: "penyewa, mulai",
  service_tickets: "judul, klien", incidents: "jenis, kronologi", sos_events: "jenis, waktu", work_permits: "nomor, jenis", stok_barang: "nama, satuan", kontrak_ubah: "nomor, judul, nilai", surat_karyawan: "nomor, perihal",
};

async function namaData(ctx: Konteks, tabel: string, id: unknown): Promise<string> {
  // Dibaca dengan hak pengguna: data yang tidak boleh ia lihat dianggap tidak ada.
  const { data } = await ctx.sb.from(tabel).select(NAMA[tabel] ?? "id").eq("id", String(id)).maybeSingle();
  if (!data) throw new GalatApi(422, "Data yang ditunjuk tidak ditemukan. Cari lagi id-nya dengan cari_data.", "tidak_ada");
  return Object.entries(data as unknown as Baris)
    .map(([k, v]) => {
      if (v && typeof v === "object") return String(((Array.isArray(v) ? v[0] : v) as { nama?: string } | undefined)?.nama ?? "");
      if (v == null || v === "") return "";
      if (/^(nominal|total|nilai|nominal_termin)$/.test(k)) return formatRupiah(Number(v));
      if (/^\d{4}-\d{2}-\d{2}/.test(String(v))) return formatTanggalPendek(String(v));
      return String(v).replaceAll("_", " ").slice(0, 160);
    })
    .filter(Boolean)
    .join(" · ");
}

function tampil(k: string, v: unknown): string {
  if (k === "setuju") return v ? "Disetujui" : "Ditolak";
  if (typeof v === "boolean") return v ? "Ya" : "Tidak";
  if (typeof v === "number") return RUPIAH.test(k) ? formatRupiah(v) : v.toLocaleString("id-ID", { maximumFractionDigits: 6 });
  if (Array.isArray(v))
    return v
      .map((x) => {
        if (!x || typeof x !== "object") return String(x);
        const o = x as Baris;
        const harga = o.hargaSatuan ?? o.harga;
        return harga != null
          ? `${o.judul ?? o.nama ?? o.uraian} · ${Number(o.qty).toLocaleString("id-ID")} ${o.satuan ?? "unit"} × ${formatRupiah(Number(harga))}`
          : Object.values(o).map((y) => (typeof y === "boolean" ? (y ? "Ya" : "Tidak") : String(y ?? ""))).filter(Boolean).join(" · ");
      })
      .join("\n");
  const s = String(v);
  if (NILAI[s]) return NILAI[s];
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return formatTanggalPendek(s);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) return `${formatTanggalPendek(s.slice(0, 10))}, ${s.slice(11)}`;
  return /^[a-z]+(_[a-z]+)*$/.test(s) && ["status", "keputusan", "kategori", "jenis"].includes(k) ? s.replaceAll("_", " ").replace(/^\w/, (c) => c.toUpperCase()) : s;
}

const namaLabel = (k: string) => LABEL[k] ?? k.replace(/([A-Z])/g, " $1").replaceAll("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
const kosong = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);

async function usulInvoice(ctx: Konteks, mentah: Baris): Promise<Usulan> {
  wajibPeran(ctx, U);
  const p = SKEMA_INVOICE.safeParse(mentah);
  if (!p.success) throw new GalatApi(422, p.error.issues[0].message, "data_tidak_valid");
  const d = p.data;
  const lama = (await muatKlienTersimpan(ctx)).find((k) => kunciKlien(k.nama) === kunciKlien(d.klienNama));
  const alamat = d.klienAlamat || lama?.alamat;
  if (!alamat) throw new GalatApi(422, "Klien ini belum pernah ditagih. Tanyakan alamat penagihannya kepada pengguna.", "isian_tidak_lengkap");
  const payload = {
    projectId: lama?.projectId || null,
    klienNama: lama?.nama ?? d.klienNama,
    klienKode: d.klienKode || lama?.kode || saranKode(d.klienNama),
    klienAlamat: alamat,
    klienNpwp: d.klienNpwp || lama?.npwp || undefined,
    kontakNama: d.kontakNama || lama?.kontakNama || undefined,
    kontakHp: d.kontakHp || lama?.kontakHp || undefined,
    urut: await urutBerikutnya(ctx),
    tanggal: d.tanggal ?? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()),
    terminHari: d.terminHari ?? lama?.hari ?? 30,
    judul: d.judul,
    pekerjaan: d.pekerjaan || undefined,
    lokasi: d.lokasi || undefined,
    referensi: d.referensi || undefined,
    ppnPersen: d.ppnPersen ?? lama?.ppn ?? 12,
    dppPembilang: lama?.dppA ?? 11,
    dppPenyebut: lama?.dppB ?? 12,
    item: d.item,
  };
  const periksa = SKEMA_TAGIHAN.tagihan_langsung.safeParse(payload);
  if (!periksa.success) throw new GalatApi(422, periksa.error.issues[0].message, "data_tidak_valid");
  const h = hitungTermin(totalKontrak(payload.item.map((i) => ({ qty: i.qty, hargaSatuan: i.hargaSatuan }))), payload, { persen: 100 });
  const rincian = [
    { label: "Nomor", nilai: nomorInvoice(payload.urut, payload.klienKode, 1, payload.tanggal) },
    ...(["klienNama", "klienAlamat", "klienNpwp", "judul", "item", "tanggal", "terminHari"] as const).filter((k) => !kosong(payload[k])).map((k) => ({ label: namaLabel(k), nilai: tampil(k, payload[k]) })),
    { label: "PPN", nilai: formatRupiah(h.ppn) },
    { label: "Total tagihan", nilai: formatRupiah(h.total) },
    { label: "Status", nilai: "Draf, belum terlihat klien" },
  ];
  return { aksi: "tagihan_langsung", payload, judul: "Buat draf invoice", rincian, peka: false, halaman: "/kantor/keuangan" };
}

async function usulKelola(ctx: Konteks, aksi: string, d: Baris): Promise<Usulan> {
  const jenis = String(d.jenis ?? "");
  if (!Object.hasOwn(KELOLA, jenis)) throw new GalatApi(422, `Jenis tidak dikenal. Yang ada: ${Object.keys(KELOLA).join(", ")}.`, "data_tidak_valid");
  const id = aksi === "kelola_buat" ? null : String(d.id ?? "");
  if (id !== null && !/^[0-9a-f-]{36}$/i.test(id)) throw new GalatApi(422, "Isi id datanya. Cari dengan cari_data.", "isian_tidak_lengkap");
  if (id) await namaData(ctx, tabelKelola(jenis), id);
  const halaman = KELOLA[jenis as JenisKelola]!;
  if (aksi === "kelola_hapus") {
    const k = await bacaKelola(ctx, jenis, id);
    if (k.kunciHapus) throw new GalatApi(409, k.kunciHapus, "terkunci");
    if (!k.bisaHapus) throw new GalatApi(403, "Pengguna tidak punya hak menghapus data ini.", "tanpa_hak");
    return { aksi, payload: { jenis, id }, judul: `Hapus ${k.sebutan.toLowerCase()}`, rincian: [{ label: k.sebutan, nilai: k.judul ?? "-" }, { label: "Akibat", nilai: "Dihapus permanen" }], peka: true, halaman };
  }
  if (aksi === "kelola_mundur") {
    const k = await bacaKelola(ctx, jenis, id);
    if (!k.mundur) throw new GalatApi(409, "Status data ini tidak bisa dikembalikan.", "status_tidak_valid");
    return { aksi, payload: { jenis, id }, judul: k.mundur, rincian: [{ label: k.sebutan, nilai: k.judul ?? "-" }], peka: true, halaman };
  }
  const nilai = d.nilai && typeof d.nilai === "object" && !Array.isArray(d.nilai) ? (d.nilai as Baris) : {};
  const k = await periksaKelola(ctx, jenis, id, nilai);
  const isi = (i: (typeof k.isian)[number], v: unknown) => {
    const nama = (x: unknown) => i.opsi?.find((o) => o.nilai === String(x))?.label ?? tampil(i.nama, x);
    if (kosong(v)) return "-";
    if (i.tipe === "banyak") return (v as unknown[]).map(nama).join(", ");
    if (i.tipe === "rupiah") return formatRupiah(Number(v));
    return i.tipe === "baris" ? tampil(i.nama, v) : nama(v);
  };
  const berubah = id ? k.isian.filter((i) => JSON.stringify(k.nilai[i.nama] ?? "") !== JSON.stringify(k.gabung[i.nama] ?? "")) : k.isian.filter((i) => !kosong(k.gabung[i.nama]) && i.tipe !== "sembunyi");
  if (!berubah.length) throw new GalatApi(422, "Tidak ada isian yang berubah.", "data_tidak_valid");
  return {
    aksi,
    payload: { jenis, ...(id ? { id } : {}), nilai: k.gabung },
    judul: `${id ? "Ubah" : "Buat"} ${k.sebutan.toLowerCase()}`,
    rincian: [...(id ? [{ label: k.sebutan, nilai: k.judul ?? "-" }] : []), ...berubah.map((i) => ({ label: i.label, nilai: id ? `${isi(i, k.nilai[i.nama])} → ${isi(i, k.gabung[i.nama])}` : isi(i, k.gabung[i.nama]) }))],
    peka: false,
    halaman,
  };
}

/** Memeriksa usulan asisten dan menyusun kartunya. Tidak menyimpan apa pun. */
export async function siapkanUsulan(ctx: Konteks, aksi: string, d: Baris): Promise<Usulan> {
  if (aksi === "invoice_buat") return usulInvoice(ctx, d);
  if (/^kelola_(buat|ubah|hapus|mundur)$/.test(aksi)) return usulKelola(ctx, aksi, d);
  const t = Object.hasOwn(TINDAKAN, aksi) ? TINDAKAN[aksi] : undefined;
  const skema = t && skemaDari(aksi);
  if (!t || !skema) throw new GalatApi(422, "Tindakan itu tidak bisa dilakukan asisten.", "aksi_tidak_dikenal");
  if (!punya(ctx, t.peran)) throw new GalatApi(403, "Pengguna tidak punya hak untuk tindakan ini.", "tanpa_hak");
  const p = skema.safeParse(d);
  if (!p.success) {
    const i = p.error.issues[0];
    throw new GalatApi(422, `${i.path.join(".")}: ${i.message} Isian: {${isianTindakan(aksi)}}`, "data_tidak_valid");
  }
  const payload = p.data as Baris;
  if (typeof payload.projectId === "string") wajibPeran(ctx, t.peran, payload.projectId);
  const rincian: Usulan["rincian"] = [];
  for (const [k, v] of Object.entries(payload)) {
    if (kosong(v)) continue;
    const tabel = k === "id" ? (typeof t.tabel === "function" ? t.tabel(payload) : t.tabel) : TAUTAN[k];
    rincian.push({ label: namaLabel(k), nilai: tabel ? await namaData(ctx, tabel, v) : tampil(k, v) });
  }
  return { aksi, payload, judul: t.judul, rincian, peka: Boolean(t.peka), halaman: typeof t.halaman === "function" ? t.halaman(payload) : t.halaman };
}

/* ------------------------------------------------------------------- Pencarian data */

interface Sumber {
  tabel: string;
  kolom: string;
  /** Kolom uang, hanya untuk finance dan direktur global. */
  uang?: string;
  cari: string[];
  /** Kata juga dicocokkan dengan isi relasi (nama klien pada invoice). */
  cariTurunan?: boolean;
  peran?: Peran[];
  urut?: string;
  tetap?: [string, string | boolean | number][];
}
/** `peran` sama dengan hak membuka menunya, supaya asisten tidak menjadi jalan lain ke data yang menunya tertutup. */
const SUMBER: Record<string, Sumber> = {
  proyek: { tabel: "projects", kolom: "id, kode, nama, klien, status, mulai, selesai", uang: "nilai_kontrak", cari: ["kode", "nama", "klien"], urut: "created_at", peran: ["hse", "pm", "finance", "direktur"] },
  site: { tabel: "sites", kolom: "id, nama, project_id, zona_waktu, jam_masuk, jam_pulang", cari: ["nama"] },
  karyawan: { tabel: "employees", kolom: "id, nama, jabatan, status_kontrak", cari: ["nama", "jabatan"], tetap: [["jenis", "internal"], ["aktif", true]] },
  invoice: { tabel: "invoices", kolom: "id, nomor, keterangan, nominal, tanggal, jatuh_tempo, status, batal_at, kontrak_id, kontrak_klien(klien_nama, judul), projects(kode, klien)", cari: ["nomor", "keterangan"], cariTurunan: true, peran: U, urut: "created_at" },
  kontrak_klien: { tabel: "kontrak_klien", kolom: "id, klien_nama, nomor_po, judul, status, langsung, project_id", cari: ["klien_nama", "nomor_po", "judul"], peran: U, urut: "created_at" },
  penawaran: { tabel: "quotations", kolom: "id, nomor, klien, judul, subtotal, total, status, created_at", cari: ["nomor", "klien", "judul"], peran: J, urut: "created_at" },
  prospek: { tabel: "prospects", kolom: "id, nama, perusahaan, layanan, ringkasan, estimasi_nilai, status, created_at", cari: ["nama", "perusahaan", "ringkasan"], peran: J, urut: "created_at" },
  tender: { tabel: "tenders", kolom: "id, nama, pemberi, batas, status, catatan", uang: "nilai_hps", cari: ["nama", "pemberi"], peran: J, urut: "created_at" },
  hutang_vendor: { tabel: "vendor_bills", kolom: "id, nomor, vendor, proyek_nama, nominal, jatuh_tempo, status", cari: ["nomor", "vendor"], peran: U, urut: "created_at" },
  po: { tabel: "purchase_orders", kolom: "id, nomor, vendor, nominal, uraian, rincian, status, project_id, created_at", cari: ["nomor", "vendor", "uraian"], peran: J, urut: "created_at" },
  opname: { tabel: "subcon_opnames", kolom: "id, subkon, pekerjaan, proyek_nama, persen_opname, nominal_termin, status", cari: ["subkon", "pekerjaan"], peran: J, urut: "created_at" },
  jaminan: { tabel: "guarantees", kolom: "id, jenis, nomor, penerbit, nilai, mulai, sampai, status", cari: ["nomor", "penerbit"], peran: U, urut: "created_at" },
  dana: { tabel: "dana_operasional", kolom: "id, site_id, tanggal, keperluan, nominal, realisasi, status", cari: ["keperluan"], peran: J, urut: "created_at" },
  kasbon: { tabel: "kasbon", kolom: "id, employee_id, tanggal, nominal, tenor_bulan, alasan, status, employees!kasbon_employee_id_fkey(nama)", cari: ["alasan"], peran: ["hr", "finance", "direktur"], urut: "created_at" },
  alat: { tabel: "equipment_assets", kolom: "id, kode_aset, nama, kalibrasi_sampai, lokasi, status", cari: ["kode_aset", "nama", "lokasi"], tetap: [["arsip", 0]], peran: ["hse", "pm", "finance", "direktur"] },
  sewa_alat: { tabel: "equipment_rentals", kolom: "id, asset_id, penyewa, mulai, selesai, tarif_harian, status", cari: ["penyewa"], peran: J },
  kendaraan: { tabel: "vehicles", kolom: "id, nopol, nama, km, pajak_sampai, kir_sampai, status", cari: ["nopol", "nama"], urut: "created_at", tetap: [["arsip", 0]], peran: ["hse", "pm", "finance", "direktur"] },
  surat_jalan: { tabel: "delivery_notes", kolom: "id, nomor, tujuan, isi, status, created_at", cari: ["nomor", "tujuan", "isi"], urut: "created_at", peran: ["hse", "pm", "finance", "direktur"] },
  stok_gudang: { tabel: "stok_barang", kolom: "id, nama, satuan, minimum, lokasi, stok_mutasi(jumlah)", cari: ["nama", "lokasi"], urut: "created_at", peran: ["hse", "pm", "finance", "direktur"] },
  tambah_kurang: { tabel: "kontrak_ubah", kolom: "id, kontrak_id, nomor, tanggal, judul, nilai, hari_tambah, status", cari: ["nomor", "judul"], urut: "created_at", peran: U },
  permintaan_barang: { tabel: "material_requests", kolom: "id, nomor, project_id, barang, dibutuhkan, status, catatan", cari: ["nomor", "catatan"], urut: "created_at", peran: ["hse", "pm", "finance", "direktur"] },
  jadwal_proyek: { tabel: "project_tasks", kolom: "id, project_id, nama, mulai, selesai, bobot, progres", cari: ["nama"], urut: "created_at", peran: ["hse", "pm", "finance", "direktur"] },
  rab: { tabel: "project_budget", kolom: "id, project_id, kategori, uraian, nilai", cari: ["uraian"], peran: J },
  risiko: { tabel: "project_risks", kolom: "id, project_id, risiko, kemungkinan, dampak, mitigasi, status", cari: ["risiko"], urut: "created_at", peran: ["hse", "pm", "finance", "direktur"] },
  notulen: { tabel: "meeting_minutes", kolom: "id, project_id, tanggal, judul, keputusan", cari: ["judul", "keputusan"], urut: "tanggal", peran: ["hse", "pm", "finance", "direktur"] },
  temuan_mutu: { tabel: "quality_findings", kolom: "id, project_id, nomor, kategori, judul, penanggung_jawab, batas_waktu, status", cari: ["nomor", "judul"], urut: "created_at", peran: ["hse", "pm", "finance", "direktur"] },
  itp: { tabel: "itp_items", kolom: "id, project_id, butir, titik, kriteria, status, saksi_jadwal", cari: ["butir"], peran: ["hse", "pm", "finance", "direktur"] },
  bast: { tabel: "bast_handovers", kolom: "id, project_id, nomor, judul, termin_persen, status", cari: ["nomor", "judul"], peran: ["hse", "pm", "finance", "direktur"] },
  tiket: { tabel: "service_tickets", kolom: "id, klien, judul, project_id, teknisi_nama, batas_respons, status, created_at", cari: ["klien", "judul"], urut: "created_at", peran: ["pm", "direktur"] },
  perawatan: { tabel: "maintenance_plans", kolom: "id, project_id, judul, interval_bulan, berikut, aktif", cari: ["judul"], urut: "created_at", peran: ["pm", "direktur"] },
  insiden: { tabel: "incidents", kolom: "id, site_id, jenis, cedera, kronologi, status, created_at", cari: ["kronologi", "jenis"], urut: "created_at", peran: ["hse", "pm", "direktur"] },
  izin_kerja: { tabel: "work_permits", kolom: "id, site_id, nomor, jenis, mulai, status", cari: ["nomor", "jenis"], urut: "mulai", peran: ["hse", "pm", "direktur"] },
  sos: { tabel: "sos_events", kolom: "id, site_id, jenis, waktu, status", cari: ["jenis"], urut: "waktu", peran: ["hse", "pm", "direktur"] },
  pengajuan: { tabel: "requests", kolom: "id, jenis, mulai, selesai, jam, alasan, status, employees!requests_employee_id_fkey(nama)", cari: ["alasan", "jenis"], urut: "created_at", peran: ["pm", "hr", "direktur"] },
  reimburse: { tabel: "reimbursements", kolom: "id, kategori, tanggal, nominal, keterangan, status, employees!reimbursements_employee_id_fkey(nama)", cari: ["keterangan", "kategori"], urut: "created_at", peran: ["pm", "hr", "finance", "direktur"] },
  pelatihan: { tabel: "trainings", kolom: "id, judul, jadwal, penyelenggara, status, employees(nama)", cari: ["judul"], peran: ["hr", "hse", "pm", "direktur"], urut: "created_at" },
  sertifikat: { tabel: "certificates", kolom: "id, jenis, berlaku_sampai, employees(nama)", cari: ["jenis"], peran: ["hr", "hse", "pm", "direktur"], urut: "berlaku_sampai" },
  lowongan: { tabel: "job_openings", kolom: "id, judul, lokasi, kuota, aktif", cari: ["judul", "lokasi"], urut: "created_at", peran: ["hr", "direktur"] },
  pelamar: { tabel: "daily_worker_applications", kolom: "id, nama, domisili, pengalaman, punya_ak3, status, created_at", cari: ["nama", "pengalaman"], peran: S, urut: "created_at" },
  pengumuman: { tabel: "announcements", kolom: "id, judul, isi, sampai, created_at", cari: ["judul"], urut: "created_at" },
  dokumen_perusahaan: { tabel: "company_documents", kolom: "id, kategori, nama, berlaku_sampai", cari: ["nama", "kategori"] },
};
export const JENIS_CARI = [...Object.keys(SUMBER), "klien"];
const BATAS = 25;

export async function cariData(ctx: Konteks, a: { jenis?: unknown; kata?: unknown; status?: unknown; projectId?: unknown }) {
  const jenis = String(a.jenis ?? "");
  const kata = String(a.kata ?? "").replace(/[%*,()\\]/g, " ").trim().slice(0, 60);
  const uangGlobal = ctx.peran.some((p) => p.project_id === null && (p.role === "finance" || p.role === "direktur"));
  if (jenis === "klien") {
    if (!uangGlobal) throw new GalatApi(403, "Pengguna tidak punya hak melihat data ini.", "tanpa_hak");
    const k = (await muatKlienTersimpan(ctx)).filter((x) => !kata || x.nama.toLowerCase().includes(kata.toLowerCase()));
    return {
      baris: k.slice(0, BATAS).map((x) => ({ nama: x.nama, data_penagihan_lengkap: Boolean(x.alamat), belum_dibayar: x.belumBayar, pesanan_lama: x.pesanan.slice(0, 3).map((p) => ({ judul: p.label, item: p.item })) })),
      ada_lagi: k.length > BATAS,
    };
  }
  const s = Object.hasOwn(SUMBER, jenis) ? SUMBER[jenis] : undefined;
  if (!s) throw new GalatApi(422, `Jenis tidak dikenal. Yang ada: ${JENIS_CARI.join(", ")}.`, "data_tidak_valid");
  if (s.peran && !punya(ctx, s.peran)) throw new GalatApi(403, "Pengguna tidak punya hak melihat data ini.", "tanpa_hak");
  let q = ctx.sb.from(s.tabel).select(s.uang && uangGlobal ? `${s.kolom}, ${s.uang}` : s.kolom);
  for (const [k, v] of s.tetap ?? []) q = q.eq(k, v);
  const luas = Boolean(kata && s.cariTurunan);
  if (kata && !luas) q = q.or(s.cari.map((k) => `${k}.ilike.*${kata}*`).join(","));
  if (a.status && /\bstatus\b/.test(s.kolom)) q = q.eq("status", String(a.status));
  if (a.projectId && /\bproject_id\b/.test(s.kolom)) q = q.eq("project_id", String(a.projectId));
  const { data, error } = await q.order(s.urut ?? s.cari[0], { ascending: !s.urut || s.urut === "berlaku_sampai" }).limit(luas ? 2000 : BATAS + 1);
  if (error) throw new GalatApi(400, "Data tidak bisa dibaca.", "galat_data");
  const cocok = (r: Baris) => kata.toLowerCase().split(/\s+/).every((k) => JSON.stringify(Object.entries(r).filter(([n]) => !/^id$|_id$/.test(n))).toLowerCase().includes(k));
  const baris = ((data ?? []) as unknown as Baris[]).filter((r) => !luas || cocok(r)).slice(0, BATAS + 1).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "string" && v.length > 400 ? `${v.slice(0, 400)}…` : v])));
  return { baris: baris.slice(0, BATAS), ada_lagi: baris.length > BATAS };
}
