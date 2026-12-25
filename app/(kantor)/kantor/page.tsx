import { muatPiutang } from "@/lib/server/piutang";
import Link from "next/link";
import { TombolAksi } from "@/components/kantor/aksi";
import { DaftarPutusan, PilihBaris, type BisaBersama, type KelompokPutusan } from "@/components/kantor/daftar-putusan";
import { DaftarPekerjaan } from "@/components/kantor/pekerjaan";
import { PerkiraanSingkat, RingkasanDirektur, type ButirRingkas } from "@/components/kantor/ringkasan-direktur";
import { SapaanLangit, waktuHari, type LokasiCuaca } from "@/components/kantor/sapaan-langit";
import { Bagian, IkonPanel, type NamaIkon } from "@/components/kantor/ui";
import { formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { hitungAntrean, muatAntrean, type GrupAntrean } from "@/lib/server/antrean";
import { konteksKantor, proyekSaya, punya, punyaGlobal } from "@/lib/server/kantor";
import { bolehPanduan, muatPanduanAwal, ringkasPanduan } from "@/lib/server/panduan-awal";
import { muatPekerjaan } from "@/lib/server/pekerjaan";
import { progresProyek } from "@/lib/server/proyek";

export const dynamic = "force-dynamic";

function Tindakan({ grup, id }: { grup: GrupAntrean["id"]; id: string }) {
  const putuskan = (objek: string) => (
    <>
      <TombolAksi aksi="pengajuan_putuskan" payload={{ objek, id, keputusan: "disetujui" }} label="Setujui" tahan />
      <TombolAksi
        aksi="pengajuan_putuskan"
        payload={{ objek, id, keputusan: "ditolak" }}
        label="Tolak"
        varian="bahaya"
        alasan={{ label: "Alasan penolakan", wajib: true }}
        kunciAlasan="catatan"
      />
    </>
  );
  switch (grup) {
    case "pengajuan":
      return putuskan("requests");
    case "absen":
      return putuskan("attendance");
    case "reimburse":
      return putuskan("reimbursements");
    case "perangkat":
      return putuskan("devices");
    case "laporan":
      return (
        <>
          <TombolAksi aksi="laporan_periksa" payload={{ id, keputusan: "diterima" }} label="Terima" varian="utama" />
          <TombolAksi aksi="laporan_periksa" payload={{ id, keputusan: "dikembalikan" }} label="Kembalikan" alasan={{ label: "Yang perlu diperbaiki", wajib: true }} />
        </>
      );
    case "po":
      return (
        <>
          <TombolAksi aksi="po_putuskan" payload={{ id, keputusan: "disetujui" }} label="Setujui" tahan />
          <TombolAksi aksi="po_putuskan" payload={{ id, keputusan: "ditolak" }} label="Tolak" varian="bahaya" />
        </>
      );
    case "opname":
      return <TombolAksi aksi="subkon_setujui" payload={{ id }} label="Setujui opname" tahan />;
    case "penawaran":
      return (
        <>
          <TombolAksi aksi="penawaran_status" payload={{ id, status: "dikirim" }} label="Setujui dan kirim" tahan />
          <TombolAksi aksi="penawaran_status" payload={{ id, status: "draf" }} label="Kembalikan" />
        </>
      );
    case "sos":
      return (
        <>
          <TombolAksi aksi="sos_status" payload={{ id, status: "ditangani" }} label="Saya tangani" varian="utama" />
          <TombolAksi aksi="sos_status" payload={{ id, status: "selesai" }} label="Selesai" />
        </>
      );
    case "insiden":
      return (
        <>
          <TombolAksi aksi="insiden_status" payload={{ id, status: "diselidiki" }} label="Mulai selidiki" />
          <TombolAksi aksi="insiden_status" payload={{ id, status: "ditutup" }} label="Tutup" alasan={{ label: "Tindakan perbaikan", wajib: true }} kunciAlasan="tindakan" />
        </>
      );
    default:
      return null;
  }
}

const IKON_GRUP: Record<GrupAntrean["id"], NamaIkon> = {
  pengajuan: "pengajuan",
  absen: "absen",
  reimburse: "reimburse",
  laporan: "laporan",
  perangkat: "perangkat",
  po: "po",
  opname: "opname",
  penawaran: "penawaran",
  sos: "sos",
  insiden: "insiden",
  tiket: "pengajuan",
  bast: "pengajuan",
  uji: "laporan",
  investor: "uang",
};
/** Hanya pengajuan rutin yang boleh disetujui sekaligus. PO, opname, penawaran, dan ganti HP tetap satu per satu. */
const OBJEK_BERSAMA: Partial<Record<GrupAntrean["id"], string>> = { pengajuan: "requests", absen: "attendance", reimburse: "reimbursements" };
function bisaBersama(antrean: GrupAntrean[]): BisaBersama[] {
  return antrean.flatMap((g) => {
    const objek = OBJEK_BERSAMA[g.id];
    if (!objek && g.id !== "laporan") return [];
    return g.butir
      .filter((b) => !b.sendiri)
      .map((b) => ({
        kunci: `${g.id}-${b.id}`,
        kelompok: KELOMPOK[g.id],
        judul: b.judul,
        ...(objek ? { aksi: "pengajuan_putuskan", payload: { objek, id: b.id, keputusan: "disetujui" } } : { aksi: "laporan_periksa", payload: { id: b.id, keputusan: "diterima" } }),
      }));
  });
}
const GRUP_DARURAT = new Set<GrupAntrean["id"]>(["sos", "insiden"]);

const KELOMPOK: Record<GrupAntrean["id"], KelompokPutusan> = {
  pengajuan: "orang",
  absen: "orang",
  perangkat: "orang",
  reimburse: "uang",
  po: "uang",
  opname: "uang",
  penawaran: "uang",
  laporan: "lapangan",
  sos: "lapangan",
  insiden: "lapangan",
  tiket: "lapangan",
  bast: "lapangan",
  uji: "lapangan",
  investor: "uang",
};

/** Grafik batang kehadiran 7 hari (SVG murni, tanpa pustaka). */
function GrafikHadir({ data }: { data: { label: string; nilai: number; hariIni: boolean }[] }) {
  const maks = Math.max(1, ...data.map((d) => d.nilai));
  if (data.every((d) => d.nilai === 0))
    return <p className="rounded-daftar bg-latar px-4 py-6 text-center text-label text-teks-2">Belum ada absen masuk dalam 7 hari terakhir.</p>;
  return (
    <div className="flex h-40 items-end gap-2 pt-2" role="img" aria-label={`Kehadiran 7 hari: ${data.map((d) => `${d.label} ${d.nilai}`).join(", ")}`}>
      {data.map((d) => (
        <div key={d.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
          <span className={`text-[11px] tabular-nums ${d.hariIni ? "font-semibold text-aksen" : "text-samar"}`}>{d.nilai}</span>
          <div
            className={`batang-tumbuh w-full max-w-9 rounded-md ${d.hariIni ? "bg-aksen" : "bg-aksen/20"}`}
            style={{ height: `${Math.max(4, (d.nilai / maks) * 100)}%` }}
          />
          <span className={`text-[11px] ${d.hariIni ? "font-semibold text-teks" : "text-samar"}`}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Proyek berjalan yang boleh dilihat, dengan progres dan ada tidaknya laporan hari ini. */
async function proyekBerjalan(ctx: Awaited<ReturnType<typeof konteksKantor>>, hariIni: string) {
  if (!punya(ctx, ["hse", "pm", "finance", "direktur"])) return [];
  const ids = proyekSaya(ctx);
  if (ids && !ids.length) return [];
  let q = ctx.sb.from("projects").select("id, nama").eq("status", "berjalan").order("kode").limit(5);
  if (ids) q = q.in("id", ids);
  const { data: proyek } = await q;
  if (!proyek?.length) return [];
  const { data: sites } = await ctx.sb.from("sites").select("id, project_id").in("project_id", proyek.map((p) => p.id as string));
  const daftarSite = (sites ?? []) as { id: string; project_id: string }[];
  const [{ proyek: progres }, { data: laporan }] = await Promise.all([
    progresProyek(ctx.sb, daftarSite),
    ctx.sb.from("daily_reports").select("site_id").eq("tanggal", hariIni).in("site_id", daftarSite.length ? daftarSite.map((s) => s.id) : [""]),
  ]);
  const masuk = new Set((laporan ?? []).map((l) => daftarSite.find((s) => s.id === l.site_id)?.project_id));
  return proyek.map((p) => ({ id: p.id as string, nama: p.nama as string, persen: progres.get(p.id as string) ?? null, laporan: masuk.has(p.id as string) }));
}

export default async function HariIni() {
  const ctx = await konteksKantor();
  const zona = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
  const hariIni = zona.format(new Date());
  const hari7 = Array.from({ length: 7 }, (_, i) => zona.format(new Date(Date.now() - (6 - i) * 86_400_000)));
  const lihatUang = punyaGlobal(ctx, ["finance", "direktur"]);
  const tujuhHari = new Date(Date.now() + 7 * 3_600_000 + 7 * 86_400_000).toISOString().slice(0, 10);

  // Cakupan sama dengan halaman Proyek: PM dan HSE hanya menghitung proyek yang dipegang.
  const ids = proyekSaya(ctx);
  const hitungProyek = ctx.sb.from("projects").select("id", { count: "exact", head: true }).eq("status", "berjalan");
  const lihatRingkasan = punyaGlobal(ctx, ["direktur", "finance", "hr"]);
  const [antrean, hadir, ditugaskan, proyek, tempo, ringkasan, umum, lokasi, kerja, panduan] = await Promise.all([
    muatAntrean(ctx),
    ctx.sb.from("attendance").select("employee_id, waktu_server").eq("jenis", "masuk").gte("waktu_server", `${hari7[0]}T00:00:00+07:00`),
    ctx.sb.from("assignments").select("employee_id").lte("tanggal_mulai", hariIni).or(`tanggal_selesai.is.null,tanggal_selesai.gte.${hariIni}`),
    ids ? hitungProyek.in("id", ids.length ? ids : [""]) : hitungProyek,
    lihatUang
      ? muatPiutang(ctx.admin).then((p) => {
          const semua = p.daftar.flatMap((k) => k.invoice);
          return { data: semua.filter((i) => i.jatuhTempo <= tujuhHari).map((i) => ({ nominal: i.sisa })), total: semua.reduce((n, i) => n + i.sisa, 0), lewat: semua.filter((i) => i.hari > 0) };
        })
      : Promise.resolve({ data: null, total: 0, lewat: [] }),
    lihatRingkasan ? ctx.sb.from("daily_summaries").select("tanggal, isi").order("tanggal", { ascending: false }).limit(1).maybeSingle() : Promise.resolve({ data: null }),
    ctx.sb.from("announcements").select("id, judul, isi, penting, sampai, created_at").order("created_at", { ascending: false }).limit(10),
    ctx.sb.from("projects").select("kode, sites(nama, lat, lng)").eq("status", "berjalan").order("kode").limit(5),
    muatPekerjaan(ctx, hariIni),
    bolehPanduan(ctx) ? muatPanduanAwal(ctx).then(ringkasPanduan) : Promise.resolve(null),
  ]);
  const bersama = bisaBersama(antrean);
  const kunciBersama = new Set(bersama.map((b) => b.kunci));
  const siteCuaca = ((lokasi.data ?? []) as { sites: LokasiCuaca[] | null }[]).flatMap((p) => p.sites ?? [])[0] ?? null;
  const ringkas = (ringkasan.data?.isi ?? null) as Record<string, number> | null;
  const pengumuman = (umum.data ?? []).filter((a) => !a.sampai || (a.sampai as string) >= hariIni).slice(0, 3);
  const perHari = new Map<string, Set<string>>(hari7.map((h) => [h, new Set()]));
  for (const r of hadir.data ?? []) perHari.get(zona.format(new Date(r.waktu_server as string)))?.add(r.employee_id as string);
  const jumlahHadir = perHari.get(hariIni)?.size ?? 0;
  const namaHari = new Intl.DateTimeFormat("id-ID", { weekday: "short", timeZone: "Asia/Jakarta" });
  const grafik = hari7.map((h) => ({ label: namaHari.format(new Date(`${h}T12:00:00+07:00`)).replace(".", ""), nilai: perHari.get(h)!.size, hariIni: h === hariIni }));
  const rataMentah = grafik.slice(0, 6).reduce((n, d) => n + d.nilai, 0) / 6;
  const rataRata = rataMentah > 0 && rataMentah < 10 ? rataMentah.toLocaleString("id-ID", { maximumFractionDigits: 1 }) : String(Math.round(rataMentah));
  // Pembilang hanya yang ditugaskan, supaya "x dari y" tidak pernah lebih besar dari y.
  const tugasIds = new Set((ditugaskan.data ?? []).map((r) => r.employee_id as string));
  const jumlahTugas = tugasIds.size;
  const hadirTugas = [...(perHari.get(hariIni) ?? [])].filter((id) => tugasIds.has(id)).length;
  const tanpaTugas = jumlahHadir - hadirTugas;
  const total = hitungAntrean(antrean);
  const tanggal = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date());
  const jam = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Jakarta" }).format(new Date()));
  const sapa = `Selamat ${waktuHari(jam)}`;
  const jumlahKelompok: Record<KelompokPutusan, number> = { orang: 0, uang: 0, lapangan: 0 };
  for (const g of antrean) jumlahKelompok[KELOMPOK[g.id]] += g.butir.length;
  const urutan = [...antrean].sort((a, b) => Number(GRUP_DARURAT.has(b.id)) - Number(GRUP_DARURAT.has(a.id)));
  const jalan = await proyekBerjalan(ctx, hariIni);
  const darurat = antrean.filter((g) => GRUP_DARURAT.has(g.id)).reduce((n, g) => n + g.butir.length, 0);

  // Direktur memutuskan dulu; peran lain mulai dari pekerjaannya sendiri, kecuali sedang ada keadaan darurat.
  const dir = punyaGlobal(ctx, ["direktur"]);
  const kerjaDulu = !dir && darurat === 0;
  const pekerjaan = <DaftarPekerjaan isi={kerja} tampil={dir ? 3 : undefined} />;

  // Direktur mulai dari empat angka; rinciannya dilipat di bawah.
  const anggaranCek = kerja.filter((k) => k.id.startsWith("rab-")).length;
  const terlambat = kerja.find((k) => k.id === "jadwal")?.judul;
  const masalahProyek = [anggaranCek ? `${anggaranCek} proyek perlu dicek biayanya` : "", terlambat ?? ""].filter(Boolean).join(", ");
  const belumAbsen = jumlahTugas - hadirTugas;
  const uangLewat = tempo.lewat.reduce((n, i) => n + i.sisa, 0);
  const ringkasan4: ButirRingkas[] = dir
    ? [
        { id: "uang", ikon: "uang", label: "Belum dibayar klien", nilai: formatRupiahRingkas(tempo.total), ket: tempo.lewat.length ? `${formatRupiahRingkas(uangLewat)} sudah lewat tempo` : tempo.total ? "Belum ada yang lewat tempo" : "Tidak ada tagihan terbuka", nada: tempo.lewat.length ? "bahaya" : "netral", href: "/kantor/keuangan?tab=piutang", tambahan: <PerkiraanSingkat db={ctx.admin} /> },
        { id: "proyek", ikon: "proyek", label: "Proyek berjalan", nilai: String(proyek.count ?? 0), ket: masalahProyek || (proyek.count ? "Tidak ada yang terlambat atau melewati anggaran" : "Belum ada proyek berjalan"), nada: masalahProyek ? "peringatan" : "netral", href: "/kantor/proyek" },
        { id: "tim", ikon: "hadir", label: "Hadir hari ini", nilai: jumlahTugas ? `${hadirTugas} dari ${jumlahTugas}` : `${jumlahHadir} orang`, ket: !jumlahTugas ? "Belum ada karyawan yang ditugaskan" : belumAbsen ? `${belumAbsen} orang belum absen masuk` : "Semua sudah absen masuk", nada: "netral", href: "/kantor/tim/absensi" },
        { id: "k3", ikon: "insiden", label: "Insiden dan SOS terbuka", nilai: String(darurat), ket: darurat ? "Perlu ditangani sampai ditutup" : "Tidak ada yang terbuka", nada: darurat ? "bahaya" : "netral", href: "/kantor/k3" },
      ]
    : [];

  const kartuPanduan = panduan?.berikut && (
            <Bagian judul="Panduan awal" aksi={<Link prefetch={false} href="/kantor/mulai" className="text-label text-aksen hover:underline">Lihat semua</Link>}>
              <div className="h-1.5 overflow-hidden rounded-[3px] bg-latar"><div className="h-full rounded-[3px] bg-aksen" style={{ width: `${panduan.persen}%` }} /></div>
              <p className="mt-2 text-label text-teks-2">{panduan.selesai} dari {panduan.total} isian selesai</p>
              <p className="mt-3 text-label text-teks">Berikutnya: <Link prefetch={false} href={panduan.berikut.href} className="font-medium text-aksen hover:underline">{panduan.berikut.judul}</Link></p>
            </Bagian>
          );
  const kartuProyek = jalan.length > 0 && (
            <Bagian judul={dir ? "Progres proyek" : "Proyek berjalan"} aksi={<Link href="/kantor/proyek" className="text-label text-aksen hover:underline">Semua</Link>}>
              <ul className="space-y-5">
                {jalan.map((p) => (
                  <li key={p.id}>
                    <Link prefetch={false} href={`/kantor/proyek/${p.id}`} className="group block">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 text-label font-semibold text-teks group-hover:text-aksen">{p.nama}</span>
                        <span className="text-label font-semibold text-teks tabular-nums">{p.persen === null ? "–" : `${p.persen}%`}</span>
                      </span>
                      <span className="mt-2 block h-1.5 overflow-hidden rounded-[3px] bg-latar">
                        <span className="block h-full rounded-[3px] bg-aksen" style={{ width: `${p.persen ?? 0}%` }} />
                      </span>
                      <span className={`mt-1.5 block text-[12px] ${p.laporan ? "text-samar" : "text-peringatan"}`}>{p.laporan ? "Laporan hari ini masuk" : "Belum ada laporan hari ini"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Bagian>
          );
  const kartuAngka = <Bagian judul="Angka hari ini">
            <ul className="text-label">
              {(
                [
                  ["Sudah absen masuk", jumlahTugas ? `${hadirTugas} dari ${jumlahTugas} orang${tanpaTugas ? `, ${tanpaTugas} tanpa penugasan` : ""}` : `${jumlahHadir} orang`, punya(ctx, ["pm", "hr", "direktur"]) ? "/kantor/tim/absensi" : null],
                  ["Proyek berjalan", String(proyek.count ?? 0), punya(ctx, ["hse", "pm", "finance", "direktur"]) ? "/kantor/proyek" : null],
                  ...(lihatUang && tempo.data ? [["Jatuh tempo 7 hari", formatRupiahRingkas(tempo.data.reduce((n, r) => n + Number(r.nominal), 0)), "/kantor/keuangan"]] : []),
                ] as [string, string, string | null][]
              ).map(([k, v, href]) => (
                <li key={k} className="border-b border-garis last:border-0">
                  {href ? (
                    <Link prefetch={false} href={href} className="group flex items-baseline justify-between gap-4 py-2.5">
                      <span className="text-teks-2 group-hover:text-aksen">{k}</span>
                      <span className="text-right font-semibold text-teks tabular-nums">{v}</span>
                    </Link>
                  ) : (
                    <div className="flex items-baseline justify-between gap-4 py-2.5">
                      <span className="text-teks-2">{k}</span>
                      <span className="text-right font-semibold text-teks tabular-nums">{v}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Bagian>;
  const rincian = (
    <>
          {ringkas && ringkasan.data && (
            <Bagian judul="Ringkasan harian" aksi={punyaGlobal(ctx, ["direktur"]) ? <Link prefetch={false} href="/kantor/mingguan" className="text-label text-aksen hover:underline">Mingguan</Link> : undefined} keterangan={`Rekap otomatis pukul 18.00 · ${formatTanggalPendek(ringkasan.data.tanggal as string)}`}>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-label">
                {[
                  ["Hadir", `${ringkas.hadir ?? 0} orang`],
                  ["Laporan harian", `${ringkas.laporan ?? 0}${ringkas.laporanMenunggu ? ` · ${ringkas.laporanMenunggu} diperiksa` : ""}`],
                  ["Insiden K3", `${ringkas.insiden ?? 0}${ringkas.cedera ? ` · ${ringkas.cedera} cedera` : ""}`, (ringkas.insiden ?? 0) > 0],
                  ["SOS", String(ringkas.sos ?? 0), (ringkas.sos ?? 0) > 0],
                  ["Pengajuan & PO", `${(ringkas.pengajuan ?? 0) + (ringkas.poMenunggu ?? 0)} menunggu`],
                  ["Tiket terbuka", String(ringkas.tiketTerbuka ?? 0)],
                  ...(lihatUang
                    ? ([
                        ["Kas masuk", formatRupiahRingkas(ringkas.kasMasuk ?? 0)],
                        ["Kas keluar", formatRupiahRingkas(ringkas.kasKeluar ?? 0)],
                        ["Piutang lewat tempo", formatRupiahRingkas(ringkas.piutangLewat ?? 0), (ringkas.piutangLewat ?? 0) > 0],
                      ] as [string, string, boolean?][])
                    : []),
                ].map(([k, v, waspada]) => (
                  <div key={k as string}>
                    <dt className="text-[12px] text-samar">{k}</dt>
                    <dd className={`font-medium tabular-nums ${waspada ? "text-bahaya" : "text-teks"}`}>{v}</dd>
                  </div>
                ))}
              </dl>
            </Bagian>
          )}
          {pengumuman.length > 0 && (
            <Bagian judul="Pengumuman" aksi={<Link href="/kantor/tim?tab=pengumuman" className="text-label text-aksen hover:underline">Semua</Link>}>
              <ul className="space-y-3">
                {pengumuman.map((a) => (
                  <li key={a.id as string} className={`rounded-lg px-3 py-2.5 ${a.penting ? "bg-lembut-bahaya" : "bg-latar"}`}>
                    <p className="text-label font-medium text-teks">{a.penting ? <span className="text-bahaya">Penting · </span> : null}{a.judul as string}</p>
                    <p className="mt-0.5 line-clamp-2 text-[12.5px] text-teks-2">{a.isi as string}</p>
                  </li>
                ))}
              </ul>
            </Bagian>
          )}
          <Bagian judul="Kehadiran 7 hari" keterangan={`Rata-rata ${rataRata} orang per hari`}>
            <GrafikHadir data={grafik} />
          </Bagian>
    </>
  );

  return (
    <>
      <SapaanLangit waktu={waktuHari(jam)} tanggal={tanggal} sapaan={`${sapa}, ${ctx.pegawai.nama.split(" ")[0]}`} site={siteCuaca}>
        {darurat > 0 && (
          <>
            <span className="langit-darurat">{darurat} hal darurat</span>
            {total > darurat ? " dan " : " menunggu Anda."}
          </>
        )}
        {total > darurat && `${total - darurat} keputusan menunggu Anda.`}
        {total === 0 && "Semua pengajuan sudah ditangani."}
      </SapaanLangit>

      {dir && <RingkasanDirektur isi={ringkasan4} />}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div id="antrean" className="min-w-0 scroll-mt-24 space-y-9">
          {kerjaDulu && pekerjaan}
          {antrean.length === 0 ? (
            <div className={kerja.length ? "" : "py-10"}>
              <p className="text-[18px] font-semibold text-teks">{kerja.length ? "Tidak ada yang menunggu keputusan" : "Semua beres"}</p>
              <p className="mt-1 max-w-sm text-isi text-teks-2">Pengajuan, laporan, dan persetujuan baru akan muncul di sini.</p>
            </div>
          ) : (
            <div>
            <DaftarPutusan jumlah={jumlahKelompok} bersama={bersama} tampil={dir ? Math.max(3, darurat) : undefined}>
              {urutan.flatMap((g) => {
                const merah = GRUP_DARURAT.has(g.id);
                return g.butir.map((b) => (
                  <li key={`${g.id}-${b.id}`} data-baris data-kel={KELOMPOK[g.id]} className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between md:gap-6">
                    <div className="flex min-w-0 gap-3.5">
                      {kunciBersama.has(`${g.id}-${b.id}`) && <PilihBaris kunci={`${g.id}-${b.id}`} judul={b.judul} />}
                      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${merah ? "bg-lembut-bahaya text-bahaya" : "bg-lembut text-aksen"}`}>
                        <IkonPanel nama={IKON_GRUP[g.id]} />
                      </span>
                      <div className="min-w-0">
                        <p className={`text-isi font-semibold ${merah ? "text-bahaya" : "text-teks"}`}>{b.judul}</p>
                        {b.rincian && <p className="text-label break-words text-teks-2">{b.rincian}</p>}
                        <p className="mt-0.5 text-[12px] text-samar">
                          {g.judul} · {b.waktu}
                          {b.tautan && (
                            <>
                              {" · "}
                              <Link prefetch={false} href={b.tautan.href} target={b.tautan.href.startsWith("/api/") ? "_blank" : undefined} className="font-medium text-aksen hover:underline">
                                {b.tautan.label}
                              </Link>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="aksi-putusan flex shrink-0 flex-wrap items-start gap-2 pl-[54px] md:pl-0">
                      <Tindakan grup={g.id} id={b.id} />
                    </div>
                  </li>
                ));
              })}
            </DaftarPutusan>
            </div>
          )}
          {!kerjaDulu && pekerjaan}
        </div>

        <aside className="min-w-0 space-y-5">
          {dir ? (
            <>
              {kartuProyek}
              {kartuPanduan}
              <details className="rincian-hari">
                <summary className="min-h-11 cursor-pointer py-3 text-label font-medium text-aksen">Rincian lain hari ini</summary>
                <div className="space-y-5 pt-3">
                  {kartuAngka}
                  {rincian}
                </div>
              </details>
            </>
          ) : (
            <>
              {kartuPanduan}
              {kartuAngka}
              {kartuProyek}
              {rincian}
            </>
          )}
        </aside>
      </div>
    </>
  );
}
