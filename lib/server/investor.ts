import { bagianLaba, hasilTetap, perkiraanLaba, posisiModal, UMUM, type PeriodeBagi, type SkemaBagi } from "@/lib/investor";
import { statusTagihan } from "@/lib/format";
import { investorMasuk } from "@/lib/server/aksi-investor";
import { KATEGORI_BIAYA, LABEL_KATEGORI, muatBiayaProyek } from "@/lib/server/biaya-proyek";
import { susunJadwalKlien } from "@/lib/server/jadwal-klien";
import { laporanTerakhir, rataProgres } from "@/lib/server/proyek";
import { bacaKonteks, GalatApi, punyaPeranGlobal, type Konteks } from "@/lib/server/konteks";

/**
 * Data satu investor untuk Portal Investor, halaman panel, dan PDF. Semua query memakai service role, jadi
 * tiap query di sini HARUS disaring ke investor itu atau ke proyek yang sedang ia danai (posisi modal > 0).
 * Rincian belanja, upah per orang, dan nama investor lain tidak pernah ikut keluar dari berkas ini.
 */

type B = Record<string, unknown>;
const n = (v: unknown) => Number(v ?? 0) || 0;
const s = (v: unknown) => (v === null || v === undefined ? null : String(v));
const tglWib = (v: unknown) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(String(v)));
export const hariIniWib = () => tglWib(new Date().toISOString());

export interface BiayaKelompok {
  kelompok: string;
  label: string;
  rencana: number;
  terpakai: number;
}
export interface ProyekInvestor {
  id: string;
  kode: string;
  nama: string;
  klien: string;
  status: string;
  mulai: string | null;
  selesai: string | null;
  modal: number;
  progres: number | null;
  progresPada: string | null;
  foto: { url: string; path: string; tanggal: string; site: string; uraian: string }[];
  biaya: BiayaKelompok[];
  rencanaBiaya: number;
  terpakai: number;
  /** null bila perusahaan memilih tidak menampilkan nilai proyek ini. */
  kontrak: number | null;
  tampilNilai: boolean;
  labaRencana: number | null;
  labaSekarang: number | null;
  jadwal: { rencana: number; realisasi: number } | null;
  tagihan: { id: string; nama: string; nominal: number | null; jatuhTempo: string; status: string }[];
  bagianRencana: number | null;
  bagianSekarang: number | null;
}
export interface BagiHasil {
  id: string;
  proyek: string;
  periode: string;
  nominal: number;
  pajak: number;
  jadwal: string;
  status: string;
  dibayar: string | null;
  bukti: boolean;
  keterangan: string | null;
}
export interface PindahModal {
  id: string;
  dari: string;
  ke: string;
  nominal: number;
  keterangan: string;
  status: string;
  diajukan: string;
  diputus: string | null;
  investorNama: string | null;
  investorCatatan: string | null;
  investorAt: string | null;
}
export interface DataInvestor {
  id: string;
  employeeId: string;
  nama: string;
  email: string;
  aktif: boolean;
  perjanjian: { nomor: string; tanggal: string; skema: SkemaBagi; persen: number | null; periode: PeriodeBagi; ketentuan: string | null; berkas: boolean };
  sampai: string;
  totalSetoran: number;
  belumDitempatkan: number;
  modalUmum: number;
  setoran: { id: string; tanggal: string; nominal: number; keterangan: string | null; status: string; bukti: boolean; alasan: string | null }[];
  proyek: ProyekInvestor[];
  /** Porsi pemakaian seluruh modal umum, tanpa nilai rupiah karena dananya gabungan beberapa investor. */
  pakaiUmum: { kelompok: string; persen: number }[];
  bagiHasil: BagiHasil[];
  /** Sebelum pajak. */
  sudahDibayar: number;
  /** Uang yang benar-benar diterima, setelah pajak. */
  diterima: number;
  berikutnya: BagiHasil | null;
  /** Bagi hasil tetap yang terkumpul sampai hari ini, dikurangi yang sudah dibayar. */
  terkumpul: number | null;
  perkiraan: number | null;
  pindah: PindahModal[];
  tanya: { id: string; tanya: string; proyek: string | null; jawab: string | null; dibuat: string; dijawab: string | null }[];
  perhatian: { proyek: string; judul: string; isi: string }[];
  kabar: { id: string; judul: string; isi: string; proyek: string | null; waktu: string }[];
  notif: { id: string; judul: string; isi: string; tautan: string | null; dibaca: boolean; waktu: string }[];
}

async function muatProyek(ctx: Konteks, id: string, modal: number, tampilNilai: boolean, persen: number | null, sampai: string, foto: boolean): Promise<ProyekInvestor | null> {
  const db = ctx.admin;
  const [{ data: p }, { data: st }, biaya, { data: tugas }, { data: inv }] = await Promise.all([
    db.from("projects").select("id, kode, nama, klien, nilai_kontrak, mulai, selesai, status").eq("id", id).maybeSingle(),
    db.from("sites").select("id, nama").eq("project_id", id),
    muatBiayaProyek(db, id),
    db.from("project_tasks").select("id, nama, mulai, selesai, bobot, progres, urutan").eq("project_id", id),
    db.from("invoices").select("id, nominal, jatuh_tempo, status").eq("project_id", id).neq("status", "draf").order("jatuh_tempo"),
  ]);
  if (!p) return null;
  const site = new Map(((st ?? []) as B[]).map((x) => [x.id as string, x.nama as string]));
  let lap: B[] = [];
  if (site.size) {
    const { data } = await db
      .from("daily_reports")
      .select("site_id, tanggal, uraian, foto_progres, foto_sesudah")
      .in("site_id", [...site.keys()])
      .eq("status", "diterima")
      .lte("tanggal", sampai)
      .order("tanggal", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(60); // batas-ok: hanya untuk foto terbaru, progres dari laporanTerakhir
    lap = (data ?? []) as B[];
  }
  const terbaru = await laporanTerakhir(db, [...site.keys()], sampai);
  const progres = rataProgres([...terbaru.values()].map((l) => l.progres));

  const berfoto = lap
    .flatMap((l) => {
      const path = (l.foto_sesudah as string[] | null)?.[0] ?? (l.foto_progres as string[] | null)?.[0];
      return path ? [{ path, tanggal: l.tanggal as string, site: site.get(l.site_id as string) ?? "", uraian: String(l.uraian ?? "") }] : [];
    })
    .slice(0, 4);
  const url = new Map<string, string>();
  if (foto && berfoto.length) {
    const { data } = await db.storage.from("fieldops-media").createSignedUrls(berfoto.map((f) => f.path), 3600);
    for (const d of data ?? []) {
      if (!d.path || !d.signedUrl) continue;
      const u = new URL(d.signedUrl);
      url.set(d.path, u.pathname + u.search);
    }
  }

  const terpakaiPer = new Map<string, number>();
  for (const r of biaya.rincian) if (r.tanggal <= sampai) terpakaiPer.set(r.kategori, (terpakaiPer.get(r.kategori) ?? 0) + r.nilai);
  const kelompok = KATEGORI_BIAYA.map((k) => ({ kelompok: k, label: k === "upah" ? "Upah" : LABEL_KATEGORI[k], rencana: biaya.rabPer[k], terpakai: terpakaiPer.get(k) ?? 0 })).filter((k) => k.rencana || k.terpakai);
  const kontrak = n(p.nilai_kontrak);
  const laba = tampilNilai ? perkiraanLaba({ kontrak, selesai: p.status === "selesai", biaya: kelompok }) : { rencana: null, sekarang: null };
  const jadwal = susunJadwalKlien(
    ((tugas ?? []) as B[]).map((t) => ({ id: t.id as string, nama: t.nama as string, mulai: t.mulai as string, selesai: t.selesai as string, bobot: n(t.bobot), progres: n(t.progres), urutan: n(t.urutan) })),
    sampai,
  );
  return {
    id,
    kode: p.kode as string,
    nama: p.nama as string,
    klien: String(p.klien ?? ""),
    status: p.status as string,
    mulai: s(p.mulai),
    selesai: s(p.selesai),
    modal,
    progres,
    progresPada: s(lap[0]?.tanggal),
    foto: berfoto.map((f) => ({ ...f, url: url.get(f.path) ?? "" })).filter((f) => !foto || f.url),
    biaya: kelompok,
    rencanaBiaya: kelompok.reduce((a, k) => a + k.rencana, 0),
    terpakai: kelompok.reduce((a, k) => a + k.terpakai, 0),
    kontrak: tampilNilai ? kontrak || null : null,
    tampilNilai,
    labaRencana: laba.rencana,
    labaSekarang: laba.sekarang,
    // Kenyataan memakai laporan harian yang diterima, sama dengan angka progres; progres tahap hanya cadangan untuk hari ini.
    jadwal: !jadwal ? null : progres !== null ? { rencana: jadwal.rencana, realisasi: progres } : sampai === hariIniWib() ? { rencana: jadwal.rencana, realisasi: jadwal.realisasi } : null,
    tagihan: ((inv ?? []) as B[]).map((i, k) => ({ id: i.id as string, nama: `Tagihan ${k + 1}`, nominal: tampilNilai ? n(i.nominal) : null, jatuhTempo: String(i.jatuh_tempo).slice(0, 10), status: statusTagihan(String(i.status), s(i.jatuh_tempo)) })),
    bagianRencana: persen === null ? null : bagianLaba(laba.rencana, persen),
    bagianSekarang: persen === null ? null : bagianLaba(laba.sekarang, persen),
  };
}

/** Hal yang perlu diketahui investor sekarang, dihitung dari keadaan proyek saat halaman dibuka. */
function susunPerhatian(proyek: ProyekInvestor[], sampai: string) {
  const hasil: DataInvestor["perhatian"] = [];
  for (const p of proyek) {
    if (p.status === "selesai") continue;
    if (p.status === "ditunda") hasil.push({ proyek: p.nama, judul: "Proyek sedang ditunda", isi: "Pekerjaan dihentikan sementara." });
    if (p.selesai && p.selesai < sampai) hasil.push({ proyek: p.nama, judul: "Melewati target selesai", isi: `Progres ${p.progres ?? p.jadwal?.realisasi ?? 0}%, pekerjaan masih berjalan.` });
    else if (p.jadwal && p.jadwal.rencana - p.jadwal.realisasi >= 5)
      hasil.push({ proyek: p.nama, judul: "Tertinggal dari jadwal", isi: `Selesai ${p.jadwal.realisasi}%, seharusnya ${p.jadwal.rencana}%.` });
    const lebih = p.biaya.filter((k) => k.rencana > 0 && k.terpakai > k.rencana);
    if (lebih.length) hasil.push({ proyek: p.nama, judul: "Biaya melebihi rencana", isi: `${lebih.map((k) => `${k.label} ${Math.round((k.terpakai / k.rencana - 1) * 100)}% di atas rencana`).join(", ")}.` });
    const telat = sampai === hariIniWib() ? p.tagihan.filter((t) => t.status === "lewat_tempo").length : 0;
    if (telat) hasil.push({ proyek: p.nama, judul: "Pembayaran klien terlambat", isi: `${telat} tagihan sudah lewat jatuh tempo.` });
  }
  return hasil;
}

/** `sampai` (YYYY-MM-DD) untuk laporan bulan lalu; tanpa itu keadaan hari ini. */
export async function muatInvestor(ctx: Konteks, investorId: string, o: { sampai?: string; foto?: boolean; semuaStatus?: boolean } = {}): Promise<DataInvestor> {
  const db = ctx.admin;
  const sampai = o.sampai && o.sampai < hariIniWib() ? o.sampai : hariIniWib();
  const milik = (tabel: string) => db.from(tabel).select("*").eq("investor_id", investorId);
  const [{ data: i }, dep, alo, mov, pay, tny, brt, pakai, sembunyi, semuaProyek] = await Promise.all([
    db.from("investors").select("*").eq("id", investorId).maybeSingle(),
    milik("investor_deposits").order("tanggal", { ascending: false }),
    milik("investor_allocations").order("tanggal", { ascending: false }),
    milik("investor_moves").order("created_at", { ascending: false }),
    milik("investor_payouts").order("jadwal", { ascending: false }),
    milik("investor_questions").order("created_at", { ascending: false }).limit(50), // batas-ok: riwayat tanya jawab milik investor sendiri
    db.from("investor_news").select("id, judul, isi, project_id, investor_id, created_at").order("created_at", { ascending: false }).limit(200), // batas-ok: kabar terbaru
    db.from("investor_fund_use").select("kelompok, nominal, tanggal").lte("tanggal", sampai),
    db.from("investor_project_hidden").select("project_id"),
    db.from("projects").select("id, nama"),
  ]);
  if (!i) throw new GalatApi(404, "Investor tidak ditemukan.", "tidak_ada");
  const [{ data: e }, { data: notif }] = await Promise.all([
    db.from("employees").select("nama, email, aktif").eq("id", i.employee_id as string).single(),
    db.from("notifications").select("id, judul, isi, tautan, dibaca, created_at").eq("employee_id", i.employee_id as string).order("created_at", { ascending: false }).limit(12),
  ]);
  const baris = (r: { data: unknown }) => ((r.data ?? []) as B[]);
  const namaProyek = new Map(baris(semuaProyek).map((p) => [p.id as string, p.nama as string]));
  const tempat = (p: unknown) => (p ? (namaProyek.get(p as string) ?? "Proyek") : "Perusahaan secara umum");

  const setoran = baris(dep);
  const sah = setoran.filter((d) => d.status === "disetujui" && String(d.tanggal) <= sampai).map((d) => ({ tanggal: d.tanggal as string, nominal: n(d.nominal) }));
  const tempatkan = baris(alo).filter((a) => a.status === "disetujui" && String(a.tanggal) <= sampai);
  const posisi = posisiModal(
    tempatkan.map((a) => ({ project_id: s(a.project_id), nominal: n(a.nominal) })),
    baris(mov)
      .filter((m) => m.status === "selesai" && tglWib(m.investor_at) <= sampai)
      .map((m) => ({ dari_project: s(m.dari_project), ke_project: s(m.ke_project), nominal: n(m.nominal) })),
  );
  const totalSetoran = sah.reduce((a, d) => a + d.nominal, 0);

  const skema = i.skema as SkemaBagi;
  const persen = i.persen === null ? null : n(i.persen);
  const tutup = new Set(baris(sembunyi).map((x) => x.project_id as string));
  const proyek = (
    await Promise.all([...posisi].filter(([k]) => k !== UMUM).map(([id, modal]) => muatProyek(ctx, id, modal, !tutup.has(id), skema === "laba_proyek" ? persen : null, sampai, o.foto ?? false)))
  )
    .filter((p): p is ProyekInvestor => p !== null)
    .sort((a, b) => b.modal - a.modal);

  const totalPakai = baris(pakai).reduce((a, x) => a + n(x.nominal), 0);
  const pakaiPer = new Map<string, number>();
  for (const x of baris(pakai)) pakaiPer.set(x.kelompok as string, (pakaiPer.get(x.kelompok as string) ?? 0) + n(x.nominal));

  const bagiHasil = baris(pay)
    .filter((x) => o.semuaStatus || x.status === "terjadwal" || x.status === "dibayar")
    .map(
      (x): BagiHasil => ({
        id: x.id as string,
        proyek: tempat(x.project_id),
        periode: x.periode as string,
        nominal: n(x.nominal),
        pajak: n(x.pajak),
        jadwal: x.jadwal as string,
        status: x.status as string,
        dibayar: s(x.dibayar_tanggal),
        bukti: Boolean(x.bukti_url),
        keterangan: s(x.keterangan),
      }),
    );
  const dibayar = bagiHasil.filter((x) => x.status === "dibayar" && (x.dibayar ?? "") <= sampai);
  const sudahDibayar = dibayar.reduce((a, x) => a + x.nominal, 0);
  const perkiraanProyek = proyek.map((p) => p.bagianSekarang).filter((x): x is number => x !== null);

  return {
    id: investorId,
    employeeId: i.employee_id as string,
    nama: String(e?.nama ?? ""),
    email: String(e?.email ?? ""),
    aktif: Boolean(e?.aktif),
    perjanjian: {
      nomor: i.nomor_perjanjian as string,
      tanggal: i.tanggal_perjanjian as string,
      skema,
      persen,
      periode: i.periode as PeriodeBagi,
      ketentuan: s(i.ketentuan),
      berkas: Boolean(i.perjanjian_url),
    },
    sampai,
    totalSetoran,
    belumDitempatkan: totalSetoran - tempatkan.reduce((a, x) => a + n(x.nominal), 0),
    modalUmum: posisi.get(UMUM) ?? 0,
    setoran: setoran
      .filter((d) => o.semuaStatus || d.status === "disetujui")
      .map((d) => ({ id: d.id as string, tanggal: d.tanggal as string, nominal: n(d.nominal), keterangan: s(d.keterangan), status: d.status as string, bukti: Boolean(d.bukti_url), alasan: s(d.alasan) })),
    proyek,
    pakaiUmum: posisi.has(UMUM) && totalPakai ? [...pakaiPer].map(([kelompok, v]) => ({ kelompok, persen: Math.round((v / totalPakai) * 100) })).sort((a, b) => b.persen - a.persen) : [],
    bagiHasil,
    sudahDibayar,
    diterima: dibayar.reduce((a, x) => a + x.nominal - x.pajak, 0),
    berikutnya: bagiHasil.filter((x) => x.status === "terjadwal").sort((a, b) => a.jadwal.localeCompare(b.jadwal))[0] ?? null,
    terkumpul: skema === "tetap_tahunan" && persen !== null ? Math.max(0, hasilTetap(sah, persen, sampai) - sudahDibayar) : null,
    perkiraan: skema === "laba_proyek" && perkiraanProyek.length ? perkiraanProyek.reduce((a, b) => a + b, 0) : null,
    pindah: baris(mov)
      .filter((m) => o.semuaStatus || ["menunggu_investor", "selesai", "ditolak_investor"].includes(m.status as string))
      .map((m) => ({
        id: m.id as string,
        dari: tempat(m.dari_project),
        ke: tempat(m.ke_project),
        nominal: n(m.nominal),
        keterangan: m.keterangan as string,
        status: m.status as string,
        diajukan: m.created_at as string,
        diputus: s(m.diputus_at),
        investorNama: s(m.investor_nama),
        investorCatatan: s(m.investor_catatan),
        investorAt: m.investor_at ? tglWib(m.investor_at) : null,
      })),
    tanya: baris(tny).map((t) => ({ id: t.id as string, tanya: t.tanya as string, proyek: t.project_id ? tempat(t.project_id) : null, jawab: s(t.jawab), dibuat: t.created_at as string, dijawab: s(t.dijawab_at) })),
    perhatian: susunPerhatian(proyek, sampai),
    kabar: baris(brt)
      .filter((k) => (k.investor_id ? k.investor_id === investorId : k.project_id ? posisi.has(k.project_id as string) : true))
      .slice(0, 20)
      .map((k) => ({ id: k.id as string, judul: k.judul as string, isi: k.isi as string, proyek: k.project_id ? tempat(k.project_id) : null, waktu: k.created_at as string })),
    notif: ((notif ?? []) as B[]).map((x) => ({ id: x.id as string, judul: x.judul as string, isi: x.isi as string, tautan: s(x.tautan), dibaca: Boolean(x.dibaca), waktu: x.created_at as string })),
  };
}

/** Investor yang boleh dibuka: miliknya sendiri, atau pilihan finance dan direktur. */
export async function investorDiizinkan(ctx: Konteks, diminta?: string | null): Promise<string> {
  if (ctx.pegawai.jenis === "internal") {
    if (!punyaPeranGlobal(ctx, ["finance", "direktur"])) throw new GalatApi(403, "Halaman ini hanya untuk bagian keuangan.", "tanpa_hak");
    if (!diminta || !/^[0-9a-f-]{36}$/i.test(diminta)) throw new GalatApi(404, "Investor tidak ditemukan.", "tidak_ada");
    return diminta;
  }
  const saya = await investorMasuk(ctx);
  if (!saya) throw new GalatApi(403, "Akun ini bukan akun investor.", "bukan_investor");
  if (diminta && diminta !== saya) throw new GalatApi(404, "Data tidak ditemukan.", "tidak_ada");
  return saya;
}

export async function muatPortalInvestor(diminta?: string): Promise<{ d: DataInvestor; internal: boolean }> {
  const ctx = await bacaKonteks(new Request("http://portal.lokal/"));
  const id = await investorDiizinkan(ctx, diminta);
  return { d: await muatInvestor(ctx, id, { foto: true }), internal: ctx.pegawai.jenis === "internal" };
}
