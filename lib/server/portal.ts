import { bacaKonteks, GalatApi, type Konteks } from "@/lib/server/konteks";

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
  }[];
  invoice: { id: string; nomor: string; keterangan: string; nominal: number; jatuhTempo: string; status: string; pdf: boolean }[];
  tiket: { id: string; judul: string; status: string; batasRespons: string; teknisi: string | null; dibuat: string }[];
  produksi: { bulan: string; produksi: number; target: number; hemat: number; co2: number }[];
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
  const daftar = await proyekDiizinkan(ctx);
  const dasar: DataPortal = {
    nama: ctx.pegawai.nama,
    internal: ctx.pegawai.jenis === "internal",
    proyekDaftar: daftar,
    proyek: null,
    progres: null,
    progresDiperbarui: null,
    sites: [],
    kabar: [],
    dokumenUji: [],
    bast: [],
    invoice: [],
    tiket: [],
    produksi: [],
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
      .order("tanggal", { ascending: false })
      .limit(30),
    db
      .from("bast_handovers")
      .select("id, nomor, judul, termin_persen, nilai_termin, status, penandatangan, ditandatangani_at, diajukan_at")
      .eq("project_id", pid)
      .order("diajukan_at", { ascending: false }),
    db
      .from("invoices")
      .select("id, nomor, keterangan, nominal, jatuh_tempo, status, kontrak_id")
      .eq("project_id", pid)
      .neq("status", "draf")
      .order("jatuh_tempo", { ascending: false }),
    db
      .from("service_tickets")
      .select("id, judul, status, batas_respons, teknisi_nama, created_at")
      .eq("project_id", pid)
      .order("created_at", { ascending: false })
      .limit(20),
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
      .limit(60);
    laporan = (data ?? []) as unknown as typeof laporan;
  }

  // Progres per site = laporan diterima terbaru; progres proyek = rata-rata site yang sudah melapor.
  const terbaru = new Map<string, (typeof laporan)[number]>();
  for (const l of laporan) if (!terbaru.has(l.site_id)) terbaru.set(l.site_id, l);
  const sitesProgres = sites.map((s) => ({ id: s.id, nama: s.nama, progres: terbaru.get(s.id)?.progres_persen ?? null }));
  const dilapor = sitesProgres.filter((s) => s.progres !== null);
  const progres = dilapor.length ? Math.round(dilapor.reduce((n, s) => n + (s.progres ?? 0), 0) / dilapor.length) : null;
  const progresDiperbarui = laporan[0]?.created_at ?? null;

  const kabarMentah = laporan.slice(0, 6);
  const pathFoto = kabarMentah.map((l) => l.foto_sesudah?.[0] ?? l.foto_progres?.[0] ?? null);
  const minta = pathFoto.filter((p): p is string => Boolean(p));
  const urlFoto = new Map<string, string>();
  if (minta.length) {
    const { data } = await db.storage.from("fieldops-media").createSignedUrls(minta, 3600);
    for (const d of data ?? []) if (d.path && d.signedUrl) urlFoto.set(d.path, d.signedUrl);
  }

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
    })),
    invoice: ((inv.data ?? []) as { id: string; nomor: string; keterangan: string; nominal: number; jatuh_tempo: string; status: string; kontrak_id: string | null }[]).map(
      (i) => ({ id: i.id, nomor: i.nomor, keterangan: i.keterangan, nominal: Number(i.nominal), jatuhTempo: i.jatuh_tempo, status: i.status, pdf: !!i.kontrak_id }),
    ),
    tiket: (
      (tik.data ?? []) as { id: string; judul: string; status: string; batas_respons: string; teknisi_nama: string | null; created_at: string }[]
    ).map((t) => ({ id: t.id, judul: t.judul, status: t.status, batasRespons: t.batas_respons, teknisi: t.teknisi_nama, dibuat: t.created_at })),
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
