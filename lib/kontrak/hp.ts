import { z } from "zod";
import { zTanggal } from "../tanggal-sah.ts";

/**
 * Kontrak resmi antara Aplikasi Android (id.magflow.fieldops) dan server.
 *
 *   POST /api/hp/kirim  { aksi, idKlien, data }
 *
 * `idKlien` adalah UUID yang dibuat HP saat data disimpan ke antrean. Kiriman ulang
 * dengan idKlien yang sama mengembalikan hasil pertama (aman terhadap kirim ganda).
 * Nama field di sini wajib sama persis dengan `HpKontrak.kt` di aplikasi Android.
 */

const uuid = z.guid();
const teks = (maks: number) => z.string().trim().min(1).max(maks);
const iso = z.string().datetime({ offset: true });
const tanggal = zTanggal;
const jam = z.string().regex(/^\d{2}:\d{2}$/);
const lat = z.number().min(-90).max(90);
const lng = z.number().min(-180).max(180);
/** Path objek di storage hasil POST /api/hp/foto. */
const pathFoto = z.string().regex(/^[a-z0-9_]+\/[0-9a-f-]{36}\/[\w.-]+$/);

export const SKEMA_AKSI = {
  absen: z.object({
    jenis: z.enum(["masuk", "pulang"]),
    siteId: uuid,
    lat,
    lng,
    akurasi: z.number().min(0).max(10000),
    waktuHp: iso,
    offline: z.boolean(),
    apd: z.array(z.object({ item: teks(40), ok: z.boolean() })).min(1),
    wajahCocok: z.boolean(),
    skorWajah: z.number().min(0).max(1),
    percobaanWajah: z.number().int().min(1).max(10),
    alasanLuarArea: z.string().trim().max(300).optional(),
    fotoPath: pathFoto.optional(),
  }),
  anomali_lokasi: z.object({
    siteId: uuid.optional(),
    alasan: z.enum(["aplikasi_mock", "akurasi_buruk", "loncatan_lokasi"]),
    lat: lat.optional(),
    lng: lng.optional(),
    akurasi: z.number().optional(),
    detail: z.string().max(300).optional(),
  }),
  fit_to_work: z.object({
    siteId: uuid,
    tidurCukup: z.boolean(),
    tidakSakit: z.boolean(),
    tidakObatKantuk: z.boolean(),
    siapKetinggian: z.boolean(),
  }),
  tbm: z.object({
    siteId: uuid,
    topik: teks(200),
    peserta: z.array(uuid).min(1),
    fotoPath: pathFoto,
    nomorIzin: z.string().trim().max(60).optional(),
    lotoTerpasang: z.boolean(),
    pembumianTerpasang: z.boolean(),
  }),
  izin_kerja_pasang: z.object({ siteId: uuid, jenis: teks(120), nomor: z.string().trim().max(60).optional() }),
  izin_kerja_cabut: z.object({ id: uuid }),
  sos: z.object({
    siteId: uuid.optional(),
    jenis: z.enum(["cedera", "sengatan_listrik", "kebakaran", "lainnya"]),
    lat: lat.optional(),
    lng: lng.optional(),
  }),
  sos_batal: z.object({ id: uuid }),
  insiden: z.object({
    siteId: uuid,
    jenis: z.enum(["nyaris_celaka", "kecelakaan", "kondisi_tidak_aman", "kerusakan_aset"]),
    cedera: z.boolean(),
    kronologi: teks(2000),
    tindakan: z.string().trim().max(1000).optional(),
    fotoPaths: z.array(pathFoto).max(6),
  }),
  inspeksi: z.object({
    siteId: uuid,
    jenis: z.enum(["k3", "tamu", "limbah_b3"]),
    butir: z.array(z.object({ butir: teks(120), ok: z.boolean(), catatan: z.string().max(300).optional() })).min(1),
    catatan: z.string().trim().max(1000).optional(),
    fotoPaths: z.array(pathFoto).max(6),
  }),
  laporan: z.object({
    siteId: uuid,
    tanggal,
    progresPersen: z.number().int().min(0).max(100),
    uraian: teks(3000),
    fotoSebelum: z.array(pathFoto).min(1),
    fotoProgres: z.array(pathFoto).min(1),
    fotoSesudah: z.array(pathFoto).min(1),
  }),
  laporan_periksa: z
    .object({ id: uuid, keputusan: z.enum(["diterima", "dikembalikan"]), alasan: z.string().trim().max(300).optional() })
    .refine((d) => d.keputusan === "diterima" || (d.alasan ?? "").length > 0, {
      message: "Alasan wajib diisi saat mengembalikan laporan",
      path: ["alasan"],
    }),
  absen_tim: z.object({
    siteId: uuid,
    jenis: z.enum(["masuk", "mobilisasi"]),
    pesertaIds: z.array(uuid).min(1),
    waktuHp: iso,
    lat: lat.optional(),
    lng: lng.optional(),
  }),
  timesheet: z.object({
    siteId: uuid,
    tanggal,
    uraian: teks(2000),
    jamMulai: jam,
    jamSelesai: jam,
    jumlahPersonel: z.number().int().min(1).max(500),
    pengawasNama: teks(120),
    ttdPath: pathFoto,
  }),
  temuan: z.object({
    projectId: uuid,
    kategori: z.enum(["ncr", "punch_list", "rfi", "hambatan"]),
    judul: teks(200),
    lokasiBay: z.string().trim().max(120).optional(),
    penanggungJawab: teks(120),
    batasWaktu: tanggal,
  }),
  temuan_selesai: z.object({ id: uuid }),
  pengajuan: z
    .object({
      jenis: z.enum(["izin", "cuti", "lembur", "sppd"]),
      mulai: tanggal,
      selesai: tanggal.optional(),
      alasan: teks(500),
    })
    .refine((d) => !d.selesai || d.selesai >= d.mulai, { message: "Tanggal selesai sebelum mulai", path: ["selesai"] }),
  pengajuan_batal: z.object({ id: uuid }),
  putuskan: z.object({
    objek: z.enum(["requests", "attendance", "reimbursements", "devices"]),
    id: uuid,
    keputusan: z.enum(["disetujui", "ditolak"]),
    catatan: z.string().trim().max(300).optional(),
  }),
  reimburse: z.object({
    projectId: uuid.optional(),
    kategori: z.enum(["transport", "makan", "penginapan", "material", "lainnya"]),
    tanggal,
    nominal: z.number().int().min(1000).max(100_000_000),
    keterangan: teks(300),
    strukPath: pathFoto,
  }),
  uji: z.object({
    templateId: uuid,
    siteId: uuid,
    alatKode: teks(40),
    saksi: teks(120),
    nilai: z.record(z.string(), z.union([z.number(), z.string(), z.record(z.string(), z.union([z.number(), z.string()]))])),
  }),
  alat_pinjam: z.object({ kode: teks(40) }),
  alat_kembali: z.object({ kode: teks(40), kondisi: z.enum(["baik", "rusak", "perlu_kalibrasi"]), fotoPath: pathFoto }),
  padam_cek: z.object({ id: uuid, butir: z.array(teks(120)).min(1) }),
  padam_siap: z.object({ id: uuid }),
  bast: z.object({
    projectId: uuid,
    judul: teks(200),
    terminPersen: z.number().int().min(1).max(100),
    penandatangan: teks(120),
    ttdPath: pathFoto,
  }),
  survei: z.object({
    namaLokasi: teks(160),
    klien: z.string().trim().max(160).optional(),
    lat: lat.optional(),
    lng: lng.optional(),
    luasAtapM2: z.number().positive().max(1_000_000),
    jenisAtap: z.enum(["metal_deck", "beton", "genteng", "spandek", "lainnya"]),
    orientasi: z.enum(["utara", "timur", "selatan", "barat", "datar"]),
    kemiringanDeg: z.number().min(0).max(60),
    catatan: z.string().trim().max(1000).optional(),
    fotoPaths: z.array(pathFoto).min(1).max(8),
  }),
  kasbon: z.object({
    nominal: z.number().int().min(50_000).max(50_000_000),
    tenor: z.number().int().min(1).max(12),
    alasan: teks(500),
  }),
  kasbon_batal: z.object({ id: uuid }),
  dana_site: z.object({
    siteId: uuid,
    tanggal: tanggal.optional(),
    keperluan: teks(300),
    rincian: z
      .array(z.object({ uraian: teks(200), qty: z.number().positive().max(100_000), satuan: z.string().trim().max(20).optional(), harga: z.number().int().min(0).max(1_000_000_000) }))
      .min(1)
      .max(30),
  }),
  permintaan_barang: z.object({
    siteId: uuid,
    dibutuhkan: tanggal.optional(),
    catatan: teks(500).optional(),
    barang: z.array(z.object({ nama: teks(120), qty: z.number().positive().max(100_000), satuan: teks(20) })).min(1).max(30),
  }),
  notif_baca: z.object({ id: uuid.optional(), semua: z.boolean().optional() }),
  pdp: z.object({ setuju: z.boolean() }),
  wajah_daftar: z.object({
    sudut: z.enum(["depan", "kiri", "kanan"]),
    embedding: z.array(z.number().finite()).min(16).max(512),
  }),
} as const;

export type AksiHp = keyof typeof SKEMA_AKSI;
export type DataAksi<A extends AksiHp> = z.infer<(typeof SKEMA_AKSI)[A]>;

export const AMPLOP_KIRIM = z.object({
  aksi: z.string(),
  idKlien: z.guid(),
  data: z.unknown(),
});

export function validasiKiriman(body: unknown):
  | { ok: true; aksi: AksiHp; idKlien: string; data: unknown }
  | { ok: false; galat: string } {
  const amplop = AMPLOP_KIRIM.safeParse(body);
  if (!amplop.success) return { ok: false, galat: "Format kiriman tidak dikenali." };
  const { aksi, idKlien, data } = amplop.data;
  if (!(aksi in SKEMA_AKSI)) return { ok: false, galat: `Jenis kiriman '${aksi}' tidak dikenal.` };
  const skema = SKEMA_AKSI[aksi as AksiHp];
  const hasil = skema.safeParse(data);
  if (!hasil.success) {
    const isu = hasil.error.issues[0];
    return { ok: false, galat: `Data belum lengkap: ${isu.path.join(".") || "isian"} (${isu.message}).` };
  }
  return { ok: true, aksi: aksi as AksiHp, idKlien, data: hasil.data };
}

/**
 * Jam lembur dari jam absen: selisih masuk-pulang dikurangi jam kerja normal
 * (termasuk 1 jam istirahat), dibulatkan turun per 30 menit.
 */
export function hitungLemburJam(masukIso: string, pulangIso: string, jamNormal = 9): number {
  const durasi = (Date.parse(pulangIso) - Date.parse(masukIso)) / 3_600_000;
  if (!Number.isFinite(durasi) || durasi <= jamNormal) return 0;
  return Math.floor((durasi - jamNormal) * 2) / 2;
}

/** Kecepatan perpindahan (km/jam) antara dua titik; > 150 km/jam dianggap loncatan lokasi. */
export function kecepatanKmJam(
  a: { lat: number; lng: number; waktuMs: number },
  b: { lat: number; lng: number; waktuMs: number },
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  const km = 2 * R * Math.asin(Math.sqrt(h));
  const jamSelisih = Math.abs(b.waktuMs - a.waktuMs) / 3_600_000;
  if (jamSelisih === 0) return km > 0.05 ? Infinity : 0;
  return km / jamSelisih;
}

/** Butir cek wajib dua orang sebelum lapor siap energize (M-Padam). */
export const BUTIR_PADAM = [
  "Seluruh personel keluar dari area bay",
  "Pembumian sementara sudah dilepas",
  "Gembok & tag LOTO sudah dicabut pemasangnya",
  "Alat uji & kabel injeksi sudah dilepas",
  "Panel kontrol & proteksi kembali ke posisi normal",
  "Koordinasi dengan dispatcher / UP2B sudah dilakukan",
] as const;

/** Butir APD wajib saat absen masuk. */
export const BUTIR_APD = ["Helm", "Rompi", "Sepatu safety", "Sarung tangan", "Kacamata"] as const;

/** Nama jenis insiden untuk panel, PDF, dan Excel; data lama yang sudah berupa kalimat dibiarkan. */
const NAMA_INSIDEN: Record<string, string> = {
  nyaris_celaka: "Nyaris celaka",
  kecelakaan: "Kecelakaan",
  kondisi_tidak_aman: "Kondisi tidak aman",
  kerusakan_aset: "Kerusakan aset",
};
export const namaInsiden = (jenis: unknown) => NAMA_INSIDEN[String(jenis)] ?? String(jenis ?? "-");
