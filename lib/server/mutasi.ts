import { randomUUID } from "node:crypto";
import { STATUS_PTKP } from "@/lib/pajak";
import { TARIF_JKK } from "@/lib/bpjs";
import { z } from "zod";
import { zTanggal, zWaktu } from "@/lib/tanggal-sah";
import { cocokkanMutasi, parseMutasiCsv } from "@/lib/rekonsiliasi";
import { KATEGORI_BARANG, ringkasBarang, totalHarga, totalModal, tulisQty, type KategoriBarang } from "@/lib/barang";
import { hitungTermin, nomorInvoice } from "@/lib/tagihan";
import { kabari, PENANGAN, penerimaProyek } from "@/lib/server/aksi-hp";
import { jalankanLanjutan, SKEMA_LANJUTAN, type AksiLanjutan } from "@/lib/server/aksi-lanjutan";
import { jalankanErp, keluarkanStok, SKEMA_ERP, type AksiErp } from "@/lib/server/aksi-erp";
import { posisiKontrak } from "@/lib/server/kontrak-nilai";
import { jalankanTagihan, SKEMA_TAGIHAN, type AksiTagihan } from "@/lib/server/aksi-tagihan";
import { jalankanHak, SKEMA_HAK, type AksiHak } from "@/lib/server/aksi-hak";
import { jalankanBuku, SKEMA_BUKU, type AksiBuku } from "@/lib/server/aksi-buku";
import { hariIniWib, wajibBulanTerbuka } from "@/lib/server/buku";
import { OPSI_TAGIHAN_VENDOR } from "@/lib/akun";
import { dipungutPembeli } from "@/lib/buku";
import { formatRupiah } from "@/lib/format";
import { hargaInvoice, nilaiPotong, PPH_KLIEN, pphKlienSah } from "@/lib/pajak-masa";
import { jagaAkunInvestor, jalankanInvestor, SKEMA_INVESTOR, type AksiInvestor } from "@/lib/server/aksi-investor";
import {
  galatDb,
  GalatApi,
  jagaAkunDirektur,
  punyaPeran,
  wajibInternal,
  wajibPeran,
  type Konteks,
} from "@/lib/server/konteks";

const uuid = z.guid();
const teks = (n: number) => z.string().trim().min(1).max(n);
const tanggal = zTanggal;

/** Semua tindakan Panel Kantor dan Portal Klien; dipakai rute mutasi dan Asisten AI. */
export const SKEMA = {
  pengajuan_putuskan: z.object({
    objek: z.enum(["requests", "attendance", "reimbursements", "devices"]),
    id: uuid,
    keputusan: z.enum(["disetujui", "ditolak"]),
    catatan: z.string().trim().max(300).optional(),
  }),
  laporan_periksa: z.object({
    id: uuid,
    keputusan: z.enum(["diterima", "dikembalikan"]),
    alasan: z.string().trim().max(300).optional(),
  }),
  bast_ajukan: z.object({
    projectId: uuid,
    judul: teks(200),
    terminPersen: z.number().int().min(1).max(100),
  }),
  bast_tandatangani: z.object({
    id: uuid,
    penandatangan: teks(120),
    ttdDataUrl: z.string().startsWith("data:image/png;base64,").max(400_000),
  }),
  bast_minta_perbaikan: z.object({ id: uuid, catatan: z.string().trim().min(5, "Jelaskan bagian yang perlu diperbaiki.").max(500) }),
  bast_perbaiki: z.object({ id: uuid, judul: teks(200), terminPersen: z.number().int().min(1).max(100) }),
  uji_tinjau: z.object({ id: uuid }),
  notif_dibaca: z.object({}),
  tiket_buat: z.object({ projectId: uuid, judul: teks(300) }),
  ncr_tutup: z.object({ id: uuid }),
  subkon_setujui: z.object({ id: uuid }),
  mutasi_surat_jalan: z.object({
    tujuan: teks(160),
    isi: z.string().trim().max(1000).optional(),
    projectId: uuid.optional().nullable(),
    /** Diambil dari stok gudang. */
    barang: z.array(z.object({ stokId: uuid, qty: z.number().positive().max(1e9) })).max(60).optional(),
  }),
  surat_jalan_kirim: z.object({ id: uuid }),
  po_buat: z.object({
    vendor: teks(160),
    /** Kosong = untuk stok gudang atau kantor. */
    projectId: uuid.optional().nullable(),
    uraian: z.string().trim().max(500).optional(),
    nominal: z.number().int().min(1).max(1e12).optional(),
    dibutuhkan: tanggal.optional().nullable(),
    rincian: z.array(z.object({ nama: teks(200), qty: z.number().positive().max(1e9), satuan: teks(20), harga: z.number().int().min(0).max(1e12) })).max(60).optional(),
  }),
  sewa_alat: z.object({
    assetId: uuid,
    penyewa: teks(160),
    mulai: zTanggal,
    hari: z.number().int().min(1).max(365),
    tarifHarian: z.number().int().min(1),
  }),
  payroll_rekap: z.object({ bulan: zTanggal.refine((v) => v.endsWith("-01"), "Bulan tidak valid") }),
  payroll_kunci: z.object({ bulan: zTanggal.refine((v) => v.endsWith("-01"), "Bulan tidak valid") }),
  po_putuskan: z.object({ id: uuid, keputusan: z.enum(["disetujui", "ditolak"]) }),
  penawaran_status: z.object({ id: uuid, status: z.enum(["menunggu_direktur", "dikirim", "menang", "kalah", "draf"]), alasan: z.string().trim().max(300).optional() }),
  invoice_status: z.object({ id: uuid, status: z.enum(["terkirim", "lunas"]) }),
  hutang_status: z.object({ id: uuid, status: z.enum(["dijadwalkan", "lunas"]) }),
  tiket_tangani: z.object({ id: uuid, status: z.enum(["ditangani", "selesai"]), teknisiNama: z.string().trim().max(120).optional() }),
  insiden_status: z.object({ id: uuid, status: z.enum(["diselidiki", "ditutup"]), tindakan: z.string().trim().max(1000).optional() }),
  sos_status: z.object({ id: uuid, status: z.enum(["ditangani", "selesai"]) }),
  sewa_kembali: z.object({ id: uuid }),
  itp_status: z.object({
    id: uuid,
    status: z.enum(["menunggu_saksi", "lulus", "gagal"]),
    jadwal: zWaktu("Jadwal saksi tidak valid").optional(),
  }),
  itp_buat: z.object({
    projectId: uuid,
    butir: teks(200),
    standar: z.string().trim().max(160).optional(),
    titik: z.enum(["H", "W"]),
    kriteria: teks(300),
  }),
  itp_hapus: z.object({ id: uuid }),
  proyek_ubah: z.object({
    id: uuid,
    kode: z.string().trim().min(3).max(40),
    nama: teks(200),
    klien: teks(160),
    nilaiKontrak: z.number().int().min(0),
    mulai: tanggal.nullable().optional(),
    selesai: tanggal.nullable().optional(),
  }),
  site_ubah: z.object({
    id: uuid,
    nama: teks(160),
    lat: z.coerce.number().min(-11).max(6.5),
    lng: z.coerce.number().min(94).max(141.5),
    radius: z.number().int().min(30).max(2000),
    zona: z.enum(["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"]),
    jamMasuk: z.string().regex(/^\d{2}:\d{2}$/),
    jamPulang: z.string().regex(/^\d{2}:\d{2}$/),
  }),
  pelamar_status: z.object({ id: uuid, status: z.enum(["seleksi", "diterima", "ditolak"]) }),
  lowongan_aktif: z.object({ id: uuid, aktif: z.boolean() }),
  peran_tambah: z.object({
    employeeId: uuid,
    role: z.enum(["direktur", "hr", "finance", "pm", "hse", "site_lead", "teknisi", "klien"]),
    projectId: uuid.nullable(),
  }),
  /** Akun pengelola dengan akses penuh, langsung bisa dipakai masuk. */
  admin_buat: z.object({
    nama: teks(120),
    email: z.string().trim().email().max(160),
    noHp: z.string().trim().regex(/^\+?\d{9,15}$/, "Nomor HP tidak valid"),
    sandi: z
      .string()
      .min(10, "Kata sandi minimal 10 karakter")
      .max(72)
      .regex(/[A-Za-z]/, "Kata sandi harus memuat huruf")
      .regex(/\d/, "Kata sandi harus memuat angka"),
  }),
  direktur_ganti: z.object({ employeeId: uuid, lepas: z.boolean() }),
  proyek_foto: z.object({ id: uuid, path: z.string().max(200), aksi: z.enum(["sampul", "hapus"]) }),
  peran_hapus: z.object({ id: uuid }),
  karyawan_tambah: z.object({
    jenis: z.enum(["internal", "klien"]),
    nama: teks(120),
    noHp: z.string().trim().regex(/^\+?\d{9,15}$/, "Nomor HP tidak valid"),
    email: z.string().trim().email().max(160).optional(),
    nik: z.string().trim().max(40).optional(),
    jabatan: z.string().trim().max(120).optional(),
    statusKontrak: z.enum(["tetap", "pkwt", "harian", "eksternal"]),
  }),
  karyawan_aktif: z.object({ id: uuid, aktif: z.boolean() }),
  karyawan_ubah: z.object({
    id: uuid,
    nama: teks(120),
    noHp: z.string().trim().regex(/^\+?\d{9,15}$/, "Nomor HP tidak valid"),
    email: z.string().trim().email().max(160).nullable().optional(),
    nik: z.string().trim().max(40).nullable().optional(),
    jabatan: z.string().trim().max(120).nullable().optional(),
    statusKontrak: z.enum(["tetap", "pkwt", "harian", "eksternal"]),
    mulaiKerja: tanggal.nullable().optional(),
    kontrakMulai: tanggal.nullable().optional(),
    kontrakSampai: tanggal.nullable().optional(),
    berhenti: tanggal.nullable().optional(),
    bpjsTk: z.string().trim().max(40).nullable().optional(),
    bpjsKes: z.string().trim().max(40).nullable().optional(),
    rekening: z.string().trim().max(120).nullable().optional(),
    sisaCuti: z.number().int().min(0).max(60).optional(),
  }),
  sertifikat_hapus: z.object({ id: uuid }),
  padam_buat: z.object({
    siteId: uuid,
    nomorIzin: teks(80),
    batasPadam: zWaktu("Batas padam tidak valid"),
  }),
  padam_hapus: z.object({ id: uuid }),
  hutang_buat: z.object({
    vendor: teks(160),
    nomor: teks(80),
    projectId: uuid.nullable().optional(),
    nominal: z.number().int().min(1).max(100_000_000_000),
    jatuhTempo: tanggal,
    tanggal: tanggal.optional(),
    akun: z.enum(OPSI_TAGIHAN_VENDOR.map((o) => o.nilai) as [string, ...string[]]).optional(),
    ppn: z.number().int().min(0).max(100_000_000_000).optional(),
    nomorFaktur: z.string().trim().max(40).optional(),
    tanggalFaktur: tanggal.optional(),
    npwp: z.string().trim().max(30).optional(),
    poId: uuid.nullable().optional(),
  }),
  prospek_buat: z.object({
    nama: z.string().trim().min(2).max(120),
    perusahaan: z.string().trim().max(160).optional(),
    noHp: z.string().trim().regex(/^\+?\d{9,15}$/, "Nomor HP tidak valid").optional(),
    email: z.string().trim().email().max(160).optional(),
    layanan: z.string().trim().max(120).optional(),
    ringkasan: teks(1000),
    estimasiNilai: z.number().int().min(0).max(1_000_000_000_000).optional(),
  }),
  dokumen_hapus: z.object({ id: uuid }),
  alat_ubah: z.object({ id: uuid, kodeAset: z.string().trim().min(2).max(40), nama: teks(160), lokasi: teks(160) }),
  penugasan_tambah: z.object({ employeeId: uuid, siteId: uuid, mulai: zTanggal }),
  penugasan_akhiri: z.object({ id: uuid }),
  proyek_buat: z.object({
    kode: z.string().trim().min(3).max(40),
    nama: teks(200),
    klien: teks(160),
    nilaiKontrak: z.number().int().min(0),
    mulai: zTanggal.optional(),
    selesai: zTanggal.optional(),
  }),
  gaji_atur: z.object({
    employeeId: uuid,
    gajiPokok: z.number().int().min(0),
    tunjanganJabatan: z.number().int().min(0).optional(),
    tunjanganSiteHarian: z.number().int().min(0).optional(),
    tarifLemburJam: z.number().int().min(0).optional(),
    uangSppdHarian: z.number().int().min(0).optional(),
    skema: z.enum(["bulanan", "harian"]).optional(),
    upahHarian: z.number().int().min(0).optional(),
    statusPtkp: z.enum(["", ...STATUS_PTKP]).optional(),
    npwp: z.string().trim().transform((v) => v.replace(/\D/g, "")).refine((v) => !v || v.length === 16, "NIK KTP atau NPWP terdiri dari 16 angka").optional(),
  }),
  lowongan_buat: z.object({
    judul: teks(160),
    lokasi: teks(160),
    jenisKontrak: z.string().trim().max(60).optional(),
    kuota: z.number().int().min(1).max(500),
    syaratAk3: z.boolean(),
  }),
  bank_impor: z.object({ csv: z.string().min(10).max(200_000) }),
  bank_tandai: z.object({ id: uuid }),
  prospek_status: z.object({ id: uuid, status: z.enum(["dihubungi", "batal"]) }),
  penawaran_buat: z.object({
    prospectId: uuid.optional(),
    klien: teks(160),
    judul: teks(300),
    subtotal: z.number().int().min(1).max(1e13).optional(),
    hpp: z.number().int().min(0).max(1e13).optional(),
    rincian: z
      .array(
        z.object({
          nama: teks(200),
          uraian: z.string().trim().max(500).optional().nullable(),
          kategori: z.enum(Object.keys(KATEGORI_BARANG) as [KategoriBarang, ...KategoriBarang[]]),
          qty: z.number().positive().max(1e9),
          satuan: teks(20),
          harga: z.number().int().min(0).max(1e12),
          modal: z.number().int().min(0).max(1e12),
        }),
      )
      .max(60)
      .optional(),
  }),
  plts_laporan: z.object({
    projectId: uuid,
    bulan: zTanggal.refine((v) => v.endsWith("-01"), "Bulan tidak valid"),
    produksiKwh: z.number().int().min(0),
    targetKwh: z.number().int().min(0),
    tarifKwh: z.number().int().min(1),
  }),
  alat_buat: z.object({
    kodeAset: z.string().trim().min(2).max(40),
    nama: teks(160),
    kalibrasiSampai: zTanggal,
    lokasi: z.string().trim().max(120).optional(),
  }),
  alat_kalibrasi: z.object({ id: uuid, sampai: zTanggal }),
  surat_jalan_terima: z.object({ id: uuid }),
  template_status: z.object({ id: uuid, status: z.enum(["aktif", "draf"]) }),
  dokumen_perbarui: z.object({ id: uuid, berlakuSampai: zTanggal }),
  proyek_status: z.object({ id: uuid, status: z.enum(["rencana", "berjalan", "ditunda", "selesai"]) }),
  kontrak_buat: z.object({
    projectId: uuid.nullable().optional(),
    klienNama: teks(160),
    klienKode: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,10}$/, "Kode klien 2-10 huruf/angka"),
    klienAlamat: teks(500),
    klienNpwp: z.string().trim().max(30).optional(),
    kontakNama: z.string().trim().max(120).optional(),
    kontakHp: z.string().trim().max(40).optional(),
    nomorPo: teks(60),
    tanggalPo: tanggal,
    judul: teks(200),
    pekerjaan: teks(400),
    lokasi: z.string().trim().max(200).optional(),
    ppnPersen: z.number().min(0).max(100),
    dppPembilang: z.number().int().min(1).max(100),
    dppPenyebut: z.number().int().min(1).max(100),
    terminHari: z.number().int().min(0).max(365),
    retensiPersen: z.number().min(0).max(20).optional(),
    retensiSampai: tanggal.optional().nullable(),
    item: z
      .array(z.object({ judul: teks(200), uraian: z.string().trim().max(500).optional(), qty: z.number().positive().max(1e9), satuan: teks(20), hargaSatuan: z.number().int().min(0).max(1e13) }))
      .min(1)
      .max(100),
  }),
  kontrak_status: z.object({ id: uuid, status: z.enum(["berjalan", "selesai"]) }),
  termin_buat: z.object({
    kontrakId: uuid,
    urut: z.number().int().min(1).max(999999),
    tanggal,
    persen: z.number().min(0).max(100).optional(),
    nilai: z.number().int().min(1).optional(),
    /** Menagih uang yang ditahan klien; nilainya dihitung dari kontrak. */
    retensi: z.boolean().optional(),
  }),
  arsip_hapus: z.object({ id: uuid }),
  profil_simpan: z.object({
    nama: teks(160),
    tagline: z.string().trim().max(160).optional(),
    alamat: z.string().trim().max(300).optional(),
    email: z.string().trim().max(160).optional(),
    telepon: z.string().trim().max(60).optional(),
    npwp: z.string().trim().max(30).optional(),
    workshop: z.string().trim().max(300).optional(),
    kotaSurat: teks(60),
    bankNama: z.string().trim().max(60).optional(),
    bankRekening: z.string().trim().max(40).optional(),
    bankAtasNama: z.string().trim().max(160).optional(),
    bankCabang: z.string().trim().max(120).optional(),
    penandatanganNama: z.string().trim().max(120).optional(),
    penandatanganJabatan: z.string().trim().max(120).optional(),
  }),
  tarif_site_simpan: z.object({
    siteId: uuid,
    golongan: z.string().trim().max(80).optional(),
    upahHarian: z.number().int().min(0).max(100_000_000),
    uangMakan: z.number().int().min(0).max(100_000_000).optional(),
    transport: z.number().int().min(0).max(100_000_000).optional(),
    tunjanganSite: z.number().int().min(0).max(100_000_000).optional(),
    tarifLemburJam: z.number().int().min(0).max(100_000_000).optional(),
  }),
  tarif_site_hapus: z.object({ id: uuid }),
  bpjs_atur: z.object({
    employeeId: uuid,
    tkProgram: z.enum(["tidak", "jkk_jkm", "jht", "lengkap"]),
    noTk: z.string().trim().max(40).nullable().optional(),
    kes: z.enum(["ikut", "tidak"]),
    noKes: z.string().trim().max(40).nullable().optional(),
    upah: z.number().int().min(0).max(1_000_000_000).nullable().optional(),
  }),
  bpjs_setelan: z.object({
    jkkPersen: z.enum(TARIF_JKK).optional(),
    batasJp: z.number().int().min(1_000_000).max(100_000_000),
    batasKes: z.number().int().min(1_000_000).max(100_000_000),
    upahMin: z.number().int().min(0).max(20_000_000).nullable().optional(),
  }),
  payroll_cutoff: z.object({ mulai: z.coerce.number().int().min(1).max(28) }),
  payroll_baris_ubah: z.object({
    employeeId: uuid,
    bulan: zTanggal.refine((v) => v.endsWith("-01"), "Bulan tidak valid"),
    bonus: z.number().int().min(0).max(1_000_000_000).optional(),
    pph21: z.number().int().min(0).max(1_000_000_000).optional(),
    pph21Mode: z.enum(["", "otomatis"]).optional(),
    potonganLain: z.number().int().min(0).max(1_000_000_000).optional(),
    catatan: z.string().trim().max(200).optional(),
  }),
  absen_manual_buat: z
    .object({ employeeId: uuid, siteId: uuid, dari: tanggal, sampai: tanggal.optional(), alasan: teks(300) })
    .refine((d) => !d.sampai || d.sampai >= d.dari, { message: "Tanggal akhir sebelum tanggal awal." }),
  absen_manual_hapus: z.object({ id: uuid }),
  kasbon_buat: z.object({
    employeeId: uuid,
    tanggal: tanggal.optional(),
    nominal: z.number().int().min(1).max(1_000_000_000),
    tenor: z.coerce.number().int().min(1).max(24),
    alasan: teks(500),
  }),
  kasbon_putuskan: z.object({ id: uuid, setuju: z.boolean(), catatan: z.string().trim().max(300).optional() }),
  dana_buat: z.object({
    siteId: uuid,
    tanggal: tanggal.optional(),
    keperluan: teks(300),
    rincian: z
      .array(z.object({ uraian: teks(200), qty: z.number().positive().max(1_000_000), satuan: z.string().trim().max(20).optional(), harga: z.number().int().min(0).max(10_000_000_000) }))
      .min(1)
      .max(50)
      .optional(),
    nominal: z.number().int().min(1).max(10_000_000_000).optional(),
  }).refine((d) => d.rincian?.length || d.nominal, { message: "Isi rincian atau nominal." }),
  dana_putuskan: z.object({ id: uuid, setuju: z.boolean(), catatan: z.string().trim().max(300).optional() }),
  dana_cairkan: z.object({ id: uuid }),
  dana_selesai: z.object({ id: uuid, realisasi: z.number().int().min(0).max(10_000_000_000) }),
  site_buat: z.object({
    projectId: uuid,
    nama: teks(160),
    lat: z.coerce.number().min(-11).max(6.5),
    lng: z.coerce.number().min(94).max(141.5),
    radius: z.number().int().min(30).max(2000),
    zona: z.enum(["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"]),
    jamMasuk: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    jamPulang: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  }),
} as const;

type Aksi = keyof typeof SKEMA;
type D<A extends Aksi> = z.infer<(typeof SKEMA)[A]>;

async function jalankan(ctx: Konteks, aksi: Aksi, data: unknown): Promise<Record<string, unknown>> {
  switch (aksi) {
    case "pengajuan_putuskan":
      wajibInternal(ctx);
      return PENANGAN.putuskan(ctx, data as D<"pengajuan_putuskan">);

    case "laporan_periksa": {
      wajibInternal(ctx);
      const d = data as D<"laporan_periksa">;
      if (d.keputusan === "dikembalikan" && !d.alasan) throw new GalatApi(422, "Alasan wajib diisi.", "isian_tidak_lengkap");
      return PENANGAN.laporan_periksa(ctx, d);
    }

    case "bast_ajukan": {
      // PM/site lead/direktur mengajukan BAST; klien menandatangani di Portal Klien.
      wajibInternal(ctx);
      const d = data as D<"bast_ajukan">;
      wajibPeran(ctx, ["pm", "site_lead", "direktur"], d.projectId);
      const { data: pr } = await ctx.admin.from("projects").select("id, nama, nilai_kontrak").eq("id", d.projectId).maybeSingle();
      if (!pr) throw new GalatApi(404, "Proyek tidak ditemukan.", "tidak_ada");
      const { data: sudah } = await ctx.admin
        .from("bast_handovers")
        .select("termin_persen")
        .eq("project_id", d.projectId);
      const total = (sudah ?? []).reduce((n, b) => n + Number(b.termin_persen ?? 0), 0);
      if (total + d.terminPersen > 100) {
        throw new GalatApi(422, `Termin melebihi 100%. Sisa termin proyek ini ${100 - total}%.`, "termin_lebih");
      }
      const { data: no, error: noErr } = await ctx.admin.rpc("nomor_dokumen", { p_awalan: "BAST" });
      if (noErr || !no) throw new GalatApi(500, "Nomor dokumen gagal dibuat.", "galat_server");
      const nilai = Math.round((Number(pr.nilai_kontrak ?? 0) * d.terminPersen) / 100);
      const { data: bast, error } = await ctx.admin
        .from("bast_handovers")
        .insert({
          project_id: pr.id,
          nomor: no,
          judul: d.judul,
          termin_persen: d.terminPersen,
          nilai_termin: nilai,
          status: "menunggu_ttd",
          dibuat_oleh: ctx.pegawai.id,
        })
        .select("id, nomor")
        .single();
      if (error || !bast) galatDb(error, "BAST gagal diajukan.");
      const klien = await penerimaProyek(ctx.admin, pr.id, ["klien"]);
      await kabari(ctx, klien, "persetujuan", "BAST menunggu tanda tangan", `${bast.nomor} · ${d.judul} (${d.terminPersen}%)`, `/portal?proyek=${pr.id}`);
      return { id: bast.id, bastNomor: bast.nomor, nilaiTermin: nilai };
    }

    case "bast_tandatangani": {
      const d = data as D<"bast_tandatangani">;
      const { data: b } = await ctx.admin
        .from("bast_handovers")
        .select("id, nomor, judul, project_id, status, nilai_termin, revisi_at")
        .eq("id", d.id)
        .maybeSingle();
      if (!b) throw new GalatApi(404, "BAST tidak ditemukan.", "tidak_ada");
      if (!punyaPeran(ctx, ["klien", "direktur"], b.project_id as string)) {
        throw new GalatApi(403, "BAST ini ditandatangani oleh perwakilan klien proyek.", "tanpa_hak");
      }
      if (b.status !== "menunggu_ttd") throw new GalatApi(409, "BAST ini sudah ditandatangani.", "sudah_diputuskan");
      if (b.revisi_at) throw new GalatApi(409, "BAST ini sedang diperbaiki tim proyek. Tunggu versi barunya.", "sedang_diperbaiki");
      const png = Buffer.from(d.ttdDataUrl.split(",")[1], "base64");
      if (png.length < 200) throw new GalatApi(422, "Tanda tangan masih kosong.", "isian_tidak_lengkap");
      const path = `bast/${ctx.pegawai.id}/${randomUUID()}.png`;
      const { error: upErr } = await ctx.admin.storage.from("fieldops-media").upload(path, png, { contentType: "image/png" });
      if (upErr) throw new GalatApi(500, "Tanda tangan gagal disimpan.", "simpan_gagal");
      const { data: r, error } = await ctx.admin
        .from("bast_handovers")
        .update({ status: "ditandatangani", penandatangan: d.penandatangan, tanda_tangan_url: path })
        .eq("id", b.id)
        .eq("status", "menunggu_ttd")
        .is("revisi_at", null)
        .select("id");
      if (error) galatDb(error, "BAST gagal ditandatangani.");
      if (!r?.length) throw new GalatApi(409, "BAST ini sudah ditandatangani.", "sudah_diputuskan");
      const { data: inv } = await ctx.admin.from("invoices").select("nomor").eq("bast_id", b.id).maybeSingle();
      const ke = await penerimaProyek(ctx.admin, b.project_id as string, ["pm", "finance", "direktur"]);
      await kabari(ctx, ke, "tugas", "BAST ditandatangani klien", `${b.nomor} → ${inv?.nomor ?? "draf invoice"} Rp${Number(b.nilai_termin).toLocaleString("id-ID")}`, "/kantor/keuangan");
      return { bastNomor: b.nomor, invoiceNomor: inv?.nomor ?? null };
    }

    case "bast_minta_perbaikan": {
      const d = data as D<"bast_minta_perbaikan">;
      const b = await ambil(ctx, "bast_handovers", d.id, "id, nomor, project_id, status, revisi_at");
      if (!punyaPeran(ctx, ["klien", "direktur"], b.project_id as string)) {
        throw new GalatApi(403, "Permintaan perbaikan diajukan oleh perwakilan klien proyek.", "tanpa_hak");
      }
      const { data: r, error } = await ctx.admin
        .from("bast_handovers")
        .update({ revisi_catatan: d.catatan, revisi_at: new Date().toISOString(), revisi_oleh: ctx.pegawai.id })
        .eq("id", d.id)
        .eq("status", "menunggu_ttd")
        .is("revisi_at", null)
        .select("id");
      if (error) galatDb(error, "Permintaan perbaikan gagal dikirim.");
      if (!r?.length) throw new GalatApi(409, "BAST ini sudah ditandatangani atau sudah diminta diperbaiki.", "sudah_diputuskan");
      const ke = await penerimaProyek(ctx.admin, b.project_id as string, ["pm", "direktur"]);
      await kabari(ctx, ke, "persetujuan", "Klien meminta perbaikan BAST", `${b.nomor}: ${d.catatan}`, `/kantor/proyek/${b.project_id}?tab=keuangan`);
      await catatAudit(ctx, "BAST_MINTA_PERBAIKAN", "bast_handovers", { id: d.id, nomor: b.nomor, catatan: d.catatan });
      return { id: d.id };
    }

    case "bast_perbaiki": {
      // Tim proyek mengirim ulang BAST yang diminta diperbaiki; nomornya tetap.
      wajibInternal(ctx);
      const d = data as D<"bast_perbaiki">;
      const b = await ambil(ctx, "bast_handovers", d.id, "id, nomor, project_id, status, revisi_at");
      const pid = b.project_id as string;
      wajibPeran(ctx, ["pm", "site_lead", "direktur"], pid);
      const pr = await ambil(ctx, "projects", pid, "id, nilai_kontrak");
      const { data: lain } = await ctx.admin.from("bast_handovers").select("termin_persen").eq("project_id", pid).neq("id", d.id);
      const total = (lain ?? []).reduce((n, x) => n + Number(x.termin_persen ?? 0), 0);
      if (total + d.terminPersen > 100) throw new GalatApi(422, `Termin melebihi 100%. Sisa termin proyek ini ${100 - total}%.`, "termin_lebih");
      const { data: r, error } = await ctx.admin
        .from("bast_handovers")
        .update({
          judul: d.judul,
          termin_persen: d.terminPersen,
          nilai_termin: Math.round((Number(pr.nilai_kontrak ?? 0) * d.terminPersen) / 100),
          diajukan_at: new Date().toISOString(),
          revisi_catatan: null,
          revisi_at: null,
          revisi_oleh: null,
        })
        .eq("id", d.id)
        .eq("status", "menunggu_ttd")
        .not("revisi_at", "is", null)
        .select("id");
      if (error) galatDb(error, "BAST gagal dikirim ulang.");
      if (!r?.length) throw new GalatApi(409, "BAST ini tidak sedang menunggu perbaikan. Muat ulang halaman.", "status_tidak_valid");
      const klien = await penerimaProyek(ctx.admin, pid, ["klien"]);
      await kabari(ctx, klien, "persetujuan", "BAST sudah diperbaiki", `${b.nomor} · ${d.judul} (${d.terminPersen}%) siap Anda baca lagi.`, `/portal?proyek=${pid}`);
      await catatAudit(ctx, "BAST_PERBAIKI", "bast_handovers", { id: d.id, nomor: b.nomor });
      return { id: d.id };
    }

    case "uji_tinjau": {
      // Laporan uji baru terlihat di Portal Klien setelah diperiksa PM.
      const d = data as D<"uji_tinjau">;
      const u = await ambil(ctx, "test_records", d.id, "id, judul, kode_verif, project_id, lulus");
      if (!u.project_id) throw new GalatApi(422, "Laporan uji ini tidak terhubung ke proyek.", "data_tidak_valid");
      wajibPeran(ctx, ["pm", "direktur"], u.project_id as string);
      const { data: r, error } = await ctx.admin
        .from("test_records")
        .update({ ditinjau_at: new Date().toISOString(), ditinjau_oleh: ctx.pegawai.id })
        .eq("id", d.id)
        .is("ditinjau_at", null)
        .select("id");
      if (error) galatDb(error, "Laporan uji gagal dibagikan.");
      if (!r?.length) throw new GalatApi(409, "Laporan uji ini sudah dibagikan ke klien.", "sudah_diputuskan");
      const klien = await penerimaProyek(ctx.admin, u.project_id as string, ["klien"]);
      await kabari(ctx, klien, "tugas", "Laporan uji baru", `${u.judul}: ${u.lulus ? "lulus" : "tidak lulus"}.`, `/portal?proyek=${u.project_id}#dokumen`);
      await catatAudit(ctx, "UJI_TINJAU", "test_records", { id: d.id, kode: u.kode_verif });
      return { id: d.id };
    }

    case "notif_dibaca": {
      const { error } = await ctx.admin.from("notifications").update({ dibaca: true }).eq("employee_id", ctx.pegawai.id).eq("dibaca", false);
      if (error) galatDb(error, "Pemberitahuan gagal ditandai.");
      return {};
    }

    case "tiket_buat": {
      const d = data as D<"tiket_buat">;
      if (!punyaPeran(ctx, ["klien", "pm", "direktur"], d.projectId)) {
        throw new GalatApi(403, "Anda bukan pihak pada proyek ini.", "tanpa_hak");
      }
      const { data: pr } = await ctx.admin.from("projects").select("klien").eq("id", d.projectId).single();
      const { data: t, error } = await ctx.admin
        .from("service_tickets")
        .insert({
          project_id: d.projectId,
          klien: (pr?.klien as string) ?? ctx.pegawai.nama,
          judul: d.judul,
          batas_respons: new Date(Date.now() + 4 * 3600_000).toISOString(),
          dibuat_oleh: ctx.pegawai.id,
        })
        .select("id, batas_respons")
        .single();
      if (error || !t) galatDb(error, "Tiket gagal dibuat.");
      const ke = await penerimaProyek(ctx.admin, d.projectId, ["pm"]);
      await kabari(ctx, ke, "tugas", "Tiket layanan baru", `${(pr?.klien as string) ?? ctx.pegawai.nama}: ${d.judul}`, "/kantor/proyek");
      return { id: t.id, batasRespons: t.batas_respons };
    }

    case "ncr_tutup": {
      wajibInternal(ctx);
      const d = data as D<"ncr_tutup">;
      const { data: r, error } = await ctx.sb.from("quality_findings").update({ status: "selesai" }).eq("id", d.id).select("id");
      if (error) galatDb(error, "Temuan gagal ditutup.");
      if (!r?.length) throw new GalatApi(404, "Temuan tidak ditemukan.", "tidak_ada");
      return { id: d.id };
    }

    case "subkon_setujui": {
      wajibPeran(ctx, ["pm", "direktur"]);
      const d = data as D<"subkon_setujui">;
      const { data: r, error } = await ctx.sb
        .from("subcon_opnames")
        .update({ status: "disetujui", disetujui_oleh: ctx.pegawai.id })
        .eq("id", d.id)
        .eq("status", "menunggu")
        .select("subkon, nominal_termin");
      if (error) galatDb(error, "Opname gagal disetujui.");
      if (!r?.length) throw new GalatApi(409, "Opname sudah diputuskan.", "sudah_diputuskan");
      const { data: vb } = await ctx.sb
        .from("vendor_bills")
        .select("nomor")
        .eq("vendor", r[0].subkon)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return { vendorBillNomor: vb?.nomor ?? null };
    }

    case "mutasi_surat_jalan": {
      wajibInternal(ctx);
      const d = data as D<"mutasi_surat_jalan">;
      const barang = d.barang ?? [];
      if (new Set(barang.map((b) => b.stokId)).size !== barang.length) throw new GalatApi(422, "Barang yang sama dipilih dua kali.", "data_tidak_valid");
      const { data: stok } = barang.length ? await ctx.admin.from("stok_barang").select("id, nama, satuan").in("id", barang.map((b) => b.stokId)).eq("arsip", 0) : { data: [] };
      const rincian = barang.map((b) => {
        const s = (stok ?? []).find((x) => x.id === b.stokId);
        if (!s) throw new GalatApi(404, "Barang gudang tidak ditemukan. Muat ulang halaman.", "tidak_ada");
        return { stokId: b.stokId, nama: s.nama as string, satuan: s.satuan as string, qty: b.qty };
      });
      const isi = [...rincian.map((b) => `${tulisQty(b.qty)} ${b.satuan} ${b.nama}`), ...(d.isi ? [d.isi] : [])].join("\n");
      if (!isi) throw new GalatApi(422, "Pilih barang dari stok atau tulis isi kirimannya.", "isian_tidak_lengkap");
      if (d.projectId) await ambil(ctx, "projects", d.projectId, "id");
      const { data: m, error } = await ctx.sb
        .from("stock_mutations")
        .insert({ tujuan: d.tujuan, isi_barang: isi, dibuat_oleh: ctx.pegawai.id })
        .select("id")
        .single();
      if (error || !m) galatDb(error, "Mutasi gagal dicatat.");
      const { data: sj } = await ctx.sb.from("delivery_notes").select("id, nomor").eq("mutation_id", m.id).maybeSingle();
      if (sj && (rincian.length || d.projectId)) {
        try {
          const { error: e } = await ctx.admin.from("delivery_notes").update({ rincian: rincian.length ? rincian : null, project_id: d.projectId ?? null }).eq("id", sj.id);
          if (e) galatDb(e, "Surat jalan gagal disimpan.");
          if (rincian.length) await keluarkanStok(ctx, sj.id as string, d.projectId ?? null, barang);
        } catch (e) {
          await ctx.admin.from("delivery_notes").delete().eq("id", sj.id);
          await ctx.admin.from("stock_mutations").delete().eq("id", m.id);
          throw e;
        }
      }
      return { id: sj?.id ?? null, nomor: sj?.nomor ?? null };
    }

    case "surat_jalan_kirim": {
      wajibInternal(ctx);
      const d = data as D<"surat_jalan_kirim">;
      await ubahBila(ctx, "delivery_notes", d.id, "draf", { status: "dikirim" });
      return { id: d.id };
    }

    case "po_buat": {
      const d = data as D<"po_buat">;
      wajibPeran(ctx, ["pm", "finance", "direktur"], d.projectId ?? null);
      const rincian = d.rincian ?? [];
      const nominal = rincian.length ? totalHarga(rincian) : (d.nominal ?? 0);
      const uraian = d.uraian || ringkasBarang(rincian, 480);
      if (nominal < 1) throw new GalatApi(422, "Isi harga barang yang dipesan.", "isian_tidak_lengkap");
      if (!uraian) throw new GalatApi(422, "Isi barang yang dipesan.", "isian_tidak_lengkap");
      const perluDirektur = nominal > 200_000_000;
      const { data: no } = await ctx.admin.rpc("nomor_dokumen", { p_awalan: "PO" });
      const { data: po, error } = await ctx.sb
        .from("purchase_orders")
        .insert({
          nomor: no,
          vendor: d.vendor,
          project_id: d.projectId ?? null,
          uraian,
          nominal,
          rincian: rincian.length ? rincian : null,
          dibutuhkan: d.dibutuhkan ?? null,
          status: perluDirektur ? "menunggu_direktur" : "menunggu",
          dibuat_oleh: ctx.pegawai.id,
        })
        .select("id, nomor")
        .single();
      if (error || !po) galatDb(error, "PO gagal dibuat.");
      return { id: po.id, nomor: po.nomor, perluDirektur };
    }

    case "sewa_alat": {
      wajibPeran(ctx, ["pm", "finance", "direktur"]);
      const d = data as D<"sewa_alat">;
      const selesai = new Date(Date.parse(d.mulai) + (d.hari - 1) * 86_400_000).toISOString().slice(0, 10);
      const { data: r, error } = await ctx.sb
        .from("equipment_rentals")
        .insert({ asset_id: d.assetId, penyewa: d.penyewa, mulai: d.mulai, selesai, tarif_harian: d.tarifHarian, status: "aktif" })
        .select("id")
        .single();
      if (error || !r) galatDb(error, "Sewa alat gagal dicatat.");
      return { id: r.id };
    }

    case "payroll_rekap": {
      wajibPeran(ctx, ["hr", "finance", "direktur"]);
      const d = data as D<"payroll_rekap">;
      const { data: n, error } = await ctx.sb.rpc("rekap_payroll", { p_bulan: d.bulan });
      if (error) galatDb(error, "Rekap payroll gagal.");
      return { jumlahKaryawan: n };
    }

    case "payroll_kunci": {
      wajibPeran(ctx, ["hr", "finance", "direktur"]);
      const d = data as D<"payroll_kunci">;
      const { data: r, error } = await ctx.sb
        .from("payroll_periods")
        .update({ status: "dikunci", dikunci_oleh: ctx.pegawai.id, dikunci_at: new Date().toISOString() })
        .eq("bulan", d.bulan)
        .eq("status", "direkap")
        .select("id");
      if (error) galatDb(error, "Payroll gagal dikunci.");
      if (!r?.length) throw new GalatApi(409, "Rekap periode ini dulu sebelum dikunci, atau periode sudah terkunci.", "belum_direkap");
      return { bulan: d.bulan };
    }

    case "po_putuskan": {
      const d = data as D<"po_putuskan">;
      const po = await ambil(ctx, "purchase_orders", d.id, "id, nomor, status, project_id, dibuat_oleh");
      if (po.status === "menunggu_direktur") wajibPeran(ctx, ["direktur"]);
      else if (po.status === "menunggu") wajibPeran(ctx, ["finance", "direktur"]);
      else throw new GalatApi(409, "PO ini sudah diputuskan.", "sudah_diputuskan");
      // Pemisahan tugas: pembuat PO tidak menyetujui PO-nya sendiri (kecuali direktur).
      if (po.dibuat_oleh === ctx.pegawai.id && !punyaPeran(ctx, ["direktur"])) {
        throw new GalatApi(403, "PO yang Anda buat disetujui oleh finance lain atau direktur.", "tanpa_hak");
      }
      await ubahBila(ctx, "purchase_orders", d.id, po.status as string, { status: d.keputusan });
      await catatAudit(ctx, "PO_" + d.keputusan.toUpperCase(), "purchase_orders", { id: d.id, nomor: po.nomor });
      if (po.dibuat_oleh) await kabari(ctx, [po.dibuat_oleh as string], "persetujuan", `PO ${d.keputusan}`, `${po.nomor} ${d.keputusan} oleh ${ctx.pegawai.nama}.`);
      return { id: d.id };
    }

    case "penawaran_status": {
      const d = data as D<"penawaran_status">;
      const q = await ambil(ctx, "quotations", d.id, "id, nomor, status, perlu_direktur");
      const dari = q.status as string;
      const boleh: Record<string, string[]> = {
        draf: ["menunggu_direktur", "dikirim"],
        menunggu_direktur: ["dikirim", "draf"],
        dikirim: ["menang", "kalah"],
      };
      if (!boleh[dari]?.includes(d.status)) throw new GalatApi(409, "Status penawaran tidak bisa diubah ke tahap itu.", "status_tidak_valid");
      if (dari === "menunggu_direktur") wajibPeran(ctx, ["direktur"]);
      else wajibPeran(ctx, ["pm", "finance", "direktur"]);
      if (dari === "draf" && d.status === "dikirim" && q.perlu_direktur) {
        throw new GalatApi(409, "Penawaran ini perlu persetujuan direktur sebelum dikirim.", "perlu_direktur");
      }
      if (d.status === "kalah" && !d.alasan) throw new GalatApi(422, "Tulis alasan penawaran ini kalah.", "isian_tidak_lengkap");
      const seminggu = new Date(Date.parse(`${hariIniWib()}T00:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
      await ubahBila(ctx, "quotations", d.id, dari, {
        status: d.status,
        ...(d.status === "dikirim" ? { dikirim_at: new Date().toISOString(), tindak_lanjut: seminggu } : { tindak_lanjut: null }),
        ...(d.status === "kalah" ? { alasan_kalah: d.alasan } : {}),
      });
      await catatAudit(ctx, "PENAWARAN_" + d.status.toUpperCase(), "quotations", { id: d.id, nomor: q.nomor, alasan: d.alasan });
      return { id: d.id };
    }

    case "invoice_status": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"invoice_status">;
      const inv = await ambil(ctx, "invoices", d.id, "id, nomor, status, project_id, jatuh_tempo, batal_at");
      if (inv.batal_at) throw new GalatApi(409, "Tagihan ini sudah dibatalkan.", "status_tidak_valid");
      const dari = d.status === "terkirim" ? ["draf"] : ["terkirim", "lewat_tempo"];
      if (!dari.includes(inv.status as string)) throw new GalatApi(409, "Status tagihan sudah berubah. Muat ulang halaman.", "status_tidak_valid");
      await ubahBila(ctx, "invoices", d.id, inv.status as string, { status: d.status });
      await catatAudit(ctx, "INVOICE_" + d.status.toUpperCase(), "invoices", { id: d.id, nomor: inv.nomor });
      if (inv.project_id) {
        const klien = await penerimaProyek(ctx.admin, inv.project_id as string, ["klien"]);
        const [judul, isi] = d.status === "terkirim" ? ["Tagihan baru", `${inv.nomor} sudah terbit di portal.`] : ["Pembayaran diterima", `${inv.nomor} sudah kami catat lunas. Terima kasih.`];
        await kabari(ctx, klien, "tugas", judul, isi, `/portal?proyek=${inv.project_id}#tagihan`);
      }
      return { id: d.id };
    }

    case "hutang_status": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"hutang_status">;
      const vb = await ambil(ctx, "vendor_bills", d.id, "id, nomor, status");
      const dari = d.status === "dijadwalkan" ? ["terbuka"] : ["terbuka", "dijadwalkan"];
      if (!dari.includes(vb.status as string)) throw new GalatApi(409, "Status hutang sudah berubah. Muat ulang halaman.", "status_tidak_valid");
      await ubahBila(ctx, "vendor_bills", d.id, vb.status as string, { status: d.status });
      await catatAudit(ctx, "HUTANG_" + d.status.toUpperCase(), "vendor_bills", { id: d.id, nomor: vb.nomor });
      return { id: d.id };
    }

    case "tiket_tangani": {
      const d = data as D<"tiket_tangani">;
      const t = await ambil(ctx, "service_tickets", d.id, "id, status, project_id, dibuat_oleh, judul");
      wajibPeran(ctx, ["pm", "direktur"], (t.project_id as string) ?? undefined);
      const dari = d.status === "ditangani" ? ["terbuka"] : ["terbuka", "ditangani"];
      if (!dari.includes(t.status as string)) throw new GalatApi(409, "Tiket sudah diperbarui orang lain.", "status_tidak_valid");
      if (d.status === "ditangani" && !d.teknisiNama) throw new GalatApi(422, "Pilih teknisi yang menangani.", "isian_tidak_lengkap");
      await ubahBila(ctx, "service_tickets", d.id, t.status as string, {
        status: d.status,
        ...(d.teknisiNama ? { teknisi_nama: d.teknisiNama } : {}),
      });
      if (t.dibuat_oleh) {
        await kabari(ctx, [t.dibuat_oleh as string], "tugas", d.status === "selesai" ? "Tiket selesai" : "Tiket ditangani",
          d.status === "selesai" ? `${t.judul} sudah selesai ditangani.` : `${t.judul} ditangani ${d.teknisiNama}.`,
          t.project_id ? `/portal?proyek=${t.project_id}` : undefined);
      }
      return { id: d.id };
    }

    case "insiden_status": {
      wajibPeran(ctx, ["hse", "direktur"]);
      const d = data as D<"insiden_status">;
      const i = await ambil(ctx, "incidents", d.id, "id, status");
      const dari = d.status === "diselidiki" ? ["dilaporkan", "draf"] : ["dilaporkan", "diselidiki"];
      if (!dari.includes(i.status as string)) throw new GalatApi(409, "Status insiden sudah berubah.", "status_tidak_valid");
      if (d.status === "ditutup" && !d.tindakan) throw new GalatApi(422, "Tuliskan tindakan perbaikan sebelum menutup.", "isian_tidak_lengkap");
      await ubahBila(ctx, "incidents", d.id, i.status as string, {
        status: d.status,
        ...(d.tindakan ? { tindakan_diambil: d.tindakan } : {}),
        ...(d.status === "ditutup" ? { ditutup_oleh: ctx.pegawai.id } : {}),
      });
      await catatAudit(ctx, "INSIDEN_" + d.status.toUpperCase(), "incidents", { id: d.id });
      return { id: d.id };
    }

    case "sos_status": {
      wajibPeran(ctx, ["hse", "pm", "site_lead", "direktur"]);
      const d = data as D<"sos_status">;
      const s0 = await ambil(ctx, "sos_events", d.id, "id, status, employee_id");
      const dari = d.status === "ditangani" ? ["terkirim"] : ["terkirim", "ditangani"];
      if (!dari.includes(s0.status as string)) throw new GalatApi(409, "Status SOS sudah berubah.", "status_tidak_valid");
      await ubahBila(ctx, "sos_events", d.id, s0.status as string, { status: d.status });
      await kabari(ctx, [s0.employee_id as string], "k3", d.status === "ditangani" ? "SOS ditangani" : "SOS selesai", `Ditindaklanjuti oleh ${ctx.pegawai.nama}.`);
      return { id: d.id };
    }

    case "sewa_kembali": {
      wajibPeran(ctx, ["pm", "finance", "direktur"]);
      const d = data as D<"sewa_kembali">;
      await ambil(ctx, "equipment_rentals", d.id, "id");
      await ubahBila(ctx, "equipment_rentals", d.id, "aktif", { status: "kembali" });
      return { id: d.id };
    }

    case "itp_status": {
      const d = data as D<"itp_status">;
      const it = await ambil(ctx, "itp_items", d.id, "id, project_id, status");
      wajibPeran(ctx, ["pm", "site_lead", "direktur"], it.project_id as string);
      if (d.status === "menunggu_saksi" && !d.jadwal) throw new GalatApi(422, "Isi jadwal kehadiran saksi.", "isian_tidak_lengkap");
      const { error } = await ctx.admin
        .from("itp_items")
        .update({ status: d.status, ...(d.jadwal ? { saksi_jadwal: `${d.jadwal}:00+07:00` } : {}) })
        .eq("id", d.id);
      if (error) galatDb(error, "Status ITP gagal disimpan.");
      await catatAudit(ctx, "ITP_STATUS", "itp_items", d);
      return { id: d.id };
    }

    case "itp_buat": {
      const d = data as D<"itp_buat">;
      wajibPeran(ctx, ["pm", "site_lead", "direktur"], d.projectId);
      const { data: it, error } = await ctx.admin
        .from("itp_items")
        .insert({ project_id: d.projectId, butir: d.butir, standar: d.standar || null, titik: d.titik, kriteria: d.kriteria })
        .select("id")
        .single();
      if (error || !it) galatDb(error, "Butir ITP gagal disimpan.");
      await catatAudit(ctx, "ITP_BUAT", "itp_items", { id: it.id, ...d });
      return { id: it.id };
    }

    case "itp_hapus": {
      const d = data as D<"itp_hapus">;
      const it = await ambil(ctx, "itp_items", d.id, "id, project_id, butir, status");
      wajibPeran(ctx, ["pm", "direktur"], it.project_id as string);
      if (it.status !== "belum") throw new GalatApi(409, "Butir yang sudah dijadwalkan atau diuji tidak dapat dihapus.", "sudah_diputuskan");
      const { error } = await ctx.admin.from("itp_items").delete().eq("id", d.id).eq("status", "belum");
      if (error) galatDb(error, "Butir ITP gagal dihapus.");
      await catatAudit(ctx, "ITP_HAPUS", "itp_items", it);
      return { id: d.id };
    }

    case "proyek_ubah": {
      const d = data as D<"proyek_ubah">;
      wajibPeran(ctx, ["pm", "direktur"], d.id);
      const lama = await ambil(ctx, "projects", d.id, "id, nilai_kontrak");
      if (Number(lama.nilai_kontrak) !== d.nilaiKontrak && !punyaPeran(ctx, ["direktur"])) {
        throw new GalatApi(403, "Nilai kontrak hanya dapat diubah direktur.", "tanpa_hak");
      }
      if (d.mulai && d.selesai && d.selesai < d.mulai) throw new GalatApi(422, "Tanggal selesai sebelum tanggal mulai.", "data_tidak_valid");
      const { error } = await ctx.admin
        .from("projects")
        .update({ kode: d.kode.toUpperCase(), nama: d.nama, klien: d.klien, nilai_kontrak: d.nilaiKontrak, mulai: d.mulai ?? null, selesai: d.selesai ?? null })
        .eq("id", d.id);
      if (error?.code === "23505") throw new GalatApi(409, "Kode proyek sudah dipakai proyek lain.", "duplikat");
      if (error) galatDb(error, "Proyek gagal diperbarui.");
      await catatAudit(ctx, "PROYEK_UBAH", "projects", d);
      return { id: d.id };
    }

    case "site_ubah": {
      const d = data as D<"site_ubah">;
      const st = await ambil(ctx, "sites", d.id, "id, project_id");
      wajibPeran(ctx, ["pm", "direktur"], st.project_id as string);
      const { error } = await ctx.admin
        .from("sites")
        .update({ nama: d.nama, lat: d.lat, lng: d.lng, radius_m: d.radius, zona_waktu: d.zona, jam_masuk: d.jamMasuk, jam_pulang: d.jamPulang })
        .eq("id", d.id);
      if (error) galatDb(error, "Site gagal diperbarui.");
      await catatAudit(ctx, "SITE_UBAH", "sites", d);
      return { id: d.id };
    }

    case "pelamar_status": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"pelamar_status">;
      await ambil(ctx, "daily_worker_applications", d.id, "id");
      const { error } = await ctx.admin.from("daily_worker_applications").update({ status: d.status }).eq("id", d.id);
      if (error) galatDb(error, "Status pelamar gagal disimpan.");
      return { id: d.id };
    }

    case "lowongan_aktif": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"lowongan_aktif">;
      const { error } = await ctx.admin.from("job_openings").update({ aktif: d.aktif }).eq("id", d.id);
      if (error) galatDb(error, "Lowongan gagal diperbarui.");
      return { id: d.id };
    }

    case "peran_tambah": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"peran_tambah">;
      if (d.role === "direktur") wajibPeran(ctx, ["direktur"]);
      const butuhProyek = ["pm", "site_lead", "teknisi", "klien"].includes(d.role);
      if (butuhProyek && !d.projectId) throw new GalatApi(422, "Pilih proyek untuk peran ini.", "isian_tidak_lengkap");
      const e = await ambil(ctx, "employees", d.employeeId, "id, jenis, nama");
      const { data: inv } = await ctx.admin.from("investors").select("id").eq("employee_id", d.employeeId).maybeSingle();
      if (inv) throw new GalatApi(422, "Akun investor tidak ditautkan ke proyek sebagai klien. Atur modalnya di Keuangan, Investor.", "peran_tidak_cocok");
      if ((d.role === "klien") !== (e.jenis === "klien")) {
        throw new GalatApi(422, d.role === "klien" ? "Peran klien hanya untuk akun klien." : "Akun klien hanya dapat diberi peran klien.", "peran_tidak_cocok");
      }
      const { data: r, error } = await ctx.admin
        .from("user_roles")
        .insert({ employee_id: d.employeeId, role: d.role, project_id: butuhProyek ? d.projectId : null })
        .select("id")
        .single();
      if (error || !r) galatDb(error, "Peran gagal ditambahkan.");
      await catatAudit(ctx, "PERAN_TAMBAH", "user_roles", { employee_id: d.employeeId, role: d.role, project_id: d.projectId });
      return { id: r.id };
    }

    // Menyerahkan peran direktur: orang baru diberi peran dulu, baru yang lama dilepas, supaya selalu ada direktur.
    case "admin_buat": {
      wajibPeran(ctx, ["direktur"]);
      const d = data as D<"admin_buat">;
      const email = d.email.toLowerCase();
      const hp = d.noHp.startsWith("+") ? d.noHp : d.noHp.startsWith("0") ? `+62${d.noHp.slice(1)}` : `+${d.noHp}`;
      const { data: ada } = await ctx.admin.from("employees").select("id").eq("email", email).limit(1);
      if (ada?.length) throw new GalatApi(409, "Email itu sudah dipakai akun lain. Jadikan akun itu direktur lewat Ganti atau tambah direktur.", "duplikat");
      // Status eksternal: bukan karyawan yang digaji.
      const { data: e, error } = await ctx.admin
        .from("employees")
        .insert({ jenis: "internal", nama: d.nama, no_hp: hp, email, jabatan: "Administrator", status_kontrak: "eksternal", sisa_cuti: 0 })
        .select("id")
        .single();
      if (error || !e) galatDb(error, "Akun admin gagal dibuat.");
      const id = e.id as string;
      const { data: akun, error: gagal } = await ctx.admin.auth.admin.createUser({ email, password: d.sandi, email_confirm: true, user_metadata: { nama: d.nama, employee_id: id } });
      if (gagal || !akun.user) {
        await ctx.admin.from("employees").delete().eq("id", id);
        throw new GalatApi(409, "Akun gagal dibuat: email sudah dipakai akun lain.", "duplikat");
      }
      await ctx.admin.from("employees").update({ auth_user_id: akun.user.id }).eq("id", id);
      const { error: gp } = await ctx.admin.from("user_roles").insert({ employee_id: id, role: "direktur", project_id: null });
      if (gp) galatDb(gp, "Akun dibuat, tapi perannya gagal disimpan. Beri peran lewat Ganti atau tambah direktur.");
      await catatAudit(ctx, "ADMIN_BUAT", "user_roles", { employee_id: id, nama: d.nama, dari: ctx.pegawai.id });
      return { id };
    }

    case "direktur_ganti": {
      wajibPeran(ctx, ["direktur"]);
      const d = data as D<"direktur_ganti">;
      if (d.employeeId === ctx.pegawai.id) throw new GalatApi(422, "Anda sudah direktur. Pilih orang lain.", "data_tidak_valid");
      const e = await ambil(ctx, "employees", d.employeeId, "id, jenis, nama, aktif, auth_user_id");
      if (e.jenis !== "internal" || !e.aktif) throw new GalatApi(422, "Pilih karyawan yang masih aktif.", "peran_tidak_cocok");
      if (!e.auth_user_id) throw new GalatApi(422, `${e.nama} belum punya kata sandi. Buat dulu kata sandinya agar bisa masuk.`, "akun_belum_ada");
      const { data: ada } = await ctx.admin.from("user_roles").select("id").eq("employee_id", d.employeeId).eq("role", "direktur").limit(1);
      if (!ada?.length) {
        const { error } = await ctx.admin.from("user_roles").insert({ employee_id: d.employeeId, role: "direktur", project_id: null });
        if (error) galatDb(error, "Peran gagal diberikan.");
      }
      if (d.lepas) {
        const { error } = await ctx.admin.from("user_roles").delete().eq("employee_id", ctx.pegawai.id).eq("role", "direktur");
        if (error) galatDb(error, "Peran lama gagal dilepas.");
      }
      await catatAudit(ctx, "DIREKTUR_GANTI", "user_roles", { employee_id: d.employeeId, nama: e.nama, dari: ctx.pegawai.id, dilepas: d.lepas });
      await kabari(ctx, [d.employeeId], "sistem", "Anda sekarang direktur di Panel Kantor", `Diberikan oleh ${ctx.pegawai.nama}. Semua menu dan persetujuan terbuka untuk Anda.`);
      return { id: d.employeeId };
    }

    case "proyek_foto": {
      const d = data as D<"proyek_foto">;
      wajibPeran(ctx, ["pm", "site_lead", "direktur"], d.id);
      const p = await ambil(ctx, "projects", d.id, "id, foto");
      const foto = (p.foto as string[] | null) ?? [];
      if (!foto.includes(d.path)) throw new GalatApi(404, "Foto tidak ditemukan. Muat ulang halaman.", "tidak_ada");
      const sisa = foto.filter((f) => f !== d.path);
      const { error } = await ctx.admin.from("projects").update({ foto: d.aksi === "sampul" ? [d.path, ...sisa] : sisa }).eq("id", d.id);
      if (error) galatDb(error, "Foto gagal disimpan.");
      if (d.aksi === "hapus") await ctx.admin.storage.from("fieldops-media").remove([d.path]);
      return { id: d.id };
    }

    case "peran_hapus": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"peran_hapus">;
      const r = await ambil(ctx, "user_roles", d.id, "id, role, employee_id, project_id");
      if (r.role === "direktur") {
        wajibPeran(ctx, ["direktur"]);
        const { count } = await ctx.admin.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "direktur");
        if ((count ?? 0) <= 1) throw new GalatApi(409, "Peran direktur terakhir tidak dapat dicabut.", "direktur_terakhir");
      }
      if (r.employee_id === ctx.pegawai.id && ["hr", "direktur"].includes(r.role as string)) {
        throw new GalatApi(409, "Anda tidak dapat mencabut hak kelola akses milik sendiri.", "peran_sendiri");
      }
      const { error } = await ctx.admin.from("user_roles").delete().eq("id", d.id);
      if (error) galatDb(error, "Peran gagal dicabut.");
      await catatAudit(ctx, "PERAN_HAPUS", "user_roles", r);
      return { id: d.id };
    }

    case "karyawan_tambah": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"karyawan_tambah">;
      const hp = d.noHp.startsWith("+") ? d.noHp : d.noHp.startsWith("0") ? `+62${d.noHp.slice(1)}` : `+${d.noHp}`;
      if (d.jenis === "klien" && !d.email) throw new GalatApi(422, "Akun klien wajib memakai email.", "isian_tidak_lengkap");
      const { data: e, error } = await ctx.admin
        .from("employees")
        .insert({
          jenis: d.jenis,
          nama: d.nama,
          no_hp: hp,
          email: d.email?.toLowerCase() ?? null,
          nik: d.nik || null,
          jabatan: d.jabatan || null,
          status_kontrak: d.jenis === "klien" ? "eksternal" : d.statusKontrak,
          sisa_cuti: d.jenis === "klien" ? 0 : 12,
        })
        .select("id")
        .single();
      if (error || !e) galatDb(error, "Data gagal disimpan.");
      await catatAudit(ctx, "KARYAWAN_TAMBAH", "employees", { id: e.id, nama: d.nama, jenis: d.jenis });
      return { id: e.id };
    }

    case "karyawan_ubah": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"karyawan_ubah">;
      const lama = await ambil(ctx, "employees", d.id, "id, jenis, email, no_hp, auth_user_id, sisa_cuti, rekening");
      await jagaAkunInvestor(ctx, d.id);
      if (d.sisaCuti !== undefined && d.sisaCuti !== Number(lama.sisa_cuti ?? 0)) bukanUntukDiriSendiri(ctx, d.id, "Sisa cuti");
      const hp = d.noHp.startsWith("+") ? d.noHp : d.noHp.startsWith("0") ? `+62${d.noHp.slice(1)}` : `+${d.noHp}`;
      const email = d.email?.toLowerCase() || null;
      if (email !== (lama.email ?? null) || hp !== lama.no_hp) await jagaAkunDirektur(ctx, d.id);
      if (lama.jenis === "klien" && !email) throw new GalatApi(422, "Akun klien wajib memakai email.", "isian_tidak_lengkap");
      if (d.kontrakSampai && d.statusKontrak === "tetap") throw new GalatApi(422, "Karyawan tetap tidak memakai tanggal akhir kontrak.", "data_tidak_valid");
      if (d.mulaiKerja && d.kontrakMulai && d.kontrakMulai < d.mulaiKerja) throw new GalatApi(422, "Kontrak tidak bisa dimulai sebelum tanggal mulai kerja.", "data_tidak_valid");
      if (d.kontrakMulai && d.kontrakSampai && d.kontrakSampai < d.kontrakMulai) throw new GalatApi(422, "Kontrak berakhir sebelum dimulai. Periksa tanggalnya.", "data_tidak_valid");
      if (d.berhenti && d.mulaiKerja && d.berhenti < d.mulaiKerja) throw new GalatApi(422, "Tanggal berhenti mendahului tanggal mulai kerja.", "data_tidak_valid");
      const { error } = await ctx.admin
        .from("employees")
        .update({
          nama: d.nama,
          no_hp: hp,
          email,
          nik: d.nik || null,
          jabatan: d.jabatan || null,
          status_kontrak: lama.jenis === "klien" ? "eksternal" : d.statusKontrak,
          kontrak_sampai: d.statusKontrak === "tetap" ? null : (d.kontrakSampai ?? null),
          ...(d.mulaiKerja !== undefined ? { mulai_kerja: d.mulaiKerja } : {}),
          ...(d.kontrakMulai !== undefined || d.statusKontrak === "tetap" ? { kontrak_mulai: d.statusKontrak === "tetap" ? null : (d.kontrakMulai ?? null) } : {}),
          ...(d.berhenti !== undefined ? { berhenti: d.berhenti } : {}),
          bpjs_tk: d.bpjsTk || null,
          bpjs_kes: d.bpjsKes || null,
          rekening: d.rekening || null,
          ...(d.sisaCuti !== undefined ? { sisa_cuti: d.sisaCuti } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", d.id);
      if (error?.code === "23505") throw new GalatApi(409, "Nomor HP, NIK, atau email sudah dipakai karyawan lain.", "duplikat");
      if (error) galatDb(error, "Data karyawan gagal disimpan.");
      // Email login ikut diganti bila akun memakai email lama (bukan email sintetis nomor HP).
      if (lama.auth_user_id && email && email !== lama.email) {
        const { data: au } = await ctx.admin.auth.admin.getUserById(lama.auth_user_id as string);
        if (au.user?.email && au.user.email === lama.email) {
          const { error: ae } = await ctx.admin.auth.admin.updateUserById(lama.auth_user_id as string, { email, email_confirm: true });
          if (ae) {
            await ctx.admin.from("employees").update({ email: lama.email }).eq("id", d.id);
            throw new GalatApi(409, "Email sudah dipakai akun lain. Data lain tersimpan, email tidak diubah.", "duplikat");
          }
        }
      }
      await catatAudit(ctx, "KARYAWAN_UBAH", "employees", { id: d.id, nama: d.nama, ...((lama.rekening ?? "") !== (d.rekening ?? "") ? { rekening_sebelum: lama.rekening, rekening_sesudah: d.rekening || null } : {}) });
      return { id: d.id };
    }

    case "sertifikat_hapus": {
      wajibPeran(ctx, ["hr", "hse", "direktur"]);
      const d = data as D<"sertifikat_hapus">;
      const c = await ambil(ctx, "certificates", d.id, "id, employee_id, jenis, file_url");
      const { error } = await ctx.admin.from("certificates").delete().eq("id", d.id);
      if (error) galatDb(error, "Sertifikat gagal dihapus.");
      if (c.file_url) await ctx.admin.storage.from("fieldops-media").remove([c.file_url as string]);
      await catatAudit(ctx, "SERTIFIKAT_HAPUS", "certificates", c);
      return { id: d.id };
    }

    case "padam_buat": {
      const d = data as D<"padam_buat">;
      const st = await ambil(ctx, "sites", d.siteId, "id, nama, project_id");
      wajibPeran(ctx, ["hse", "pm", "site_lead", "direktur"], st.project_id as string);
      const batas = `${d.batasPadam}:00+07:00`;
      if (Date.parse(batas) < Date.now() - 3_600_000) throw new GalatApi(422, "Batas padam sudah lewat.", "data_tidak_valid");
      const { data: w, error } = await ctx.admin
        .from("outage_windows")
        .insert({ site_id: d.siteId, nomor_izin: d.nomorIzin, batas_padam: batas })
        .select("id")
        .single();
      if (error || !w) galatDb(error, "Jendela padam gagal disimpan.");
      const ke = await penerimaProyek(ctx.admin, st.project_id as string, ["site_lead", "teknisi"]);
      await kabari(ctx, ke, "k3", "Jendela padam baru", `${st.nama} (${d.nomorIzin}): dua orang wajib memeriksa sebelum lapor siap energize.`);
      await catatAudit(ctx, "PADAM_BUAT", "outage_windows", { id: w.id, ...d });
      return { id: w.id };
    }

    case "padam_hapus": {
      const d = data as D<"padam_hapus">;
      const w = await ambil(ctx, "outage_windows", d.id, "id, nomor_izin, cek_orang_1, siap_energize, sites(project_id)");
      wajibPeran(ctx, ["hse", "pm", "direktur"], ((w.sites as Baris | null)?.project_id as string) ?? null);
      if (w.siap_energize || !Array.isArray(w.cek_orang_1)) throw new GalatApi(409, "Jendela padam yang sudah diperiksa tidak dapat dihapus.", "sudah_diputuskan");
      const { error } = await ctx.admin.from("outage_windows").delete().eq("id", d.id);
      if (error) galatDb(error, "Jendela padam gagal dihapus.");
      await catatAudit(ctx, "PADAM_HAPUS", "outage_windows", { id: d.id, nomor_izin: w.nomor_izin });
      return { id: d.id };
    }

    case "hutang_buat": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"hutang_buat">;
      let proyekNama = "Umum";
      if (d.projectId) proyekNama = (await ambil(ctx, "projects", d.projectId, "nama")).nama as string;
      if (d.poId) {
        const po = await ambil(ctx, "purchase_orders", d.poId, "nomor, status");
        if (po.status !== "disetujui") throw new GalatApi(409, `${po.nomor} belum disetujui.`, "status_tidak_valid");
      }
      if ((d.ppn ?? 0) >= d.nominal) throw new GalatApi(422, "PPN harus lebih kecil dari total tagihan.", "data_tidak_valid");
      const tgl = d.tanggal ?? hariIniWib();
      await wajibBulanTerbuka(ctx.admin, tgl);
      const { data: v, error } = await ctx.admin
        .from("vendor_bills")
        .insert({
          vendor: d.vendor, nomor: d.nomor, proyek_nama: proyekNama, nominal: d.nominal, jatuh_tempo: d.jatuhTempo, tanggal: tgl, akun: d.akun ?? null, ppn: d.ppn ?? 0,
          nomor_faktur: d.nomorFaktur || null, tanggal_faktur: d.tanggalFaktur ?? null, npwp: (d.npwp ?? "").replace(/\D/g, "") || null, po_id: d.poId ?? null,
        })
        .select("id, nomor")
        .single();
      if (error || !v) galatDb(error, "Tagihan vendor gagal disimpan.");
      await catatAudit(ctx, "HUTANG_BUAT", "vendor_bills", { id: v.id, ...d });
      return { id: v.id, nomor: v.nomor };
    }

    case "prospek_buat": {
      wajibPeran(ctx, ["pm", "finance", "direktur"]);
      const d = data as D<"prospek_buat">;
      const hp = d.noHp ? (d.noHp.startsWith("+") ? d.noHp : d.noHp.startsWith("0") ? `+62${d.noHp.slice(1)}` : `+${d.noHp}`) : "-";
      const { data: pr, error } = await ctx.admin
        .from("prospects")
        .insert({
          sumber: "kontak",
          nama: d.nama,
          perusahaan: d.perusahaan || null,
          no_hp: hp,
          email: d.email?.toLowerCase() || null,
          layanan: d.layanan || null,
          ringkasan: d.ringkasan,
          estimasi_nilai: d.estimasiNilai ?? null,
          detail: { input: "manual", dicatat_oleh: ctx.pegawai.nama },
          status: "dihubungi",
          ditangani_oleh: ctx.pegawai.id,
        })
        .select("id")
        .single();
      if (error || !pr) galatDb(error, "Prospek gagal disimpan.");
      await catatAudit(ctx, "PROSPEK_BUAT", "prospects", { id: pr.id, nama: d.nama });
      return { id: pr.id };
    }

    case "dokumen_hapus": {
      wajibPeran(ctx, ["hse", "finance", "hr", "direktur"]);
      const d = data as D<"dokumen_hapus">;
      const doc = await ambil(ctx, "company_documents", d.id, "id, nama, nomor, file_url");
      const { error } = await ctx.admin.from("company_documents").delete().eq("id", d.id);
      if (error) galatDb(error, "Dokumen gagal dihapus.");
      if (doc.file_url) await ctx.admin.storage.from("fieldops-media").remove([doc.file_url as string]);
      await catatAudit(ctx, "DOKUMEN_HAPUS", "company_documents", doc);
      return { id: d.id };
    }

    case "alat_ubah": {
      wajibPeran(ctx, ["pm", "hse", "finance", "direktur"]);
      const d = data as D<"alat_ubah">;
      await ambil(ctx, "equipment_assets", d.id, "id");
      const { error } = await ctx.admin.from("equipment_assets").update({ kode_aset: d.kodeAset.toUpperCase(), nama: d.nama, lokasi: d.lokasi }).eq("id", d.id);
      if (error?.code === "23505") throw new GalatApi(409, "Kode aset sudah dipakai alat lain.", "duplikat");
      if (error) galatDb(error, "Data alat gagal disimpan.");
      await catatAudit(ctx, "ALAT_UBAH", "equipment_assets", d);
      return { id: d.id };
    }

    case "karyawan_aktif": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"karyawan_aktif">;
      if (d.id === ctx.pegawai.id) throw new GalatApi(409, "Anda tidak dapat menonaktifkan akun sendiri.", "akun_sendiri");
      await jagaAkunInvestor(ctx, d.id);
      await jagaAkunDirektur(ctx, d.id);
      const e = await ambil(ctx, "employees", d.id, "id, auth_user_id");
      const { error } = await ctx.admin.from("employees").update({ aktif: d.aktif }).eq("id", d.id);
      if (error) galatDb(error, "Status akun gagal diubah.");
      if (!d.aktif) {
        await ctx.admin.from("devices").update({ aktif: false, status: "nonaktif" }).eq("employee_id", d.id).eq("aktif", true);
        if (e.auth_user_id) await ctx.admin.auth.admin.signOut(e.auth_user_id as string).catch(() => undefined);
      }
      await catatAudit(ctx, d.aktif ? "AKUN_AKTIFKAN" : "AKUN_NONAKTIFKAN", "employees", { id: d.id });
      return { id: d.id };
    }

    case "penugasan_tambah": {
      const d = data as D<"penugasan_tambah">;
      const st = await ambil(ctx, "sites", d.siteId, "id, project_id, nama");
      wajibPeran(ctx, ["pm", "hr", "direktur"], st.project_id as string);
      const { data: ada } = await ctx.admin
        .from("assignments")
        .select("id")
        .eq("employee_id", d.employeeId)
        .eq("site_id", d.siteId)
        .is("tanggal_selesai", null)
        .maybeSingle();
      if (ada) throw new GalatApi(409, "Karyawan ini sudah ditugaskan di site tersebut.", "duplikat");
      const { data: a, error } = await ctx.admin
        .from("assignments")
        .insert({ employee_id: d.employeeId, site_id: d.siteId, tanggal_mulai: d.mulai })
        .select("id")
        .single();
      if (error || !a) galatDb(error, "Penugasan gagal disimpan.");
      await kabari(ctx, [d.employeeId], "tugas", "Penugasan baru", `Anda ditugaskan di ${st.nama} mulai ${d.mulai}.`);
      return { id: a.id };
    }

    case "penugasan_akhiri": {
      const d = data as D<"penugasan_akhiri">;
      const a = await ambil(ctx, "assignments", d.id, "id, site_id, sites(project_id)");
      const pid = (a.sites as { project_id?: string } | null)?.project_id;
      wajibPeran(ctx, ["pm", "hr", "direktur"], pid);
      const { error } = await ctx.admin
        .from("assignments")
        .update({ tanggal_selesai: new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10) })
        .eq("id", d.id);
      if (error) galatDb(error, "Penugasan gagal diakhiri.");
      return { id: d.id };
    }

    case "gaji_atur": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"gaji_atur">;
      bukanUntukDiriSendiri(ctx, d.employeeId, "Gaji");
      await ambil(ctx, "employees", d.employeeId, "id");
      const { data: sebelum } = await ctx.admin.from("salary_components").select("*").eq("employee_id", d.employeeId).maybeSingle();
      const { error } = await ctx.admin.from("salary_components").upsert({
        employee_id: d.employeeId,
        gaji_pokok: d.gajiPokok,
        tunjangan_jabatan: d.tunjanganJabatan ?? 0,
        tunjangan_site_harian: d.tunjanganSiteHarian ?? 0,
        tarif_lembur_jam: d.tarifLemburJam ?? 0,
        uang_sppd_harian: d.uangSppdHarian ?? 0,
        skema: d.skema ?? "bulanan",
        upah_harian: d.upahHarian ?? 0,
        ...(d.statusPtkp !== undefined ? { status_ptkp: d.statusPtkp || null } : {}),
        ...(d.npwp ? { npwp: d.npwp } : {}),
        diperbarui: new Date().toISOString(),
      });
      if (error) galatDb(error, "Komponen gaji gagal disimpan.");
      await catatAudit(ctx, "GAJI_ATUR", "salary_components", { employee_id: d.employeeId, sebelum, sesudah: d });
      return { id: d.employeeId };
    }

    case "lowongan_buat": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"lowongan_buat">;
      const { data: j, error } = await ctx.admin
        .from("job_openings")
        .insert({ judul: d.judul, lokasi: d.lokasi, jenis_kontrak: d.jenisKontrak || "Harian", kuota: d.kuota, syarat_ak3: d.syaratAk3, aktif: true })
        .select("id")
        .single();
      if (error || !j) galatDb(error, "Lowongan gagal disimpan.");
      return { id: j.id };
    }

    case "bank_impor": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"bank_impor">;
      const baris = parseMutasiCsv(d.csv);
      if (!baris.length) throw new GalatApi(422, "Tidak ada baris yang terbaca. Format: tanggal,keterangan,masuk/keluar,nominal", "data_tidak_valid");
      const [{ data: inv }, { data: vb }, { data: ada }, { data: ptg }, { data: prof }] = await Promise.all([
        ctx.admin.from("invoices").select("id, nomor, nominal, ppn, projects(klien), kontrak_klien(klien_nama, kode_faktur)").in("status", ["terkirim", "lewat_tempo"]),
        ctx.admin.from("vendor_bills").select("id, nomor, nominal, vendor").in("status", ["terbuka", "dijadwalkan"]),
        ctx.admin.from("bank_transactions").select("tanggal, keterangan, nominal"),
        ctx.admin.from("pajak_potong").select("invoice_id, bill_id, nilai"),
        ctx.admin.from("profil_perusahaan").select("pajak_pph_klien").maybeSingle(),
      ]);
      const potong = new Map((ptg ?? []).map((p) => [(p.invoice_id ?? p.bill_id) as string, Number(p.nilai)]));
      const tarif = pphKlienSah(prof?.pajak_pph_klien) ? PPH_KLIEN[prof.pajak_pph_klien].tarif : 0;
      /** Uang yang benar-benar diterima setelah PPh dipotong dan PPN dipungut klien. */
      const terima = (i: Record<string, unknown>) => {
        const pph = potong.get(i.id as string) ?? nilaiPotong(hargaInvoice(i), tarif);
        const pungut = dipungutPembeli({ kode_faktur: (i.kontrak_klien as { kode_faktur?: string } | null)?.kode_faktur }) ? Number(i.ppn ?? 0) : 0;
        return [Number(i.nominal) - pph, Number(i.nominal) - pungut, Number(i.nominal) - pph - pungut];
      };
      const ref = [
        ...(inv ?? []).map((i) => ({ nomor: i.nomor as string, pihak: (i.kontrak_klien as unknown as { klien_nama?: string } | null)?.klien_nama ?? (i.projects as unknown as { klien?: string } | null)?.klien ?? "", nominal: Number(i.nominal), alternatif: terima(i), arah: "masuk" as const })),
        ...(vb ?? []).map((v) => ({ nomor: v.nomor as string, pihak: v.vendor as string, nominal: Number(v.nominal), alternatif: [Number(v.nominal) - (potong.get(v.id as string) ?? 0)], arah: "keluar" as const })),
      ];
      const sudah = new Set((ada ?? []).map((a) => `${a.tanggal}|${a.keterangan}|${a.nominal}`));
      const baru = baris.filter((b) => !sudah.has(`${b.tanggal}|${b.keterangan}|${b.nominal}`));
      const isi = baru.map((b) => {
        const c = cocokkanMutasi(b, ref);
        const nomor = c.referensi?.split(" ")[0] ?? null;
        // Satu tagihan hanya dipasangkan dengan satu mutasi.
        const terpakai = ref.findIndex((r) => r.nomor === nomor);
        const jenisRef = terpakai >= 0 ? ref.splice(terpakai, 1)[0].arah : null;
        const tipe = c.referensi?.startsWith("Biaya bank") ? "biaya_bank" : jenisRef ? (jenisRef === "masuk" ? "invoice" : "vendor_bill") : null;
        return {
          tanggal: b.tanggal,
          keterangan: b.keterangan,
          arah: b.arah,
          nominal: b.nominal,
          referensi_tipe: tipe,
          referensi_no: tipe === "biaya_bank" ? "6109" : nomor,
          status: c.status === "Cocok" ? "cocok" : "perlu_cek",
        };
      });
      if (isi.length) {
        const { error } = await ctx.admin.from("bank_transactions").insert(isi);
        if (error) galatDb(error, "Mutasi bank gagal disimpan.");
      }
      await catatAudit(ctx, "BANK_IMPOR", "bank_transactions", { baris: baris.length, baru: isi.length });
      return { nomor: `${isi.length} baris baru, ${isi.filter((x) => x.status === "cocok").length} cocok otomatis, ${baris.length - isi.length} sudah pernah diimpor${baris.dilewati ? `, ${baris.dilewati} baris tidak terbaca` : ""}` };
    }

    case "bank_tandai": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"bank_tandai">;
      await ubahBila(ctx, "bank_transactions", d.id, "perlu_cek", { status: "manual" });
      await catatAudit(ctx, "BANK_TANDAI_MANUAL", "bank_transactions", d);
      return { id: d.id };
    }

    case "prospek_status": {
      wajibPeran(ctx, ["pm", "direktur"]);
      const d = data as D<"prospek_status">;
      const pr = await ambil(ctx, "prospects", d.id, "id, status");
      if (pr.status === "penawaran" || pr.status === "batal") throw new GalatApi(409, "Prospek ini sudah ditutup.", "status_tidak_valid");
      await ubahBila(ctx, "prospects", d.id, pr.status as string, { status: d.status, ditangani_oleh: ctx.pegawai.id });
      return { id: d.id };
    }

    case "penawaran_buat": {
      wajibPeran(ctx, ["pm", "finance", "direktur"]);
      const d = data as D<"penawaran_buat">;
      const rincian = d.rincian ?? [];
      const subtotal = rincian.length ? totalHarga(rincian) : (d.subtotal ?? 0);
      const hpp = rincian.length ? totalModal(rincian) : d.hpp;
      if (subtotal < 1 || hpp == null) throw new GalatApi(422, "Isi rincian barang, atau nilai penawaran dan perkiraan biayanya.", "isian_tidak_lengkap");
      if (hpp >= subtotal) throw new GalatApi(422, "Perkiraan biaya tidak boleh sama atau melebihi nilai penawaran.", "data_tidak_valid");
      const ppn = Math.round(subtotal * 0.11);
      const margin = Number((((subtotal - hpp) / subtotal) * 100).toFixed(2));
      // Aturan persetujuan: margin di bawah 15% atau nilai di atas Rp1 miliar perlu direktur.
      const perluDirektur = margin < 15 || subtotal + ppn > 1_000_000_000;
      const { data: no, error: noErr } = await ctx.admin.rpc("nomor_dokumen", { p_awalan: "QT" });
      if (noErr || !no) throw new GalatApi(500, "Nomor dokumen gagal dibuat.", "galat_server");
      const { data: q, error } = await ctx.admin
        .from("quotations")
        .insert({
          nomor: no,
          klien: d.klien,
          judul: d.judul,
          subtotal,
          ppn,
          total: subtotal + ppn,
          hpp,
          rincian: rincian.length ? rincian : null,
          margin_persen: margin,
          perlu_direktur: perluDirektur,
          status: perluDirektur ? "menunggu_direktur" : "draf",
          prospect_id: d.prospectId ?? null,
          dibuat_oleh: ctx.pegawai.id,
        })
        .select("id, nomor")
        .single();
      if (error || !q) galatDb(error, "Penawaran gagal dibuat.");
      if (d.prospectId) await ctx.admin.from("prospects").update({ status: "penawaran", quotation_id: q.id, ditangani_oleh: ctx.pegawai.id }).eq("id", d.prospectId);
      if (perluDirektur) {
        const dir = await penerimaProyek(ctx.admin, null, ["direktur"]);
        await kabari(ctx, dir, "persetujuan", "Penawaran perlu persetujuan", `${q.nomor} · ${d.klien} · margin ${margin.toLocaleString("id-ID")}%`, "/kantor");
      }
      return { id: q.id, nomor: q.nomor };
    }

    case "plts_laporan": {
      const d = data as D<"plts_laporan">;
      wajibPeran(ctx, ["pm", "direktur"], d.projectId);
      // Faktor emisi jaringan listrik Indonesia ~0,87 kg CO2 per kWh.
      const nilai = {
        project_id: d.projectId,
        bulan: d.bulan,
        produksi_kwh: d.produksiKwh,
        target_kwh: d.targetKwh,
        tarif_kwh: d.tarifKwh,
        penghematan_rp: d.produksiKwh * d.tarifKwh,
        co2_ton: Number(((d.produksiKwh * 0.87) / 1000).toFixed(2)),
        dikirim_at: new Date().toISOString(),
      };
      const { data: ada } = await ctx.admin.from("plts_monthly_reports").select("id").eq("project_id", d.projectId).eq("bulan", d.bulan).maybeSingle();
      const { error } = ada
        ? await ctx.admin.from("plts_monthly_reports").update(nilai).eq("id", ada.id)
        : await ctx.admin.from("plts_monthly_reports").insert(nilai);
      if (error) galatDb(error, "Laporan produksi gagal disimpan.");
      const klien = await penerimaProyek(ctx.admin, d.projectId, ["klien"]);
      await kabari(ctx, klien, "tugas", "Laporan produksi bulanan", `Produksi ${d.produksiKwh.toLocaleString("id-ID")} kWh sudah tersedia di portal.`, `/portal?proyek=${d.projectId}`);
      return { id: d.projectId };
    }

    case "alat_buat": {
      wajibPeran(ctx, ["pm", "hse", "finance", "direktur"]);
      const d = data as D<"alat_buat">;
      const { data: a, error } = await ctx.admin
        .from("equipment_assets")
        .insert({ kode_aset: d.kodeAset.toUpperCase(), nama: d.nama, kalibrasi_sampai: d.kalibrasiSampai, lokasi: d.lokasi || "Gudang", status: "tersedia" })
        .select("id, kode_aset")
        .single();
      if (error || !a) galatDb(error, "Alat gagal disimpan.");
      return { id: a.id, nomor: a.kode_aset };
    }

    case "alat_kalibrasi": {
      wajibPeran(ctx, ["pm", "hse", "finance", "direktur"]);
      const d = data as D<"alat_kalibrasi">;
      const a = await ambil(ctx, "equipment_assets", d.id, "id, status");
      const { error } = await ctx.admin
        .from("equipment_assets")
        .update({ kalibrasi_sampai: d.sampai, ...(a.status === "kalibrasi" ? { status: "tersedia" } : {}) })
        .eq("id", d.id);
      if (error) galatDb(error, "Tanggal kalibrasi gagal disimpan.");
      await catatAudit(ctx, "ALAT_KALIBRASI", "equipment_assets", d);
      return { id: d.id };
    }

    case "surat_jalan_terima": {
      wajibInternal(ctx);
      const d = data as D<"surat_jalan_terima">;
      await ubahBila(ctx, "delivery_notes", d.id, "dikirim", { status: "diterima" });
      return { id: d.id };
    }

    case "template_status": {
      wajibPeran(ctx, ["pm", "direktur"]);
      const d = data as D<"template_status">;
      await ambil(ctx, "test_templates", d.id, "id");
      const { error } = await ctx.admin.from("test_templates").update({ status: d.status }).eq("id", d.id);
      if (error) galatDb(error, "Status template gagal diubah.");
      await catatAudit(ctx, "TEMPLATE_" + d.status.toUpperCase(), "test_templates", d);
      return { id: d.id };
    }

    case "dokumen_perbarui": {
      wajibPeran(ctx, ["hse", "finance", "hr", "direktur"]);
      const d = data as D<"dokumen_perbarui">;
      await ambil(ctx, "company_documents", d.id, "id");
      const { error } = await ctx.admin.from("company_documents").update({ berlaku_sampai: d.berlakuSampai }).eq("id", d.id);
      if (error) galatDb(error, "Masa berlaku gagal diperbarui.");
      return { id: d.id };
    }

    case "proyek_buat": {
      wajibPeran(ctx, ["direktur"]);
      const d = data as D<"proyek_buat">;
      if (d.mulai && d.selesai && d.selesai < d.mulai) throw new GalatApi(422, "Tanggal selesai sebelum tanggal mulai.", "data_tidak_valid");
      const { data: pr, error } = await ctx.admin
        .from("projects")
        .insert({ kode: d.kode.toUpperCase(), nama: d.nama, klien: d.klien, nilai_kontrak: d.nilaiKontrak, mulai: d.mulai ?? null, selesai: d.selesai ?? null, status: "rencana" })
        .select("id, kode")
        .single();
      if (error || !pr) galatDb(error, "Proyek gagal dibuat.");
      await catatAudit(ctx, "PROYEK_BUAT", "projects", pr);
      return { id: pr.id, nomor: pr.kode };
    }

    case "proyek_status": {
      const d = data as D<"proyek_status">;
      wajibPeran(ctx, ["pm", "direktur"], d.id);
      const { error } = await ctx.admin.from("projects").update({ status: d.status }).eq("id", d.id);
      if (error) galatDb(error, "Status proyek gagal diubah.");
      await catatAudit(ctx, "PROYEK_STATUS", "projects", d);
      return { id: d.id };
    }

    case "kontrak_buat": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"kontrak_buat">;
      const { data: k, error } = await ctx.admin
        .from("kontrak_klien")
        .insert({
          project_id: d.projectId ?? null,
          klien_nama: d.klienNama,
          klien_kode: d.klienKode,
          klien_alamat: d.klienAlamat,
          klien_npwp: d.klienNpwp || null,
          kontak_nama: d.kontakNama || null,
          kontak_hp: d.kontakHp || null,
          nomor_po: d.nomorPo,
          tanggal_po: d.tanggalPo,
          judul: d.judul,
          pekerjaan: d.pekerjaan,
          lokasi: d.lokasi || null,
          ppn_persen: d.ppnPersen,
          dpp_pembilang: d.dppPembilang,
          dpp_penyebut: d.dppPenyebut,
          termin_hari: d.terminHari,
          retensi_persen: d.retensiPersen ?? 0,
          retensi_sampai: d.retensiPersen ? (d.retensiSampai ?? null) : null,
          dibuat_oleh: ctx.pegawai.id,
        })
        .select("id")
        .single();
      if (error || !k) galatDb(error, "Kontrak gagal disimpan.");
      const { error: e1 } = await ctx.admin
        .from("kontrak_item")
        .insert(d.item.map((i, n) => ({ kontrak_id: k.id, urut: n + 1, judul: i.judul, uraian: i.uraian || null, qty: i.qty, satuan: i.satuan, harga_satuan: i.hargaSatuan })));
      if (e1) {
        await ctx.admin.from("kontrak_klien").delete().eq("id", k.id);
        galatDb(e1, "Item kontrak gagal disimpan.");
      }
      await catatAudit(ctx, "KONTRAK_BUAT", "kontrak_klien", { id: k.id, nomorPo: d.nomorPo, klien: d.klienKode });
      return { id: k.id, nomor: d.nomorPo };
    }

    case "kontrak_status": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"kontrak_status">;
      const k = await ambil(ctx, "kontrak_klien", d.id, "id, status");
      await ubahBila(ctx, "kontrak_klien", d.id, k.status as string, { status: d.status });
      await catatAudit(ctx, "KONTRAK_" + d.status.toUpperCase(), "kontrak_klien", { id: d.id });
      return { id: d.id };
    }

    case "termin_buat": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"termin_buat">;
      const k = await ambil(ctx, "kontrak_klien", d.kontrakId, "id, project_id, klien_kode, judul, ppn_persen, dpp_pembilang, dpp_penyebut, termin_hari, status, langsung");
      if (k.langsung) throw new GalatApi(409, "Invoice langsung hanya punya satu tagihan. Buat invoice baru.", "status_tidak_valid");
      // Retensi justru ditagih setelah pekerjaannya selesai.
      if (k.status !== "berjalan" && !d.retensi) throw new GalatApi(409, "Kontrak sudah selesai.", "status_tidak_valid");
      const posisi = await posisiKontrak(ctx, d.kontrakId);
      const { total } = posisi;
      const progresKe = posisi.progresTerakhir + 1;
      const pajak = { ppnPersen: Number(k.ppn_persen), dppPembilang: Number(k.dpp_pembilang), dppPenyebut: Number(k.dpp_penyebut) };
      let isi: { persen?: number; nilai?: number } = { persen: d.persen, nilai: d.nilai };
      if (d.retensi) {
        if (!posisi.retensi) throw new GalatApi(409, "Kontrak ini tidak punya retensi.", "status_tidak_valid");
        if (posisi.sudahRetensi) throw new GalatApi(409, "Retensi kontrak ini sudah ditagih.", "duplikat");
        isi = { nilai: Math.min(posisi.retensi, total - posisi.ditagih) };
      } else if (d.persen == null && d.nilai == null) throw new GalatApi(422, "Isi persen progres atau nilai termin.", "isian_tidak_lengkap");
      const h = hitungTermin(total, pajak, isi);
      if (h.nilaiProgres <= 0) throw new GalatApi(422, "Nilai termin harus lebih dari nol.", "data_tidak_valid");
      if (posisi.ditagih + h.nilaiProgres > total) throw new GalatApi(422, "Total termin melebihi nilai kontrak.", "data_tidak_valid");
      // Bagian yang ditahan klien hanya bisa ditagih lewat invoice retensi.
      const sisaBiasa = total - posisi.retensi - posisi.ditagih;
      if (!d.retensi && !posisi.sudahRetensi && h.nilaiProgres > sisaBiasa) {
        throw new GalatApi(422, `Yang bisa ditagih sekarang ${formatRupiah(Math.max(0, sisaBiasa))}. Sisanya, ${formatRupiah(posisi.retensi)}, adalah retensi.`, "data_tidak_valid");
      }
      const nomor = nomorInvoice(d.urut, k.klien_kode as string, progresKe, d.tanggal);
      const jatuh = new Date(`${d.tanggal}T00:00:00Z`);
      jatuh.setUTCDate(jatuh.getUTCDate() + Number(k.termin_hari));
      const { data: inv, error } = await ctx.admin
        .from("invoices")
        .insert({
          nomor,
          project_id: k.project_id,
          kontrak_id: d.kontrakId,
          progres_ke: progresKe,
          persen: h.persen,
          nilai_progres: h.nilaiProgres,
          dpp: h.dpp,
          ppn: h.ppn,
          nominal: h.total,
          tanggal: d.tanggal,
          jatuh_tempo: jatuh.toISOString().slice(0, 10),
          retensi: d.retensi ? 1 : 0,
          keterangan: d.retensi ? `Retensi (${h.persen.toFixed(2).replace(".", ",")}%) ${k.judul}` : `Progres ${progresKe} (${h.persen.toFixed(2).replace(".", ",")}%) ${k.judul}`,
          status: "draf",
        })
        .select("id")
        .single();
      if (error || !inv) galatDb(error, "Termin gagal disimpan.");
      await catatAudit(ctx, "TERMIN_BUAT", "invoices", { id: inv.id, nomor, total: h.total });
      return { id: inv.id, nomor };
    }

    case "arsip_hapus": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"arsip_hapus">;
      const a = await ambil(ctx, "arsip_dokumen", d.id, "id, file_url, judul");
      const { error } = await ctx.admin.from("arsip_dokumen").delete().eq("id", d.id);
      if (error) galatDb(error, "Dokumen gagal dihapus.");
      await ctx.admin.storage.from("fieldops-media").remove([a.file_url as string]);
      await catatAudit(ctx, "ARSIP_HAPUS", "arsip_dokumen", { id: d.id, judul: a.judul });
      return { id: d.id };
    }

    case "profil_simpan": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"profil_simpan">;
      const n = (v?: string) => (v ? v : null);
      const { error } = await ctx.admin
        .from("profil_perusahaan")
        .upsert({
          id: true,
          nama: d.nama,
          tagline: n(d.tagline),
          alamat: n(d.alamat),
          email: n(d.email),
          telepon: n(d.telepon),
          npwp: n(d.npwp),
          workshop: n(d.workshop),
          kota_surat: d.kotaSurat,
          bank_nama: n(d.bankNama),
          bank_rekening: n(d.bankRekening),
          bank_atas_nama: n(d.bankAtasNama),
          bank_cabang: n(d.bankCabang),
          penandatangan_nama: n(d.penandatanganNama),
          penandatangan_jabatan: n(d.penandatanganJabatan),
          updated_at: new Date().toISOString(),
        });
      if (error) galatDb(error, "Profil gagal disimpan.");
      await catatAudit(ctx, "PROFIL_SIMPAN", "profil_perusahaan", d);
      return {};
    }

    case "site_buat": {
      const d = data as D<"site_buat">;
      wajibPeran(ctx, ["pm", "direktur"], d.projectId);
      const { data: st, error } = await ctx.admin
        .from("sites")
        .insert({
          project_id: d.projectId,
          nama: d.nama,
          lat: d.lat,
          lng: d.lng,
          radius_m: d.radius,
          zona_waktu: d.zona,
          ...(d.jamMasuk ? { jam_masuk: d.jamMasuk } : {}),
          ...(d.jamPulang ? { jam_pulang: d.jamPulang } : {}),
        })
        .select("id")
        .single();
      if (error || !st) galatDb(error, "Site gagal dibuat.");
      await catatAudit(ctx, "SITE_BUAT", "sites", { id: st.id, ...d });
      return { id: st.id };
    }

    case "tarif_site_simpan": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"tarif_site_simpan">;
      await ambil(ctx, "sites", d.siteId, "id");
      const gol = d.golongan ? d.golongan : null;
      const nilai = {
        upah_harian: d.upahHarian,
        uang_makan: d.uangMakan ?? 0,
        transport: d.transport ?? 0,
        tunjangan_site: d.tunjanganSite ?? 0,
        tarif_lembur_jam: d.tarifLemburJam ?? 0,
        diperbarui: new Date().toISOString(),
      };
      const { data: ada } = await ctx.admin.from("tarif_site").select("id, golongan").eq("site_id", d.siteId);
      const lama = (ada ?? []).find((t) => String(t.golongan ?? "").trim().toLowerCase() === String(gol ?? "").trim().toLowerCase());
      const { error } = lama
        ? await ctx.admin.from("tarif_site").update(nilai).eq("id", lama.id)
        : await ctx.admin.from("tarif_site").insert({ site_id: d.siteId, golongan: gol, ...nilai });
      if (error) galatDb(error, "Tarif site gagal disimpan.");
      return { id: d.siteId };
    }

    case "tarif_site_hapus": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"tarif_site_hapus">;
      const { error } = await ctx.admin.from("tarif_site").delete().eq("id", d.id);
      if (error) galatDb(error, "Tarif gagal dihapus.");
      return { id: d.id };
    }

    case "payroll_cutoff": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"payroll_cutoff">;
      const { error } = await ctx.admin.from("profil_perusahaan").update({ payroll_mulai_tanggal: d.mulai }).eq("id", true);
      if (error) galatDb(error, "Periode payroll gagal disimpan.");
      await catatAudit(ctx, "PAYROLL_CUTOFF", "profil_perusahaan", d);
      return {};
    }

    case "bpjs_atur": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"bpjs_atur">;
      bukanUntukDiriSendiri(ctx, d.employeeId, "BPJS");
      const e = await ambil(ctx, "employees", d.employeeId, "id, jenis, bpjs_tk, bpjs_kes");
      if (e.jenis !== "internal") throw new GalatApi(422, "BPJS hanya untuk karyawan.", "data_tidak_valid");
      if (d.tkProgram !== "tidak" && !d.noTk) throw new GalatApi(422, "Isi nomor BPJS Ketenagakerjaan dulu.", "isian_tidak_lengkap");
      if (d.kes === "ikut" && !d.noKes) throw new GalatApi(422, "Isi nomor BPJS Kesehatan dulu.", "isian_tidak_lengkap");
      const { data: sebelum } = await ctx.admin.from("bpjs_peserta").select("*").eq("employee_id", d.employeeId).maybeSingle();
      const { error: en } = await ctx.admin.from("employees").update({ bpjs_tk: d.noTk || null, bpjs_kes: d.noKes || null, updated_at: new Date().toISOString() }).eq("id", d.employeeId);
      if (en) galatDb(en, "Nomor BPJS gagal disimpan.");
      const { error } = await ctx.admin.from("bpjs_peserta").upsert({ employee_id: d.employeeId, tk_program: d.tkProgram, kes: d.kes === "ikut", upah: d.upah ?? 0, diperbarui: new Date().toISOString() });
      if (error) galatDb(error, "Status BPJS gagal disimpan.");
      await catatAudit(ctx, "BPJS_ATUR", "bpjs_peserta", { employee_id: d.employeeId, sebelum, sesudah: d });
      return { id: d.employeeId };
    }

    case "bpjs_setelan": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"bpjs_setelan">;
      const { error } = await ctx.admin
        .from("profil_perusahaan")
        .update({ ...(d.jkkPersen ? { bpjs_jkk_persen: Number(d.jkkPersen) } : {}), bpjs_batas_jp: d.batasJp, bpjs_batas_kes: d.batasKes, bpjs_upah_min: d.upahMin ?? 0 })
        .eq("id", true);
      if (error) galatDb(error, "Tarif BPJS gagal disimpan.");
      await catatAudit(ctx, "BPJS_SETELAN", "profil_perusahaan", d);
      return {};
    }

    case "payroll_baris_ubah": {
      wajibPeran(ctx, ["hr", "finance", "direktur"]);
      const d = data as D<"payroll_baris_ubah">;
      bukanUntukDiriSendiri(ctx, d.employeeId, "Bonus dan potongan");
      const { data: per } = await ctx.admin.from("payroll_periods").select("id, status").eq("bulan", d.bulan).maybeSingle();
      if (!per) throw new GalatApi(404, "Periode belum direkap.", "tidak_ada");
      if (per.status === "dikunci") throw new GalatApi(409, "Periode sudah dikunci.", "terkunci");
      const { data: b } = await ctx.admin
        .from("payroll_lines")
        .select("id, gaji_pokok, tunjangan, uang_makan, transport, lembur, sppd, bonus, thr, kompensasi, potongan_bpjs, pph21, pph21_manual, potongan_lain, potongan_kasbon, catatan")
        .eq("period_id", per.id)
        .eq("employee_id", d.employeeId)
        .maybeSingle();
      if (!b) throw new GalatApi(404, "Karyawan ini tidak ada di rekap periode tersebut.", "tidak_ada");
      // Isian bonus tidak termasuk THR dan kompensasi kontrak, yang diatur di tab THR dan kontrak.
      const bonus = d.bonus === undefined ? Number(b.bonus) : d.bonus + Number(b.thr ?? 0) + Number(b.kompensasi ?? 0);
      const pph21 = d.pph21 ?? Number(b.pph21);
      const manual = d.pph21Mode === "otomatis" ? 0 : d.pph21 !== undefined ? 1 : Number(b.pph21_manual ?? 0);
      const lain = d.potonganLain ?? Number(b.potongan_lain);
      const n = (k: string) => Number((b as Record<string, unknown>)[k] ?? 0);
      const bersih = n("gaji_pokok") + n("tunjangan") + n("uang_makan") + n("transport") + n("lembur") + n("sppd") + bonus - n("potongan_bpjs") - pph21 - lain - n("potongan_kasbon");
      const { error } = await ctx.admin
        .from("payroll_lines")
        .update({ bonus, pph21, pph21_manual: manual, pph21_dasar: manual ? "Diisi manual" : null, potongan_lain: lain, catatan: d.catatan === undefined ? b.catatan : d.catatan || null, bersih })
        .eq("id", b.id);
      if (error) galatDb(error, "Penyesuaian gagal disimpan.");
      if (!manual) {
        const { error: ePph } = await ctx.admin.rpc("hitung_ulang_pph", { p_line: b.id });
        if (ePph) galatDb(ePph, "PPh 21 gagal dihitung.");
      }
      await catatAudit(ctx, "PAYROLL_PENYESUAIAN", "payroll_lines", { id: b.id, bonus, ...(manual ? { pph21 } : { pph21: "otomatis" }), potongan_lain: lain });
      return { id: b.id as string };
    }

    case "absen_manual_buat": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"absen_manual_buat">;
      bukanUntukDiriSendiri(ctx, d.employeeId, "Absen manual");
      await ambil(ctx, "employees", d.employeeId, "id");
      await ambil(ctx, "sites", d.siteId, "id");
      const mulai = Date.parse(`${d.dari}T00:00:00Z`);
      const akhir = Date.parse(`${d.sampai ?? d.dari}T00:00:00Z`);
      const hari = Math.round((akhir - mulai) / 86_400_000) + 1;
      if (hari > 62) throw new GalatApi(400, "Paling banyak 62 hari sekali isi.", "data_tidak_valid");
      const baris = Array.from({ length: hari }, (_, i) => ({
        employee_id: d.employeeId,
        site_id: d.siteId,
        tanggal: new Date(mulai + i * 86_400_000).toISOString().slice(0, 10),
        alasan: d.alasan,
        dibuat_oleh: ctx.pegawai.id,
      }));
      const { data: r, error } = await ctx.admin
        .from("absen_manual")
        .upsert(baris, { onConflict: "employee_id,tanggal", ignoreDuplicates: true })
        .select("id");
      if (error) galatDb(error, "Absen manual gagal disimpan.");
      return { jumlah: r?.length ?? 0 };
    }

    case "absen_manual_hapus": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"absen_manual_hapus">;
      const { error } = await ctx.admin.from("absen_manual").delete().eq("id", d.id);
      if (error) galatDb(error, "Absen manual gagal dihapus.");
      return { id: d.id };
    }

    case "kasbon_buat": {
      wajibPeran(ctx, ["hr", "finance", "direktur"]);
      const d = data as D<"kasbon_buat">;
      await ambil(ctx, "employees", d.employeeId, "id");
      const { data: k, error } = await ctx.admin
        .from("kasbon")
        .insert({
          employee_id: d.employeeId,
          tanggal: d.tanggal ?? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()),
          nominal: d.nominal,
          tenor_bulan: d.tenor,
          cicilan: Math.ceil(d.nominal / d.tenor),
          alasan: d.alasan,
          dibuat_oleh: ctx.pegawai.id,
        })
        .select("id")
        .single();
      if (error || !k) galatDb(error, "Kasbon gagal dicatat.");
      return { id: k.id };
    }

    case "kasbon_putuskan": {
      wajibPeran(ctx, ["hr", "finance", "direktur"]);
      const d = data as D<"kasbon_putuskan">;
      const k = await ambil(ctx, "kasbon", d.id, "id, employee_id, status");
      if (k.employee_id === ctx.pegawai.id && !punyaPeran(ctx, ["direktur"])) throw new GalatApi(403, "Kasbon sendiri diputuskan oleh orang lain.", "tanpa_izin");
      await ubahBila(ctx, "kasbon", d.id, "menunggu", {
        status: d.setuju ? "disetujui" : "ditolak",
        penyetuju_id: ctx.pegawai.id,
        diputus_at: new Date().toISOString(),
        catatan_penyetuju: d.catatan || null,
      });
      await catatAudit(ctx, d.setuju ? "KASBON_SETUJU" : "KASBON_TOLAK", "kasbon", { id: d.id });
      await kabari(ctx, [k.employee_id as string], "persetujuan", d.setuju ? "Kasbon disetujui" : "Kasbon ditolak", d.setuju ? "Cicilan dipotong dari gaji mulai periode berikutnya." : (d.catatan ?? "Hubungi HR untuk keterangan."));
      return { id: d.id };
    }

    case "dana_buat": {
      wajibInternal(ctx);
      const d = data as D<"dana_buat">;
      const st = await ambil(ctx, "sites", d.siteId, "id, project_id");
      wajibPeran(ctx, ["site_lead", "pm", "finance", "direktur"], st.project_id as string);
      const rincian = d.rincian?.length ? d.rincian : [{ uraian: d.keperluan, qty: 1, harga: d.nominal ?? 0 }];
      const nominal = Math.round(rincian.reduce((n, r) => n + r.qty * r.harga, 0));
      if (nominal < 1) throw new GalatApi(400, "Nominal dana nol.", "data_tidak_valid");
      const { data: r, error } = await ctx.admin
        .from("dana_operasional")
        .insert({
          site_id: d.siteId,
          diajukan_oleh: ctx.pegawai.id,
          tanggal: d.tanggal ?? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()),
          keperluan: d.keperluan,
          rincian,
          nominal,
        })
        .select("id")
        .single();
      if (error || !r) galatDb(error, "Pengajuan dana gagal disimpan.");
      await catatAudit(ctx, "DANA_AJUKAN", "dana_operasional", { id: r.id, nominal });
      return { id: r.id, nominal };
    }

    case "dana_putuskan": {
      const d = data as D<"dana_putuskan">;
      const r = await ambil(ctx, "dana_operasional", d.id, "id, site_id, diajukan_oleh, status, nominal");
      const st = await ambil(ctx, "sites", r.site_id as string, "project_id");
      wajibPeran(ctx, ["pm", "finance", "direktur"], st.project_id as string);
      if (r.diajukan_oleh === ctx.pegawai.id && !punyaPeran(ctx, ["direktur"]))
        throw new GalatApi(403, "Pengajuan sendiri diputuskan oleh orang lain.", "tanpa_izin");
      await ubahBila(ctx, "dana_operasional", d.id, "menunggu", {
        status: d.setuju ? "disetujui" : "ditolak",
        penyetuju_id: ctx.pegawai.id,
        diputus_at: new Date().toISOString(),
        catatan_penyetuju: d.catatan || null,
      });
      await catatAudit(ctx, d.setuju ? "DANA_SETUJU" : "DANA_TOLAK", "dana_operasional", { id: d.id });
      await kabari(ctx, [r.diajukan_oleh as string], "persetujuan", d.setuju ? "Dana operasional disetujui" : "Dana operasional ditolak", d.catatan ?? (d.setuju ? "Menunggu pencairan dari Finance." : "Hubungi PM untuk keterangan."));
      return { id: d.id };
    }

    case "dana_cairkan": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"dana_cairkan">;
      const r = await ambil(ctx, "dana_operasional", d.id, "id, diajukan_oleh");
      await ubahBila(ctx, "dana_operasional", d.id, "disetujui", { status: "dicairkan", dicairkan_at: new Date().toISOString() });
      await catatAudit(ctx, "DANA_CAIR", "dana_operasional", { id: d.id });
      await kabari(ctx, [r.diajukan_oleh as string], "persetujuan", "Dana operasional dicairkan", "Simpan nota belanja untuk pertanggungjawaban.");
      return { id: d.id };
    }

    case "dana_selesai": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"dana_selesai">;
      await ubahBila(ctx, "dana_operasional", d.id, "dicairkan", { status: "selesai", realisasi: d.realisasi, selesai_at: new Date().toISOString() });
      await catatAudit(ctx, "DANA_SELESAI", "dana_operasional", d);
      return { id: d.id };
    }
  }
}

type Baris = Record<string, unknown>;

async function ambil(ctx: Konteks, tabel: string, id: string, kolom: string): Promise<Baris> {
  const { data } = await ctx.admin.from(tabel).select(kolom).eq("id", id).maybeSingle();
  if (!data) throw new GalatApi(404, "Data tidak ditemukan.", "tidak_ada");
  return data as unknown as Baris;
}

/** Update bersyarat status lama: mencegah dua orang memutuskan hal yang sama. */
async function ubahBila(ctx: Konteks, tabel: string, id: string, statusLama: string, nilai: Baris) {
  const { data, error } = await ctx.admin.from(tabel).update(nilai).eq("id", id).eq("status", statusLama).select("id");
  if (error) galatDb(error, "Perubahan gagal disimpan.");
  if (!data?.length) throw new GalatApi(409, "Data sudah diubah orang lain. Muat ulang halaman.", "sudah_diputuskan");
}

/** Uang milik sendiri diatur orang lain; direktur dikecualikan karena tidak ada atasan yang bisa mencatatnya. */
function bukanUntukDiriSendiri(ctx: Konteks, employeeId: string, hal: string) {
  if (employeeId === ctx.pegawai.id && !punyaPeran(ctx, ["direktur"])) throw new GalatApi(403, `${hal} Anda sendiri diatur orang lain.`, "tanpa_hak");
}

async function catatAudit(ctx: Konteks, aksi: string, tabel: string, dataBaru: unknown) {
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi, tabel, data_baru: dataBaru });
}


export async function jalankanMutasi(ctx: Konteks, nama: string | undefined, payload: unknown): Promise<object> {
  const periksa = <S extends z.ZodType>(skema: S): z.output<S> => {
    const p = skema.safeParse(payload);
    if (!p.success) throw new GalatApi(422, p.error.issues[0].message, "data_tidak_valid");
    return p.data;
  };
  if (nama && Object.hasOwn(SKEMA_LANJUTAN, nama)) {
    return jalankanLanjutan(ctx, nama as AksiLanjutan, periksa(SKEMA_LANJUTAN[nama as AksiLanjutan]));
  }
  if (nama && Object.hasOwn(SKEMA_TAGIHAN, nama)) {
    return jalankanTagihan(ctx, nama as AksiTagihan, periksa(SKEMA_TAGIHAN[nama as AksiTagihan]));
  }
  if (nama && Object.hasOwn(SKEMA_ERP, nama)) {
    return jalankanErp(ctx, nama as AksiErp, periksa(SKEMA_ERP[nama as AksiErp]));
  }
  if (nama && Object.hasOwn(SKEMA_INVESTOR, nama)) {
    return jalankanInvestor(ctx, nama as AksiInvestor, periksa(SKEMA_INVESTOR[nama as AksiInvestor]));
  }
  if (nama && Object.hasOwn(SKEMA_BUKU, nama)) {
    return jalankanBuku(ctx, nama as AksiBuku, periksa(SKEMA_BUKU[nama as AksiBuku]));
  }
  if (nama && Object.hasOwn(SKEMA_HAK, nama)) {
    return jalankanHak(ctx, nama as AksiHak, periksa(SKEMA_HAK[nama as AksiHak]));
  }
  if (!nama || !Object.hasOwn(SKEMA, nama)) throw new GalatApi(400, "Tindakan tidak dikenal.", "aksi_tidak_dikenal");
  return jalankan(ctx, nama as Aksi, periksa(SKEMA[nama as Aksi]));
}
