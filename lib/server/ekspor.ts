import { hitungTerima, KELOMPOK_UMUR, nilaiBaris, type BarisPenawaran, type BarisPesanan } from "@/lib/barang";
import { muatPiutang } from "@/lib/server/piutang";
import { muatMutasiStok, muatStok } from "@/lib/server/stok";
import { GalatApi, punyaPeran, punyaPeranGlobal, type Konteks } from "@/lib/server/konteks";
import { namaInsiden } from "@/lib/kontrak/hp";
import { LABEL_STATUS_PROYEK, progresProyek } from "@/lib/server/proyek";
import { KATEGORI_BIAYA, LABEL_KATEGORI, muatBiayaProyek } from "@/lib/server/biaya-proyek";
import { muatPerkiraanKas } from "@/lib/server/kas";
import { muatArusKas } from "@/lib/server/keuangan-lanjutan";
import { AKUN, DAFTAR_AKUN, labelAkun } from "@/lib/akun";
import { akhirBulan, akumulasi, bukuBesar, dipungutPembeli, labaRugi, neraca, neracaSaldo, tanggalBill, tanggalInvoice, type BarisLaporan } from "@/lib/buku";
import { hargaInvoice, JENIS_LAPOR, OBJEK } from "@/lib/pajak-masa";
import { muatBuku, muatJurnal, muatPajakMasa, muatPajakTahunan } from "@/lib/server/buku";
import { muatRekapAbsen } from "@/lib/server/rekap-absen";
import type { Kolom, Lembar, Sel } from "@/lib/server/xlsx";
import { muatBuktiSmk3 } from "@/lib/server/smk3";
import type { Peran } from "@/lib/peran";
import { PROGRAM_TK, programTkSah } from "@/lib/bpjs";

/**
 * Daftar ekspor Excel Panel Kantor. Tiap jenis memakai hak akses dan kueri yang sama dengan halamannya
 * (klien `ctx.sb` menerapkan pembatasan per peran/proyek), lalu dibentuk menjadi lembar Excel.
 */

type R = Record<string, unknown>;
export interface HasilEkspor {
  judul: string;
  keterangan?: string;
  berkas: string;
  lembar: Lembar[];
}
interface DefEkspor {
  peran: Peran[];
  /** Hanya peran tanpa batas proyek (direktur/HR/finance pusat). */
  global?: boolean;
  muat: (ctx: Konteks, q: URLSearchParams) => Promise<HasilEkspor>;
}

const KOSONG = "00000000-0000-0000-0000-000000000000";
const label = (m: Record<string, string>, k: unknown) => m[String(k)] ?? (k == null ? "" : String(k));
const rel = <T extends R>(v: unknown) => (Array.isArray(v) ? (v[0] as T | undefined) : (v as T | null)) ?? null;
const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
const namaBulan = (b: string) => new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${b}-01T00:00:00Z`));

function bacaBulan(q: URLSearchParams, wajib = false): string | null {
  const b = q.get("bulan");
  if (!b) {
    if (wajib) throw new GalatApi(400, "Pilih bulan.", "data_tidak_valid");
    return null;
  }
  if (!/^\d{4}-\d{2}$/.test(b)) throw new GalatApi(400, "Bulan tidak valid.", "data_tidak_valid");
  return b;
}
function rentangBulan(b: string): [string, string] {
  const [y, m] = b.split("-").map(Number);
  const s = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  return [`${b}-01`, s];
}
function bacaUuid(q: URLSearchParams, k: string): string | null {
  const v = q.get(k);
  if (!v) return null;
  if (!/^[0-9a-f-]{36}$/i.test(v)) throw new GalatApi(400, "Parameter tidak valid.", "data_tidak_valid");
  return v;
}
function proyekSaya(ctx: Konteks): string[] | null {
  if (ctx.peran.some((p) => p.project_id === null && ["direktur", "finance", "hr"].includes(p.role))) return null;
  return [...new Set(ctx.peran.filter((p) => p.project_id).map((p) => p.project_id as string))];
}
async function namaPegawai(ctx: Konteks): Promise<Map<string, string>> {
  const { data } = await ctx.admin.from("employees").select("id, nama");
  return new Map((data ?? []).map((e) => [e.id as string, e.nama as string]));
}
async function siteTerlihat(ctx: Konteks, projectId?: string | null) {
  const ids = proyekSaya(ctx);
  let q = ctx.sb.from("sites").select("id, nama, project_id, projects(kode, nama)").order("nama");
  if (projectId) q = q.eq("project_id", projectId);
  else if (ids) q = q.in("project_id", ids.length ? ids : [KOSONG]);
  const { data } = await q;
  return (data ?? []) as R[];
}
function jumlahPeserta(v: unknown): number {
  if (Array.isArray(v)) return v.length;
  if (typeof v === "string") {
    try {
      const j = JSON.parse(v);
      return Array.isArray(j) ? j.length : 0;
    } catch {
      return 0;
    }
  }
  return Number(v ?? 0) || 0;
}
async function proyekEkspor(ctx: Konteks, q: URLSearchParams) {
  const pid = bacaUuid(q, "proyek");
  if (!pid) throw new GalatApi(400, "Pilih proyek.", "data_tidak_valid");
  const ids = proyekSaya(ctx);
  if (ids && !ids.includes(pid)) throw new GalatApi(403, "Anda tidak memegang proyek ini.", "tanpa_hak");
  const { data: p } = await ctx.sb.from("projects").select("kode, nama, klien").eq("id", pid).maybeSingle();
  if (!p) throw new GalatApi(404, "Proyek tidak ditemukan.", "tidak_ada");
  return { pid, p };
}
const lembar = (nama: string, kolom: Kolom[], baris: Sel[][], keterangan?: string): Lembar => ({ nama, kolom, baris, keterangan });

const L_KONTRAK: Record<string, string> = { tetap: "Tetap", pkwt: "PKWT", harian: "Harian", eksternal: "Eksternal" };
const L_INV: Record<string, string> = { draf: "Draf", terkirim: "Terkirim", lunas: "Lunas", lewat_tempo: "Lewat tempo" };
const L_VB: Record<string, string> = { terbuka: "Belum dijadwalkan", dijadwalkan: "Dijadwalkan", lunas: "Lunas" };
const L_PO: Record<string, string> = { menunggu: "Menunggu finance", menunggu_direktur: "Menunggu direktur", disetujui: "Disetujui", ditolak: "Ditolak" };
const L_BANK: Record<string, string> = { cocok: "Cocok", perlu_cek: "Perlu dicek", manual: "Dicek manual" };
const L_PROSPEK: Record<string, string> = { baru: "Baru", dihubungi: "Sudah dihubungi", penawaran: "Jadi penawaran", batal: "Batal" };
const L_SUMBER: Record<string, string> = { kontak: "Formulir kontak", kalkulator_plts: "Kalkulator PLTS", estimator_tc: "Estimator T&C" };
const L_QT: Record<string, string> = { draf: "Draf", menunggu_direktur: "Menunggu direktur", dikirim: "Terkirim ke klien", menang: "Menang", kalah: "Kalah" };
const L_TIKET: Record<string, string> = { terbuka: "Terbuka", ditangani: "Ditangani", selesai: "Selesai" };
const L_ALAT: Record<string, string> = { tersedia: "Di gudang", dipinjam: "Dipinjam", kalibrasi: "Kalibrasi" };
const L_SJ: Record<string, string> = { draf: "Draf", dikirim: "Dalam perjalanan", diterima: "Diterima" };
const L_INSIDEN: Record<string, string> = { draf: "Draf", dilaporkan: "Dilaporkan", diselidiki: "Diselidiki", ditutup: "Ditutup" };
const L_DANA: Record<string, string> = {
  menunggu: "Menunggu persetujuan",
  disetujui: "Disetujui, belum cair",
  dicairkan: "Sudah cair",
  selesai: "Selesai",
  ditolak: "Ditolak",
  dibatalkan: "Dibatalkan",
};
const L_KASBON: Record<string, string> = { menunggu: "Menunggu", disetujui: "Disetujui", ditolak: "Ditolak", lunas: "Lunas", dibatalkan: "Dibatalkan" };
const L_PELAMAR: Record<string, string> = { baru: "Baru", seleksi: "Seleksi", diterima: "Diterima", ditolak: "Ditolak" };
const L_MR: Record<string, string> = { menunggu: "Menunggu PM", disetujui: "Cari vendor", dipesan: "Dipesan", diterima: "Diterima", ditolak: "Ditolak", dibatalkan: "Dibatalkan" };
const L_ITP: Record<string, string> = { belum: "Belum", menunggu_saksi: "Menunggu saksi", lulus: "Lulus", gagal: "Gagal" };
const L_LAPORAN: Record<string, string> = { dikirim: "Menunggu diperiksa", diterima: "Diterima", dikembalikan: "Dikembalikan" };
const statusBerlaku = (t: unknown) => {
  if (!t) return "Tanpa batas";
  const s = String(t);
  const batas = new Date(Date.now() + 7 * 3_600_000 + 30 * 86_400_000).toISOString().slice(0, 10);
  return s < hariIni() ? "Habis" : s <= batas ? "Segera habis" : "Berlaku";
};

export const EKSPOR: Record<string, DefEkspor> = {
  karyawan: {
    peran: ["pm", "hr", "direktur"],
    async muat(ctx) {
      const lihatPribadi = punyaPeran(ctx, ["hr", "direktur"]);
      const [{ data: emp }, { data: sert }, { data: tugas }] = await Promise.all([
        ctx.sb
          .from("employees")
          .select("id, nik, nama, jabatan, no_hp, email, status_kontrak, kontrak_sampai, bpjs_tk, bpjs_kes, rekening, sisa_cuti, aktif")
          .eq("jenis", "internal")
          .order("nama"),
        ctx.sb.from("certificates").select("employee_id, jenis, nomor, berlaku_sampai").order("berlaku_sampai"),
        ctx.sb.from("assignments").select("employee_id, sites(nama)").is("tanggal_selesai", null),
      ]);
      const nama = new Map((emp ?? []).map((e) => [e.id as string, e.nama as string]));
      const kolom: Kolom[] = [
        { judul: "NIK" },
        { judul: "Nama" },
        { judul: "Jabatan" },
        { judul: "Nomor HP" },
        { judul: "Email" },
        { judul: "Status kontrak" },
        { judul: "Kontrak sampai", tipe: "tanggal" },
        { judul: "Penugasan aktif" },
        { judul: "Sisa cuti (hari)", tipe: "angka" },
        { judul: "Status akun" },
        ...(lihatPribadi ? ([{ judul: "BPJS Ketenagakerjaan" }, { judul: "BPJS Kesehatan" }, { judul: "Rekening gaji" }] as Kolom[]) : []),
      ];
      const baris = (emp ?? []).map((e) => [
        e.nik as string,
        e.nama as string,
        e.jabatan as string,
        e.no_hp as string,
        e.email as string,
        label(L_KONTRAK, e.status_kontrak),
        e.kontrak_sampai as string,
        (tugas ?? [])
          .filter((t) => t.employee_id === e.id)
          .map((t) => rel<R>(t.sites)?.nama as string)
          .filter(Boolean)
          .join(", ") || "Kantor",
        Number(e.sisa_cuti ?? 0),
        e.aktif ? "Aktif" : "Nonaktif",
        ...(lihatPribadi ? [e.bpjs_tk as string, e.bpjs_kes as string, e.rekening as string] : []),
      ]);
      return {
        judul: "Data karyawan",
        berkas: `Karyawan-${hariIni()}`,
        lembar: [
          lembar("Karyawan", kolom, baris),
          lembar(
            "Sertifikat",
            [{ judul: "Karyawan" }, { judul: "Sertifikat" }, { judul: "Nomor" }, { judul: "Berlaku sampai", tipe: "tanggal" }, { judul: "Status" }],
            (sert ?? [])
              .filter((c) => nama.has(c.employee_id as string))
              .map((c) => [nama.get(c.employee_id as string), c.jenis as string, c.nomor as string, c.berlaku_sampai as string, statusBerlaku(c.berlaku_sampai)]),
          ),
        ],
      };
    },
  },

  absensi: {
    peran: ["hr", "pm", "finance", "direktur"],
    async muat(ctx, q) {
      const bulan = bacaBulan(q, true)!;
      const site = bacaUuid(q, "site") ?? undefined;
      const r = await muatRekapAbsen(ctx.sb, ctx.admin, bulan, site);
      const kode = new Map(r.site.map((s) => [s.id, s.kode]));
      return {
        judul: "Rekap absensi",
        keterangan: `${namaBulan(bulan)} · periode ${r.mulai} s/d sebelum ${r.sampai} · huruf = kode site, * = absen manual HR`,
        berkas: `Absensi-${bulan}`,
        lembar: [
          lembar(
            "Rekap",
            [
              { judul: "Nama", lebar: 24 },
              { judul: "Jabatan", lebar: 18 },
              ...r.tanggal.map((t) => ({ judul: t.slice(8), lebar: 4.5 })),
              ...r.site.map((s) => ({ judul: `${s.kode} ${s.nama}`, tipe: "angka" as const, total: true, lebar: 14 })),
              { judul: "Total hari", tipe: "angka", total: true, lebar: 10 },
            ],
            r.karyawan.map((k) => [
              k.nama,
              k.jabatan,
              ...r.tanggal.map((t) => (k.hari[t] ? `${kode.get(k.hari[t].site) ?? "?"}${k.hari[t].manual ? "*" : ""}` : "")),
              ...r.site.map((s) => k.perSite[s.id] ?? 0),
              k.total,
            ]),
          ),
          lembar(
            "Kode site",
            [{ judul: "Kode" }, { judul: "Site" }],
            r.site.map((s) => [s.kode, s.nama]),
          ),
        ],
      };
    },
  },

  payroll: {
    peran: ["hr", "finance", "direktur"],
    global: true,
    async muat(ctx, q) {
      const bulan = bacaBulan(q, true)!;
      const { data: per } = await ctx.sb.from("payroll_periods").select("id, status, mulai, sampai").eq("bulan", `${bulan}-01`).maybeSingle();
      if (!per) throw new GalatApi(404, "Periode ini belum direkap.", "tidak_ada");
      const { data: baris } = await ctx.sb
        .from("payroll_lines")
        .select(
          "id, hari_masuk, lembur_jam, hari_sppd, gaji_pokok, tunjangan, uang_makan, transport, lembur, sppd, bonus, potongan_bpjs, pph21, pph21_dasar, potongan_lain, potongan_kasbon, bersih, catatan, employees!payroll_lines_employee_id_fkey(nik, nama, jabatan, rekening)",
        )
        .eq("period_id", per.id);
      const { data: rinci } = await ctx.sb
        .from("payroll_line_sites")
        .select("line_id, hari, upah, uang_makan, transport, tunjangan_site, lembur, bpjs, sites(nama)")
        .in("line_id", (baris ?? []).map((b) => b.id as string).concat(KOSONG));
      const perSite = new Map<string, string>();
      const biayaSite = new Map<string, { hari: number; biaya: number; orang: number }>();
      for (const r of rinci ?? []) {
        const nama = (rel<R>(r.sites)?.nama as string) ?? "Tanpa site";
        if (!Number(r.hari)) continue;
        perSite.set(r.line_id as string, [perSite.get(r.line_id as string), `${nama} ${r.hari} hr`].filter(Boolean).join(", "));
        const b = biayaSite.get(nama) ?? { hari: 0, biaya: 0, orang: 0 };
        const biaya = ["upah", "uang_makan", "transport", "tunjangan_site", "lembur", "bpjs"].reduce((n, k) => n + Number(r[k] ?? 0), 0);
        biayaSite.set(nama, { hari: b.hari + Number(r.hari), biaya: b.biaya + biaya, orang: b.orang + 1 });
      }
      const urut = [...(baris ?? [])].sort((a, b) => String(rel<R>(a.employees)?.nama ?? "").localeCompare(String(rel<R>(b.employees)?.nama ?? "")));
      const rp = (judul: string): Kolom => ({ judul, tipe: "rupiah", total: true });
      return {
        judul: `Payroll ${namaBulan(bulan)}`,
        keterangan: `Periode ${per.mulai} s/d ${per.sampai} · ${per.status === "dikunci" ? "Sudah dikunci" : "BELUM DIKUNCI — angka masih bisa berubah"}`,
        berkas: `Payroll-${bulan}${per.status === "dikunci" ? "" : "-draf"}`,
        lembar: [
          lembar(
            "Rincian gaji",
            [
              { judul: "NIK" },
              { judul: "Nama" },
              { judul: "Jabatan" },
              { judul: "Rekening" },
              { judul: "Hari masuk", tipe: "angka", total: true },
              { judul: "Hari per site", lebar: 28 },
              { judul: "Jam lembur", tipe: "desimal", total: true },
              { judul: "Hari SPPD", tipe: "angka", total: true },
              rp("Gaji pokok / upah"),
              rp("Tunjangan"),
              rp("Uang makan"),
              rp("Transport"),
              rp("Lembur"),
              rp("SPPD"),
              rp("Bonus"),
              rp("Potongan BPJS"),
              rp("PPh 21"),
              rp("Cicilan kasbon"),
              rp("Potongan lain"),
              rp("Gaji bersih"),
              { judul: "Dasar PPh 21", lebar: 24 },
              { judul: "Catatan" },
            ],
            urut.map((b) => {
              const e = rel<R>(b.employees);
              return [
                e?.nik as string,
                e?.nama as string,
                e?.jabatan as string,
                e?.rekening as string,
                Number(b.hari_masuk),
                perSite.get(b.id as string) ?? "",
                Number(b.lembur_jam),
                Number(b.hari_sppd),
                ...["gaji_pokok", "tunjangan", "uang_makan", "transport", "lembur", "sppd", "bonus", "potongan_bpjs", "pph21", "potongan_kasbon", "potongan_lain", "bersih"].map((k) => Number(b[k] ?? 0)),
                (b.pph21_dasar as string) ?? "",
                b.catatan as string,
              ];
            }),
          ),
          lembar(
            "Biaya per site",
            [{ judul: "Site" }, { judul: "Karyawan", tipe: "angka", total: true }, { judul: "Hari kerja", tipe: "angka", total: true }, { judul: "Biaya tenaga kerja", tipe: "rupiah", total: true }],
            [...biayaSite.entries()].sort((a, b) => b[1].biaya - a[1].biaya).map(([n, v]) => [n, v.orang, v.hari, v.biaya]),
          ),
        ],
      };
    },
  },

  bpjs: {
    peran: ["hr", "finance", "direktur"],
    global: true,
    async muat(ctx, q) {
      const bulan = bacaBulan(q, true)!;
      const { data: per } = await ctx.sb.from("payroll_periods").select("id, status").eq("bulan", `${bulan}-01`).maybeSingle();
      if (!per) throw new GalatApi(404, "Periode ini belum direkap.", "tidak_ada");
      const [{ data: baris }, { data: peserta }, { data: emp }] = await Promise.all([
        ctx.sb.from("payroll_lines").select("employee_id, potongan_bpjs, bpjs_dasar, bpjs_jht, bpjs_jp, bpjs_kes, bpjs_jht_p, bpjs_jp_p, bpjs_kes_p, bpjs_jkk_p, bpjs_jkm_p").eq("period_id", per.id),
        ctx.admin.from("bpjs_peserta").select("employee_id, tk_program, kes"),
        ctx.admin.from("employees").select("id, nik, nama, status_kontrak, kontrak_sampai, bpjs_tk, bpjs_kes, aktif").eq("jenis", "internal").order("nama"),
      ]);
      const line = new Map((baris ?? []).map((b) => [b.employee_id as string, b as R]));
      const ikut = new Map((peserta ?? []).map((p) => [p.employee_id as string, p as R]));
      const rp = (judul: string): Kolom => ({ judul, tipe: "rupiah", total: true });
      const KOLOM = ["bpjs_jht", "bpjs_jp", "bpjs_kes", "bpjs_jht_p", "bpjs_jp_p", "bpjs_kes_p", "bpjs_jkk_p", "bpjs_jkm_p"];
      const jum = (b: R, k: string[]) => k.reduce((s, x) => s + Number(b[x] ?? 0), 0);
      const setor = (emp ?? []).filter((e) => Number(line.get(e.id as string)?.bpjs_dasar ?? 0) > 0);
      const program = (id: unknown) => {
        const p = ikut.get(id as string)?.tk_program;
        return programTkSah(p) ? PROGRAM_TK[p] : PROGRAM_TK.tidak;
      };
      return {
        judul: `Iuran BPJS ${namaBulan(bulan)}`,
        keterangan: `${per.status === "dikunci" ? "Periode sudah dikunci" : "BELUM DIKUNCI: angka masih bisa berubah"}. Cocokkan dengan tagihan BPJS sebelum membayar.`,
        berkas: `BPJS-${bulan}${per.status === "dikunci" ? "" : "-draf"}`,
        lembar: [
          lembar(
            "Iuran",
            [
              { judul: "NIK" }, { judul: "Nama" }, { judul: "No. Ketenagakerjaan" }, { judul: "No. Kesehatan" }, rp("Dasar upah"),
              rp("JHT karyawan"), rp("JP karyawan"), rp("Kesehatan karyawan"), rp("JHT perusahaan"), rp("JP perusahaan"), rp("Kesehatan perusahaan"), rp("JKK"), rp("JKM"),
              rp("Setor Ketenagakerjaan"), rp("Setor Kesehatan"),
            ],
            setor.map((e) => {
              const b = line.get(e.id as string)!;
              const kes = jum(b, ["bpjs_kes", "bpjs_kes_p"]);
              return [e.nik as string, e.nama as string, e.bpjs_tk as string, e.bpjs_kes as string, Number(b.bpjs_dasar), ...KOLOM.map((k) => Number(b[k] ?? 0)), jum(b, KOLOM) - kes, kes];
            }),
          ),
          lembar(
            "Status peserta",
            [{ judul: "NIK" }, { judul: "Nama" }, { judul: "Kontrak" }, { judul: "Kontrak sampai", tipe: "tanggal" }, { judul: "Karyawan" }, { judul: "Ketenagakerjaan", lebar: 30 }, { judul: "Kesehatan" }],
            (emp ?? [])
              .filter((e) => e.aktif || (ikut.get(e.id as string)?.tk_program ?? "tidak") !== "tidak" || ikut.get(e.id as string)?.kes)
              .map((e) => [e.nik as string, e.nama as string, String(e.status_kontrak ?? "").toUpperCase(), e.kontrak_sampai as string, e.aktif ? "Aktif" : "Nonaktif", e.bpjs_tk ? program(e.id) : PROGRAM_TK.tidak, ikut.get(e.id as string)?.kes && e.bpjs_kes ? "Ikut" : "Tidak ikut"]),
          ),
        ],
      };
    },
  },

  kasbon: {
    peran: ["hr", "finance", "direktur"],
    global: true,
    async muat(ctx) {
      const [{ data }, nama] = await Promise.all([
        ctx.sb.from("kasbon").select("employee_id, tanggal, nominal, tenor_bulan, cicilan, alasan, status, catatan_penyetuju").order("tanggal", { ascending: false }),
        namaPegawai(ctx),
      ]);
      return {
        judul: "Daftar kasbon",
        berkas: `Kasbon-${hariIni()}`,
        lembar: [
          lembar(
            "Kasbon",
            [
              { judul: "Tanggal", tipe: "tanggal" },
              { judul: "Karyawan" },
              { judul: "Nominal", tipe: "rupiah", total: true },
              { judul: "Tenor (bulan)", tipe: "angka" },
              { judul: "Cicilan / bulan", tipe: "rupiah" },
              { judul: "Alasan", lebar: 36 },
              { judul: "Status" },
              { judul: "Catatan penyetuju", lebar: 30 },
            ],
            (data ?? []).map((k) => [k.tanggal as string, nama.get(k.employee_id as string), Number(k.nominal), Number(k.tenor_bulan), Number(k.cicilan), k.alasan as string, label(L_KASBON, k.status), k.catatan_penyetuju as string]),
          ),
        ],
      };
    },
  },

  proyek: {
    peran: ["hse", "pm", "finance", "direktur"],
    async muat(ctx) {
      const ids = proyekSaya(ctx);
      let qp = ctx.sb.from("projects").select("id, kode, nama, klien, nilai_kontrak, mulai, selesai, status").order("kode");
      if (ids) qp = qp.in("id", ids.length ? ids : [KOSONG]);
      const { data: pr } = await qp;
      const sites = await siteTerlihat(ctx);
      const { proyek: prog } = await progresProyek(ctx.sb, sites as { id: string; project_id: string }[]);
      const uang = punyaPeran(ctx, ["pm", "finance", "direktur"]);
      return {
        judul: "Daftar proyek",
        berkas: `Proyek-${hariIni()}`,
        lembar: [
          lembar(
            "Proyek",
            [
              { judul: "Kode" },
              { judul: "Nama proyek", lebar: 40 },
              { judul: "Klien", lebar: 28 },
              { judul: "Status" },
              { judul: "Progres", tipe: "persen" },
              { judul: "Mulai", tipe: "tanggal" },
              { judul: "Target selesai", tipe: "tanggal" },
              { judul: "Jumlah site", tipe: "angka" },
              ...(uang ? [{ judul: "Nilai kontrak", tipe: "rupiah" as const, total: true }] : []),
            ],
            (pr ?? []).map((p) => [
              p.kode as string,
              p.nama as string,
              p.klien as string,
              label(LABEL_STATUS_PROYEK, p.status),
              prog.get(p.id as string) ?? 0,
              p.mulai as string,
              p.selesai as string,
              sites.filter((s) => s.project_id === p.id).length,
              ...(uang ? [Number(p.nilai_kontrak ?? 0)] : []),
            ]),
          ),
        ],
      };
    },
  },

  jadwal: {
    peran: ["hse", "pm", "finance", "direktur"],
    async muat(ctx, q) {
      const { pid, p } = await proyekEkspor(ctx, q);
      const { data } = await ctx.sb.from("project_tasks").select("nama, mulai, selesai, bobot, progres").eq("project_id", pid).order("urutan").order("mulai");
      return {
        judul: `Jadwal pekerjaan ${p.kode} · ${p.nama}`,
        keterangan: String(p.klien),
        berkas: `Jadwal-${p.kode}`,
        lembar: [
          lembar(
            "Jadwal",
            [
              { judul: "Pekerjaan", lebar: 40 },
              { judul: "Mulai", tipe: "tanggal" },
              { judul: "Selesai", tipe: "tanggal" },
              { judul: "Durasi (hari)", tipe: "angka" },
              { judul: "Bobot", tipe: "desimal", total: true },
              { judul: "Progres", tipe: "persen" },
            ],
            (data ?? []).map((t) => [
              t.nama as string,
              t.mulai as string,
              t.selesai as string,
              Math.round((Date.parse(String(t.selesai)) - Date.parse(String(t.mulai))) / 86_400_000) + 1,
              Number(t.bobot),
              Number(t.progres),
            ]),
          ),
        ],
      };
    },
  },

  biaya_proyek: {
    peran: ["pm", "finance", "direktur"],
    async muat(ctx, q) {
      const { pid, p } = await proyekEkspor(ctx, q);
      const b = await muatBiayaProyek(ctx.admin, pid); // akses proyek sudah dicek; payroll site perlu dibaca utuh
      return {
        judul: `RAB vs realisasi ${p.kode} · ${p.nama}`,
        keterangan: `Nilai kontrak ${b.nilaiKontrak.toLocaleString("id-ID")} · laba kotor berjalan ${b.labaBerjalan.toLocaleString("id-ID")}`,
        berkas: `Biaya-proyek-${p.kode}`,
        lembar: [
          lembar(
            "Ringkasan",
            [{ judul: "Kategori", lebar: 24 }, { judul: "RAB", tipe: "rupiah", total: true }, { judul: "Realisasi", tipe: "rupiah", total: true }, { judul: "Sisa", tipe: "rupiah", total: true }, { judul: "Serapan", tipe: "persen" }],
            KATEGORI_BIAYA.map((k) => [LABEL_KATEGORI[k], b.rabPer[k], b.realPer[k], b.rabPer[k] - b.realPer[k], b.rabPer[k] ? (b.realPer[k] / b.rabPer[k]) * 100 : null]),
          ),
          lembar(
            "Laba rugi",
            [{ judul: "Pos", lebar: 32 }, { judul: "Nilai", tipe: "rupiah" }],
            [
              ["Nilai kontrak", b.nilaiKontrak],
              ["Pendapatan ditagih", b.tertagih],
              ["Kas diterima", b.diterima],
              ["Biaya realisasi", b.totalReal],
              ["Laba kotor berjalan", b.labaBerjalan],
              ["Proyeksi laba (kontrak − RAB)", b.labaRencana],
            ],
          ),
          lembar(
            "Butir RAB",
            [{ judul: "Kategori", lebar: 20 }, { judul: "Uraian", lebar: 50 }, { judul: "Nilai", tipe: "rupiah", total: true }],
            b.rab.map((r) => [LABEL_KATEGORI[r.kategori], r.uraian, r.nilai]),
          ),
          lembar(
            "Rincian realisasi",
            [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "Sumber", lebar: 20 }, { judul: "Uraian", lebar: 50 }, { judul: "Kategori", lebar: 18 }, { judul: "Nilai", tipe: "rupiah", total: true }],
            b.rincian.map((r) => [r.tanggal, r.sumber, r.uraian, LABEL_KATEGORI[r.kategori], r.nilai]),
          ),
        ],
      };
    },
  },

  permintaan: {
    peran: ["pm", "finance", "hse", "direktur"],
    async muat(ctx) {
      const ids = proyekSaya(ctx);
      let q = ctx.sb.from("material_requests").select("nomor, project_id, dibutuhkan, barang, status, alasan, created_at, projects(kode), employees(nama), vendor_quotes(vendor, nilai, dipilih)").order("created_at", { ascending: false });
      if (ids) q = q.in("project_id", ids.length ? ids : [KOSONG]);
      const { data } = await q;
      const baris: Sel[][] = [];
      for (const r of (data ?? []) as R[]) {
        const brg = (Array.isArray(r.barang) ? r.barang : []) as { nama: string; qty: number; satuan: string }[];
        const qs = (r.vendor_quotes ?? []) as R[];
        const pilih = qs.find((v) => v.dipilih);
        baris.push([
          r.nomor as string,
          String(r.created_at).slice(0, 10),
          rel<R>(r.projects)?.kode as string,
          rel<R>(r.employees)?.nama as string,
          brg.map((b) => `${b.qty} ${b.satuan} ${b.nama}`).join("; "),
          r.dibutuhkan as string,
          label(L_MR, r.status),
          qs.length,
          pilih ? (pilih.vendor as string) : "",
          pilih ? Number(pilih.nilai) : null,
        ]);
      }
      return {
        judul: "Permintaan barang",
        berkas: `Permintaan-barang-${hariIni()}`,
        lembar: [
          lembar(
            "Permintaan",
            [
              { judul: "Nomor", lebar: 18 },
              { judul: "Diajukan", tipe: "tanggal" },
              { judul: "Proyek", lebar: 12 },
              { judul: "Peminta", lebar: 20 },
              { judul: "Barang", lebar: 60 },
              { judul: "Dibutuhkan", tipe: "tanggal" },
              { judul: "Status", lebar: 16 },
              { judul: "Jml penawaran", tipe: "angka" },
              { judul: "Vendor terpilih", lebar: 24 },
              { judul: "Nilai", tipe: "rupiah", total: true },
            ],
            baris,
          ),
        ],
      };
    },
  },

  kendaraan: {
    peran: ["pm", "finance", "hse", "direktur"],
    async muat(ctx) {
      const [{ data: ken }, { data: log }, nama] = await Promise.all([
        ctx.sb.from("vehicles").select("id, nopol, nama, pajak_sampai, kir_sampai, km, servis_km, status").eq("arsip", 0).order("nopol"),
        ctx.sb.from("vehicle_logs").select("vehicle_id, employee_id, tanggal, tujuan, km_awal, km_akhir, bbm_rp, projects(kode)").order("tanggal", { ascending: false }),
        namaPegawai(ctx),
      ]);
      const nopol = new Map((ken ?? []).map((k) => [k.id as string, k.nopol as string]));
      return {
        judul: "Kendaraan operasional",
        berkas: `Kendaraan-${hariIni()}`,
        lembar: [
          lembar(
            "Kendaraan",
            [{ judul: "Nopol", lebar: 14 }, { judul: "Nama", lebar: 24 }, { judul: "Status" }, { judul: "Pajak s.d.", tipe: "tanggal" }, { judul: "KIR s.d.", tipe: "tanggal" }, { judul: "KM", tipe: "angka" }, { judul: "Servis di KM", tipe: "angka" }],
            (ken ?? []).map((k) => [k.nopol as string, k.nama as string, k.status as string, k.pajak_sampai as string, k.kir_sampai as string, Number(k.km), k.servis_km == null ? null : Number(k.servis_km)]),
          ),
          lembar(
            "Pemakaian",
            [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "Nopol", lebar: 14 }, { judul: "Pemakai", lebar: 20 }, { judul: "Tujuan", lebar: 36 }, { judul: "Proyek" }, { judul: "Jarak (km)", tipe: "angka", total: true }, { judul: "BBM", tipe: "rupiah", total: true }],
            ((log ?? []) as R[]).map((g) => [
              g.tanggal as string,
              nopol.get(g.vehicle_id as string),
              nama.get(g.employee_id as string),
              g.tujuan as string,
              (rel<R>(g.projects)?.kode as string) ?? "",
              g.km_akhir == null ? null : Number(g.km_akhir) - Number(g.km_awal),
              Number(g.bbm_rp),
            ]),
          ),
        ],
      };
    },
  },

  arus_kas: {
    peran: ["finance", "direktur"],
    global: true,
    async muat(ctx, q) {
      const saldo = q.get("saldo")?.replace(/[^\d-]/g, "");
      const [a, k] = await Promise.all([muatArusKas(ctx.sb), muatPerkiraanKas(ctx.admin, saldo ? Number(saldo) : null)]);
      return {
        judul: "Arus kas",
        keterangan: "Realisasi dari mutasi bank; perkiraan dari tagihan, tagihan vendor, gaji, THR, dan pajak",
        berkas: `Arus-kas-${hariIni()}`,
        lembar: [
          lembar("Realisasi", [{ judul: "Bulan", lebar: 14 }, { judul: "Masuk", tipe: "rupiah", total: true }, { judul: "Keluar", tipe: "rupiah", total: true }, { judul: "Bersih", tipe: "rupiah", total: true }], a.realisasi.map((r) => [r.label, r.masuk, r.keluar, r.masuk - r.keluar])),
          lembar(
            "Perkiraan 3 bulan",
            [{ judul: "Bulan", lebar: 12 }, { judul: "Saldo awal", tipe: "rupiah" }, { judul: "Tagihan klien", tipe: "rupiah", total: true }, { judul: "Tagihan vendor", tipe: "rupiah", total: true }, { judul: "Gaji dan BPJS", tipe: "rupiah", total: true }, { judul: "THR dan kompensasi", tipe: "rupiah", total: true }, { judul: "Pajak", tipe: "rupiah", total: true }, { judul: "Saldo akhir", tipe: "rupiah" }],
            k.bulan.map((b) => [b.bulan, b.awal, b.per.tagihan, b.per.hutang, b.per.gaji, b.per.hak, b.per.pajak, b.akhir]),
            k.sumberSaldo === "kosong" ? "Saldo awal belum diketahui, jadi dihitung dari nol." : undefined,
          ),
          lembar(
            "Rincian perkiraan",
            [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "Uraian", lebar: 50 }, { judul: "Masuk", tipe: "rupiah", total: true }, { judul: "Keluar", tipe: "rupiah", total: true }, { judul: "Sifat", lebar: 12 }],
            k.bulan.flatMap((b) => b.butir).map((x) => [x.tanggal, x.label, x.jenis === "tagihan" ? x.nilai : null, x.jenis === "tagihan" ? null : x.nilai, x.perkiraan ? "Perkiraan" : "Tercatat"]),
          ),
        ],
      };
    },
  },

  jurnal: {
    peran: ["finance", "direktur"],
    global: true,
    async muat(ctx, q) {
      const bulan = bacaBulan(q, true)!;
      const j = await muatJurnal(ctx.admin, bulan);
      const d = j.reduce((s, x) => s + x.debit, 0);
      const k = j.reduce((s, x) => s + x.kredit, 0);
      return {
        judul: `Jurnal umum ${namaBulan(bulan)}`,
        keterangan: `${j.length} baris · debit ${d.toLocaleString("id-ID")} · kredit ${k.toLocaleString("id-ID")}${d === k ? " · seimbang" : " · TIDAK SEIMBANG, periksa"}`,
        berkas: `Jurnal-${bulan}`,
        lembar: [
          lembar(
            "Jurnal",
            [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "No bukti", lebar: 20 }, { judul: "Kode akun", lebar: 10 }, { judul: "Nama akun", lebar: 30 }, { judul: "Keterangan", lebar: 50 }, { judul: "Debit", tipe: "rupiah", total: true }, { judul: "Kredit", tipe: "rupiah", total: true }],
            j.map((x) => [x.tanggal, x.bukti, AKUN[x.akun][0], AKUN[x.akun][1], x.keterangan, x.debit || null, x.kredit || null]),
          ),
          lembar("Bagan akun", [{ judul: "Kode", lebar: 10 }, { judul: "Nama akun", lebar: 50 }], DAFTAR_AKUN.map((x) => [AKUN[x][0], AKUN[x][1]]), "Petakan kode ini ke bagan akun software akuntansi Anda sebelum impor."),
        ],
      };
    },
  },

  buku: {
    peran: ["finance", "direktur"],
    global: true,
    async muat(ctx, q) {
      const bulan = bacaBulan(q, true)!;
      const b = await muatBuku(ctx.admin, bulan);
      if (!b.atur.mulai) throw new GalatApi(409, "Atur dulu bulan mulai pembukuan.", "status_tidak_valid");
      const a = `${bulan}-01`;
      const z = akhirBulan(bulan);
      const awalTahun = b.atur.mulai > `${bulan.slice(0, 4)}-01-01` ? b.atur.mulai : `${bulan.slice(0, 4)}-01-01`;
      const kini = labaRugi(b.jurnal, a, z);
      const th = labaRugi(b.jurnal, awalTahun, z);
      const nr = neraca(b.jurnal, z);
      const gabung = (x: BarisLaporan[], y: BarisLaporan[]) => DAFTAR_AKUN.filter((k) => [...x, ...y].some((v) => v.akun === k)).map((k): Sel[] => [labelAkun(k), x.find((v) => v.akun === k)?.nilai ?? 0, y.find((v) => v.akun === k)?.nilai ?? 0]);
      const jml = (x: BarisLaporan[]) => x.reduce((s, v) => s + v.nilai, 0);
      const seksi = (nama: string, k: "pendapatan" | "langsung" | "usaha" | "pendapatanLain" | "bebanLain" | "pajak"): Sel[][] => (kini[k].length || th[k].length ? [[nama.toUpperCase(), null, null], ...gabung(kini[k], th[k]), [`Jumlah ${nama.toLowerCase()}`, jml(kini[k]), jml(th[k])]] : []);
      const uang = (judul: string): Kolom => ({ judul, tipe: "rupiah", lebar: 20 });
      const ns = neracaSaldo(b.jurnal, a, z);
      const per = b.jurnal.filter((x) => x.tanggal >= a && x.tanggal <= z);
      return {
        judul: `Laporan keuangan ${namaBulan(bulan)}`,
        keterangan: `${b.tertutup.includes(bulan) ? "Bulan sudah ditutup" : "Bulan belum ditutup, angka masih bisa berubah"}. Belum diaudit.`,
        berkas: `Laporan-keuangan-${bulan}`,
        lembar: [
          lembar("Laba rugi", [{ judul: "Akun", lebar: 46 }, uang("Bulan ini"), uang("Sejak awal tahun")], [
            ...seksi("Pendapatan", "pendapatan"), ...seksi("Biaya langsung", "langsung"), ["LABA KOTOR", kini.kotor, th.kotor],
            ...seksi("Beban usaha", "usaha"), ["LABA USAHA", kini.usahaBersih, th.usahaBersih],
            ...seksi("Pendapatan lain", "pendapatanLain"), ...seksi("Beban lain", "bebanLain"), ["LABA SEBELUM PAJAK", kini.sebelumPajak, th.sebelumPajak],
            ...seksi("Pajak penghasilan", "pajak"), ["LABA BERSIH", kini.bersih, th.bersih],
          ]),
          lembar("Neraca", [{ judul: "Akun", lebar: 46 }, uang(`Per ${new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" }).format(new Date(z))}`)], [
            ["ASET LANCAR", null], ...nr.lancar.map((x): Sel[] => [labelAkun(x.akun), x.nilai]), ["ASET TETAP", null], ...nr.tetap.map((x): Sel[] => [labelAkun(x.akun), x.nilai]), ["TOTAL ASET", nr.totalAset],
            ["KEWAJIBAN", null], ...nr.kewajiban.map((x): Sel[] => [labelAkun(x.akun), x.nilai]), ["Jumlah kewajiban", nr.totalKewajiban],
            ["MODAL", null], ...nr.modal.map((x): Sel[] => [labelAkun(x.akun), x.nilai]), ["Laba tahun berjalan", nr.berjalan], ["Jumlah modal", nr.totalModal], ["TOTAL KEWAJIBAN DAN MODAL", nr.totalKewajiban + nr.totalModal],
          ]),
          lembar("Neraca saldo", [{ judul: "Kode", lebar: 10 }, { judul: "Akun", lebar: 38 }, uang("Saldo awal"), { ...uang("Debit"), total: true }, { ...uang("Kredit"), total: true }, uang("Saldo akhir")], ns.map((x) => [AKUN[x.akun][0], AKUN[x.akun][1], x.awal, x.debit, x.kredit, x.akhir]), "Saldo positif berarti debit, negatif berarti kredit."),
          lembar("Buku besar", [{ judul: "Akun", lebar: 36 }, { judul: "Tanggal", tipe: "tanggal" }, { judul: "No bukti", lebar: 20 }, { judul: "Keterangan", lebar: 50 }, uang("Debit"), uang("Kredit"), uang("Saldo")], ns.flatMap((x): Sel[][] => {
            const bb = bukuBesar(b.jurnal, x.akun, a, z);
            return [[labelAkun(x.akun), a, "", "Saldo awal", null, null, bb.awal], ...bb.baris.map((r): Sel[] => [labelAkun(x.akun), r.tanggal, r.bukti, r.keterangan, r.debit || null, r.kredit || null, r.saldo])];
          })),
          lembar("Jurnal", [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "No bukti", lebar: 20 }, { judul: "Kode", lebar: 10 }, { judul: "Akun", lebar: 34 }, { judul: "Keterangan", lebar: 50 }, { ...uang("Debit"), total: true }, { ...uang("Kredit"), total: true }], per.map((x) => [x.tanggal, x.bukti, AKUN[x.akun][0], AKUN[x.akun][1], x.keterangan, x.debit || null, x.kredit || null])),
          lembar("Aset tetap", [{ judul: "Aset", lebar: 34 }, { judul: "Kelompok", lebar: 26 }, { judul: "Tanggal beli", tipe: "tanggal" }, uang("Harga beli"), { judul: "Masa (bulan)", tipe: "angka" }, uang("Akumulasi penyusutan"), uang("Nilai buku"), { judul: "Dilepas", tipe: "tanggal" }], b.data.aset.filter((x) => String(x.tanggal) <= z).map((x) => {
            const ak = akumulasi(x, x.dilepas && String(x.dilepas) <= z ? String(x.dilepas).slice(0, 7) : bulan);
            return [x.nama as string, AKUN[x.kelompok as keyof typeof AKUN][1], x.tanggal as string, Number(x.nilai), Number(x.masa_bulan), ak, x.dilepas && String(x.dilepas) <= z ? 0 : Number(x.nilai) - ak, (x.dilepas as string) ?? ""];
          })),
        ],
      };
    },
  },

  pajak: {
    peran: ["finance", "direktur"],
    global: true,
    async muat(ctx, q) {
      const masa = bacaBulan(q, true)!;
      const b = await muatBuku(ctx.admin, masa);
      const p = await muatPajakMasa(ctx.admin, b, masa);
      const objek = new Map<string, string>(OBJEK.map((o) => [o[0], o[1]]));
      const uang = (judul: string, total = true): Kolom => ({ judul, tipe: "rupiah", lebar: 18, total });
      return {
        judul: `Rekap pajak masa ${namaBulan(masa)}`,
        keterangan: "Disusun dari data panel. Periksa dengan konsultan pajak sebelum dilaporkan.",
        berkas: `Rekap-pajak-${masa}`,
        lembar: [
          lembar("Ringkasan", [{ judul: "Pajak", lebar: 46 }, uang("Nilai", false)], [
            ["PPN keluaran", p.ppn.keluaran], ["PPN dipungut pembeli", -p.ppn.dipungut], ["PPN masukan", -p.ppn.masukan], ["Lebih bayar bulan sebelumnya", -p.ppn.kompensasi], ["PPN harus disetor", p.ppn.bayar], ["PPN lebih bayar ke bulan berikutnya", p.ppn.lebih],
            [`Setor ${JENIS_LAPOR.pph21}`, p.pph21.total], [`Setor ${JENIS_LAPOR.unifikasi}`, p.memotong.reduce((s, x) => s + Number(x.nilai), 0)], [`Setor ${JENIS_LAPOR.pph25}`, p.pph25],
          ]),
          lembar("PPN keluaran", [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "Invoice", lebar: 26 }, { judul: "Klien", lebar: 30 }, { judul: "NPWP", lebar: 20 }, { judul: "Kode" }, { judul: "Nomor faktur", lebar: 22 }, uang("Harga"), uang("DPP"), uang("PPN"), { judul: "Dipungut pembeli" }], p.keluaran.map((i) => [tanggalInvoice(i), i.nomor as string, i.klien as string, (i.npwp as string) ?? "", i.kode_faktur as string, (i.nomor_faktur as string) ?? "", hargaInvoice(i), i.dpp == null ? hargaInvoice(i) : Number(i.dpp), Number(i.ppn), dipungutPembeli(i) ? "Ya" : ""])),
          lembar("PPN masukan", [{ judul: "Tanggal faktur", tipe: "tanggal" }, { judul: "Nomor faktur", lebar: 22 }, { judul: "Vendor", lebar: 30 }, { judul: "NPWP", lebar: 20 }, { judul: "Tagihan", lebar: 24 }, uang("Harga"), uang("PPN"), { judul: "Dikreditkan" }], p.masukan.map((v) => [(v.tanggal_faktur as string) ?? tanggalBill(v), (v.nomor_faktur as string) ?? "", v.vendor as string, (v.npwp as string) ?? "", v.nomor as string, hargaInvoice(v), Number(v.ppn), Number(v.ppn_kredit) ? "Ya" : "Tidak"])),
          lembar("PPh 21", [{ judul: "Nama", lebar: 28 }, { judul: "NIK atau NPWP", lebar: 20 }, { judul: "PTKP" }, { judul: "Jabatan", lebar: 22 }, uang("Penghasilan bruto"), { judul: "Tarif (%)", tipe: "desimal" }, uang("PPh 21"), { judul: "Upah harian" }], p.pph21.orang.map((o) => [o.nama, (o.npwp as string) ?? "", o.ptkp ?? "", o.jabatan ?? "", o.bruto, o.tarif, o.pajak, o.harian ? "Ya" : ""])),
          lembar("Dipotong dari vendor", [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "Vendor", lebar: 30 }, { judul: "NPWP", lebar: 20 }, { judul: "Tagihan", lebar: 24 }, { judul: "Kode objek" }, { judul: "Objek pajak", lebar: 40 }, uang("Dasar"), { judul: "Tarif (%)", tipe: "desimal" }, uang("PPh"), { judul: "Nomor bukti", lebar: 20 }], p.memotong.map((x) => [x.tanggal as string, x.lawan as string, (x.npwp as string) ?? "", x.dokumen as string, (x.kode_objek as string) ?? "", objek.get(String(x.kode_objek)) ?? "", Number(x.dpp), Number(x.tarif), Number(x.nilai), (x.nomor_bukti as string) ?? ""])),
          lembar("Dipotong klien", [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "Klien", lebar: 30 }, { judul: "Invoice", lebar: 26 }, { judul: "Jenis" }, uang("Dasar"), { judul: "Tarif (%)", tipe: "desimal" }, uang("PPh"), { judul: "Nomor bukti potong", lebar: 24 }], p.dipotong.map((x) => [x.tanggal as string, x.lawan as string, x.dokumen as string, x.jenis === "pph23" ? "PPh 23" : "PPh final", Number(x.dpp), Number(x.tarif), Number(x.nilai), (x.nomor_bukti as string) ?? "Belum diterima"])),
        ],
      };
    },
  },

  pajak_tahunan: {
    peran: ["finance", "direktur"],
    global: true,
    async muat(ctx, q) {
      const tahun = q.get("tahun") ?? "";
      if (!/^20\d{2}$/.test(tahun)) throw new GalatApi(400, "Pilih tahun.", "data_tidak_valid");
      const { masukan: m, hasil: h, catatan } = await muatPajakTahunan(ctx.admin, await muatBuku(ctx.admin, `${tahun}-12`), tahun);
      return {
        judul: `Kertas kerja PPh badan ${tahun}`,
        keterangan: "Perkiraan dari pembukuan panel. Wajib diperiksa konsultan pajak sebelum dilaporkan.",
        berkas: `PPh-badan-${tahun}`,
        lembar: [lembar("PPh badan", [{ judul: "Uraian", lebar: 60 }, { judul: "Nilai", tipe: "rupiah", lebar: 22 }], [
          ["Laba sebelum pajak menurut pembukuan", m.labaSebelumPajak], ["Laba dari pekerjaan yang sudah kena PPh final", -h.labaFinal], ["Denda dan sanksi pajak", m.dendaPajak], ["Koreksi fiskal positif", m.koreksiPositif], ["Koreksi fiskal negatif", -m.koreksiNegatif],
          ["Laba fiskal", h.fiskal], ["Kompensasi rugi tahun sebelumnya", -m.kompensasiRugi], ["Penghasilan kena pajak", h.pkp], ["Bagian dengan tarif 11% (Pasal 31E)", h.fasilitas], ["Bagian dengan tarif 22%", h.pkp - h.fasilitas],
          ["PPh badan terutang", h.pajak], ["PPh 23 dipotong klien", -m.kreditPph23], ["PPh 25 sudah disetor", -m.kreditPph25], [h.kurang < 0 ? "Lebih bayar" : "Kurang bayar", Math.abs(h.kurang)], ["Perkiraan angsuran PPh 25 per bulan tahun berikutnya", h.angsuran25],
        ], catatan ?? undefined)],
      };
    },
  },

  jaminan: {
    peran: ["finance", "direktur"],
    async muat(ctx) {
      const { data } = await ctx.sb.from("guarantees").select("jenis, nomor, penerbit, nilai, premi, mulai, sampai, status, projects(kode)").order("sampai");
      return {
        judul: "Jaminan dan asuransi",
        berkas: `Jaminan-${hariIni()}`,
        lembar: [
          lembar(
            "Jaminan",
            [{ judul: "Jenis", lebar: 24 }, { judul: "Nomor", lebar: 20 }, { judul: "Penerbit", lebar: 24 }, { judul: "Proyek" }, { judul: "Nilai", tipe: "rupiah", total: true }, { judul: "Premi", tipe: "rupiah", total: true }, { judul: "Mulai", tipe: "tanggal" }, { judul: "Sampai", tipe: "tanggal" }, { judul: "Status" }],
            ((data ?? []) as R[]).map((r) => [String(r.jenis).replace(/_/g, " "), r.nomor as string, r.penerbit as string, (rel<R>(r.projects)?.kode as string) ?? "", Number(r.nilai), Number(r.premi), r.mulai as string, r.sampai as string, r.status as string]),
          ),
        ],
      };
    },
  },

  pelatihan: {
    peran: ["pm", "hr", "hse", "direktur"],
    async muat(ctx) {
      const { data } = await ctx.sb.from("trainings").select("judul, jadwal, penyelenggara, biaya, sumber, status, created_at, employees(nama, nik, jabatan)").order("created_at", { ascending: false });
      return {
        judul: "Rencana dan riwayat pelatihan",
        berkas: `Pelatihan-${hariIni()}`,
        lembar: [
          lembar(
            "Pelatihan",
            [{ judul: "Karyawan", lebar: 26 }, { judul: "NIK" }, { judul: "Jabatan", lebar: 20 }, { judul: "Pelatihan", lebar: 34 }, { judul: "Jadwal", tipe: "tanggal" }, { judul: "Penyelenggara", lebar: 22 }, { judul: "Biaya", tipe: "rupiah", total: true }, { judul: "Status" }, { judul: "Sumber" }],
            ((data ?? []) as R[]).map((r) => {
              const e = rel<R>(r.employees);
              return [(e?.nama as string) ?? "", (e?.nik as string) ?? "", (e?.jabatan as string) ?? "", r.judul as string, (r.jadwal as string) ?? "", (r.penyelenggara as string) ?? "", Number(r.biaya ?? 0), r.status as string, r.sumber === "otomatis" ? "Otomatis (sertifikat)" : "Manual"];
            }),
          ),
        ],
      };
    },
  },

  kinerja: {
    peran: ["pm", "hr", "direktur"],
    async muat(ctx, q) {
      const periode = q.get("periode") ?? "";
      if (!/^\d{4}-(H1|H2|Q[1-4])$/.test(periode)) throw new GalatApi(400, "Pilih periode penilaian.", "data_tidak_valid");
      const [{ data }, nama] = await Promise.all([
        ctx.sb.from("performance_reviews").select("teknis, k3, disiplin, kerjasama, catatan, penilai_id, employees(nama, nik, jabatan)").eq("periode", periode),
        namaPegawai(ctx),
      ]);
      return {
        judul: `Penilaian kinerja ${periode}`,
        berkas: `Kinerja-${periode}`,
        lembar: [
          lembar(
            "Kinerja",
            [{ judul: "Karyawan", lebar: 26 }, { judul: "NIK" }, { judul: "Jabatan", lebar: 20 }, { judul: "Teknis", tipe: "angka" }, { judul: "K3", tipe: "angka" }, { judul: "Disiplin", tipe: "angka" }, { judul: "Kerja sama", tipe: "angka" }, { judul: "Rata-rata", tipe: "desimal" }, { judul: "Penilai", lebar: 22 }, { judul: "Catatan", lebar: 40 }],
            ((data ?? []) as R[]).map((r) => {
              const e = rel<R>(r.employees);
              const n = [r.teknis, r.k3, r.disiplin, r.kerjasama].map(Number);
              return [(e?.nama as string) ?? "", (e?.nik as string) ?? "", (e?.jabatan as string) ?? "", ...n, n.reduce((a, b) => a + b, 0) / 4, nama.get(r.penilai_id as string) ?? "", (r.catatan as string) ?? ""];
            }),
          ),
        ],
      };
    },
  },

  smk3: {
    peran: ["hse", "direktur"],
    global: true,
    async muat(ctx, q) {
      const tahun = Number(q.get("tahun")) || new Date(Date.now() + 7 * 3_600_000).getUTCFullYear();
      const elemen = await muatBuktiSmk3(ctx.admin, tahun);
      return {
        judul: `Peta bukti SMK3 ${tahun}`,
        keterangan: "PP 50/2012 · jumlah rekaman per butir dari Magflow FieldOps dan Panel Kantor",
        berkas: `Bukti-SMK3-${tahun}`,
        lembar: [
          lembar(
            "Bukti SMK3",
            [{ judul: "Elemen", lebar: 8 }, { judul: "Judul elemen", lebar: 44 }, { judul: "Bukti", lebar: 46 }, { judul: "Jumlah rekaman", tipe: "angka" }, { judul: "Status", lebar: 14 }],
            elemen.flatMap((e) => e.butir.map((b) => [e.no, e.judul, b.label, b.jumlah, b.wajib ? (b.jumlah > 0 ? "Ada" : "BELUM ADA") : "Pendukung"] as Sel[])),
          ),
        ],
      };
    },
  },

  tender: {
    peran: ["pm", "finance", "direktur"],
    async muat(ctx) {
      const { data } = await ctx.sb.from("tenders").select("nama, pemberi, nilai_hps, batas, status, catatan, created_at").order("created_at", { ascending: false });
      return {
        judul: "Daftar tender",
        berkas: `Tender-${hariIni()}`,
        lembar: [
          lembar(
            "Tender",
            [{ judul: "Paket", lebar: 36 }, { judul: "Pemberi kerja", lebar: 26 }, { judul: "Nilai HPS", tipe: "rupiah", total: true }, { judul: "Batas", tipe: "tanggal" }, { judul: "Status" }, { judul: "Catatan", lebar: 40 }],
            ((data ?? []) as R[]).map((r) => [r.nama as string, r.pemberi as string, Number(r.nilai_hps ?? 0), (r.batas as string) ?? "", r.status as string, (r.catatan as string) ?? ""]),
          ),
        ],
      };
    },
  },

  surat: {
    peran: ["hse", "pm", "finance", "hr", "direktur"],
    async muat(ctx) {
      const [{ data }, nama] = await Promise.all([ctx.sb.from("letter_numbers").select("nomor, kode, tanggal, perihal, tujuan, dibuat_oleh, projects(kode)").order("created_at", { ascending: false }), namaPegawai(ctx)]);
      return {
        judul: "Agenda surat keluar",
        berkas: `Agenda-surat-${hariIni()}`,
        lembar: [
          lembar(
            "Surat keluar",
            [{ judul: "Nomor", lebar: 26 }, { judul: "Tanggal", tipe: "tanggal" }, { judul: "Perihal", lebar: 40 }, { judul: "Tujuan", lebar: 28 }, { judul: "Proyek" }, { judul: "Dibuat oleh", lebar: 20 }],
            ((data ?? []) as R[]).map((r) => [r.nomor as string, r.tanggal as string, r.perihal as string, r.tujuan as string, (rel<R>(r.projects)?.kode as string) ?? "", nama.get(r.dibuat_oleh as string)]),
          ),
        ],
      };
    },
  },

  laporan_harian: {
    peran: ["hse", "pm", "finance", "direktur"],
    async muat(ctx, q) {
      const pid = bacaUuid(q, "proyek");
      if (!pid) throw new GalatApi(400, "Pilih proyek.", "data_tidak_valid");
      const ids = proyekSaya(ctx);
      if (ids && !ids.includes(pid)) throw new GalatApi(403, "Anda tidak memegang proyek ini.", "tanpa_hak");
      const bulan = bacaBulan(q);
      const { data: p } = await ctx.sb.from("projects").select("kode, nama, klien").eq("id", pid).maybeSingle();
      if (!p) throw new GalatApi(404, "Proyek tidak ditemukan.", "tidak_ada");
      const sites = await siteTerlihat(ctx, pid);
      const namaSite = new Map(sites.map((s) => [s.id as string, s.nama as string]));
      let qr = ctx.sb
        .from("daily_reports")
        .select("tanggal, site_id, employee_id, progres_persen, uraian, status, alasan")
        .in("site_id", sites.map((s) => s.id as string).concat(KOSONG))
        .order("tanggal", { ascending: false });
      if (bulan) {
        const [a, b] = rentangBulan(bulan);
        qr = qr.gte("tanggal", a).lt("tanggal", b);
      }
      const [{ data }, nama] = await Promise.all([qr, namaPegawai(ctx)]);
      return {
        judul: `Laporan harian ${p.kode} · ${p.nama}`,
        keterangan: `${p.klien}${bulan ? ` · ${namaBulan(bulan)}` : " · semua tanggal"}`,
        berkas: `Laporan-harian-${p.kode}${bulan ? `-${bulan}` : ""}`,
        lembar: [
          lembar(
            "Laporan harian",
            [
              { judul: "Tanggal", tipe: "tanggal" },
              { judul: "Site", lebar: 24 },
              { judul: "Pelapor", lebar: 20 },
              { judul: "Progres", tipe: "persen" },
              { judul: "Uraian pekerjaan", lebar: 60 },
              { judul: "Status" },
              { judul: "Catatan pemeriksa", lebar: 30 },
            ],
            (data ?? []).map((r) => [r.tanggal as string, namaSite.get(r.site_id as string), nama.get(r.employee_id as string), Number(r.progres_persen), r.uraian as string, label(L_LAPORAN, r.status), r.alasan as string]),
          ),
        ],
      };
    },
  },

  mutu: {
    peran: ["hse", "pm", "finance", "direktur"],
    async muat(ctx, q) {
      const pid = bacaUuid(q, "proyek");
      if (!pid) throw new GalatApi(400, "Pilih proyek.", "data_tidak_valid");
      const ids = proyekSaya(ctx);
      if (ids && !ids.includes(pid)) throw new GalatApi(403, "Anda tidak memegang proyek ini.", "tanpa_hak");
      const { data: p } = await ctx.sb.from("projects").select("kode, nama").eq("id", pid).maybeSingle();
      if (!p) throw new GalatApi(404, "Proyek tidak ditemukan.", "tidak_ada");
      const [{ data: itp }, { data: temuan }, { data: uji }, nama] = await Promise.all([
        ctx.sb.from("itp_items").select("butir, standar, titik, kriteria, status, saksi_jadwal").eq("project_id", pid).order("saksi_jadwal"),
        ctx.sb.from("quality_findings").select("nomor, kategori, judul, lokasi_bay, penanggung_jawab, batas_waktu, status").eq("project_id", pid).order("batas_waktu"),
        ctx.sb.from("test_records").select("kode_verif, judul, alat_ukur, lulus, teknisi_id, saksi_klien, tanggal").eq("project_id", pid).order("tanggal", { ascending: false }),
        namaPegawai(ctx),
      ]);
      return {
        judul: `Mutu dan uji ${p.kode}`,
        keterangan: p.nama as string,
        berkas: `Mutu-${p.kode}`,
        lembar: [
          lembar(
            "ITP",
            [{ judul: "Butir", lebar: 40 }, { judul: "Standar" }, { judul: "Titik" }, { judul: "Kriteria", lebar: 36 }, { judul: "Status" }, { judul: "Jadwal saksi", tipe: "waktu" }],
            (itp ?? []).map((t) => [t.butir as string, t.standar as string, t.titik === "H" ? "Hold" : "Witness", t.kriteria as string, label(L_ITP, t.status), t.saksi_jadwal as string]),
          ),
          lembar(
            "Temuan mutu",
            [{ judul: "Nomor" }, { judul: "Kategori" }, { judul: "Temuan", lebar: 40 }, { judul: "Lokasi" }, { judul: "Penanggung jawab" }, { judul: "Batas", tipe: "tanggal" }, { judul: "Status" }],
            (temuan ?? []).map((t) => [t.nomor as string, t.kategori as string, t.judul as string, t.lokasi_bay as string, t.penanggung_jawab as string, t.batas_waktu as string, t.status === "selesai" ? "Selesai" : "Terbuka"]),
          ),
          lembar(
            "Laporan uji",
            [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "Kode verifikasi" }, { judul: "Laporan", lebar: 40 }, { judul: "Alat ukur" }, { judul: "Teknisi" }, { judul: "Saksi klien" }, { judul: "Hasil" }],
            (uji ?? []).map((t) => [t.tanggal as string, t.kode_verif as string, t.judul as string, t.alat_ukur as string, nama.get(t.teknisi_id as string), t.saksi_klien as string, t.lulus ? "Lulus" : "Tidak lulus"]),
          ),
        ],
      };
    },
  },

  tagihan: {
    peran: ["finance", "direktur"],
    async muat(ctx) {
      const { data } = await ctx.sb
        .from("invoices")
        .select("nomor, keterangan, nominal, jatuh_tempo, status, batal_at, projects(kode, klien), kontrak_klien(klien_nama, nomor_po, langsung)")
        .order("jatuh_tempo", { ascending: false });
      const hi = hariIni();
      return {
        judul: "Daftar tagihan (piutang)",
        berkas: `Tagihan-${hi}`,
        lembar: [
          lembar(
            "Tagihan",
            [
              { judul: "Nomor" },
              { judul: "Klien", lebar: 28 },
              { judul: "Proyek / PO" },
              { judul: "Keterangan", lebar: 36 },
              { judul: "Nominal", tipe: "rupiah", total: true },
              { judul: "Jatuh tempo", tipe: "tanggal" },
              { judul: "Status" },
            ],
            (data ?? []).map((i) => {
              const k = rel<R>(i.kontrak_klien);
              const pr = rel<R>(i.projects);
              const lewat = (i.status === "terkirim" || i.status === "lewat_tempo") && String(i.jatuh_tempo) < hi;
              return [i.nomor as string, (k?.klien_nama ?? pr?.klien) as string, (k?.langsung ? "Tanpa PO" : (k?.nomor_po ?? pr?.kode)) as string, i.keterangan as string, i.batal_at ? 0 : Number(i.nominal), i.jatuh_tempo as string, i.batal_at ? "Dibatalkan" : lewat ? "Lewat tempo" : label(L_INV, i.status)];
            }),
          ),
        ],
      };
    },
  },

  piutang: {
    peran: ["finance", "direktur"],
    async muat(ctx) {
      const { daftar } = await muatPiutang(ctx.admin);
      return {
        judul: "Umur piutang",
        berkas: `Umur-piutang-${hariIni()}`,
        lembar: [
          lembar(
            "Per klien",
            [{ judul: "Klien", lebar: 32 }, ...KELOMPOK_UMUR.map((u): Kolom => ({ judul: u.label, tipe: "rupiah", total: true })), { judul: "Total", tipe: "rupiah", total: true }],
            daftar.map((k) => [k.klien, ...KELOMPOK_UMUR.map((u) => k.per[u.kunci]), k.total]),
          ),
          lembar(
            "Per tagihan",
            [{ judul: "Klien", lebar: 32 }, { judul: "Nomor", lebar: 24 }, { judul: "Sisa tagihan", tipe: "rupiah", total: true }, { judul: "Jatuh tempo", tipe: "tanggal" }, { judul: "Lewat (hari)", tipe: "angka" }],
            daftar.flatMap((k) => k.invoice.map((i) => [k.klien, i.nomor, i.sisa, i.jatuhTempo, Math.max(0, i.hari)])),
          ),
        ],
      };
    },
  },

  surat_karyawan: {
    peran: ["hr", "direktur"],
    async muat(ctx) {
      if (!punyaPeranGlobal(ctx, ["hr", "direktur"])) throw new GalatApi(403, "Surat karyawan hanya untuk HR dan direktur.", "tanpa_hak");
      const { data } = await ctx.sb.from("surat_karyawan").select("nomor, jenis, tanggal, perihal, tempat, mulai, sampai, tingkat, employees(nama)").order("tanggal", { ascending: false });
      return {
        judul: "Surat karyawan",
        berkas: `Surat-karyawan-${hariIni()}`,
        lembar: [
          lembar(
            "Surat",
            [{ judul: "Nomor", lebar: 26 }, { judul: "Tanggal", tipe: "tanggal" }, { judul: "Jenis", lebar: 20 }, { judul: "Karyawan", lebar: 26 }, { judul: "Perihal", lebar: 40 }, { judul: "Tempat", lebar: 24 }, { judul: "Mulai", tipe: "tanggal" }, { judul: "Sampai", tipe: "tanggal" }],
            ((data ?? []) as R[]).map((s) => [s.nomor as string, s.tanggal as string, s.jenis === "peringatan" ? `Peringatan ${s.tingkat}` : label({ tugas: "Surat tugas", keterangan: "Keterangan kerja" }, s.jenis), rel<R>(s.employees)?.nama as string, s.perihal as string, s.tempat as string, s.mulai as string, s.sampai as string]),
          ),
        ],
      };
    },
  },

  hutang: {
    peran: ["finance", "direktur"],
    async muat(ctx) {
      const { data } = await ctx.sb.from("vendor_bills").select("nomor, vendor, proyek_nama, nominal, jatuh_tempo, status").order("jatuh_tempo");
      const hi = hariIni();
      return {
        judul: "Hutang vendor",
        berkas: `Hutang-vendor-${hi}`,
        lembar: [
          lembar(
            "Hutang vendor",
            [{ judul: "Vendor", lebar: 28 }, { judul: "Nomor tagihan" }, { judul: "Proyek", lebar: 30 }, { judul: "Nominal", tipe: "rupiah", total: true }, { judul: "Jatuh tempo", tipe: "tanggal" }, { judul: "Status" }],
            (data ?? []).map((v) => [v.vendor as string, v.nomor as string, v.proyek_nama as string, Number(v.nominal), v.jatuh_tempo as string, v.status !== "lunas" && String(v.jatuh_tempo) < hi ? "Lewat tempo" : label(L_VB, v.status)]),
          ),
        ],
      };
    },
  },

  po: {
    peran: ["finance", "direktur", "pm"],
    async muat(ctx) {
      const ids = proyekSaya(ctx);
      let q = ctx.sb.from("purchase_orders").select("id, nomor, vendor, uraian, nominal, status, dibutuhkan, rincian, created_at, projects(kode, nama), po_terima(baris, qty)").order("created_at", { ascending: false });
      if (ids) q = q.in("project_id", ids.length ? ids : [KOSONG]);
      const { data } = await q;
      return {
        judul: "Purchase order",
        berkas: `Purchase-order-${hariIni()}`,
        lembar: [
          lembar(
            "PO",
            [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "Nomor PO" }, { judul: "Proyek", lebar: 30 }, { judul: "Vendor", lebar: 26 }, { judul: "Uraian", lebar: 40 }, { judul: "Nominal", tipe: "rupiah", total: true }, { judul: "Status" }],
            (data ?? []).map((p) => {
              const pr = rel<R>(p.projects);
              return [String(p.created_at).slice(0, 10), p.nomor as string, pr ? `${pr.kode} · ${pr.nama}` : "", p.vendor as string, p.uraian as string, Number(p.nominal), label(L_PO, p.status)];
            }),
          ),
          lembar(
            "Barang dipesan",
            [{ judul: "Nomor PO" }, { judul: "Vendor", lebar: 26 }, { judul: "Barang", lebar: 40 }, { judul: "Dipesan", tipe: "desimal" }, { judul: "Datang", tipe: "desimal" }, { judul: "Sisa", tipe: "desimal" }, { judul: "Satuan" }, { judul: "Harga satuan", tipe: "rupiah" }, { judul: "Jumlah", tipe: "rupiah", total: true }, { judul: "Dibutuhkan", tipe: "tanggal" }],
            (data ?? []).flatMap((p) => hitungTerima(p.rincian as BarisPesanan[] | null, (p.po_terima ?? []) as { baris: number; qty: number }[]).baris.map((b) => [p.nomor as string, p.vendor as string, b.nama, Number(b.qty), b.datang, b.sisa, b.satuan, Number(b.harga ?? 0), nilaiBaris(b), p.dibutuhkan as string])),
          ),
        ],
      };
    },
  },

  mutasi_bank: {
    peran: ["finance", "direktur"],
    async muat(ctx, q) {
      const bulan = bacaBulan(q);
      let qb = ctx.sb.from("bank_transactions").select("tanggal, keterangan, arah, nominal, referensi_tipe, referensi_no, status").order("tanggal", { ascending: false });
      if (bulan) {
        const [a, b] = rentangBulan(bulan);
        qb = qb.gte("tanggal", a).lt("tanggal", b);
      }
      const { data } = await qb;
      return {
        judul: "Mutasi bank",
        keterangan: bulan ? namaBulan(bulan) : "Semua tanggal",
        berkas: `Mutasi-bank${bulan ? `-${bulan}` : ""}`,
        lembar: [
          lembar(
            "Mutasi",
            [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "Keterangan", lebar: 44 }, { judul: "Masuk", tipe: "rupiah", total: true }, { judul: "Keluar", tipe: "rupiah", total: true }, { judul: "Cocok dengan" }, { judul: "Status" }],
            (data ?? []).map((m) => [
              m.tanggal as string,
              m.keterangan as string,
              m.arah === "masuk" ? Number(m.nominal) : null,
              m.arah === "masuk" ? null : Number(m.nominal),
              m.referensi_no ? `${m.referensi_tipe === "invoice" ? "Tagihan" : m.referensi_tipe === "vendor_bill" ? "Hutang" : String(m.referensi_tipe ?? "")} ${m.referensi_no}` : "",
              label(L_BANK, m.status),
            ]),
          ),
        ],
      };
    },
  },

  penjualan: {
    peran: ["pm", "finance", "direktur"],
    async muat(ctx) {
      const [{ data: prospek }, { data: qt }] = await Promise.all([
        ctx.sb.from("prospects").select("sumber, nama, perusahaan, no_hp, email, layanan, ringkasan, estimasi_nilai, status, created_at, detail").order("created_at", { ascending: false }),
        ctx.sb.from("quotations").select("nomor, klien, judul, subtotal, ppn, total, hpp, margin_persen, status, rincian, tindak_lanjut, alasan_kalah, created_at").order("created_at", { ascending: false }),
      ]);
      return {
        judul: "Penjualan",
        berkas: `Penjualan-${hariIni()}`,
        lembar: [
          lembar(
            "Prospek",
            [
              { judul: "Masuk", tipe: "tanggal" },
              { judul: "Nama", lebar: 22 },
              { judul: "Perusahaan", lebar: 26 },
              { judul: "Nomor HP" },
              { judul: "Email" },
              { judul: "Layanan" },
              { judul: "Kebutuhan", lebar: 44 },
              { judul: "Estimasi nilai", tipe: "rupiah", total: true },
              { judul: "Sumber" },
              { judul: "Status" },
            ],
            (prospek ?? []).map((x) => [
              String(x.created_at).slice(0, 10),
              x.nama as string,
              x.perusahaan as string,
              x.no_hp === "-" ? "" : (x.no_hp as string),
              x.email as string,
              x.layanan as string,
              x.ringkasan as string,
              x.estimasi_nilai == null ? null : Number(x.estimasi_nilai),
              (x.detail as { input?: string } | null)?.input === "manual" ? "Dicatat manual" : label(L_SUMBER, x.sumber),
              label(L_PROSPEK, x.status),
            ]),
          ),
          lembar(
            "Penawaran",
            [
              { judul: "Tanggal", tipe: "tanggal" },
              { judul: "Nomor" },
              { judul: "Klien", lebar: 26 },
              { judul: "Pekerjaan", lebar: 40 },
              { judul: "Nilai (sebelum PPN)", tipe: "rupiah", total: true },
              { judul: "PPN", tipe: "rupiah", total: true },
              { judul: "Total", tipe: "rupiah", total: true },
              { judul: "HPP", tipe: "rupiah", total: true },
              { judul: "Margin", tipe: "persen" },
              { judul: "Status" },
              { judul: "Hubungi lagi", tipe: "tanggal" },
              { judul: "Alasan kalah", lebar: 30 },
            ],
            (qt ?? []).map((x) => [String(x.created_at).slice(0, 10), x.nomor as string, x.klien as string, x.judul as string, Number(x.subtotal), Number(x.ppn), Number(x.total), Number(x.hpp), Number(x.margin_persen), label(L_QT, x.status), x.tindak_lanjut as string, x.alasan_kalah as string]),
          ),
          lembar(
            "Barang penawaran",
            [{ judul: "Nomor" }, { judul: "Klien", lebar: 26 }, { judul: "Item", lebar: 40 }, { judul: "Volume", tipe: "desimal" }, { judul: "Satuan" }, { judul: "Harga satuan", tipe: "rupiah" }, { judul: "Jumlah", tipe: "rupiah", total: true }, { judul: "Modal satuan", tipe: "rupiah" }, { judul: "Status" }],
            (qt ?? []).flatMap((x) => ((x.rincian ?? []) as BarisPenawaran[]).map((b) => [x.nomor as string, x.klien as string, b.nama, Number(b.qty), b.satuan, Number(b.harga), nilaiBaris(b), Number(b.modal ?? 0), label(L_QT, x.status)])),
          ),
        ],
      };
    },
  },

  layanan: {
    peran: ["pm", "direktur"],
    async muat(ctx) {
      const ids = proyekSaya(ctx);
      let qp = ctx.sb.from("projects").select("id, kode, nama").order("kode");
      if (ids) qp = qp.in("id", ids.length ? ids : [KOSONG]);
      const { data: pr } = await qp;
      const pid = (pr ?? []).map((p) => p.id as string).concat(KOSONG);
      const kode = new Map((pr ?? []).map((p) => [p.id as string, p.kode as string]));
      const [{ data: tiket }, { data: plts }] = await Promise.all([
        ctx.sb.from("service_tickets").select("klien, judul, batas_respons, teknisi_nama, status, created_at, project_id").in("project_id", pid).order("created_at", { ascending: false }),
        ctx.sb.from("plts_monthly_reports").select("project_id, bulan, produksi_kwh, target_kwh, tarif_kwh, penghematan_rp, co2_ton").in("project_id", pid).order("bulan", { ascending: false }),
      ]);
      return {
        judul: "Layanan purna jual",
        berkas: `Layanan-${hariIni()}`,
        lembar: [
          lembar(
            "Tiket gangguan",
            [{ judul: "Dibuat", tipe: "waktu" }, { judul: "Proyek" }, { judul: "Klien", lebar: 26 }, { judul: "Gangguan", lebar: 44 }, { judul: "Batas respons", tipe: "waktu" }, { judul: "Teknisi" }, { judul: "Status" }],
            (tiket ?? []).map((t) => [t.created_at as string, kode.get(t.project_id as string), t.klien as string, t.judul as string, t.batas_respons as string, t.teknisi_nama as string, label(L_TIKET, t.status)]),
          ),
          lembar(
            "Produksi PLTS",
            [
              { judul: "Proyek" },
              { judul: "Bulan", tipe: "tanggal" },
              { judul: "Produksi (kWh)", tipe: "angka", total: true },
              { judul: "Target (kWh)", tipe: "angka", total: true },
              { judul: "Capaian", tipe: "persen" },
              { judul: "Tarif / kWh", tipe: "rupiah" },
              { judul: "Penghematan", tipe: "rupiah", total: true },
              { judul: "CO₂ dihindari (ton)", tipe: "desimal", total: true },
            ],
            (plts ?? []).map((r) => [
              kode.get(r.project_id as string),
              r.bulan as string,
              Number(r.produksi_kwh),
              Number(r.target_kwh),
              Number(r.target_kwh) ? Math.round((Number(r.produksi_kwh) / Number(r.target_kwh)) * 1000) / 10 : 0,
              Number(r.tarif_kwh),
              Number(r.penghematan_rp),
              Number(r.co2_ton),
            ]),
          ),
        ],
      };
    },
  },

  gudang: {
    peran: ["pm", "finance", "hse", "direktur"],
    async muat(ctx) {
      const [{ data: alat }, { data: sewa }, { data: sj }, nama, stok, mutasi] = await Promise.all([
        ctx.sb.from("equipment_assets").select("kode_aset, nama, kalibrasi_sampai, dipegang_oleh, lokasi, status").eq("arsip", 0).order("kode_aset"),
        ctx.sb.from("equipment_rentals").select("penyewa, mulai, selesai, tarif_harian, status, equipment_assets(kode_aset, nama)").order("mulai", { ascending: false }),
        ctx.sb.from("delivery_notes").select("nomor, tujuan, isi, status, created_at").order("created_at", { ascending: false }),
        namaPegawai(ctx),
        muatStok(ctx.admin),
        muatMutasiStok(ctx.admin, null, 5000),
      ]);
      const hari = (a: unknown, b: unknown) => Math.max(1, Math.round((Date.parse(String(b)) - Date.parse(String(a))) / 86_400_000) + 1);
      return {
        judul: "Gudang dan alat ukur",
        berkas: `Gudang-${hariIni()}`,
        lembar: [
          lembar(
            "Stok barang",
            [{ judul: "Barang", lebar: 36 }, { judul: "Sisa", tipe: "desimal" }, { judul: "Satuan" }, { judul: "Minimum", tipe: "desimal" }, { judul: "Lokasi", lebar: 22 }, { judul: "Nilai", tipe: "rupiah", total: true }, { judul: "Status" }],
            stok.map((s) => [s.nama, s.sisa, s.satuan, s.minimum, s.lokasi, s.nilai, s.sisa <= 0 ? "Habis" : s.menipis ? "Menipis" : "Cukup"]),
          ),
          lembar(
            "Keluar masuk stok",
            [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "Barang", lebar: 36 }, { judul: "Jumlah", tipe: "desimal" }, { judul: "Satuan" }, { judul: "Jenis" }, { judul: "Proyek" }, { judul: "Surat jalan" }, { judul: "Keterangan", lebar: 34 }, { judul: "Dicatat oleh", lebar: 22 }],
            mutasi.map((m) => [m.tanggal, m.nama, m.jumlah, m.satuan, label({ masuk: "Masuk", terima_po: "Datang dari PO", keluar: "Dipakai", kembali: "Kembali", opname: "Hitung ulang" }, m.jenis), m.kode, m.surat_jalan, m.keterangan, m.oleh]),
          ),
          lembar(
            "Alat ukur",
            [{ judul: "Kode aset" }, { judul: "Nama alat", lebar: 34 }, { judul: "Status" }, { judul: "Dipegang / lokasi", lebar: 26 }, { judul: "Kalibrasi sampai", tipe: "tanggal" }, { judul: "Status kalibrasi" }],
            (alat ?? []).map((a) => [
              a.kode_aset as string,
              a.nama as string,
              label(L_ALAT, a.status),
              a.dipegang_oleh ? nama.get(a.dipegang_oleh as string) : ((a.lokasi as string) ?? "Gudang"),
              a.kalibrasi_sampai as string,
              statusBerlaku(a.kalibrasi_sampai),
            ]),
          ),
          lembar(
            "Sewa alat",
            [{ judul: "Alat", lebar: 30 }, { judul: "Penyewa", lebar: 26 }, { judul: "Mulai", tipe: "tanggal" }, { judul: "Selesai", tipe: "tanggal" }, { judul: "Tarif / hari", tipe: "rupiah" }, { judul: "Nilai sewa", tipe: "rupiah", total: true }, { judul: "Status" }],
            (sewa ?? []).map((s) => {
              const a = rel<R>(s.equipment_assets);
              return [a ? `${a.kode_aset} · ${a.nama}` : "", s.penyewa as string, s.mulai as string, s.selesai as string, Number(s.tarif_harian), Number(s.tarif_harian) * hari(s.mulai, s.selesai), label({ draf: "Draf", aktif: "Berjalan", kembali: "Sudah kembali" }, s.status)];
            }),
          ),
          lembar(
            "Surat jalan",
            [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "Nomor" }, { judul: "Tujuan", lebar: 30 }, { judul: "Isi", lebar: 50 }, { judul: "Status" }],
            (sj ?? []).map((s) => [String(s.created_at).slice(0, 10), s.nomor as string, s.tujuan as string, s.isi as string, label(L_SJ, s.status)]),
          ),
        ],
      };
    },
  },

  k3: {
    peran: ["hse", "pm", "direktur"],
    async muat(ctx, q) {
      const bulan = bacaBulan(q);
      const sites = await siteTerlihat(ctx);
      const sid = sites.map((s) => s.id as string).concat(KOSONG);
      const namaSite = new Map(sites.map((s) => [s.id as string, s.nama as string]));
      const [a, b] = bulan ? rentangBulan(bulan) : ["0000-01-01", "9999-12-31"];
      const [{ data: ins }, { data: sos }, { data: izin }, { data: tbm }, { data: ftw }, { data: insp }, nama] = await Promise.all([
        ctx.sb.from("incidents").select("site_id, jenis, cedera, kronologi, tindakan_diambil, pelapor_id, status, created_at").in("site_id", sid).gte("created_at", a).lt("created_at", b).order("created_at", { ascending: false }),
        ctx.sb.from("sos_events").select("employee_id, site_id, jenis, waktu, status").in("site_id", sid).gte("waktu", a).lt("waktu", b).order("waktu", { ascending: false }),
        ctx.sb.from("work_permits").select("site_id, nomor, jenis, pemasang_id, mulai, selesai, status").in("site_id", sid).gte("mulai", a).lt("mulai", b).order("mulai", { ascending: false }),
        ctx.sb.from("toolbox_meetings").select("site_id, tanggal, topik, pemimpin_id, peserta, nomor_izin, loto_terpasang, pembumian_terpasang").in("site_id", sid).gte("tanggal", a).lt("tanggal", b).order("tanggal", { ascending: false }),
        ctx.sb.from("fit_to_work_checks").select("employee_id, site_id, tanggal, tidur_cukup, tidak_sakit, tidak_obat_kantuk, siap_ketinggian, perlu_perhatian_hse").in("site_id", sid).gte("tanggal", a).lt("tanggal", b).order("tanggal", { ascending: false }),
        ctx.sb.from("inspections").select("site_id, jenis, catatan, petugas_id, created_at").in("site_id", sid).gte("created_at", a).lt("created_at", b).order("created_at", { ascending: false }),
        namaPegawai(ctx),
      ]);
      const ya = (v: unknown) => (v ? "Ya" : "Tidak");
      return {
        judul: "Laporan K3",
        keterangan: bulan ? namaBulan(bulan) : "Semua tanggal",
        berkas: `K3${bulan ? `-${bulan}` : `-${hariIni()}`}`,
        lembar: [
          lembar(
            "Insiden",
            [{ judul: "Waktu", tipe: "waktu" }, { judul: "Site" }, { judul: "Jenis" }, { judul: "Cedera" }, { judul: "Kronologi", lebar: 50 }, { judul: "Tindakan", lebar: 40 }, { judul: "Pelapor" }, { judul: "Status" }],
            (ins ?? []).map((i) => [i.created_at as string, namaSite.get(i.site_id as string), namaInsiden(i.jenis), ya(i.cedera), i.kronologi as string, i.tindakan_diambil as string, nama.get(i.pelapor_id as string), label(L_INSIDEN, i.status)]),
          ),
          lembar(
            "SOS",
            [{ judul: "Waktu", tipe: "waktu" }, { judul: "Karyawan" }, { judul: "Site" }, { judul: "Jenis" }, { judul: "Status" }],
            (sos ?? []).map((s) => [s.waktu as string, nama.get(s.employee_id as string), namaSite.get(s.site_id as string), s.jenis as string, label({ terkirim: "Terkirim (belum ditangani)", ditangani: "Ditangani", selesai: "Selesai", dibatalkan: "Dibatalkan" }, s.status)]),
          ),
          lembar(
            "Izin kerja",
            [{ judul: "Nomor" }, { judul: "Jenis" }, { judul: "Site" }, { judul: "Pemasang LOTO" }, { judul: "Mulai", tipe: "waktu" }, { judul: "Selesai", tipe: "waktu" }, { judul: "Status" }],
            (izin ?? []).map((w) => [w.nomor as string, w.jenis as string, namaSite.get(w.site_id as string), nama.get(w.pemasang_id as string), w.mulai as string, w.selesai as string, w.status === "aktif" ? "Aktif" : "Dicabut"]),
          ),
          lembar(
            "Toolbox meeting",
            [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "Site" }, { judul: "Topik", lebar: 40 }, { judul: "Pemimpin" }, { judul: "Peserta", tipe: "angka", total: true }, { judul: "Nomor izin" }, { judul: "LOTO terpasang" }, { judul: "Pembumian terpasang" }],
            (tbm ?? []).map((t) => [
              t.tanggal as string,
              namaSite.get(t.site_id as string),
              t.topik as string,
              nama.get(t.pemimpin_id as string),
              jumlahPeserta(t.peserta),
              t.nomor_izin as string,
              ya(t.loto_terpasang),
              ya(t.pembumian_terpasang),
            ]),
          ),
          lembar(
            "Fit to work",
            [{ judul: "Tanggal", tipe: "tanggal" }, { judul: "Karyawan" }, { judul: "Site" }, { judul: "Tidur cukup" }, { judul: "Tidak sakit" }, { judul: "Tanpa obat kantuk" }, { judul: "Siap di ketinggian" }, { judul: "Perlu perhatian HSE" }],
            (ftw ?? []).map((f) => [f.tanggal as string, nama.get(f.employee_id as string), namaSite.get(f.site_id as string), ya(f.tidur_cukup), ya(f.tidak_sakit), ya(f.tidak_obat_kantuk), ya(f.siap_ketinggian), ya(f.perlu_perhatian_hse)]),
          ),
          lembar(
            "Inspeksi",
            [{ judul: "Waktu", tipe: "waktu" }, { judul: "Site" }, { judul: "Jenis" }, { judul: "Catatan", lebar: 50 }, { judul: "Petugas" }],
            (insp ?? []).map((i) => [i.created_at as string, namaSite.get(i.site_id as string), i.jenis as string, i.catatan as string, nama.get(i.petugas_id as string)]),
          ),
        ],
      };
    },
  },

  dana: {
    peran: ["pm", "finance", "direktur"],
    async muat(ctx) {
      const [{ data }, sites, nama] = await Promise.all([
        ctx.sb.from("dana_operasional").select("site_id, diajukan_oleh, tanggal, keperluan, nominal, status, catatan_penyetuju, dicairkan_at, realisasi").order("tanggal", { ascending: false }),
        ctx.sb.from("sites").select("id, nama"),
        namaPegawai(ctx),
      ]);
      const namaSite = new Map((sites.data ?? []).map((s) => [s.id as string, s.nama as string]));
      return {
        judul: "Dana operasional site",
        berkas: `Dana-operasional-${hariIni()}`,
        lembar: [
          lembar(
            "Dana operasional",
            [
              { judul: "Tanggal", tipe: "tanggal" },
              { judul: "Site", lebar: 24 },
              { judul: "Pengaju" },
              { judul: "Keperluan", lebar: 40 },
              { judul: "Diajukan", tipe: "rupiah", total: true },
              { judul: "Realisasi", tipe: "rupiah", total: true },
              { judul: "Sisa / kurang", tipe: "rupiah", total: true },
              { judul: "Status" },
              { judul: "Dicairkan", tipe: "waktu" },
              { judul: "Catatan", lebar: 30 },
            ],
            (data ?? []).map((d) => [
              d.tanggal as string,
              namaSite.get(d.site_id as string),
              nama.get(d.diajukan_oleh as string),
              d.keperluan as string,
              Number(d.nominal),
              d.realisasi == null ? null : Number(d.realisasi),
              d.realisasi == null ? null : Number(d.nominal) - Number(d.realisasi),
              label(L_DANA, d.status),
              d.dicairkan_at as string,
              d.catatan_penyetuju as string,
            ]),
          ),
        ],
      };
    },
  },

  rekrutmen: {
    peran: ["hr", "direktur"],
    global: true,
    async muat(ctx) {
      const [{ data: low }, { data: lam }] = await Promise.all([
        ctx.sb.from("job_openings").select("id, judul, lokasi, jenis_kontrak, kuota, syarat_ak3, aktif, created_at").order("created_at", { ascending: false }),
        ctx.sb.from("daily_worker_applications").select("opening_id, nama, no_hp, domisili, pengalaman, punya_ak3, status, created_at").order("created_at", { ascending: false }),
      ]);
      const judul = new Map((low ?? []).map((l) => [l.id as string, l.judul as string]));
      return {
        judul: "Rekrutmen",
        berkas: `Rekrutmen-${hariIni()}`,
        lembar: [
          lembar(
            "Lamaran",
            [{ judul: "Masuk", tipe: "tanggal" }, { judul: "Nama", lebar: 24 }, { judul: "Nomor HP" }, { judul: "Domisili" }, { judul: "Lowongan", lebar: 30 }, { judul: "Pengalaman", lebar: 44 }, { judul: "Punya AK3" }, { judul: "Status" }],
            (lam ?? []).map((l) => [String(l.created_at).slice(0, 10), l.nama as string, l.no_hp as string, l.domisili as string, judul.get(l.opening_id as string), l.pengalaman as string, l.punya_ak3 ? "Ya" : "Tidak", label(L_PELAMAR, l.status)]),
          ),
          lembar(
            "Lowongan",
            [{ judul: "Dibuka", tipe: "tanggal" }, { judul: "Posisi", lebar: 30 }, { judul: "Lokasi" }, { judul: "Kontrak" }, { judul: "Kuota", tipe: "angka" }, { judul: "Wajib AK3" }, { judul: "Pelamar", tipe: "angka" }, { judul: "Status" }],
            (low ?? []).map((l) => [
              String(l.created_at).slice(0, 10),
              l.judul as string,
              l.lokasi as string,
              l.jenis_kontrak as string,
              Number(l.kuota ?? 0),
              l.syarat_ak3 ? "Ya" : "Tidak",
              (lam ?? []).filter((x) => x.opening_id === l.id).length,
              l.aktif ? "Dibuka" : "Ditutup",
            ]),
          ),
        ],
      };
    },
  },

  dokumen: {
    peran: ["hse", "pm", "finance", "hr", "direktur"],
    async muat(ctx) {
      const [{ data: dok }, { data: sert }, nama] = await Promise.all([
        ctx.sb.from("company_documents").select("kategori, nama, nomor, berlaku_sampai, file_url").order("berlaku_sampai"),
        ctx.sb.from("certificates").select("employee_id, jenis, nomor, berlaku_sampai").order("berlaku_sampai"),
        namaPegawai(ctx),
      ]);
      return {
        judul: "Daftar dokumen dan sertifikat",
        berkas: `Dokumen-${hariIni()}`,
        lembar: [
          lembar(
            "Dokumen perusahaan",
            [{ judul: "Dokumen", lebar: 36 }, { judul: "Kategori" }, { judul: "Nomor", lebar: 24 }, { judul: "Berlaku sampai", tipe: "tanggal" }, { judul: "Status" }, { judul: "Berkas" }],
            (dok ?? []).map((d) => [d.nama as string, d.kategori as string, d.nomor as string, d.berlaku_sampai as string, statusBerlaku(d.berlaku_sampai), d.file_url ? "Ada" : "Belum ada"]),
          ),
          lembar(
            "Sertifikat karyawan",
            [{ judul: "Karyawan", lebar: 24 }, { judul: "Sertifikat" }, { judul: "Nomor", lebar: 24 }, { judul: "Berlaku sampai", tipe: "tanggal" }, { judul: "Status" }],
            (sert ?? []).map((c) => [nama.get(c.employee_id as string), c.jenis as string, c.nomor as string, c.berlaku_sampai as string, statusBerlaku(c.berlaku_sampai)]),
          ),
        ],
      };
    },
  },
};
