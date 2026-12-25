import { z } from "zod";
import { hitungTerima, ringkasBarang, totalHarga, type BarisPesanan } from "@/lib/barang";
import { zTanggal } from "@/lib/tanggal-sah";
import { kabari, penerimaProyek } from "@/lib/server/aksi-hp";
import { galatDb, GalatApi, punyaPeran, punyaPeranGlobal, wajibInternal, wajibPeran, type Konteks } from "@/lib/server/konteks";
import { bacaKelola, buatKelola, cabutIzinKerja, hapusKelola, mundurKelola, ubahKelola } from "@/lib/server/kelola-data";
import { bulanRomawi } from "@/lib/tagihan";

/**
 * Tindakan Panel Kantor untuk fitur lanjutan PRD (jadwal & RAB proyek, notulen, risiko, pengadaan,
 * kendaraan, jaminan, nomor surat, perawatan, aset klien, pelatihan, kinerja, pengumuman, tender).
 * Dipanggil oleh POST /api/db/mutasi bila nama aksinya ada di SKEMA_LANJUTAN.
 */

const uuid = z.guid();
const teks = (n: number) => z.string().trim().min(1).max(n);
const opsi = (n: number) => z.string().trim().max(n).optional().nullable();
const tanggal = zTanggal;
const tglOpsi = z.union([tanggal, z.literal("")]).optional().nullable();
const uuidOpsi = z.union([uuid, z.literal("")]).optional().nullable();
const rupiah = z.number().int().min(0).max(1_000_000_000_000);
const skor = z.coerce.number().int().min(1).max(5);

const jenisKelola = z.string().max(40);
const nilaiKelola = z.record(z.string(), z.unknown());

export const SKEMA_LANJUTAN = {
  // Catat, ubah, hapus data panel (aturan per jenis di kelola-data.ts)
  kelola_baca: z.object({ jenis: jenisKelola, id: uuidOpsi }),
  kelola_buat: z.object({ jenis: jenisKelola, nilai: nilaiKelola }),
  kelola_ubah: z.object({ jenis: jenisKelola, id: uuid, nilai: nilaiKelola }),
  kelola_hapus: z.object({ jenis: jenisKelola, id: uuid }),
  kelola_mundur: z.object({ jenis: jenisKelola, id: uuid }),
  galat_selesai: z.object({ kunci: z.string().regex(/^[0-9a-f]{24}$/) }),
  izin_kerja_cabut: z.object({ id: uuid, alasan: teks(300) }),
  // Proyek: jadwal
  jadwal_simpan: z
    .object({ id: uuidOpsi, projectId: uuid, nama: teks(200), mulai: tanggal, selesai: tanggal, bobot: z.coerce.number().min(0.1).max(100), urutan: z.coerce.number().int().min(0).max(999).optional() })
    .refine((d) => d.selesai >= d.mulai, { message: "Tanggal selesai sebelum mulai.", path: ["selesai"] }),
  jadwal_progres: z.object({ id: uuid, progres: z.coerce.number().int().min(0).max(100) }),
  jadwal_hapus: z.object({ id: uuid }),
  // Proyek: RAB
  rab_simpan: z.object({ id: uuidOpsi, projectId: uuid, kategori: z.enum(["material", "upah", "subkon", "alat", "operasional", "lainnya"]), uraian: teks(200), nilai: rupiah }),
  rab_hapus: z.object({ id: uuid }),
  // Proyek: notulen & risiko & dokumen
  notulen_buat: z.object({ projectId: uuid, tanggal, judul: teks(200), peserta: opsi(500), isi: teks(5000), keputusan: opsi(3000) }),
  notulen_hapus: z.object({ id: uuid }),
  risiko_buat: z.object({ projectId: uuid, risiko: teks(300), kemungkinan: skor, dampak: skor, mitigasi: opsi(1000), pemilik: opsi(120) }),
  risiko_status: z.object({ id: uuid, status: z.enum(["terbuka", "dimitigasi", "ditutup"]) }),
  dokproyek_tampil: z.object({ id: uuid, tampil: z.boolean() }),
  dokproyek_hapus: z.object({ id: uuid }),
  // Pengadaan
  permintaan_buat: z.object({
    projectId: uuid,
    siteId: uuidOpsi,
    dibutuhkan: tglOpsi,
    barangTeks: teks(3000),
    catatan: opsi(500),
  }),
  permintaan_putuskan: z.object({ id: uuid, setuju: z.boolean(), alasan: opsi(300) }),
  permintaan_terima: z.object({ id: uuid }),
  vendor_penawaran: z.object({ requestId: uuid, vendor: teks(160), nilai: z.number().int().min(0), waktuHari: z.coerce.number().int().min(0).max(365).optional().nullable(), catatan: opsi(300), harga: z.array(z.number().int().min(0).max(1e12)).max(100).optional() }),
  vendor_pilih: z.object({ id: uuid }),
  // Kendaraan
  kendaraan_buat: z.object({ nopol: teks(20), nama: teks(120), pajakSampai: tglOpsi, kirSampai: tglOpsi, servisKm: z.number().int().min(0).optional().nullable(), km: z.number().int().min(0) }),
  kendaraan_pakai: z.object({ vehicleId: uuid, tujuan: teks(200), projectId: uuidOpsi }),
  kendaraan_kembali: z.object({ logId: uuid, kmAkhir: z.number().int().min(0), bbm: z.number().int().min(0).optional() }),
  kendaraan_servis: z.object({ id: uuid, servis: z.boolean() }),
  // Keuangan & dokumen
  jaminan_buat: z.object({
    jenis: z.enum(["jaminan_penawaran", "jaminan_pelaksanaan", "jaminan_uang_muka", "jaminan_pemeliharaan", "asuransi_car", "asuransi_alat", "asuransi_kecelakaan", "lainnya"]),
    nomor: teks(80),
    penerbit: teks(160),
    projectId: uuidOpsi,
    nilai: rupiah,
    premi: rupiah.optional(),
    mulai: tanggal,
    sampai: tanggal,
  }),
  jaminan_status: z.object({ id: uuid, status: z.enum(["aktif", "dikembalikan", "diklaim"]) }),
  surat_nomor: z.object({ kode: z.string().trim().toUpperCase().regex(/^[A-Z]{2,6}$/, "Kode 2-6 huruf"), perihal: teks(200), tujuan: teks(200), tanggal: tglOpsi, projectId: uuidOpsi }),
  // Klien
  perawatan_buat: z.object({ projectId: uuid, judul: teks(200), intervalBulan: z.coerce.number().int().min(1).max(24), berikut: tanggal, sampai: tglOpsi, nilai: rupiah.optional() }),
  perawatan_aktif: z.object({ id: uuid, aktif: z.boolean() }),
  aset_buat: z.object({ projectId: uuid, nama: teks(160), merek: opsi(80), tipe: opsi(80), nomorSeri: opsi(80), lokasi: opsi(160), dipasang: tglOpsi, garansiSampai: tglOpsi, ujiUlang: tglOpsi }),
  aset_hapus: z.object({ id: uuid }),
  aset_uji: z.object({ assetId: uuid, kodeVerif: teks(40) }),
  // SDM
  pelatihan_buat: z.object({ employeeId: uuid, judul: teks(200), jadwal: tglOpsi, penyelenggara: opsi(160), biaya: rupiah.optional() }),
  pelatihan_status: z.object({ id: uuid, status: z.enum(["terjadwal", "selesai", "batal"]), jadwal: tglOpsi }),
  kinerja_simpan: z.object({ employeeId: uuid, periode: z.string().trim().regex(/^\d{4}-(H1|H2|Q[1-4])$/, "Periode seperti 2026-H2"), teknis: skor, k3: skor, disiplin: skor, kerjasama: skor, catatan: opsi(1000) }),
  pengumuman_buat: z.object({ judul: teks(160), isi: teks(2000), penting: z.boolean().optional(), projectId: uuidOpsi, sampai: tglOpsi }),
  pengumuman_hapus: z.object({ id: uuid }),
  // Manajemen
  tender_buat: z.object({ nama: teks(200), pemberi: teks(160), nilaiHps: rupiah.optional().nullable(), batas: tglOpsi, catatan: opsi(1000) }),
  tender_status: z.object({ id: uuid, status: z.enum(["pantau", "daftar", "submit", "menang", "kalah", "batal"]) }),
} as const;

export type AksiLanjutan = keyof typeof SKEMA_LANJUTAN;
type D<A extends AksiLanjutan> = z.infer<(typeof SKEMA_LANJUTAN)[A]>;
type Baris = Record<string, unknown>;

const kosongNull = (v: string | null | undefined) => (v ? v : null);
const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

async function ambil(ctx: Konteks, tabel: string, id: string, kolom: string): Promise<Baris> {
  const { data } = await ctx.admin.from(tabel).select(kolom).eq("id", id).maybeSingle();
  if (!data) throw new GalatApi(404, "Data tidak ditemukan.", "tidak_ada");
  return data as unknown as Baris;
}

async function audit(ctx: Konteks, aksi: string, tabel: string, data: unknown) {
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi, tabel, data_baru: data });
}

/** PM proyek itu, atau direktur. */
const KELOLA_PROYEK = ["pm", "direktur"] as const;

async function proyekDari(ctx: Konteks, tabel: string, id: string): Promise<string> {
  const r = await ambil(ctx, tabel, id, "project_id");
  return r.project_id as string;
}

async function simpan(ctx: Konteks, tabel: string, id: string | null | undefined, nilai: Baris, pesan: string) {
  if (id) {
    const { error } = await ctx.admin.from(tabel).update(nilai).eq("id", id);
    if (error) galatDb(error, pesan);
    return { id };
  }
  const { data, error } = await ctx.admin.from(tabel).insert(nilai).select("id").single();
  if (error || !data) galatDb(error, pesan);
  return { id: data!.id as string };
}

/** Mengubah hanya bila statusnya masih seperti yang dibaca, supaya satu hal tidak diputuskan dua kali. */
async function ubahBila(ctx: Konteks, tabel: string, id: string, status: string, nilai: Baris) {
  const { data, error } = await ctx.admin.from(tabel).update(nilai).eq("id", id).eq("status", status).select("id");
  if (error) galatDb(error, "Perubahan gagal disimpan.");
  if (!data?.length) throw new GalatApi(409, "Data sudah diubah orang lain. Muat ulang halaman.", "sudah_diputuskan");
  return { id };
}

const daftarBarang = (v: unknown) => (Array.isArray(v) ? v : JSON.parse(String(v ?? "[]"))) as { nama: string; qty: number; satuan: string }[];

async function hapus(ctx: Konteks, tabel: string, id: string) {
  const { error } = await ctx.admin.from(tabel).delete().eq("id", id);
  if (error) galatDb(error, "Data gagal dihapus.");
  return { id };
}

/** Nomor surat keluar berikutnya untuk satu kode, sekaligus tercatat di buku nomor surat. */
export async function ambilNomorSurat(ctx: Konteks, d: { kode: string; tanggal: string; perihal: string; tujuan: string; projectId: unknown }) {
  const tahun = Number(d.tanggal.slice(0, 4));
  // Bila dua orang meminta nomor bersamaan (UNIQUE kode+tahun+urut), yang kalah membaca nomor terakhir lagi.
  for (let coba = 0; coba < 25; coba++) {
    const { data: akhir } = await ctx.admin.from("letter_numbers").select("urut").eq("kode", d.kode).eq("tahun", tahun).order("urut", { ascending: false }).limit(1).maybeSingle();
    const urut = Number(akhir?.urut ?? 0) + 1;
    const nomor = `${String(urut).padStart(3, "0")}/MEP/${d.kode}/${bulanRomawi(Number(d.tanggal.slice(5, 7)))}/${tahun}`;
    const { data: row, error } = await ctx.admin
      .from("letter_numbers")
      .insert({ nomor, kode: d.kode, urut, tahun, tanggal: d.tanggal, perihal: d.perihal, tujuan: d.tujuan, project_id: d.projectId, dibuat_oleh: ctx.pegawai.id })
      .select("id")
      .single();
    if (!error && row) return { id: row.id as string, nomor };
  }
  throw new GalatApi(409, "Nomor surat bentrok. Coba lagi.", "bentrok");
}

/** Pecah teks "barang" per baris: "10 m kabel NYY 4x16" atau "kabel NYY; 10; m". */
export function uraiBarang(teks: string) {
  return teks
    .split(/\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .slice(0, 50)
    .map((b) => {
      const bag = b.split(/\s*;\s*/);
      if (bag.length >= 2) return { nama: bag[0], qty: Number(bag[1].replace(",", ".")) || 1, satuan: bag[2] || "unit" };
      const m = /^(\d+(?:[.,]\d+)?)\s*([a-zA-Z]{1,8})?\s+(.+)$/.exec(b);
      if (m) return { nama: m[3], qty: Number(m[1].replace(",", ".")), satuan: m[2] || "unit" };
      return { nama: b, qty: 1, satuan: "unit" };
    });
}

export async function jalankanLanjutan(ctx: Konteks, aksi: AksiLanjutan, data: unknown): Promise<Record<string, unknown>> {
  wajibInternal(ctx);
  switch (aksi) {
    // ------------------------------------------------------------- jadwal
    case "kelola_baca": {
      const d = data as D<"kelola_baca">;
      return { ...(await bacaKelola(ctx, d.jenis, d.id)) };
    }
    case "kelola_buat": {
      const d = data as D<"kelola_buat">;
      return buatKelola(ctx, d.jenis, d.nilai);
    }
    case "kelola_ubah": {
      const d = data as D<"kelola_ubah">;
      return ubahKelola(ctx, d.jenis, d.id, d.nilai);
    }
    case "kelola_hapus": {
      const d = data as D<"kelola_hapus">;
      return hapusKelola(ctx, d.jenis, d.id);
    }
    case "kelola_mundur": {
      const d = data as D<"kelola_mundur">;
      return mundurKelola(ctx, d.jenis, d.id);
    }
    case "izin_kerja_cabut": {
      const d = data as D<"izin_kerja_cabut">;
      return cabutIzinKerja(ctx, d.id, d.alasan);
    }

    case "jadwal_simpan": {
      const d = data as D<"jadwal_simpan">;
      wajibPeran(ctx, [...KELOLA_PROYEK], d.projectId);
      if (d.id && (await proyekDari(ctx, "project_tasks", d.id)) !== d.projectId) throw new GalatApi(400, "Pekerjaan bukan milik proyek ini.", "data_tidak_valid");
      return simpan(ctx, "project_tasks", d.id, { project_id: d.projectId, nama: d.nama, mulai: d.mulai, selesai: d.selesai, bobot: d.bobot, urutan: d.urutan ?? 0 }, "Pekerjaan gagal disimpan.");
    }
    case "jadwal_progres": {
      const d = data as D<"jadwal_progres">;
      wajibPeran(ctx, ["pm", "site_lead", "direktur"], await proyekDari(ctx, "project_tasks", d.id));
      return simpan(ctx, "project_tasks", d.id, { progres: d.progres }, "Progres gagal disimpan.");
    }
    case "jadwal_hapus": {
      const d = data as D<"jadwal_hapus">;
      wajibPeran(ctx, [...KELOLA_PROYEK], await proyekDari(ctx, "project_tasks", d.id));
      return hapus(ctx, "project_tasks", d.id);
    }

    // ---------------------------------------------------------------- RAB
    case "rab_simpan": {
      const d = data as D<"rab_simpan">;
      wajibPeran(ctx, ["pm", "finance", "direktur"], d.projectId);
      const r = await simpan(ctx, "project_budget", d.id, { project_id: d.projectId, kategori: d.kategori, uraian: d.uraian, nilai: d.nilai }, "Butir RAB gagal disimpan.");
      await audit(ctx, d.id ? "RAB_UBAH" : "RAB_TAMBAH", "project_budget", { ...d });
      return r;
    }
    case "rab_hapus": {
      const d = data as D<"rab_hapus">;
      wajibPeran(ctx, ["pm", "finance", "direktur"], await proyekDari(ctx, "project_budget", d.id));
      await audit(ctx, "RAB_HAPUS", "project_budget", { id: d.id });
      return hapus(ctx, "project_budget", d.id);
    }

    // ------------------------------------------------------ notulen/risiko
    case "notulen_buat": {
      const d = data as D<"notulen_buat">;
      wajibPeran(ctx, ["pm", "site_lead", "hse", "direktur"], d.projectId);
      return simpan(ctx, "meeting_minutes", null, { project_id: d.projectId, tanggal: d.tanggal, judul: d.judul, peserta: kosongNull(d.peserta), isi: d.isi, keputusan: kosongNull(d.keputusan), dibuat_oleh: ctx.pegawai.id }, "Notulen gagal disimpan.");
    }
    case "notulen_hapus": {
      const d = data as D<"notulen_hapus">;
      wajibPeran(ctx, [...KELOLA_PROYEK], await proyekDari(ctx, "meeting_minutes", d.id));
      return hapus(ctx, "meeting_minutes", d.id);
    }
    case "risiko_buat": {
      const d = data as D<"risiko_buat">;
      wajibPeran(ctx, ["pm", "hse", "direktur"], d.projectId);
      return simpan(ctx, "project_risks", null, { project_id: d.projectId, risiko: d.risiko, kemungkinan: d.kemungkinan, dampak: d.dampak, mitigasi: kosongNull(d.mitigasi), pemilik: kosongNull(d.pemilik) }, "Risiko gagal disimpan.");
    }
    case "risiko_status": {
      const d = data as D<"risiko_status">;
      wajibPeran(ctx, ["pm", "hse", "direktur"], await proyekDari(ctx, "project_risks", d.id));
      return simpan(ctx, "project_risks", d.id, { status: d.status }, "Status risiko gagal disimpan.");
    }
    case "dokproyek_tampil": {
      const d = data as D<"dokproyek_tampil">;
      wajibPeran(ctx, [...KELOLA_PROYEK], await proyekDari(ctx, "project_documents", d.id));
      return simpan(ctx, "project_documents", d.id, { tampil_klien: d.tampil }, "Dokumen gagal diubah.");
    }
    case "dokproyek_hapus": {
      const d = data as D<"dokproyek_hapus">;
      wajibPeran(ctx, [...KELOLA_PROYEK], await proyekDari(ctx, "project_documents", d.id));
      return hapus(ctx, "project_documents", d.id);
    }

    // ---------------------------------------------------------- pengadaan
    case "permintaan_buat": {
      const d = data as D<"permintaan_buat">;
      if (!punyaPeran(ctx, ["teknisi", "site_lead", "hse", "pm", "direktur"], d.projectId)) throw new GalatApi(403, "Anda tidak terlibat di proyek ini.", "tanpa_hak");
      const barang = uraiBarang(d.barangTeks);
      if (!barang.length) throw new GalatApi(422, "Isi minimal satu barang.", "data_tidak_valid");
      return buatPermintaan(ctx, { projectId: d.projectId, siteId: kosongNull(d.siteId), dibutuhkan: kosongNull(d.dibutuhkan), barang, catatan: kosongNull(d.catatan) });
    }
    case "permintaan_putuskan": {
      const d = data as D<"permintaan_putuskan">;
      const r = await ambil(ctx, "material_requests", d.id, "project_id, status, nomor, diminta_oleh");
      wajibPeran(ctx, ["pm", "direktur"], r.project_id as string);
      if (r.status !== "menunggu") throw new GalatApi(409, "Permintaan sudah diputuskan.", "sudah_diputuskan");
      if (!d.setuju && !d.alasan) throw new GalatApi(422, "Isi alasan penolakan.", "data_tidak_valid");
      await ubahBila(ctx, "material_requests", d.id, "menunggu", { status: d.setuju ? "disetujui" : "ditolak", alasan: kosongNull(d.alasan), diputus_oleh: ctx.pegawai.id });
      await kabari(ctx, [r.diminta_oleh as string], "persetujuan", `Permintaan ${r.nomor} ${d.setuju ? "disetujui" : "ditolak"}`, d.setuju ? "Bagian pengadaan akan mencari penawaran vendor." : `Alasan: ${d.alasan}`);
      if (d.setuju) await kabari(ctx, await penerimaProyek(ctx.admin, null, ["finance"]), "tugas", `Permintaan ${r.nomor} siap dipesan`, "Bandingkan penawaran vendor lalu pilih untuk membuat PO.", "/kantor/gudang?tab=permintaan");
      return { id: d.id };
    }
    case "permintaan_terima": {
      const d = data as D<"permintaan_terima">;
      const r = await ambil(ctx, "material_requests", d.id, "project_id, status, po_id");
      wajibPeran(ctx, ["pm", "site_lead", "finance", "direktur"], r.project_id as string);
      if (r.status !== "dipesan") throw new GalatApi(409, "Barang belum dipesan.", "sudah_diputuskan");
      // Tanda terima dari permintaan mencatat semua sisa barang di PO-nya, langsung ke site.
      if (r.po_id) {
        const po = await ambil(ctx, "purchase_orders", r.po_id as string, "id, status, rincian");
        if (po.status !== "disetujui") throw new GalatApi(409, "PO permintaan ini belum disetujui.", "status_tidak_valid");
        const rincian = (po.rincian as BarisPesanan[] | null) ?? [];
        if (rincian.length) {
          const { data: t } = await ctx.admin.from("po_terima").select("baris, qty").eq("po_id", r.po_id as string);
          const sisa = hitungTerima(rincian, t ?? []).baris.filter((b) => b.sisa > 0);
          const { terimaPo } = await import("@/lib/server/aksi-erp");
          if (sisa.length) {
            await terimaPo(ctx, { poId: r.po_id as string, tanggal: hariIni(), keGudang: false, catatan: null, isi: sisa.map((b) => ({ baris: b.baris, qty: b.sisa })) });
            return { id: d.id };
          }
        }
      }
      return ubahBila(ctx, "material_requests", d.id, "dipesan", { status: "diterima" });
    }
    case "vendor_penawaran": {
      const d = data as D<"vendor_penawaran">;
      const r = await ambil(ctx, "material_requests", d.requestId, "project_id, status, barang");
      wajibPeran(ctx, ["pm", "finance", "direktur"], r.project_id as string);
      if (r.status !== "disetujui") throw new GalatApi(409, "Penawaran vendor hanya untuk permintaan yang disetujui dan belum dipesan.", "sudah_diputuskan");
      // Harga per barang boleh diisi; totalnya dihitung dari situ. Tanpa rincian, vendor memberi harga borongan.
      const barang = daftarBarang(r.barang);
      const perBarang = d.harga?.length ? d.harga : null;
      if (perBarang && perBarang.length !== barang.length) throw new GalatApi(409, "Isi permintaannya baru saja berubah. Muat ulang halaman.", "sudah_diputuskan");
      if (perBarang?.some((h) => !h)) throw new GalatApi(422, "Isi harga semua barang, atau kosongkan semuanya dan isi totalnya.", "data_tidak_valid");
      const rincian = perBarang ? barang.map((b, i) => ({ ...b, harga: perBarang[i] })) : null;
      const nilai = rincian ? totalHarga(rincian) : d.nilai;
      if (nilai < 1) throw new GalatApi(422, "Isi harga penawaran vendor.", "data_tidak_valid");
      return simpan(ctx, "vendor_quotes", null, { request_id: d.requestId, vendor: d.vendor, nilai, rincian, waktu_hari: d.waktuHari ?? null, catatan: kosongNull(d.catatan) }, "Penawaran vendor gagal disimpan.");
    }
    case "vendor_pilih": {
      const d = data as D<"vendor_pilih">;
      const q = await ambil(ctx, "vendor_quotes", d.id, "request_id, vendor, nilai, rincian");
      const r = await ambil(ctx, "material_requests", q.request_id as string, "id, nomor, project_id, status, barang");
      wajibPeran(ctx, ["finance", "direktur"]);
      if (r.status !== "disetujui") throw new GalatApi(409, "Permintaan ini sudah dipesan.", "sudah_diputuskan");
      const nominal = Number(q.nilai);
      const perluDirektur = nominal > 200_000_000;
      // Permintaan dikunci dulu: dua orang yang memilih bersamaan tidak membuat dua PO.
      await ubahBila(ctx, "material_requests", r.id as string, "disetujui", { status: "dipesan" });
      const { data: no } = await ctx.admin.rpc("nomor_dokumen", { p_awalan: "PO" });
      const barang = daftarBarang(r.barang);
      const rincian = (q.rincian as BarisPesanan[] | null) ?? barang.map((b) => ({ ...b, harga: barang.length === 1 && Number.isInteger(nominal / b.qty) ? nominal / b.qty : null }));
      const { data: po, error } = await ctx.admin
        .from("purchase_orders")
        .insert({
          nomor: no,
          vendor: q.vendor,
          project_id: r.project_id,
          nominal,
          uraian: `Permintaan ${r.nomor}: ${ringkasBarang(barang, 440)}`,
          rincian,
          status: perluDirektur ? "menunggu_direktur" : "menunggu",
          dibuat_oleh: ctx.pegawai.id,
        })
        .select("id, nomor")
        .single();
      if (error || !po) {
        await ctx.admin.from("material_requests").update({ status: "disetujui" }).eq("id", r.id as string).is("po_id", null);
        galatDb(error, "PO gagal dibuat.");
      }
      await ctx.admin.from("vendor_quotes").update({ dipilih: false }).eq("request_id", r.id as string);
      await ctx.admin.from("vendor_quotes").update({ dipilih: true }).eq("id", d.id);
      await simpan(ctx, "material_requests", r.id as string, { po_id: po!.id }, "Permintaan gagal diperbarui.");
      await audit(ctx, "VENDOR_PILIH", "material_requests", { request: r.nomor, vendor: q.vendor, po: po!.nomor });
      return { id: po!.id, nomor: po!.nomor, perluDirektur };
    }

    // ---------------------------------------------------------- kendaraan
    case "kendaraan_buat": {
      const d = data as D<"kendaraan_buat">;
      wajibPeran(ctx, ["pm", "finance", "direktur"]);
      return simpan(ctx, "vehicles", null, { nopol: d.nopol.toUpperCase(), nama: d.nama, pajak_sampai: kosongNull(d.pajakSampai), kir_sampai: kosongNull(d.kirSampai), servis_km: d.servisKm ?? null, km: d.km }, "Kendaraan gagal disimpan.");
    }
    case "kendaraan_pakai": {
      const d = data as D<"kendaraan_pakai">;
      const v = await ambil(ctx, "vehicles", d.vehicleId, "status, km, pajak_sampai");
      if (v.status !== "tersedia") throw new GalatApi(409, "Kendaraan sedang dipakai atau diservis.", "sudah_diputuskan");
      if (v.pajak_sampai && String(v.pajak_sampai) < hariIni()) throw new GalatApi(409, "Pajak kendaraan sudah habis. Perpanjang dulu sebelum dipakai.", "tidak_berlaku");
      const { data: upd } = await ctx.admin.from("vehicles").update({ status: "dipakai", dipegang_oleh: ctx.pegawai.id }).eq("id", d.vehicleId).eq("status", "tersedia").select("id");
      if (!upd?.length) throw new GalatApi(409, "Kendaraan baru saja dipakai orang lain.", "sudah_diputuskan");
      return simpan(ctx, "vehicle_logs", null, { vehicle_id: d.vehicleId, employee_id: ctx.pegawai.id, project_id: kosongNull(d.projectId), tanggal: hariIni(), tujuan: d.tujuan, km_awal: Number(v.km) }, "Pemakaian gagal dicatat.");
    }
    case "kendaraan_kembali": {
      const d = data as D<"kendaraan_kembali">;
      const log = await ambil(ctx, "vehicle_logs", d.logId, "vehicle_id, employee_id, km_awal, km_akhir");
      if (log.km_akhir != null) throw new GalatApi(409, "Pemakaian ini sudah ditutup.", "sudah_diputuskan");
      if (log.employee_id !== ctx.pegawai.id && !punyaPeran(ctx, ["pm", "finance", "direktur"])) throw new GalatApi(403, "Hanya pemakai atau kantor yang bisa menutup.", "tanpa_hak");
      if (d.kmAkhir < Number(log.km_awal)) throw new GalatApi(422, "KM akhir lebih kecil dari KM awal.", "data_tidak_valid");
      await simpan(ctx, "vehicle_logs", d.logId, { km_akhir: d.kmAkhir, bbm_rp: d.bbm ?? 0 }, "Gagal menutup pemakaian.");
      await ctx.admin.from("vehicles").update({ status: "tersedia", dipegang_oleh: null, km: d.kmAkhir }).eq("id", log.vehicle_id as string);
      return { id: d.logId };
    }
    case "kendaraan_servis": {
      const d = data as D<"kendaraan_servis">;
      wajibPeran(ctx, ["pm", "finance", "direktur"]);
      const v = await ambil(ctx, "vehicles", d.id, "status");
      if (d.servis && v.status === "dipakai") throw new GalatApi(409, "Kendaraan sedang dipakai.", "sudah_diputuskan");
      return simpan(ctx, "vehicles", d.id, { status: d.servis ? "servis" : "tersedia" }, "Status gagal diubah.");
    }

    // ----------------------------------------------------- jaminan & surat
    case "jaminan_buat": {
      const d = data as D<"jaminan_buat">;
      wajibPeran(ctx, ["finance", "direktur"]);
      if (d.sampai < d.mulai) throw new GalatApi(422, "Tanggal berakhir sebelum mulai.", "data_tidak_valid");
      const r = await simpan(ctx, "guarantees", null, { jenis: d.jenis, nomor: d.nomor, penerbit: d.penerbit, project_id: kosongNull(d.projectId), nilai: d.nilai, premi: d.premi ?? 0, mulai: d.mulai, sampai: d.sampai }, "Jaminan gagal disimpan.");
      await audit(ctx, "JAMINAN_TAMBAH", "guarantees", d);
      return r;
    }
    case "jaminan_status": {
      const d = data as D<"jaminan_status">;
      wajibPeran(ctx, ["finance", "direktur"]);
      return simpan(ctx, "guarantees", d.id, { status: d.status }, "Status jaminan gagal diubah.");
    }
    case "surat_nomor": {
      const d = data as D<"surat_nomor">;
      return ambilNomorSurat(ctx, { kode: d.kode, tanggal: d.tanggal || hariIni(), perihal: d.perihal, tujuan: d.tujuan, projectId: kosongNull(d.projectId) });
    }

    // ------------------------------------------------------------- klien
    case "perawatan_buat": {
      const d = data as D<"perawatan_buat">;
      wajibPeran(ctx, ["pm", "direktur"], d.projectId);
      return simpan(ctx, "maintenance_plans", null, { project_id: d.projectId, judul: d.judul, interval_bulan: d.intervalBulan, berikut: d.berikut, sampai: kosongNull(d.sampai), nilai_per_kunjungan: d.nilai ?? 0 }, "Jadwal perawatan gagal disimpan.");
    }
    case "perawatan_aktif": {
      const d = data as D<"perawatan_aktif">;
      wajibPeran(ctx, ["pm", "direktur"], await proyekDari(ctx, "maintenance_plans", d.id));
      return simpan(ctx, "maintenance_plans", d.id, { aktif: d.aktif }, "Gagal mengubah jadwal.");
    }
    case "aset_buat": {
      const d = data as D<"aset_buat">;
      wajibPeran(ctx, ["pm", "site_lead", "direktur"], d.projectId);
      return simpan(ctx, "client_assets", null, { project_id: d.projectId, nama: d.nama, merek: kosongNull(d.merek), tipe: kosongNull(d.tipe), nomor_seri: kosongNull(d.nomorSeri), lokasi: kosongNull(d.lokasi), dipasang: kosongNull(d.dipasang), garansi_sampai: kosongNull(d.garansiSampai), uji_ulang: kosongNull(d.ujiUlang) }, "Aset gagal disimpan.");
    }
    case "aset_hapus": {
      const d = data as D<"aset_hapus">;
      wajibPeran(ctx, ["pm", "direktur"], await proyekDari(ctx, "client_assets", d.id));
      return hapus(ctx, "client_assets", d.id);
    }
    case "aset_uji": {
      const d = data as D<"aset_uji">;
      const pid = await proyekDari(ctx, "client_assets", d.assetId);
      wajibPeran(ctx, ["pm", "site_lead", "direktur"], pid);
      const { data: t } = await ctx.admin.from("test_records").select("id, project_id").eq("kode_verif", d.kodeVerif.toUpperCase()).maybeSingle();
      if (!t) throw new GalatApi(404, "Kode verifikasi laporan uji tidak ditemukan.", "tidak_ada");
      if (t.project_id !== pid) throw new GalatApi(422, "Laporan uji itu milik proyek lain.", "data_tidak_valid");
      const { error } = await ctx.admin.from("asset_tests").insert({ asset_id: d.assetId, test_record_id: t.id });
      if (error && !/UNIQUE|constraint/i.test(error.message)) galatDb(error, "Gagal menautkan laporan uji.");
      return { id: d.assetId };
    }

    // --------------------------------------------------------------- SDM
    case "pelatihan_buat": {
      const d = data as D<"pelatihan_buat">;
      wajibPeran(ctx, ["hr", "hse", "direktur"]);
      return simpan(ctx, "trainings", null, { employee_id: d.employeeId, judul: d.judul, jadwal: kosongNull(d.jadwal), penyelenggara: kosongNull(d.penyelenggara), biaya: d.biaya ?? 0, status: d.jadwal ? "terjadwal" : "direncanakan" }, "Pelatihan gagal disimpan.");
    }
    case "pelatihan_status": {
      const d = data as D<"pelatihan_status">;
      wajibPeran(ctx, ["hr", "hse", "direktur"]);
      if (d.status === "terjadwal" && !d.jadwal) throw new GalatApi(422, "Isi tanggal pelatihan.", "data_tidak_valid");
      const nilai: Baris = { status: d.status };
      if (d.jadwal) nilai.jadwal = d.jadwal;
      return simpan(ctx, "trainings", d.id, nilai, "Status pelatihan gagal diubah.");
    }
    case "kinerja_simpan": {
      const d = data as D<"kinerja_simpan">;
      if (!punyaPeranGlobal(ctx, ["hr", "direktur"]) && !punyaPeran(ctx, ["pm"])) throw new GalatApi(403, "Hanya HR, PM, atau direktur yang menilai.", "tanpa_hak");
      if (d.employeeId === ctx.pegawai.id) throw new GalatApi(403, "Tidak bisa menilai diri sendiri.", "tanpa_hak");
      const nilai = { employee_id: d.employeeId, periode: d.periode, penilai_id: ctx.pegawai.id, teknis: d.teknis, k3: d.k3, disiplin: d.disiplin, kerjasama: d.kerjasama, catatan: kosongNull(d.catatan) };
      const { data: ada } = await ctx.admin.from("performance_reviews").select("id").eq("employee_id", d.employeeId).eq("periode", d.periode).maybeSingle();
      const r = await simpan(ctx, "performance_reviews", (ada?.id as string) ?? null, nilai, "Penilaian gagal disimpan.");
      await audit(ctx, "KINERJA_SIMPAN", "performance_reviews", { employee_id: d.employeeId, periode: d.periode });
      return r;
    }
    case "pengumuman_buat": {
      const d = data as D<"pengumuman_buat">;
      wajibPeran(ctx, ["hr", "hse", "pm", "direktur"], kosongNull(d.projectId) ?? undefined);
      const r = await simpan(ctx, "announcements", null, { judul: d.judul, isi: d.isi, penting: !!d.penting, project_id: kosongNull(d.projectId), sampai: kosongNull(d.sampai), dibuat_oleh: ctx.pegawai.id }, "Pengumuman gagal disimpan.");
      if (d.penting) {
        let q = ctx.admin.from("employees").select("id").eq("aktif", true).eq("jenis", "internal");
        if (d.projectId) {
          const { data: as } = await ctx.admin.from("assignments").select("employee_id, sites!inner(project_id)").eq("sites.project_id", d.projectId);
          q = q.in("id", [...new Set((as ?? []).map((a) => a.employee_id as string))].concat("00000000-0000-0000-0000-000000000000"));
        }
        const { data: org } = await q;
        await kabari(ctx, (org ?? []).map((e) => e.id as string), "sistem", `Pengumuman: ${d.judul}`, d.isi.slice(0, 200));
      }
      return r;
    }
    case "pengumuman_hapus": {
      const d = data as D<"pengumuman_hapus">;
      wajibPeran(ctx, ["hr", "hse", "pm", "direktur"]);
      return hapus(ctx, "announcements", d.id);
    }

    case "galat_selesai": {
      const d = data as D<"galat_selesai">;
      if (!punyaPeranGlobal(ctx, ["direktur"])) throw new GalatApi(403, "Khusus direktur.", "tanpa_hak");
      const { error } = await ctx.admin.from("galat_log").update({ selesai: true }).eq("kunci", d.kunci);
      if (error) galatDb(error, "Gagal menandai.");
      return { kunci: d.kunci };
    }

    // ---------------------------------------------------------- tender
    case "tender_buat": {
      const d = data as D<"tender_buat">;
      wajibPeran(ctx, ["pm", "finance", "direktur"]);
      return simpan(ctx, "tenders", null, { nama: d.nama, pemberi: d.pemberi, nilai_hps: d.nilaiHps ?? null, batas: kosongNull(d.batas), catatan: kosongNull(d.catatan) }, "Tender gagal disimpan.");
    }
    case "tender_status": {
      const d = data as D<"tender_status">;
      wajibPeran(ctx, ["pm", "finance", "direktur"]);
      return simpan(ctx, "tenders", d.id, { status: d.status }, "Status tender gagal diubah.");
    }
  }
}

/** Dipakai juga oleh aksi HP. */
export async function buatPermintaan(
  ctx: Konteks,
  d: { projectId: string; siteId: string | null; dibutuhkan: string | null; barang: { nama: string; qty: number; satuan: string }[]; catatan: string | null },
) {
  if (d.siteId) {
    const { data: s } = await ctx.admin.from("sites").select("project_id").eq("id", d.siteId).maybeSingle();
    if (!s || s.project_id !== d.projectId) throw new GalatApi(422, "Site bukan bagian proyek ini.", "data_tidak_valid");
  }
  const { data: no } = await ctx.admin.rpc("nomor_dokumen", { p_awalan: "PB" });
  const { data: row, error } = await ctx.admin
    .from("material_requests")
    .insert({ nomor: no, project_id: d.projectId, site_id: d.siteId, diminta_oleh: ctx.pegawai.id, dibutuhkan: d.dibutuhkan, barang: d.barang, catatan: d.catatan })
    .select("id, nomor")
    .single();
  if (error || !row) galatDb(error, "Permintaan gagal dibuat.");
  await kabari(ctx, await penerimaProyek(ctx.admin, d.projectId, ["pm"]), "persetujuan", `Permintaan barang ${row!.nomor}`, `${ctx.pegawai.nama}: ${d.barang.length} barang${d.dibutuhkan ? `, dibutuhkan ${d.dibutuhkan}` : ""}.`, "/kantor/gudang?tab=permintaan");
  return { id: row!.id as string, nomor: row!.nomor as string };
}
