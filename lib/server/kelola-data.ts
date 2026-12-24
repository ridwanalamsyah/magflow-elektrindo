import { hitungHariCuti, kabari, penerimaProyek } from "@/lib/server/aksi-hp";
import { galatDb, GalatApi, punyaPeran, wajibInternal, wajibPeran, type Konteks } from "@/lib/server/konteks";
import type { DataKelola, IsianKelola, JenisKelola } from "@/lib/kelola";
import type { Peran } from "@/lib/peran";

/**
 * Satu mekanisme untuk mencatat, mengubah, dan menghapus data panel.
 *
 * Tiap jenis data mendaftarkan isian, peran yang boleh, dan kapan data terkunci. Data yang sudah
 * disetujui, dibayar, atau ditandatangani tidak bisa diubah: koreksinya lewat dokumen baru.
 * Setiap perubahan dicatat di audit_log bersama nilai sebelumnya.
 */

type Baris = Record<string, unknown>;

interface Aturan {
  tabel: string;
  sebutan: string;
  peran: Peran[];
  /** Peran khusus menghapus bila lebih ketat. */
  peranHapus?: Peran[];
  /** Dari mana proyek data ini diketahui, untuk memeriksa peran per proyek. */
  lingkup?: "project_id" | "site_id";
  isian: IsianKelola[];
  judul: (r: Baris) => string;
  /** Alasan data tidak bisa diubah / dihapus; null = boleh. */
  kunciUbah?: (r: Baris) => string | null;
  kunciHapus?: (r: Baris) => string | null;
  /** Data lain yang masih memakai baris ini. */
  dipakai?: { tabel: string; kolom: string; pesan: string }[];
  /** Kunci yang bergantung pada data lain; berlaku untuk mengubah dan menghapus. */
  kunciData?: (ctx: Konteks, r: Baris) => Promise<string | null>;
  sebelumBuat?: (ctx: Konteks, n: Baris) => Promise<Baris>;
  sesudahBuat?: (ctx: Konteks, id: string, n: Baris, projectId: string | null) => Promise<void>;
  sebelumUbah?: (ctx: Konteks, n: Baris, lama: Baris) => Promise<Baris> | Baris;
  sesudahHapus?: (ctx: Konteks, lama: Baris) => Promise<void>;
  /** Boleh dibuat lewat mekanisme ini (selain itu punya form sendiri). */
  /** Hanya orang di kolom ini yang boleh mengubah atau menghapus (pengaju dana). */
  milik?: string;
  bisaBuat?: boolean;
  bisaHapus?: boolean;
  /**
   * Data orang luar yang boleh meminta datanya dihapus (UU PDP). Kolom ini tidak ikut tersimpan di audit_log saat
   * barisnya dihapus, dan jejak lamanya di audit_log serta notifikasi dibersihkan.
   */
  dataPribadi?: { kolom: string[]; notifikasi: string };
}

const pilih = (o: Record<string, string>) => Object.entries(o).map(([nilai, label]) => ({ nilai, label }));
const angkaPilih = (label: string[]) => label.map((l, i) => ({ nilai: String(i + 1), label: `${i + 1} · ${l}` }));
const SKOR = angkaPilih(["Sangat rendah", "Rendah", "Sedang", "Tinggi", "Sangat tinggi"]);
const NILAI = angkaPilih(["Jauh di bawah", "Di bawah", "Sesuai", "Di atas", "Luar biasa"]);

const SITE: IsianKelola = { nama: "site_id", label: "Site", tipe: "pilih", sumber: "site", wajib: true };
const PROYEK: IsianKelola = { nama: "project_id", label: "Proyek", tipe: "pilih", sumber: "proyek", wajib: true };

const status = (r: Baris) => String(r.status ?? "");
const selain = (boleh: string[], pesan: string) => (r: Baris) => (boleh.includes(status(r)) ? null : pesan);

/** Bukti K3 hanya boleh dihapus pada 24 jam pertama (salah catat); setelah itu menjadi arsip. */
const buktiK3 = (kolom: string) => (r: Baris) =>
  Date.now() - Date.parse(String(r[kolom])) < 86_400_000 ? null : "Catatan K3 yang lebih dari 24 jam disimpan sebagai bukti dan tidak bisa dihapus.";

async function nomor(ctx: Konteks, awalan: string) {
  const { data, error } = await ctx.admin.rpc("nomor_dokumen", { p_awalan: awalan });
  if (error || !data) throw new GalatApi(500, "Nomor dokumen gagal dibuat.", "galat_server");
  return data as string;
}

async function namaProyek(ctx: Konteks, id: unknown) {
  if (!id) return "Umum";
  const { data } = await ctx.admin.from("projects").select("nama").eq("id", String(id)).maybeSingle();
  return (data?.nama as string) ?? "Umum";
}

const nomorHp = (v: unknown) => {
  const s = String(v ?? "").replace(/[\s-]/g, "");
  if (!s || s === "-") return "-";
  if (!/^\+?\d{9,15}$/.test(s)) throw new GalatApi(422, "Nomor HP tidak valid.", "data_tidak_valid");
  return s.startsWith("+") ? s : s.startsWith("0") ? `+62${s.slice(1)}` : `+${s}`;
};

const urutTanggal = (n: Baris, a: string, b: string, pesan: string) => {
  if (n[a] && n[b] && String(n[b]) < String(n[a])) throw new GalatApi(422, pesan, "data_tidak_valid");
  return n;
};

const LOTO: IsianKelola[] = [
  { nama: "nomor_izin", label: "Nomor izin kerja" },
  { nama: "loto_terpasang", label: "Isolasi", tipe: "centang", petunjuk: "Gembok LOTO sudah terpasang" },
  { nama: "pembumian_terpasang", label: "Pembumian", tipe: "centang", petunjuk: "Pembumian sudah terpasang" },
];

export const ATURAN: Record<JenisKelola, Aturan> = {
  // ------------------------------------------------------------------ K3
  insiden: {
    tabel: "incidents",
    sebutan: "Insiden",
    peran: ["hse", "pm", "site_lead", "direktur"],
    peranHapus: ["hse", "direktur"],
    lingkup: "site_id",
    bisaBuat: true,
    judul: (r) => String(r.kronologi ?? "Insiden").slice(0, 80),
    isian: [
      SITE,
      { nama: "jenis", label: "Jenis", tipe: "pilih", wajib: true, opsi: pilih({ nyaris_celaka: "Nyaris celaka", kecelakaan: "Kecelakaan", kondisi_tidak_aman: "Kondisi tidak aman", kerusakan_aset: "Kerusakan aset" }) },
      { nama: "created_at", label: "Waktu kejadian (WIB)", tipe: "waktu", wajib: true, bawaan: "kini" },
      { nama: "cedera", label: "Korban", tipe: "centang", petunjuk: "Ada yang cedera" },
      { nama: "kronologi", label: "Kronologi", tipe: "panjang", wajib: true, maks: 3000 },
      { nama: "tindakan_diambil", label: "Tindakan yang sudah diambil", tipe: "panjang", maks: 3000 },
    ],
    kunciUbah: (r) => (status(r) === "ditutup" ? "Insiden sudah ditutup. Laporannya menjadi arsip." : null),
    kunciHapus: (r) =>
      status(r) === "ditutup" ? "Insiden sudah ditutup. Laporannya menjadi arsip." : r.cedera ? "Insiden dengan cedera wajib disimpan untuk pelaporan ke Disnaker." : null,
    sebelumBuat: async (ctx, n) => ({ ...n, pelapor_id: ctx.pegawai.id, foto_url: [], status: "dilaporkan" }),
    sesudahBuat: async (ctx, _id, n, pid) => {
      const ke = await penerimaProyek(ctx.admin, pid, ["hse", "pm"]);
      await kabari(ctx, ke, "k3", n.cedera ? "Insiden dengan cedera" : "Laporan insiden", `${String(n.kronologi).slice(0, 120)}${n.cedera ? " · Wajib dilaporkan ke Disnaker dalam 2×24 jam." : ""}`, "/kantor/k3");
    },
  },
  izin_kerja: {
    tabel: "work_permits",
    sebutan: "Izin kerja",
    peran: ["hse", "pm", "site_lead", "direktur"],
    peranHapus: ["hse", "direktur"],
    lingkup: "site_id",
    bisaBuat: true,
    judul: (r) => `${r.jenis} ${r.nomor ?? ""}`.trim(),
    isian: [
      SITE,
      { nama: "jenis", label: "Jenis pekerjaan", wajib: true, petunjuk: "Contoh: Kerja di ketinggian, Isolasi 20 kV" },
      { nama: "nomor", label: "Nomor izin", petunjuk: "Kosongkan untuk nomor otomatis" },
      { nama: "pemasang_id", label: "Pemasang gembok (LOTO)", tipe: "pilih", sumber: "karyawan", wajib: true, hanyaBuat: true },
      { nama: "mulai", label: "Berlaku mulai (WIB)", tipe: "waktu", wajib: true, bawaan: "kini" },
    ],
    kunciUbah: selain(["aktif"], "Izin kerja ini sudah dicabut."),
    kunciHapus: buktiK3("mulai"),
    sebelumBuat: async (ctx, n) => ({ ...n, nomor: n.nomor || (await nomor(ctx, "PTW")), status: "aktif" }),
    sesudahBuat: async (ctx, _id, n) => {
      await kabari(ctx, [String(n.pemasang_id)], "k3", "Izin kerja atas nama Anda", `${n.nomor} · ${n.jenis}. Tandai dicabut dari aplikasi setelah gembok dilepas.`);
    },
    sebelumUbah: (_c, n, lama) => ({ ...n, nomor: n.nomor || lama.nomor }),
  },
  padam: {
    tabel: "outage_windows",
    sebutan: "Jendela padam",
    peran: ["hse", "pm", "site_lead", "direktur"],
    lingkup: "site_id",
    judul: (r) => String(r.nomor_izin),
    isian: [
      { nama: "nomor_izin", label: "Nomor izin padam (dari PLN)", wajib: true },
      { nama: "batas_padam", label: "Batas padam (WIB)", tipe: "waktu", wajib: true },
    ],
    kunciUbah: (r) => (r.siap_energize || (r.cek_orang_1 as { nama?: string } | null)?.nama ? "Pemeriksaan sudah dimulai, jadi izinnya tidak bisa diubah." : null),
    kunciHapus: (r) => (r.siap_energize || (r.cek_orang_1 as { nama?: string } | null)?.nama ? "Pemeriksaan sudah dimulai." : null),
  },
  toolbox: {
    tabel: "toolbox_meetings",
    sebutan: "Toolbox meeting",
    peran: ["hse", "pm", "site_lead", "direktur"],
    peranHapus: ["hse", "direktur"],
    lingkup: "site_id",
    bisaBuat: true,
    judul: (r) => String(r.topik),
    isian: [
      SITE,
      { nama: "tanggal", label: "Tanggal", tipe: "tanggal", wajib: true, bawaan: "hari-ini" },
      { nama: "topik", label: "Topik", wajib: true, lebar: "penuh" },
      { nama: "pemimpin_id", label: "Dipimpin oleh", tipe: "pilih", sumber: "karyawan", wajib: true, bawaan: "saya" },
      { nama: "peserta", label: "Peserta", tipe: "banyak", sumber: "karyawan", wajib: true },
      ...LOTO,
    ],
    kunciHapus: buktiK3("created_at"),
  },
  inspeksi: {
    tabel: "inspections",
    sebutan: "Inspeksi",
    peran: ["hse", "pm", "site_lead", "direktur"],
    peranHapus: ["hse", "direktur"],
    lingkup: "site_id",
    bisaBuat: true,
    judul: (r) => String(r.catatan ?? "Inspeksi").slice(0, 80),
    isian: [
      SITE,
      { nama: "jenis", label: "Jenis", tipe: "pilih", wajib: true, bawaan: "k3", opsi: pilih({ k3: "Inspeksi K3", tamu: "Tamu proyek", limbah_b3: "Limbah B3" }) },
      {
        nama: "butir",
        label: "Butir yang diperiksa",
        tipe: "baris",
        wajib: true,
        tambah: "Tambah butir",
        kolom: [
          { nama: "butir", label: "Butir", wajib: true, petunjuk: "Contoh: APAR tersedia dan belum kedaluwarsa" },
          { nama: "ok", label: "Hasil", tipe: "centang", petunjuk: "Sesuai", bawaan: "ya" },
        ],
      },
      { nama: "catatan", label: "Catatan", tipe: "panjang" },
    ],
    kunciHapus: buktiK3("created_at"),
    sebelumBuat: async (ctx, n) => ({ ...n, foto_url: [], petugas_id: ctx.pegawai.id }),
    sesudahBuat: async (ctx, _id, n, pid) => {
      const gagal = (n.butir as { butir: string; ok: boolean }[]).filter((b) => !b.ok);
      if (gagal.length) await kabari(ctx, await penerimaProyek(ctx.admin, pid, ["hse"]), "k3", "Temuan inspeksi", gagal.map((b) => b.butir).join(", "), "/kantor/k3?tab=harian");
    },
  },
  // ------------------------------------------------------------------ PROYEK
  temuan: {
    tabel: "quality_findings",
    sebutan: "Temuan mutu",
    peran: ["pm", "site_lead", "hse", "direktur"],
    peranHapus: ["pm", "direktur"],
    lingkup: "project_id",
    bisaBuat: true,
    judul: (r) => `${r.nomor} · ${r.judul}`,
    isian: [
      { ...PROYEK, hanyaBuat: true },
      { nama: "kategori", label: "Kategori", tipe: "pilih", wajib: true, bawaan: "ncr", opsi: pilih({ ncr: "NCR (ketidaksesuaian)", punch_list: "Punch list", rfi: "RFI (pertanyaan teknis)", pengajuan: "Pengajuan", hambatan: "Hambatan" }) },
      { nama: "judul", label: "Temuan", wajib: true, lebar: "penuh" },
      { nama: "lokasi_bay", label: "Lokasi / bay" },
      { nama: "penanggung_jawab", label: "Penanggung jawab", wajib: true },
      { nama: "batas_waktu", label: "Batas perbaikan", tipe: "tanggal", wajib: true },
      { nama: "akar_masalah", label: "Akar masalah", tipe: "panjang" },
    ],
    kunciUbah: selain(["terbuka"], "Temuan ini sudah ditutup."),
    kunciHapus: selain(["terbuka"], "Temuan ini sudah ditutup."),
    sebelumBuat: async (ctx, n) => ({ ...n, status: "terbuka", nomor: await nomor(ctx, ({ ncr: "NCR", punch_list: "PL", rfi: "RFI", pengajuan: "SUB", hambatan: "HB" } as Record<string, string>)[String(n.kategori)]) }),
  },
  itp: {
    tabel: "itp_items",
    sebutan: "Butir ITP",
    peran: ["pm", "site_lead", "direktur"],
    peranHapus: ["pm", "direktur"],
    lingkup: "project_id",
    judul: (r) => String(r.butir),
    isian: [
      { nama: "butir", label: "Butir pemeriksaan", wajib: true, lebar: "penuh" },
      { nama: "standar", label: "Acuan standar" },
      { nama: "titik", label: "Titik", tipe: "pilih", wajib: true, opsi: pilih({ H: "Hold", W: "Witness" }) },
      { nama: "kriteria", label: "Kriteria lulus", wajib: true, lebar: "penuh" },
    ],
    kunciUbah: selain(["belum", "menunggu_saksi"], "Butir ini sudah dinilai."),
    kunciHapus: selain(["belum"], "Saksi sudah dijadwalkan atau butir sudah dinilai."),
  },
  bast: {
    tabel: "bast_handovers",
    sebutan: "BAST",
    peran: ["pm", "direktur"],
    lingkup: "project_id",
    judul: (r) => `${r.nomor} · ${r.judul}`,
    isian: [],
    kunciHapus: selain(["menunggu_ttd"], "BAST sudah ditandatangani klien."),
    sesudahHapus: async (ctx, r) => {
      const klien = await penerimaProyek(ctx.admin, r.project_id as string, ["klien"]);
      await kabari(ctx, klien, "persetujuan", "BAST ditarik", `${r.nomor} ditarik oleh tim proyek dan tidak perlu ditandatangani.`, `/portal?proyek=${r.project_id}`);
    },
  },
  notulen: {
    tabel: "meeting_minutes",
    sebutan: "Notulen",
    peran: ["pm", "direktur"],
    lingkup: "project_id",
    judul: (r) => String(r.judul),
    isian: [
      { nama: "judul", label: "Judul rapat", wajib: true },
      { nama: "tanggal", label: "Tanggal", tipe: "tanggal", wajib: true },
      { nama: "peserta", label: "Peserta", lebar: "penuh" },
      { nama: "isi", label: "Pembahasan", tipe: "panjang", wajib: true, maks: 5000 },
      { nama: "keputusan", label: "Keputusan dan tindak lanjut", tipe: "panjang", maks: 3000 },
    ],
  },
  risiko: {
    tabel: "project_risks",
    sebutan: "Risiko",
    peran: ["pm", "hse", "direktur"],
    lingkup: "project_id",
    judul: (r) => String(r.risiko),
    isian: [
      { nama: "risiko", label: "Risiko", wajib: true, lebar: "penuh" },
      { nama: "kemungkinan", label: "Kemungkinan", tipe: "pilih", wajib: true, opsi: SKOR, bilangan: true },
      { nama: "dampak", label: "Dampak", tipe: "pilih", wajib: true, opsi: SKOR, bilangan: true },
      { nama: "mitigasi", label: "Rencana mitigasi", tipe: "panjang" },
      { nama: "pemilik", label: "Penanggung jawab" },
    ],
  },
  // ------------------------------------------------------------------ PENJUALAN
  prospek: {
    tabel: "prospects",
    sebutan: "Prospek",
    dataPribadi: { kolom: ["nama", "perusahaan", "no_hp", "email", "ringkasan"], notifikasi: "Prospek baru dari website" },
    peran: ["pm", "finance", "direktur"],
    peranHapus: ["direktur", "pm"],
    judul: (r) => String(r.nama),
    isian: [
      { nama: "nama", label: "Nama kontak", wajib: true },
      { nama: "perusahaan", label: "Perusahaan" },
      { nama: "no_hp", label: "Nomor HP / WhatsApp", tipe: "hp" },
      { nama: "email", label: "Email", tipe: "email" },
      { nama: "layanan", label: "Layanan yang ditanyakan" },
      { nama: "estimasi_nilai", label: "Estimasi nilai (Rp)", tipe: "rupiah" },
      { nama: "ringkasan", label: "Ringkasan kebutuhan", tipe: "panjang", wajib: true },
    ],
    kunciHapus: (r) => (r.quotation_id ? "Prospek ini sudah punya penawaran." : null),
    dipakai: [{ tabel: "quotations", kolom: "prospect_id", pesan: "Prospek ini sudah punya penawaran." }],
    sebelumUbah: (_c, n) => ({ ...n, no_hp: nomorHp(n.no_hp), email: n.email ? String(n.email).toLowerCase() : null }),
  },
  penawaran: {
    tabel: "quotations",
    sebutan: "Penawaran",
    peran: ["pm", "finance", "direktur"],
    judul: (r) => `${r.nomor} · ${r.klien}`,
    isian: [
      { nama: "klien", label: "Klien", wajib: true },
      { nama: "judul", label: "Lingkup pekerjaan", wajib: true, tipe: "panjang", maks: 300 },
      { nama: "subtotal", label: "Nilai sebelum PPN (Rp)", tipe: "rupiah", wajib: true, min: 1 },
      { nama: "hpp", label: "Perkiraan HPP (Rp)", tipe: "rupiah", wajib: true, petunjuk: "PPN dan margin dihitung ulang otomatis" },
    ],
    kunciUbah: selain(["draf", "menunggu_direktur"], "Penawaran sudah dikirim ke klien. Buat penawaran baru untuk revisi."),
    kunciHapus: selain(["draf", "menunggu_direktur"], "Penawaran sudah dikirim ke klien dan disimpan sebagai arsip."),
    sebelumUbah: (_c, n) => {
      const sub = Number(n.subtotal);
      const hpp = Number(n.hpp);
      if (hpp >= sub) throw new GalatApi(422, "HPP tidak boleh sama atau melebihi nilai penawaran.", "data_tidak_valid");
      const ppn = Math.round(sub * 0.11);
      const margin = Number((((sub - hpp) / sub) * 100).toFixed(2));
      return { ...n, ppn, total: sub + ppn, margin_persen: margin, status: margin < 15 || sub + ppn > 1_000_000_000 ? "menunggu_direktur" : "draf" };
    },
    sesudahHapus: async (ctx, r) => {
      if (r.prospect_id) await ctx.admin.from("prospects").update({ status: "dihubungi" }).eq("id", r.prospect_id);
    },
  },
  tender: {
    tabel: "tenders",
    sebutan: "Tender",
    peran: ["pm", "finance", "direktur"],
    judul: (r) => String(r.nama),
    isian: [
      { nama: "nama", label: "Nama paket", wajib: true, lebar: "penuh" },
      { nama: "pemberi", label: "Pemberi kerja", wajib: true },
      { nama: "nilai_hps", label: "Nilai HPS", tipe: "rupiah" },
      { nama: "batas", label: "Batas pemasukan dokumen", tipe: "tanggal" },
      { nama: "status", label: "Status", tipe: "pilih", wajib: true, opsi: pilih({ pantau: "Dipantau", daftar: "Terdaftar", submit: "Dokumen masuk", menang: "Menang", kalah: "Kalah", batal: "Batal" }) },
      { nama: "catatan", label: "Catatan", tipe: "panjang" },
    ],
  },
  // ------------------------------------------------------------------ KEUANGAN
  hutang: {
    tabel: "vendor_bills",
    sebutan: "Tagihan vendor",
    peran: ["finance", "direktur"],
    judul: (r) => `${r.nomor} · ${r.vendor}`,
    isian: [
      { nama: "vendor", label: "Vendor", wajib: true },
      { nama: "nomor", label: "Nomor invoice vendor", wajib: true },
      { nama: "nominal", label: "Nominal (Rp)", tipe: "rupiah", wajib: true, min: 1 },
      { nama: "jatuh_tempo", label: "Jatuh tempo", tipe: "tanggal", wajib: true },
    ],
    kunciUbah: selain(["terbuka", "dijadwalkan"], "Tagihan ini sudah lunas."),
    kunciHapus: selain(["terbuka"], "Tagihan sudah dijadwalkan atau lunas."),
  },
  opname: {
    tabel: "subcon_opnames",
    sebutan: "Opname subkon",
    peran: ["pm", "finance", "direktur"],
    bisaBuat: true,
    judul: (r) => `${r.subkon} · ${r.pekerjaan}`,
    isian: [
      { nama: "subkon", label: "Subkontraktor", wajib: true },
      { nama: "pekerjaan", label: "Pekerjaan", wajib: true },
      { nama: "project_id", label: "Proyek", tipe: "pilih", sumber: "proyek", wajib: true, hanyaBuat: true },
      { nama: "persen_opname", label: "Progres opname (%)", tipe: "angka", wajib: true, min: 0, maksAngka: 100 },
      { nama: "nominal_termin", label: "Nilai yang ditagih (Rp)", tipe: "rupiah", wajib: true, min: 1 },
    ],
    kunciUbah: selain(["menunggu"], "Opname sudah disetujui dan masuk ke hutang vendor."),
    kunciHapus: selain(["menunggu"], "Opname sudah disetujui dan masuk ke hutang vendor."),
    sebelumBuat: async (ctx, { project_id, ...n }) => ({ ...n, proyek_nama: await namaProyek(ctx, project_id), status: "menunggu" }),
  },
  po: {
    tabel: "purchase_orders",
    sebutan: "Purchase order",
    peran: ["pm", "finance", "direktur"],
    lingkup: "project_id",
    judul: (r) => `${r.nomor} · ${r.vendor}`,
    isian: [
      { nama: "vendor", label: "Vendor", wajib: true },
      { nama: "nominal", label: "Nominal (Rp)", tipe: "rupiah", wajib: true, min: 1, petunjuk: "Di atas Rp200 juta perlu persetujuan direktur" },
      { nama: "uraian", label: "Uraian barang atau jasa", tipe: "panjang", wajib: true },
    ],
    kunciUbah: selain(["menunggu", "menunggu_direktur"], "PO sudah diputuskan. Buat PO baru untuk perubahan."),
    kunciHapus: selain(["menunggu", "menunggu_direktur"], "PO sudah diputuskan dan disimpan sebagai arsip."),
    dipakai: [{ tabel: "material_requests", kolom: "po_id", pesan: "PO ini berasal dari permintaan barang. Tolak PO bila batal." }],
    sebelumUbah: (_c, n) => ({ ...n, status: Number(n.nominal) > 200_000_000 ? "menunggu_direktur" : "menunggu" }),
  },
  jaminan: {
    tabel: "guarantees",
    sebutan: "Jaminan",
    peran: ["finance", "direktur"],
    judul: (r) => `${r.nomor} · ${r.penerbit}`,
    isian: [
      { nama: "nomor", label: "Nomor jaminan / polis", wajib: true },
      { nama: "penerbit", label: "Bank / asuransi penerbit", wajib: true },
      { nama: "project_id", label: "Proyek", tipe: "pilih", sumber: "proyek" },
      { nama: "nilai", label: "Nilai (Rp)", tipe: "rupiah", wajib: true },
      { nama: "premi", label: "Premi / biaya (Rp)", tipe: "rupiah", kosongNol: true },
      { nama: "mulai", label: "Berlaku mulai", tipe: "tanggal", wajib: true },
      { nama: "sampai", label: "Berlaku sampai", tipe: "tanggal", wajib: true },
    ],
    kunciHapus: selain(["aktif"], "Jaminan sudah selesai dan disimpan sebagai arsip."),
    sebelumUbah: (_c, n) => urutTanggal(n, "mulai", "sampai", "Tanggal berakhir sebelum mulai."),
  },
  nomor_surat: {
    tabel: "letter_numbers",
    sebutan: "Nomor surat",
    peran: ["finance", "hr", "pm", "direktur"],
    judul: (r) => String(r.nomor),
    bisaHapus: false,
    isian: [
      { nama: "perihal", label: "Perihal", wajib: true, lebar: "penuh" },
      { nama: "tujuan", label: "Tujuan", wajib: true, lebar: "penuh" },
    ],
  },
  dana: {
    tabel: "dana_operasional",
    sebutan: "Permintaan dana",
    peran: ["pm", "finance", "direktur"],
    lingkup: "site_id",
    milik: "diajukan_oleh",
    judul: (r) => String(r.keperluan),
    isian: [
      { nama: "keperluan", label: "Keperluan", tipe: "panjang", wajib: true, maks: 300 },
      { nama: "tanggal", label: "Dibutuhkan tanggal", tipe: "tanggal", wajib: true },
      {
        nama: "rincian",
        label: "Rincian",
        tipe: "baris",
        wajib: true,
        tambah: "Tambah baris",
        kolom: [
          { nama: "uraian", label: "Uraian", wajib: true },
          { nama: "qty", label: "Jumlah", tipe: "desimal", wajib: true, bawaan: "1" },
          { nama: "harga", label: "Harga (Rp)", tipe: "rupiah", wajib: true },
        ],
      },
    ],
    kunciUbah: selain(["menunggu"], "Permintaan sudah diputuskan."),
    kunciHapus: selain(["menunggu", "ditolak", "dibatalkan"], "Dana sudah disetujui atau dicairkan."),
    sebelumUbah: (_c, n) => {
      const nominal = (n.rincian as { qty: number; harga: number }[]).reduce((a, r) => a + Math.round(r.qty * r.harga), 0);
      if (nominal < 1) throw new GalatApi(422, "Nominal masih kosong.", "data_tidak_valid");
      return { ...n, nominal };
    },
  },
  // ------------------------------------------------------------------ GUDANG
  alat: {
    tabel: "equipment_assets",
    sebutan: "Alat",
    peran: ["pm", "hse", "finance", "direktur"],
    judul: (r) => `${r.nama} (${r.kode_aset})`,
    isian: [
      { nama: "nama", label: "Nama alat", wajib: true },
      { nama: "kode_aset", label: "Kode aset", wajib: true, petunjuk: "Harus sama dengan label QR di alat" },
      { nama: "lokasi", label: "Lokasi simpan", wajib: true },
      { nama: "kalibrasi_sampai", label: "Kalibrasi berlaku sampai", tipe: "tanggal", wajib: true },
    ],
    kunciHapus: selain(["tersedia"], "Alat sedang dipinjam atau dikalibrasi."),
    dipakai: [
      { tabel: "equipment_rentals", kolom: "asset_id", pesan: "Alat ini punya riwayat sewa, jadi tidak bisa dihapus." },
      { tabel: "equipment_handovers", kolom: "asset_id", pesan: "Alat ini punya riwayat peminjaman, jadi tidak bisa dihapus." },
    ],
    sebelumUbah: (_c, n) => ({ ...n, kode_aset: String(n.kode_aset).toUpperCase() }),
  },
  sewa: {
    tabel: "equipment_rentals",
    sebutan: "Sewa alat",
    peran: ["pm", "finance", "direktur"],
    judul: (r) => `Sewa ${r.penyewa}`,
    isian: [
      { nama: "penyewa", label: "Penyewa", wajib: true },
      { nama: "mulai", label: "Mulai", tipe: "tanggal", wajib: true },
      { nama: "selesai", label: "Sampai", tipe: "tanggal", wajib: true },
      { nama: "tarif_harian", label: "Tarif per hari (Rp)", tipe: "rupiah", wajib: true, min: 1 },
    ],
    kunciUbah: selain(["draf", "aktif"], "Alat sudah kembali."),
    kunciHapus: selain(["draf", "aktif"], "Alat sudah kembali. Datanya disimpan sebagai riwayat."),
    sebelumUbah: (_c, n) => urutTanggal(n, "mulai", "selesai", "Tanggal kembali sebelum mulai."),
  },
  surat_jalan: {
    tabel: "delivery_notes",
    sebutan: "Surat jalan",
    peran: ["pm", "finance", "site_lead", "hse", "direktur"],
    judul: (r) => String(r.nomor),
    isian: [
      { nama: "tujuan", label: "Tujuan", wajib: true, lebar: "penuh" },
      { nama: "isi", label: "Isi kiriman", tipe: "panjang", wajib: true },
    ],
    kunciUbah: selain(["draf"], "Surat jalan sudah dikirim."),
    kunciHapus: selain(["draf"], "Surat jalan sudah dikirim."),
    sesudahHapus: async (ctx, r) => {
      if (r.mutation_id) await ctx.admin.from("stock_mutations").delete().eq("id", r.mutation_id);
    },
  },
  permintaan: {
    tabel: "material_requests",
    sebutan: "Permintaan barang",
    peran: ["pm", "hse", "site_lead", "direktur"],
    lingkup: "project_id",
    judul: (r) => String(r.nomor),
    isian: [
      {
        nama: "barang",
        label: "Barang",
        tipe: "baris",
        wajib: true,
        tambah: "Tambah barang",
        kolom: [
          { nama: "nama", label: "Nama barang", wajib: true },
          { nama: "qty", label: "Jumlah", tipe: "desimal", wajib: true, bawaan: "1" },
          { nama: "satuan", label: "Satuan", wajib: true, bawaan: "unit" },
        ],
      },
      { nama: "dibutuhkan", label: "Dibutuhkan tanggal", tipe: "tanggal" },
      { nama: "catatan", label: "Catatan", tipe: "panjang" },
    ],
    kunciUbah: selain(["menunggu"], "Permintaan sudah diputuskan."),
    kunciHapus: selain(["menunggu", "ditolak", "dibatalkan"], "Permintaan sudah disetujui atau dipesan."),
  },
  vendor_penawaran: {
    tabel: "vendor_quotes",
    sebutan: "Penawaran vendor",
    peran: ["pm", "finance", "direktur"],
    judul: (r) => String(r.vendor),
    isian: [
      { nama: "vendor", label: "Vendor", wajib: true },
      { nama: "nilai", label: "Total harga (Rp)", tipe: "rupiah", wajib: true, min: 1 },
      { nama: "waktu_hari", label: "Waktu kirim (hari)", tipe: "angka" },
      { nama: "catatan", label: "Catatan" },
    ],
    kunciUbah: (r) => (r.dipilih ? "Vendor ini sudah dipilih dan dibuatkan PO." : null),
    kunciHapus: (r) => (r.dipilih ? "Vendor ini sudah dipilih dan dibuatkan PO." : null),
  },
  kendaraan: {
    tabel: "vehicles",
    sebutan: "Kendaraan",
    peran: ["pm", "finance", "direktur"],
    judul: (r) => `${r.nama} (${r.nopol})`,
    isian: [
      { nama: "nama", label: "Nama/merek", wajib: true },
      { nama: "nopol", label: "Nomor polisi", wajib: true },
      { nama: "pajak_sampai", label: "Pajak berlaku sampai", tipe: "tanggal" },
      { nama: "kir_sampai", label: "KIR berlaku sampai", tipe: "tanggal" },
      { nama: "km", label: "KM saat ini", tipe: "angka", wajib: true },
      { nama: "servis_km", label: "Servis berikut di KM", tipe: "angka" },
    ],
    kunciUbah: (r) => (status(r) === "dipakai" ? "Kendaraan sedang dipakai. Ubah setelah dikembalikan." : null),
    kunciHapus: (r) => (status(r) === "dipakai" ? "Kendaraan sedang dipakai." : null),
    dipakai: [{ tabel: "vehicle_logs", kolom: "vehicle_id", pesan: "Kendaraan ini punya riwayat pemakaian, jadi tidak bisa dihapus." }],
    sebelumUbah: (_c, n) => ({ ...n, nopol: String(n.nopol).toUpperCase() }),
  },
  // ------------------------------------------------------------------ TIM
  pelatihan: {
    tabel: "trainings",
    sebutan: "Pelatihan",
    peran: ["hr", "hse", "direktur"],
    judul: (r) => String(r.judul),
    isian: [
      { nama: "judul", label: "Nama pelatihan / sertifikasi", wajib: true, lebar: "penuh" },
      { nama: "jadwal", label: "Tanggal", tipe: "tanggal" },
      { nama: "penyelenggara", label: "Penyelenggara" },
      { nama: "biaya", label: "Biaya (Rp)", tipe: "rupiah", kosongNol: true },
    ],
    kunciHapus: (r) => (status(r) === "selesai" ? "Pelatihan yang sudah selesai menjadi riwayat karyawan." : null),
  },
  kinerja: {
    tabel: "performance_reviews",
    sebutan: "Penilaian kinerja",
    peran: ["hr", "direktur"],
    judul: (r) => `Periode ${r.periode}`,
    isian: [
      { nama: "teknis", label: "Teknis", tipe: "pilih", wajib: true, opsi: NILAI, bilangan: true },
      { nama: "k3", label: "K3", tipe: "pilih", wajib: true, opsi: NILAI, bilangan: true },
      { nama: "disiplin", label: "Disiplin", tipe: "pilih", wajib: true, opsi: NILAI, bilangan: true },
      { nama: "kerjasama", label: "Kerja sama", tipe: "pilih", wajib: true, opsi: NILAI, bilangan: true },
      { nama: "catatan", label: "Catatan untuk karyawan", tipe: "panjang" },
    ],
    kunciUbah: () => null,
  },
  pengumuman: {
    tabel: "announcements",
    sebutan: "Pengumuman",
    peran: ["hr", "hse", "pm", "direktur"],
    judul: (r) => String(r.judul),
    isian: [
      { nama: "judul", label: "Judul", wajib: true, lebar: "penuh" },
      { nama: "isi", label: "Isi pengumuman", tipe: "panjang", wajib: true, maks: 2000 },
      { nama: "sampai", label: "Tampil sampai", tipe: "tanggal", petunjuk: "Kosongkan agar tampil terus" },
      { nama: "penting", label: "Tanda", tipe: "centang", petunjuk: "Tandai penting" },
    ],
  },
  lowongan: {
    tabel: "job_openings",
    sebutan: "Lowongan",
    peran: ["hr", "direktur"],
    judul: (r) => String(r.judul),
    isian: [
      { nama: "judul", label: "Posisi", wajib: true },
      { nama: "lokasi", label: "Lokasi", wajib: true },
      { nama: "jenis_kontrak", label: "Jenis kontrak", wajib: true },
      { nama: "kuota", label: "Kebutuhan (orang)", tipe: "angka", wajib: true, min: 1, maksAngka: 500 },
      { nama: "syarat_ak3", label: "Syarat", tipe: "centang", petunjuk: "Wajib punya sertifikat AK3" },
    ],
    dipakai: [{ tabel: "daily_worker_applications", kolom: "opening_id", pesan: "Sudah ada pelamar. Tutup lowongannya saja agar tidak tayang." }],
  },
  pelamar: {
    tabel: "daily_worker_applications",
    sebutan: "Pelamar",
    dataPribadi: { kolom: ["nama", "no_hp", "domisili", "pengalaman"], notifikasi: "Lamaran kerja baru dari website" },
    peran: ["hr", "direktur"],
    judul: (r) => String(r.nama),
    isian: [
      { nama: "nama", label: "Nama", wajib: true },
      { nama: "no_hp", label: "Nomor HP", tipe: "hp", wajib: true },
      { nama: "domisili", label: "Domisili", wajib: true },
      { nama: "punya_ak3", label: "Sertifikat", tipe: "centang", petunjuk: "Punya sertifikat AK3" },
      { nama: "pengalaman", label: "Pengalaman", tipe: "panjang" },
    ],
    sebelumUbah: (_c, n) => ({ ...n, no_hp: nomorHp(n.no_hp) }),
  },
  // ------------------------------------------------------------------ LAYANAN
  tiket: {
    tabel: "service_tickets",
    sebutan: "Tiket",
    peran: ["pm", "direktur"],
    lingkup: "project_id",
    judul: (r) => String(r.judul),
    isian: [
      { nama: "judul", label: "Gangguan", tipe: "panjang", wajib: true },
      { nama: "teknisi_nama", label: "Teknisi" },
    ],
    kunciUbah: (r) => (status(r) === "selesai" ? "Tiket sudah selesai." : null),
    kunciHapus: selain(["terbuka"], "Tiket sudah ditangani dan menjadi riwayat layanan klien."),
  },
  perawatan: {
    tabel: "maintenance_plans",
    sebutan: "Perawatan",
    peran: ["pm", "direktur"],
    lingkup: "project_id",
    judul: (r) => String(r.judul),
    isian: [
      { nama: "judul", label: "Nama perawatan", wajib: true, lebar: "penuh" },
      { nama: "interval_bulan", label: "Interval", tipe: "pilih", wajib: true, bilangan: true, opsi: [1, 2, 3, 4, 6, 12].map((n) => ({ nilai: String(n), label: `Tiap ${n} bulan` })) },
      { nama: "berikut", label: "Kunjungan berikut", tipe: "tanggal", wajib: true },
      { nama: "sampai", label: "Kontrak berakhir", tipe: "tanggal" },
      { nama: "nilai_per_kunjungan", label: "Nilai per kunjungan (Rp)", tipe: "rupiah", kosongNol: true },
    ],
  },
  aset: {
    tabel: "client_assets",
    sebutan: "Aset klien",
    peran: ["pm", "site_lead", "direktur"],
    peranHapus: ["pm", "direktur"],
    lingkup: "project_id",
    judul: (r) => String(r.nama),
    isian: [
      { nama: "nama", label: "Nama aset", wajib: true },
      { nama: "merek", label: "Merek" },
      { nama: "tipe", label: "Tipe / model" },
      { nama: "nomor_seri", label: "Nomor seri" },
      { nama: "lokasi", label: "Lokasi pasang" },
      { nama: "dipasang", label: "Tanggal pasang", tipe: "tanggal" },
      { nama: "garansi_sampai", label: "Garansi sampai", tipe: "tanggal" },
    ],
  },
  plts: {
    tabel: "plts_monthly_reports",
    sebutan: "Laporan produksi",
    peran: ["pm", "direktur"],
    lingkup: "project_id",
    judul: (r) => `Bulan ${String(r.bulan).slice(0, 7)}`,
    isian: [
      { nama: "produksi_kwh", label: "Produksi (kWh)", tipe: "angka", wajib: true },
      { nama: "target_kwh", label: "Target (kWh)", tipe: "angka", wajib: true, min: 1 },
      { nama: "tarif_kwh", label: "Tarif listrik per kWh (Rp)", tipe: "angka", wajib: true, min: 1 },
    ],
  },
  // ------------------------------------------------------------------ DOKUMEN
  // ------------------------------------------------------------------ Proyek dan orang
  proyek: {
    tabel: "projects",
    sebutan: "Proyek",
    peran: ["direktur"],
    judul: (r) => `${r.kode} · ${r.nama}`,
    isian: [],
    kunciHapus: selain(["rencana", "ditunda"], "Proyek yang berjalan atau selesai disimpan sebagai arsip. Pakai tombol Tunda atau Tandai selesai."),
    dipakai: [
      ...terpakai("Hapus dulu semua site di proyek ini.", ["sites", "project_id"]),
      ...terpakai(
        "Proyek ini sudah punya catatan (kontrak, tagihan, PO, dokumen, jadwal, atau mutu). Tandai selesai atau tunda saja.",
        ["kontrak_klien", "project_id"], ["invoices", "project_id"], ["purchase_orders", "project_id"], ["bast_handovers", "project_id"], ["arsip_dokumen", "project_id"],
        ["project_documents", "project_id"], ["project_tasks", "project_id"], ["project_budget", "project_id"], ["project_risks", "project_id"], ["meeting_minutes", "project_id"],
        ["itp_items", "project_id"], ["quality_findings", "project_id"], ["test_records", "project_id"], ["guarantees", "project_id"], ["letter_numbers", "project_id"],
        ["client_assets", "project_id"], ["maintenance_plans", "project_id"], ["plts_monthly_reports", "project_id"], ["service_tickets", "project_id"], ["material_requests", "project_id"],
        ["reimbursements", "project_id"], ["announcements", "project_id"], ["vehicle_logs", "project_id"], ["weekly_reports", "project_id"],
      ),
    ],
    sesudahHapus: async (ctx, r) => {
      const foto = (Array.isArray(r.foto) ? r.foto : []) as string[];
      if (foto.length) await ctx.admin.storage.from("fieldops-media").remove(foto);
    },
  },
  site: {
    tabel: "sites",
    sebutan: "Site",
    peran: ["pm", "direktur"],
    lingkup: "project_id",
    judul: (r) => String(r.nama),
    isian: [],
    dipakai: terpakai(
      "Site ini sudah punya catatan (penugasan, absen, laporan, atau K3), jadi tidak bisa dihapus.",
      ["assignments", "site_id"], ["attendance", "site_id"], ["absen_manual", "site_id"], ["team_attendance_batches", "site_id"], ["daily_reports", "site_id"], ["timesheets", "site_id"],
      ["dana_operasional", "site_id"], ["fit_to_work_checks", "site_id"], ["incidents", "site_id"], ["inspections", "site_id"], ["toolbox_meetings", "site_id"], ["work_permits", "site_id"],
      ["outage_windows", "site_id"], ["sos_events", "site_id"], ["material_requests", "site_id"], ["test_records", "site_id"], ["payroll_line_sites", "site_id"], ["location_anomalies", "site_id"], ["tarif_site", "site_id"],
    ),
  },
  karyawan: {
    tabel: "employees",
    sebutan: "Akun",
    peran: ["hr", "direktur"],
    judul: (r) => String(r.nama),
    isian: [],
    kunciHapus: (r) => (r.auth_user_id ? "Akunnya sudah pernah dibuat. Nonaktifkan saja agar riwayatnya tetap ada." : null),
    dipakai: [
      ...terpakai("Cabut dulu peran atau tautan proyeknya.", ["user_roles", "employee_id"]),
      ...terpakai(
        "Orang ini sudah punya riwayat kerja. Nonaktifkan saja.",
        ["assignments", "employee_id"], ["attendance", "employee_id"], ["absen_manual", "employee_id"], ["daily_reports", "employee_id"], ["requests", "employee_id"], ["reimbursements", "employee_id"],
        ["payroll_lines", "employee_id"], ["salary_components", "employee_id"], ["kasbon", "employee_id"], ["certificates", "employee_id"], ["trainings", "employee_id"], ["performance_reviews", "employee_id"],
        ["incidents", "pelapor_id"], ["toolbox_meetings", "pemimpin_id"], ["inspections", "petugas_id"], ["work_permits", "pemasang_id"], ["dana_operasional", "diajukan_oleh"],
        ["equipment_assets", "dipegang_oleh"], ["equipment_handovers", "employee_id"], ["vehicles", "dipegang_oleh"], ["vehicle_logs", "employee_id"],
      ),
    ],
  },
  timesheet: {
    tabel: "timesheets",
    sebutan: "Timesheet",
    peran: ["pm", "site_lead", "direktur"],
    lingkup: "site_id",
    judul: (r) => `${String(r.tanggal)} · ${String(r.pengawas_nama)}`,
    isian: [],
    kunciHapus: (r) => (Date.now() - Date.parse(String(r.created_at)) < 86_400_000 ? null : "Timesheet bertanda tangan pengawas disimpan sebagai bukti setelah 24 jam."),
  },
  survei: {
    tabel: "roof_surveys",
    sebutan: "Survei atap",
    peran: ["pm", "finance", "direktur"],
    judul: (r) => String(r.nama_lokasi),
    isian: [
      { nama: "nama_lokasi", label: "Lokasi", wajib: true, lebar: "penuh" },
      { nama: "klien", label: "Klien" },
      { nama: "luas_atap_m2", label: "Luas atap (m²)", tipe: "desimal", wajib: true, min: 1 },
      { nama: "jenis_atap", label: "Jenis atap", wajib: true },
      { nama: "orientasi", label: "Arah hadap", wajib: true },
      { nama: "kemiringan_deg", label: "Kemiringan (derajat)", tipe: "desimal", kosongNol: true, maksAngka: 90 },
      { nama: "catatan", label: "Catatan", tipe: "panjang" },
    ],
  },
  pengajuan: {
    tabel: "requests",
    sebutan: "Pengajuan",
    peran: ["hr", "direktur"],
    bisaBuat: true,
    judul: (r) => `${String(r.jenis)} · ${tglWib(r.mulai)}`,
    isian: [
      { nama: "employee_id", label: "Karyawan", tipe: "pilih", sumber: "karyawan", wajib: true, hanyaBuat: true, lebar: "penuh" },
      { nama: "jenis", label: "Jenis", tipe: "pilih", wajib: true, bawaan: "cuti", opsi: pilih({ cuti: "Cuti", izin: "Izin atau sakit", lembur: "Lembur", sppd: "Perjalanan dinas" }) },
      { nama: "jam", label: "Jam lembur", tipe: "desimal", petunjuk: "Isi hanya untuk lembur", maksAngka: 24 },
      { nama: "mulai", label: "Mulai", tipe: "tanggal", wajib: true, bawaan: "hari-ini" },
      { nama: "selesai", label: "Selesai", tipe: "tanggal", petunjuk: "Kosongkan bila satu hari" },
      { nama: "alasan", label: "Alasan", tipe: "panjang", wajib: true, maks: 500 },
    ],
    kunciUbah: selain(["menunggu"], "Pengajuan ini sudah diputuskan."),
    kunciHapus: (r) =>
      status(r) === "menunggu" || (status(r) === "disetujui" && r.jenis !== "lembur" && tglWib(r.mulai) > hariIni())
        ? null
        : "Pengajuan yang sudah diputuskan dan sudah berjalan disimpan sebagai riwayat.",
    sebelumBuat: async (ctx, n) => ({ ...(await susunPengajuan(ctx, n)), status: "menunggu" }),
    sebelumUbah: (ctx, n, lama) => susunPengajuan(ctx, n, lama),
    sesudahBuat: async (ctx, _id, n) => {
      await kabari(ctx, [String(n.employee_id)], "persetujuan", "Pengajuan dicatat kantor", `${n.jenis} mulai ${tglWib(n.mulai)}: ${n.alasan}. Menunggu persetujuan.`);
    },
    sesudahHapus: async (ctx, lama) => {
      if (lama.status === "disetujui" && lama.jenis === "cuti") {
        const { data: e } = await ctx.admin.from("employees").select("sisa_cuti").eq("id", String(lama.employee_id)).maybeSingle();
        await ctx.admin.from("employees").update({ sisa_cuti: Number(e?.sisa_cuti ?? 0) + hitungHariCuti(String(lama.mulai), String(lama.selesai ?? lama.mulai)) }).eq("id", String(lama.employee_id));
      }
      if (lama.employee_id !== ctx.pegawai.id) await kabari(ctx, [String(lama.employee_id)], "persetujuan", "Pengajuan dibatalkan", `${lama.jenis} mulai ${tglWib(lama.mulai)} dibatalkan kantor.`);
    },
  },
  kasbon: {
    tabel: "kasbon",
    sebutan: "Kasbon",
    peran: ["hr", "finance", "direktur"],
    judul: (r) => String(r.alasan),
    isian: [
      { nama: "nominal", label: "Nominal", tipe: "rupiah", wajib: true, min: 1, maksAngka: 1_000_000_000 },
      { nama: "tenor_bulan", label: "Dicicil berapa bulan", tipe: "pilih", wajib: true, bilangan: true, opsi: Array.from({ length: 24 }, (_, i) => ({ nilai: String(i + 1), label: `${i + 1} bulan` })) },
      { nama: "tanggal", label: "Tanggal", tipe: "tanggal", wajib: true },
      { nama: "alasan", label: "Keperluan", tipe: "panjang", wajib: true, maks: 500 },
    ],
    kunciUbah: selain(["menunggu"], "Kasbon ini sudah diputuskan."),
    kunciHapus: selain(["menunggu"], "Kasbon yang sudah diputuskan disimpan sebagai riwayat."),
    sebelumUbah: (_c, n) => ({ ...n, cicilan: Math.ceil(Number(n.nominal) / Number(n.tenor_bulan)) }),
  },

  // ------------------------------------------------------------------ Kontrak dan kas
  kontrak: {
    tabel: "kontrak_klien",
    sebutan: "Kontrak",
    peran: ["finance", "direktur"],
    judul: (r) => `${r.klien_nama} · PO ${r.nomor_po}`,
    isian: [
      { nama: "klien_nama", label: "Nama klien", wajib: true },
      { nama: "klien_kode", label: "Kode klien", wajib: true, petunjuk: "2 sampai 10 huruf atau angka, dipakai di nomor invoice" },
      { nama: "klien_alamat", label: "Alamat penagihan", tipe: "panjang", wajib: true, maks: 500 },
      { nama: "klien_npwp", label: "NPWP" },
      { nama: "project_id", label: "Proyek", tipe: "pilih", sumber: "proyek" },
      { nama: "kontak_nama", label: "Nama kontak" },
      { nama: "kontak_hp", label: "HP kontak" },
      { nama: "nomor_po", label: "Nomor PO", wajib: true },
      { nama: "tanggal_po", label: "Tanggal PO", tipe: "tanggal", wajib: true },
      { nama: "judul", label: "Judul", wajib: true, lebar: "penuh" },
      { nama: "pekerjaan", label: "Uraian pekerjaan", tipe: "panjang", wajib: true, maks: 400 },
      { nama: "lokasi", label: "Lokasi" },
      { nama: "termin_hari", label: "Jatuh tempo (hari)", tipe: "angka", wajib: true, maksAngka: 365 },
      { nama: "ppn_persen", label: "PPN (%)", tipe: "desimal", wajib: true, maksAngka: 100 },
      { nama: "dpp_pembilang", label: "DPP pembilang", tipe: "angka", wajib: true, min: 1, maksAngka: 100 },
      { nama: "dpp_penyebut", label: "DPP penyebut", tipe: "angka", wajib: true, min: 1, maksAngka: 100 },
    ],
    kunciUbah: (r) => (status(r) === "selesai" ? "Kontrak ini sudah ditandai selesai. Buka kembali kontraknya untuk mengubah." : null),
    dipakai: terpakai("Kontrak ini sudah punya tagihan atau dokumen. Hapus dulu isinya, atau tandai selesai.", ["invoices", "kontrak_id"], ["arsip_dokumen", "kontrak_id"]),
    sebelumUbah: async (ctx, n, lama) => {
      const kode = String(n.klien_kode).toUpperCase();
      if (!/^[A-Z0-9]{2,10}$/.test(kode)) throw new GalatApi(422, "Kode klien 2 sampai 10 huruf atau angka.", "data_tidak_valid");
      const pajakBeda = ["ppn_persen", "dpp_pembilang", "dpp_penyebut"].some((x) => Number(n[x]) !== Number(lama[x]));
      if ((pajakBeda || kode !== lama.klien_kode) && (await adaTagihan(ctx, lama.id))) throw new GalatApi(409, "Kode klien dan pajak tidak bisa diganti karena tagihan sudah dibuat dari kontrak ini.", "terkunci");
      return { ...n, klien_kode: kode };
    },
  },
  kontrak_item: {
    tabel: "kontrak_item",
    sebutan: "Item PO",
    peran: ["finance", "direktur"],
    bisaBuat: true,
    judul: (r) => String(r.judul),
    isian: [
      { nama: "kontrak_id", label: "Kontrak", tipe: "sembunyi", wajib: true, hanyaBuat: true },
      { nama: "judul", label: "Item", wajib: true, lebar: "penuh" },
      { nama: "uraian", label: "Uraian", tipe: "panjang", maks: 500 },
      { nama: "qty", label: "Jumlah", tipe: "desimal", wajib: true, min: 0.0001, maksAngka: 1e9 },
      { nama: "satuan", label: "Satuan", wajib: true, maks: 20 },
      { nama: "harga_satuan", label: "Harga satuan", tipe: "rupiah", wajib: true, maksAngka: 1e13 },
    ],
    kunciData: async (ctx, r) => ((await adaTagihan(ctx, r.kontrak_id)) ? "Tagihan sudah dibuat dari kontrak ini, jadi nilai PO tidak bisa diubah. Hapus dulu draf tagihannya." : null),
    sebelumBuat: async (ctx, n) => {
      const { data: k } = await ctx.admin.from("kontrak_klien").select("id, status").eq("id", String(n.kontrak_id)).maybeSingle();
      if (!k || k.status !== "berjalan") throw new GalatApi(409, "Kontrak tidak ditemukan atau sudah selesai.", "terkunci");
      if (await adaTagihan(ctx, n.kontrak_id)) throw new GalatApi(409, "Tagihan sudah dibuat dari kontrak ini, jadi item tidak bisa ditambah.", "terkunci");
      const { data } = await ctx.admin.from("kontrak_item").select("urut").eq("kontrak_id", String(n.kontrak_id));
      return { ...n, urut: Math.max(0, ...(data ?? []).map((x) => Number(x.urut))) + 1 };
    },
  },
  tagihan: {
    tabel: "invoices",
    sebutan: "Tagihan",
    peran: ["finance", "direktur"],
    judul: (r) => String(r.nomor),
    bisaHapus: false,
    isian: [
      { nama: "keterangan", label: "Keterangan", tipe: "panjang", wajib: true, maks: 500 },
      { nama: "jatuh_tempo", label: "Jatuh tempo", tipe: "tanggal", wajib: true },
      { nama: "nomor_faktur", label: "Nomor faktur pajak" },
    ],
    kunciUbah: (r) => (r.batal_at ? "Tagihan ini sudah dibatalkan." : status(r) === "lunas" ? "Tagihan ini sudah lunas." : null),
    sebelumUbah: (_c, n, lama) => (lama.status === "lewat_tempo" && String(n.jatuh_tempo) >= hariIni() ? { ...n, status: "terkirim" } : n),
  },
  mutasi_bank: {
    tabel: "bank_transactions",
    sebutan: "Mutasi bank",
    peran: ["finance", "direktur"],
    bisaBuat: true,
    judul: (r) => String(r.keterangan),
    isian: [
      { nama: "tanggal", label: "Tanggal", tipe: "tanggal", wajib: true, bawaan: "hari-ini" },
      { nama: "arah", label: "Arah", tipe: "pilih", wajib: true, bawaan: "masuk", opsi: pilih({ masuk: "Masuk", keluar: "Keluar" }) },
      { nama: "nominal", label: "Nominal", tipe: "rupiah", wajib: true, min: 1 },
      { nama: "referensi_no", label: "Nomor tagihan terkait" },
      { nama: "keterangan", label: "Keterangan", wajib: true, lebar: "penuh" },
    ],
    kunciUbah: (r) => (status(r) === "cocok" ? "Mutasi ini sudah cocok dengan tagihan." : null),
    kunciHapus: (r) => (status(r) === "cocok" ? "Mutasi ini sudah cocok dengan tagihan." : null),
    sebelumBuat: async (_c, n) => ({ ...n, status: "manual" }),
  },
  template_uji: {
    tabel: "test_templates",
    sebutan: "Template uji",
    peran: ["pm", "direktur"],
    bisaBuat: true,
    judul: (r) => String(r.nama),
    isian: [
      { nama: "nama", label: "Nama template", wajib: true, lebar: "penuh" },
      { nama: "deskripsi", label: "Keterangan", lebar: "penuh" },
      { nama: "batas_galat", label: "Batas galat umum (%)", tipe: "desimal", wajib: true, bawaan: "0,5" },
      {
        nama: "kolom",
        label: "Yang diukur",
        tipe: "baris",
        wajib: true,
        tambah: "Tambah pengukuran",
        kolom: [
          { nama: "label", label: "Nama pengukuran", wajib: true, petunjuk: "Contoh: Tahanan isolasi HV–G" },
          { nama: "jenis", label: "Cara menilai", tipe: "pilih", wajib: true, bawaan: "min", opsi: pilih({ min: "Minimal", maks: "Maksimal", rasio: "Mendekati nilai nominal", pilihan: "Sesuai / tidak sesuai", ip: "Hitung indeks polarisasi (minimal)", isolasi_suhu: "Hitung tahanan isolasi 20 °C (minimal, MΩ)", rasio_tap: "Hitung rasio per tap (galat maks. %)", waktu_rele: "Hitung waktu trip relai (galat maks. %)" }) },
          { nama: "angka", label: "Angka acuan", tipe: "desimal" },
          { nama: "satuan", label: "Satuan" },
        ],
      },
    ],
    kunciUbah: (r) => (Number(r.dipakai) > 0 ? "Template ini sudah dipakai untuk laporan uji. Buat template baru agar hasil lama tetap sama." : null),
    kunciHapus: (r) => (Number(r.dipakai) > 0 ? "Template ini sudah dipakai untuk laporan uji." : null),
    dipakai: [{ tabel: "test_records", kolom: "template_id", pesan: "Template ini sudah dipakai untuk laporan uji." }],
    sebelumBuat: async (_c, n) => ({ ...n, kolom: susunKolomUji(n.kolom as Baris[], []), status: "draf", dipakai: 0 }),
    sebelumUbah: (_c, n, lama) => ({ ...n, kolom: susunKolomUji(n.kolom as Baris[], (lama.kolom as Baris[]) ?? []) }),
  },
};

function susunKolomUji(baris: Baris[], lama: Baris[]) {
  return baris.map((b, i) => {
    const jenis = String(b.jenis);
    const angka = b.angka as number | null;
    if (jenis !== "pilihan" && angka == null) throw new GalatApi(422, `Angka acuan untuk "${b.label}" belum diisi.`, "data_tidak_valid");
    const asal = lama.find((l) => l.label === b.label && l.jenis === jenis);
    const dasar = { ...(asal ?? {}), kode: (asal?.kode as string) ?? `k${i + 1}_${String(b.label).toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 24)}`, label: b.label, jenis, satuan: b.satuan ?? "" };
    if (jenis === "pilihan") return { ...dasar, pilihan: (asal?.pilihan as string[]) ?? ["Sesuai", "Tidak sesuai"], lulusJika: (asal?.lulusJika as string) ?? "Sesuai" };
    return jenis === "rasio" ? { ...dasar, nominal: angka } : { ...dasar, batas: angka };
  });
}

// ---------------------------------------------------------------------- mesin

function terpakai(pesan: string, ...pasangan: [string, string][]) {
  return pasangan.map(([tabel, kolom]) => ({ tabel, kolom, pesan }));
}

const adaTagihan = async (ctx: Konteks, kontrakId: unknown) => {
  const { data } = await ctx.admin.from("invoices").select("id").eq("kontrak_id", String(kontrakId)).is("batal_at", null).limit(1);
  return Boolean(data?.length);
};

/** Pengajuan disimpan sebagai awal dan akhir hari WIB, sama dengan yang dikirim aplikasi. */
async function susunPengajuan(ctx: Konteks, n: Baris, lama?: Baris): Promise<Baris> {
  const mulai = String(n.mulai);
  const selesai = String(n.selesai ?? n.mulai);
  if (selesai < mulai) throw new GalatApi(422, "Tanggal selesai sebelum tanggal mulai.", "data_tidak_valid");
  if (n.jenis === "lembur") {
    if (!(Number(n.jam) > 0)) throw new GalatApi(422, "Jumlah jam lembur belum diisi.", "data_tidak_valid");
    // Jam masuk dan pulang dari absen tetap dipakai selama tanggalnya tidak diganti.
    if (lama?.jenis === "lembur" && tglWib(lama.mulai) === mulai) return { ...n, mulai: lama.mulai, selesai: lama.selesai };
  }
  if (n.jenis === "cuti") {
    const { data: e } = await ctx.admin.from("employees").select("sisa_cuti").eq("id", String(n.employee_id ?? lama?.employee_id)).maybeSingle();
    const hari = hitungHariCuti(mulai, selesai);
    if (hari > Number(e?.sisa_cuti ?? 0)) throw new GalatApi(422, `Sisa cuti ${Number(e?.sisa_cuti ?? 0)} hari, pengajuan ${hari} hari.`, "cuti_kurang");
  }
  return { ...n, jam: n.jenis === "lembur" ? n.jam : null, mulai: `${mulai}T00:00:00+07:00`, selesai: `${selesai}T23:59:59+07:00` };
}

const WIB = 7 * 3_600_000;
const keWaktuLokal = (iso: string) => new Date(Date.parse(iso) + WIB).toISOString().slice(0, 16);
/** Tanggal polos dipakai apa adanya; waktu lengkap dibaca sebagai tanggal WIB. */
const tglWib = (v: unknown) => (String(v).includes("T") ? keWaktuLokal(String(v)).slice(0, 10) : String(v).slice(0, 10));
const hariIni = () => new Date(Date.now() + WIB).toISOString().slice(0, 10);

function salah(label: string, pesan = "belum diisi"): never {
  throw new GalatApi(422, `${label} ${pesan}.`, "data_tidak_valid");
}

/** Memeriksa satu isian dari form dan mengubahnya ke bentuk yang disimpan. */
function bacaIsian(i: IsianKelola, mentah: unknown): unknown {
  if (i.tipe === "centang") return mentah === true || mentah === "ya";
  if (i.tipe === "banyak") {
    const v = Array.isArray(mentah) ? [...new Set(mentah.map(String))].filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 300) : [];
    if (i.wajib && !v.length) salah(i.label);
    return v;
  }
  if (i.tipe === "baris") {
    const v = Array.isArray(mentah) ? (mentah as Baris[]).slice(0, 60).map((b) => Object.fromEntries((i.kolom ?? []).map((k) => [k.nama, bacaIsian(k, b?.[k.nama])]))) : [];
    if (i.wajib && !v.length) salah(i.label);
    return v;
  }
  const s = String(mentah ?? "").trim();
  if (!s) {
    if (i.wajib) salah(i.label);
    return i.kosongNol ? 0 : null;
  }
  switch (i.tipe) {
    case "sembunyi":
      if (!/^[0-9a-f-]{36}$/i.test(s)) salah(i.label, "tidak valid");
      return s;
    case "angka":
    case "rupiah":
    case "desimal": {
      const n = i.tipe === "desimal" ? Number(s.replace(",", ".")) : Number(s.replace(/\./g, ""));
      if (!Number.isFinite(n) || (i.tipe !== "desimal" && !Number.isInteger(n))) salah(i.label, "harus berupa angka");
      if (n < (i.min ?? 0)) salah(i.label, `minimal ${i.min ?? 0}`);
      if (n > (i.maksAngka ?? 1_000_000_000_000)) salah(i.label, "terlalu besar");
      return n;
    }
    case "tanggal":
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s))) salah(i.label, "tidak valid");
      return s;
    case "waktu": {
      const t = Date.parse(`${s}:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) || Number.isNaN(t)) salah(i.label, "tidak valid");
      return new Date(t - WIB).toISOString();
    }
    case "email":
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) salah(i.label, "tidak valid");
      return s;
    case "pilih":
      if (i.sumber ? !/^[0-9a-f-]{36}$/i.test(s) : !i.opsi?.some((o) => o.nilai === s)) salah(i.label, "tidak valid");
      return i.bilangan ? Number(s) : s;
    default:
      if (s.length > (i.maks ?? (i.tipe === "panjang" ? 1000 : 200))) salah(i.label, "terlalu panjang");
      return s;
  }
}

function tampilIsian(i: IsianKelola, v: unknown): unknown {
  if (i.tipe === "centang") return v ? "ya" : "";
  if (i.tipe === "banyak") return Array.isArray(v) ? v : [];
  if (i.tipe === "baris") return (Array.isArray(v) ? (v as Baris[]) : []).map((b) => Object.fromEntries((i.kolom ?? []).map((k) => [k.nama, tampilIsian(k, b[k.nama])])));
  if (v == null || v === "-") return "";
  if (i.tipe === "waktu") return keWaktuLokal(String(v));
  if (i.tipe === "tanggal") return tglWib(v);
  if (i.tipe === "desimal") return String(v).replace(".", ",");
  return String(v);
}

async function proyekBaris(ctx: Konteks, a: Aturan, r: Baris): Promise<string | null | undefined> {
  if (!a.lingkup) return undefined;
  if (a.lingkup === "project_id") return (r.project_id as string | null) ?? null;
  const { data } = await ctx.admin.from("sites").select("project_id").eq("id", String(r.site_id ?? "")).maybeSingle();
  if (!data) throw new GalatApi(404, "Site tidak ditemukan.", "tidak_ada");
  return (data.project_id as string | null) ?? null;
}

async function opsiSumber(ctx: Konteks, peran: Peran[], sumber: NonNullable<IsianKelola["sumber"]>) {
  if (sumber === "karyawan") {
    const { data } = await ctx.admin.from("employees").select("id, nama, jabatan").eq("jenis", "internal").eq("aktif", true).order("nama");
    return (data ?? []).map((e) => ({ nilai: e.id as string, label: e.jabatan ? `${e.nama} · ${e.jabatan}` : String(e.nama) }));
  }
  const { data: proyek } = await ctx.admin.from("projects").select("id, kode, nama, status").neq("status", "selesai").order("kode");
  const boleh = (proyek ?? []).filter((p) => punyaPeran(ctx, peran, p.id as string));
  if (sumber === "proyek") return boleh.map((p) => ({ nilai: p.id as string, label: `${p.kode} · ${p.nama}` }));
  const kode = new Map(boleh.map((p) => [p.id as string, p.kode as string]));
  const { data: sites } = await ctx.admin.from("sites").select("id, nama, project_id").order("nama");
  return (sites ?? []).filter((s) => kode.has(s.project_id as string)).map((s) => ({ nilai: s.id as string, label: String(s.nama) }));
}

/** Untuk halaman: tombol hanya tampil bagi yang boleh. */
export function bolehKelola(ctx: Konteks, jenis: JenisKelola, projectId?: string | null) {
  return ctx.pegawai.jenis === "internal" && punyaPeran(ctx, ATURAN[jenis].peran, projectId);
}

function aturan(jenis: string): Aturan {
  if (!Object.hasOwn(ATURAN, jenis)) throw new GalatApi(400, "Jenis data tidak dikenal.", "aksi_tidak_dikenal");
  return ATURAN[jenis as JenisKelola];
}

async function ambilBaris(ctx: Konteks, a: Aturan, id: string, peran: Peran[]) {
  const { data } = await ctx.admin.from(a.tabel).select("*").eq("id", id).maybeSingle();
  if (!data) throw new GalatApi(404, "Data tidak ditemukan. Mungkin sudah dihapus.", "tidak_ada");
  const r = data as Baris;
  const pid = await proyekBaris(ctx, a, r);
  wajibPeran(ctx, peran, pid);
  if (a.milik && r[a.milik] !== ctx.pegawai.id) throw new GalatApi(403, "Hanya pengaju yang bisa mengubahnya. Penyetuju cukup menyetujui atau menolak.", "tanpa_hak");
  if (a.tabel === "performance_reviews" && r.employee_id === ctx.pegawai.id) throw new GalatApi(403, "Penilaian diri sendiri diubah oleh penilai lain.", "tanpa_hak");
  return { r, pid };
}

async function alasanKunci(ctx: Konteks, a: Aturan, r: Baris) {
  return a.kunciUbah?.(r) ?? (a.isian.length ? ((await a.kunciData?.(ctx, r)) ?? null) : null);
}

async function alasanHapus(ctx: Konteks, a: Aturan, r: Baris) {
  if (a.bisaHapus === false) return "Data ini tidak bisa dihapus agar penomorannya tetap urut.";
  const k = a.kunciHapus?.(r);
  if (k) return k;
  for (const p of a.dipakai ?? []) {
    const { data, error } = await ctx.admin.from(p.tabel).select(p.kolom).eq(p.kolom, r.id).limit(1);
    if (error) galatDb(error, "Pemakaian data gagal diperiksa.");
    if (data?.length) return p.pesan;
  }
  return (await a.kunciData?.(ctx, r)) ?? null;
}

async function catat(ctx: Konteks, aksi: string, tabel: string, baru: unknown) {
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi, tabel, data_baru: baru });
}

export async function bacaKelola(ctx: Konteks, jenis: string, id?: string | null): Promise<DataKelola> {
  wajibInternal(ctx);
  const a = aturan(jenis);
  let r: Baris | null = null;
  if (id) r = (await ambilBaris(ctx, a, id, a.peran)).r;
  else {
    if (!a.bisaBuat) throw new GalatApi(400, "Data ini punya form tersendiri.", "aksi_tidak_dikenal");
    wajibPeran(ctx, a.peran);
  }
  const dipakaiIsian = a.isian.filter((i) => !id || !i.hanyaBuat);
  const sumber = new Map<string, { nilai: string; label: string }[]>();
  for (const s of new Set(dipakaiIsian.map((i) => i.sumber).filter((x) => x !== undefined))) sumber.set(s, await opsiSumber(ctx, a.peran, s));
  const isian = dipakaiIsian.map((i) => (i.sumber ? { ...i, opsi: sumber.get(i.sumber) } : i));
  const nilai: Record<string, unknown> = {};
  for (const i of isian) {
    if (r) {
      let v = r[i.nama];
      if (jenis === "template_uji" && i.nama === "kolom") v = (Array.isArray(v) ? (v as Baris[]) : []).map((k) => ({ ...k, angka: k.nominal ?? k.batas ?? null }));
      if (jenis === "inspeksi" && i.nama === "butir" && Array.isArray(v)) v = (v as unknown[]).map((b) => (typeof b === "string" ? { butir: b, ok: true } : b));
      nilai[i.nama] = tampilIsian(i, v);
      // Pilihan lama yang sudah tidak ada di daftar tetap ditampilkan agar tidak hilang saat disimpan.
      if (i.tipe === "pilih" && nilai[i.nama] && !i.opsi?.some((o) => o.nilai === nilai[i.nama])) i.opsi = [...(i.opsi ?? []), { nilai: String(nilai[i.nama]), label: i.sumber ? "Pilihan saat ini" : String(nilai[i.nama]) }];
    } else if (i.tipe === "baris") nilai[i.nama] = [];
    else if (i.tipe === "banyak") nilai[i.nama] = [];
    else nilai[i.nama] = i.bawaan === "kini" ? keWaktuLokal(new Date().toISOString()) : i.bawaan === "hari-ini" ? hariIni() : i.bawaan === "saya" ? ctx.pegawai.id : (i.bawaan ?? "");
  }
  const bolehHapus = r ? punyaPeran(ctx, a.peranHapus ?? a.peran, await proyekBaris(ctx, a, r)) : false;
  return {
    sebutan: a.sebutan,
    judul: r ? a.judul(r) : null,
    isian,
    nilai,
    kunciUbah: r ? await alasanKunci(ctx, a, r) : null,
    kunciHapus: r && bolehHapus ? await alasanHapus(ctx, a, r) : null,
    bisaHapus: bolehHapus && a.bisaHapus !== false,
  };
}

function rapikan(a: Aturan, nilai: Baris, membuat: boolean) {
  const n: Baris = {};
  for (const i of a.isian) if (membuat || !i.hanyaBuat) n[i.nama] = bacaIsian(i, nilai[i.nama]);
  return n;
}

export async function buatKelola(ctx: Konteks, jenis: string, nilai: Baris) {
  wajibInternal(ctx);
  const a = aturan(jenis);
  if (!a.bisaBuat) throw new GalatApi(400, "Data ini punya form tersendiri.", "aksi_tidak_dikenal");
  let n = rapikan(a, nilai, true);
  const pid = a.lingkup ? await proyekBaris(ctx, a, n) : ((n.project_id as string | undefined) ?? undefined);
  wajibPeran(ctx, a.peran, pid);
  if (a.sebelumBuat) n = await a.sebelumBuat(ctx, n);
  const { data, error } = await ctx.admin.from(a.tabel).insert(n).select("id").single();
  if (error || !data) galatDb(error, `${a.sebutan} gagal disimpan.`);
  const id = data!.id as string;
  await catat(ctx, `${jenis.toUpperCase()}_BUAT`, a.tabel, { id, ...n });
  await a.sesudahBuat?.(ctx, id, n, pid ?? null);
  return { id, nomor: n.nomor ?? null };
}

export async function ubahKelola(ctx: Konteks, jenis: string, id: string, nilai: Baris) {
  wajibInternal(ctx);
  const a = aturan(jenis);
  const { r } = await ambilBaris(ctx, a, id, a.peran);
  const k = a.isian.length ? await alasanKunci(ctx, a, r) : "Data ini diubah lewat formnya sendiri.";
  if (k) throw new GalatApi(409, k, "terkunci");
  let n = rapikan(a, nilai, false);
  // Memindahkan data ke site/proyek lain butuh peran di tujuan juga.
  if (a.lingkup && n[a.lingkup] && n[a.lingkup] !== r[a.lingkup]) wajibPeran(ctx, a.peran, await proyekBaris(ctx, a, n));
  if (a.sebelumUbah) n = await a.sebelumUbah(ctx, n, r);
  let q = ctx.admin.from(a.tabel).update(n).eq("id", id);
  if (typeof r.status === "string") q = q.eq("status", r.status);
  const { data, error } = await q.select("id");
  if (error) galatDb(error, `${a.sebutan} gagal disimpan.`);
  if (!data?.length) throw new GalatApi(409, "Data baru saja diubah orang lain. Muat ulang halaman.", "sudah_diputuskan");
  const sebelum = Object.fromEntries(Object.keys(n).filter((x) => JSON.stringify(n[x]) !== JSON.stringify(r[x])).map((x) => [x, r[x]]));
  await catat(ctx, `${jenis.toUpperCase()}_UBAH`, a.tabel, { id, sebelum, sesudah: Object.fromEntries(Object.keys(sebelum).map((x) => [x, n[x]])) });
  return { id };
}

function tanpaKolom(nilai: unknown, kolom: string[]): unknown {
  if (Array.isArray(nilai)) return nilai.map((v) => tanpaKolom(v, kolom));
  if (!nilai || typeof nilai !== "object") return nilai;
  return Object.fromEntries(Object.entries(nilai).filter(([k]) => !kolom.includes(k)).map(([k, v]) => [k, tanpaKolom(v, kolom)]));
}

/** Menghapus nama dan kontak orang yang datanya baru dihapus dari catatan perubahan lama dan notifikasi. */
async function bersihkanJejakPribadi(ctx: Konteks, a: Aturan, r: Baris) {
  const { kolom, notifikasi } = a.dataPribadi!;
  const { data: jejak } = await ctx.admin.from("audit_log").select("id, data_lama, data_baru").eq("tabel", a.tabel).like("data_baru", `%${String(r.id)}%`);
  for (const j of jejak ?? []) {
    await ctx.admin.from("audit_log").update({ data_lama: tanpaKolom(j.data_lama, kolom), data_baru: tanpaKolom(j.data_baru, kolom) }).eq("id", j.id);
  }
  const { data: notif } = await ctx.admin.from("notifications").select("id, isi").eq("judul", notifikasi);
  const milik = (notif ?? []).filter((x) => String(x.isi).startsWith(String(r.nama))).map((x) => x.id as string);
  if (milik.length) await ctx.admin.from("notifications").delete().in("id", milik);
}

export async function hapusKelola(ctx: Konteks, jenis: string, id: string) {
  wajibInternal(ctx);
  const a = aturan(jenis);
  const { r } = await ambilBaris(ctx, a, id, a.peranHapus ?? a.peran);
  const k = await alasanHapus(ctx, a, r);
  if (k) throw new GalatApi(409, k, "terkunci");
  let q = ctx.admin.from(a.tabel).delete().eq("id", id);
  if (typeof r.status === "string") q = q.eq("status", r.status);
  const { error } = await q;
  if (error) galatDb(error, "Data masih dipakai catatan lain, jadi tidak bisa dihapus.");
  const { data: sisa } = await ctx.admin.from(a.tabel).select("id").eq("id", id).maybeSingle();
  if (sisa) throw new GalatApi(409, "Data baru saja diubah orang lain. Muat ulang halaman.", "sudah_diputuskan");
  await catat(ctx, `${jenis.toUpperCase()}_HAPUS`, a.tabel, a.dataPribadi ? tanpaKolom(r, a.dataPribadi.kolom) : r);
  if (a.dataPribadi) await bersihkanJejakPribadi(ctx, a, r);
  await a.sesudahHapus?.(ctx, r);
  return { id };
}

/** Pencabutan izin kerja oleh HSE bila pemasang gembok tidak bisa menandainya sendiri. */
export async function cabutIzinKerja(ctx: Konteks, id: string, alasan: string) {
  wajibInternal(ctx);
  const { r } = await ambilBaris(ctx, ATURAN.izin_kerja, id, ["hse", "direktur"]);
  if (r.status !== "aktif") throw new GalatApi(409, "Izin kerja ini sudah dicabut.", "sudah_diputuskan");
  const { error } = await ctx.admin.from("work_permits").update({ status: "dicabut", selesai: new Date().toISOString() }).eq("id", id).eq("status", "aktif");
  if (error) galatDb(error, "Izin kerja gagal dicabut.");
  await catat(ctx, "IZIN_KERJA_CABUT_HSE", "work_permits", { id, nomor: r.nomor, alasan });
  await kabari(ctx, [String(r.pemasang_id)], "k3", "Izin kerja dicabut HSE", `${r.nomor ?? r.jenis}: ${alasan}`);
  return { id };
}
