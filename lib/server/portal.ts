import { muatPiutang } from "@/lib/server/piutang";
import { nilaiKontrakKini } from "@/lib/server/kontrak-nilai";
import { bacaKonteks, GalatApi, type Konteks } from "@/lib/server/konteks";
import { investorMasuk } from "@/lib/server/aksi-investor";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import { laporanTerakhir, rataProgres } from "@/lib/server/proyek";
import { statusTagihan } from "@/lib/format";
import { susunJadwalKlien, type JadwalKlien } from "@/lib/server/jadwal-klien";

/**
 * Data Portal Klien, dibaca di server dari sesi cookie.
 *
 * Klien hanya melihat proyek tempat ia ditautkan (peran `klien` per proyek).
 * Staf internal yang membuka portal melihat proyek yang ia pegang; peran global
 * (direktur, finance, HR) melihat semua proyek. Semua query memakai service role
 * tetapi SELALU difilter ke daftar proyek yang sudah diotorisasi di sini.
 */

export interface ProyekRingkas {
  id: string;
  kode: string;
  nama: string;
  klien: string;
}

export interface KabarLapangan {
  id: string;
  tanggal: string;
  site: string;
  pelapor: string;
  uraian: string;
  progres: number;
  foto: string | null;
}

export interface DataPortal {
  nama: string;
  internal: boolean;
  proyekDaftar: ProyekRingkas[];
  proyek: (ProyekRingkas & { nilaiKontrak: number; mulai: string | null; selesai: string | null; status: string }) | null;
  progres: number | null;
  progresDiperbarui: string | null;
  sites: { id: string; nama: string; progres: number | null }[];
  jadwal: JadwalKlien | null;
  kabar: KabarLapangan[];
  dokumenUji: { kode: string; judul: string; tanggal: string; lulus: boolean }[];
  bast: {
    id: string;
    nomor: string;
    judul: string;
    terminPersen: number;
    nilaiTermin: number;
    status: "menunggu_ttd" | "ditandatangani";
    penandatangan: string | null;
    ditandatanganiAt: string | null;
    diajukanAt: string;
    revisi: string | null;
    /** Nilai yang sudah diberikan klien, 1 sampai 5. */
    nilai: number | null;
  }[];
  ubah: { id: string; nomor: string; judul: string; tanggal: string; nilai: number; hari: number; status: "diajukan" | "disetujui" | "ditolak"; nilaiBaru: number; penandatangan: string | null; ditandatanganiAt: string | null; catatan: string | null }[];
  notif: { id: string; judul: string; isi: string; tautan: string | null; dibaca: boolean; waktu: string }[];
  invoice: { id: string; nomor: string; keterangan: string; nominal: number; /** Yang belum dibayar. */ sisa: number; jatuhTempo: string; status: string; pdf: boolean; bukti: string | null }[];
  tiket: { id: string; judul: string; status: string; batasRespons: string; teknisi: string | null; dibuat: string; foto: string[] }[];
  produksi: { bulan: string; produksi: number; target: number; hemat: number; co2: number }[];
  dokProyek: { id: string; judul: string; jenis: string; tanggal: string }[];
  aset: { id: string; nama: string; keterangan: string; garansiSampai: string | null; uji: { kode: string; judul: string; tanggal: string; lulus: boolean }[] }[];
  mingguan: string[];
  bolehTandaTangan: boolean;
}

const PERAN_GLOBAL_LIHAT_SEMUA = new Set(["direktur", "finance", "hr"]);

async function proyekDiizinkan(ctx: Konteks): Promise<ProyekRingkas[]> {
  const semua = ctx.pegawai.jenis === "internal" && ctx.peran.some((p) => p.project_id === null && PERAN_GLOBAL_LIHAT_SEMUA.has(p.role));
  let q = ctx.admin.from("projects").select("id, kode, nama, klien").order("kode");
  if (!semua) {
    const ids = [...new Set(ctx.peran.filter((p) => p.project_id).map((p) => p.project_id as string))];
    if (!ids.length) return [];
    q = q.in("id", ids);
  }
  const { data } = await q;
  return (data ?? []) as ProyekRingkas[];
}

export async function muatPortal(proyekDiminta?: string): Promise<DataPortal> {
  let ctx: Konteks;
  try {
    ctx = await bacaKonteks(new Request("http://portal.lokal/"));
  } catch (e) {
    if (e instanceof GalatApi) throw e;
    throw new GalatApi(401, "Sesi berakhir. Silakan masuk lagi.", "sesi_berakhir");
  }
  if (await investorMasuk(ctx)) throw new GalatApi(403, "Akun ini memakai Portal Investor.", "investor");
  const [daftar, { data: notif }] = await Promise.all([
    proyekDiizinkan(ctx),
    ctx.pegawai.jenis === "klien"
      ? ctx.admin.from("notifications").select("id, judul, isi, tautan, dibaca, created_at").eq("employee_id", ctx.pegawai.id).order("created_at", { ascending: false }).limit(12)
      : Promise.resolve({ data: [] as Record<string, unknown>[] }),
  ]);
  const dasar: DataPortal = {
    nama: ctx.pegawai.nama,
    internal: ctx.pegawai.jenis === "internal",
    proyekDaftar: daftar,
    proyek: null,
    progres: null,
    progresDiperbarui: null,
    sites: [],
    jadwal: null,
    kabar: [],
    dokumenUji: [],
    bast: [],
    ubah: [],
    invoice: [],
    tiket: [],
    produksi: [],
    dokProyek: [],
    aset: [],
    mingguan: [],
    notif: ((notif ?? []) as Record<string, unknown>[]).map((n) => ({
      id: n.id as string,
      judul: n.judul as string,
      isi: n.isi as string,
      tautan: (n.tautan as string) ?? null,
      dibaca: Boolean(n.dibaca),
      waktu: n.created_at as string,
    })),
    bolehTandaTangan: false,
  };
  const pilih = daftar.find((p) => p.id === proyekDiminta) ?? daftar[0];
  if (!pilih) return dasar;

  const db = ctx.admin;
  const pid = pilih.id;
  const [pr, st, uji, bast, inv, tik, plts] = await Promise.all([
    db.from("projects").select("id, kode, nama, klien, nilai_kontrak, mulai, selesai, status").eq("id", pid).single(),
    db.from("sites").select("id, nama").eq("project_id", pid).order("nama"),
    db
      .from("test_records")
      .select("kode_verif, judul, tanggal, lulus")
      .eq("project_id", pid)
      .not("ditinjau_at", "is", null) // hanya yang sudah diperiksa PM
      .order("tanggal", { ascending: false }),
    db
      .from("bast_handovers")
      .select("id, nomor, judul, termin_persen, nilai_termin, status, penandatangan, ditandatangani_at, diajukan_at, revisi_catatan, revisi_at")
      .eq("project_id", pid)
      .order("diajukan_at", { ascending: false }),
    db
      .from("invoices")
      .select("id, nomor, keterangan, nominal, jatuh_tempo, status, kontrak_id")
      .eq("project_id", pid)
      .neq("status", "draf")
      .order("jatuh_tempo", { ascending: false }),
    terbukaDanTerbaru(
      () => db.from("service_tickets").select("id, judul, status, batas_respons, teknisi_nama, created_at, foto").eq("project_id", pid).order("created_at", { ascending: false }),
      (q) => q.neq("status", "selesai"),
      20,
    ),
    db
      .from("plts_monthly_reports")
      .select("bulan, produksi_kwh, target_kwh, penghematan_rp, co2_ton")
      .eq("project_id", pid)
      .order("bulan", { ascending: false })
      .limit(12),
  ]);

  const sites = (st.data ?? []) as { id: string; nama: string }[];
  const siteIds = sites.map((s) => s.id);
  const namaSite = new Map(sites.map((s) => [s.id, s.nama]));

  let laporan: {
    id: string;
    site_id: string;
    tanggal: string;
    progres_persen: number;
    uraian: string;
    foto_progres: string[] | null;
    foto_sesudah: string[] | null;
    created_at: string;
    employees: { nama: string } | null;
  }[] = [];
  if (siteIds.length) {
    const { data } = await db
      .from("daily_reports")
      .select("id, site_id, tanggal, progres_persen, uraian, foto_progres, foto_sesudah, created_at, employees!daily_reports_employee_id_fkey(nama)")
      .in("site_id", siteIds)
      .eq("status", "diterima")
      .order("tanggal", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(60); // batas-ok: hanya kabar terbaru, progres dari laporanTerakhir
    laporan = (data ?? []) as unknown as typeof laporan;
  }

  const [dokP, asetP, mingP, buktiP, tugasP, ubahP, nilaiP, piutang] = await Promise.all([
    db.from("project_documents").select("id, judul, jenis, created_at").eq("project_id", pid).eq("tampil_klien", true).order("created_at", { ascending: false }),
    db.from("client_assets").select("id, nama, merek, tipe, nomor_seri, lokasi, garansi_sampai").eq("project_id", pid).order("nama"),
    db.from("weekly_reports").select("minggu").eq("project_id", pid).order("minggu", { ascending: false }).limit(12),
    db.from("arsip_dokumen").select("invoice_id, created_at").eq("project_id", pid).eq("jenis", "bukti_transfer").order("created_at", { ascending: true }),
    db.from("project_tasks").select("id, nama, mulai, selesai, bobot, progres, urutan").eq("project_id", pid),
    db.from("kontrak_klien").select("id, nilai_ubah, kontrak_item(qty, harga_satuan), kontrak_ubah(id, nomor, judul, tanggal, nilai, hari_tambah, status, penandatangan, ditandatangani_at, catatan_klien, created_at)").eq("project_id", pid),
    db.from("klien_nilai").select("bast_id, skor").eq("project_id", pid),
    muatPiutang(db, pid),
  ]);
  const nilaiBast = new Map((nilaiP.data ?? []).map((x) => [x.bast_id as string, Number(x.skor)]));
  const ubah = ((ubahP.data ?? []) as Record<string, unknown>[])
    .flatMap((k) => {
      const kini = nilaiKontrakKini(k.kontrak_item as { qty: number; harga_satuan: number }[], k.nilai_ubah);
      return ((k.kontrak_ubah ?? []) as Record<string, unknown>[]).filter((u) => u.status !== "draf").map((u) => ({ ...u, kini }) as Record<string, unknown>);
    })
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .map((u) => ({
      id: u.id as string,
      nomor: u.nomor as string,
      judul: u.judul as string,
      tanggal: u.tanggal as string,
      nilai: Number(u.nilai),
      hari: Number(u.hari_tambah),
      status: u.status as "diajukan" | "disetujui" | "ditolak",
      nilaiBaru: Number(u.kini) + (u.status === "diajukan" ? Number(u.nilai) : 0),
      penandatangan: (u.penandatangan as string) ?? null,
      ditandatanganiAt: (u.ditandatangani_at as string) ?? null,
      catatan: (u.catatan_klien as string) ?? null,
    }));
  const asetIds = (asetP.data ?? []).map((a) => a.id as string);
  const { data: tautUji } = asetIds.length ? await db.from("asset_tests").select("asset_id, test_records(kode_verif, judul, tanggal, lulus, ditinjau_at)").in("asset_id", asetIds) : { data: [] };

  // Progres per site = laporan diterima terbaru; progres proyek = rata-rata site yang sudah melapor.
  const terbaru = await laporanTerakhir(db, siteIds);
  const sitesProgres = sites.map((s) => ({ id: s.id, nama: s.nama, progres: terbaru.get(s.id)?.progres ?? null }));
  const progres = rataProgres([...terbaru.values()].map((l) => l.progres));
  const progresDiperbarui = laporan[0]?.created_at ?? null;

  const kabarMentah = laporan.slice(0, 6);
  const pathFoto = kabarMentah.map((l) => l.foto_sesudah?.[0] ?? l.foto_progres?.[0] ?? null);
  const tiketTampil = ((tik.data ?? []) as { foto: string[] | null }[]).slice(0, 5);
  const minta = [...pathFoto.filter((p): p is string => Boolean(p)), ...tiketTampil.flatMap((t) => t.foto ?? [])];
  const urlFoto = new Map<string, string>();
  if (minta.length) {
    const { data } = await db.storage.from("fieldops-media").createSignedUrls(minta, 3600);
    // Alamat relatif: konteks portal dibuat dari permintaan buatan, jadi nama server di alamat aslinya tidak berlaku.
    for (const d of data ?? []) {
      if (!d.path || !d.signedUrl) continue;
      const u = new URL(d.signedUrl);
      urlFoto.set(d.path, u.pathname + u.search);
    }
  }

  const bukti = new Map(((buktiP.data ?? []) as { invoice_id: string | null; created_at: string }[]).map((b) => [b.invoice_id, b.created_at]));

  const p = pr.data as {
    id: string;
    kode: string;
    nama: string;
    klien: string;
    nilai_kontrak: number | null;
    mulai: string | null;
    selesai: string | null;
    status: string;
  };

  return {
    ...dasar,
    proyek: {
      id: p.id,
      kode: p.kode,
      nama: p.nama,
      klien: p.klien,
      nilaiKontrak: Number(p.nilai_kontrak ?? 0),
      mulai: p.mulai,
      selesai: p.selesai,
      status: p.status,
    },
    progres,
    progresDiperbarui,
    sites: sitesProgres,
    jadwal: susunJadwalKlien(
      ((tugasP.data ?? []) as Record<string, unknown>[]).map((t) => ({ id: t.id as string, nama: t.nama as string, mulai: t.mulai as string, selesai: t.selesai as string, bobot: Number(t.bobot), progres: Number(t.progres), urutan: Number(t.urutan) })),
      new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10),
    ),
    kabar: kabarMentah.map((l, i) => ({
      id: l.id,
      tanggal: l.tanggal,
      site: namaSite.get(l.site_id) ?? "",
      pelapor: l.employees?.nama ?? "",
      uraian: l.uraian,
      progres: l.progres_persen,
      foto: pathFoto[i] ? (urlFoto.get(pathFoto[i] as string) ?? null) : null,
    })),
    dokumenUji: ((uji.data ?? []) as { kode_verif: string; judul: string; tanggal: string; lulus: boolean }[]).map((u) => ({
      kode: u.kode_verif,
      judul: u.judul,
      tanggal: u.tanggal,
      lulus: u.lulus,
    })),
    dokProyek: ((dokP.data ?? []) as Record<string, unknown>[]).map((x) => ({ id: x.id as string, judul: x.judul as string, jenis: x.jenis as string, tanggal: String(x.created_at).slice(0, 10) })),
    aset: ((asetP.data ?? []) as Record<string, unknown>[]).map((a) => ({
      id: a.id as string,
      nama: a.nama as string,
      keterangan: [a.merek, a.tipe, a.nomor_seri ? `SN ${a.nomor_seri}` : null, a.lokasi].filter(Boolean).join(" · "),
      garansiSampai: (a.garansi_sampai as string) ?? null,
      uji: ((tautUji ?? []) as Record<string, unknown>[])
        .filter((t) => t.asset_id === a.id)
        .map((t) => (Array.isArray(t.test_records) ? t.test_records[0] : t.test_records) as Record<string, unknown> | null)
        .filter((u): u is Record<string, unknown> => Boolean(u?.ditinjau_at))
        .map((u) => ({ kode: u.kode_verif as string, judul: u.judul as string, tanggal: u.tanggal as string, lulus: Boolean(u.lulus) })),
    })),
    mingguan: (mingP.data ?? []).map((m) => m.minggu as string),
    bast: (
      (bast.data ?? []) as {
        id: string;
        nomor: string;
        judul: string;
        termin_persen: number;
        nilai_termin: number;
        status: "menunggu_ttd" | "ditandatangani";
        penandatangan: string | null;
        ditandatangani_at: string | null;
        diajukan_at: string;
        revisi_catatan: string | null;
        revisi_at: string | null;
      }[]
    ).map((b) => ({
      id: b.id,
      nomor: b.nomor,
      judul: b.judul,
      terminPersen: b.termin_persen,
      nilaiTermin: Number(b.nilai_termin),
      status: b.status,
      penandatangan: b.penandatangan,
      ditandatanganiAt: b.ditandatangani_at,
      diajukanAt: b.diajukan_at,
      revisi: b.revisi_at ? (b.revisi_catatan ?? "") : null,
      nilai: nilaiBast.get(b.id) ?? null,
    })),
    ubah,
    invoice: ((inv.data ?? []) as { id: string; nomor: string; keterangan: string; nominal: number; jatuh_tempo: string; status: string; kontrak_id: string | null }[]).map(
      (i) => ({ id: i.id, nomor: i.nomor, keterangan: i.keterangan, nominal: Number(i.nominal), sisa: i.status === "lunas" ? 0 : (piutang.sisa.get(i.id) ?? Number(i.nominal)), jatuhTempo: i.jatuh_tempo, status: statusTagihan(i.status, i.jatuh_tempo), pdf: !!i.kontrak_id, bukti: bukti.get(i.id) ?? null }),
    ),
    tiket: (
      (tik.data ?? []) as { id: string; judul: string; status: string; batas_respons: string; teknisi_nama: string | null; created_at: string; foto: string[] | null }[]
    ).map((t) => ({ id: t.id, judul: t.judul, status: t.status, batasRespons: t.batas_respons, teknisi: t.teknisi_nama, dibuat: t.created_at, foto: (t.foto ?? []).map((x) => urlFoto.get(x)).filter((x): x is string => Boolean(x)) })),
    produksi: (
      (plts.data ?? []) as { bulan: string; produksi_kwh: number; target_kwh: number; penghematan_rp: number; co2_ton: number }[]
    )
      .map((r) => ({
        bulan: r.bulan,
        produksi: Number(r.produksi_kwh),
        target: Number(r.target_kwh),
        hemat: Number(r.penghematan_rp),
        co2: Number(r.co2_ton),
      }))
      .reverse(),
    bolehTandaTangan: ctx.peran.some((r) => r.role === "klien" && r.project_id === pid) || ctx.peran.some((r) => r.role === "direktur" && r.project_id === null),
  };
}
