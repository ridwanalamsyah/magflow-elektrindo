import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormTiket } from "@/components/portal/form-tiket";
import { TombolUnduh } from "@/components/kantor/unduh";
import { TandaTanganBast } from "@/components/portal/tanda-tangan-bast";
import { ProgresMiring } from "@/components/ui-moments";
import { Angka, Kosong, Lencana, type Nada } from "@/components/kantor/ui";
import { IkonPortal, NavPortal, type BagianPortal } from "@/components/portal/nav-portal";
import { Logo } from "@/components/logo";
import { TombolKeluar } from "@/components/web/tombol-keluar";
import {
  formatJam,
  formatRupiah,
  formatRupiahRingkas,
  formatTanggalPendek,
} from "@/lib/format";
import { GalatApi } from "@/lib/server/konteks";
import { muatPortal, type DataPortal } from "@/lib/server/portal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Portal Klien — PT. Magflow Elektrindo Persada",
  robots: { index: false },
};

const LABEL_INVOICE: Record<string, { teks: string; nada: Nada }> = {
  terkirim: { teks: "Menunggu pembayaran", nada: "peringatan" },
  lunas: { teks: "Lunas", nada: "baik" },
  lewat_tempo: { teks: "Lewat jatuh tempo", nada: "bahaya" },
};
const LABEL_TIKET: Record<string, { teks: string; nada: Nada }> = {
  terbuka: { teks: "Terbuka", nada: "peringatan" },
  ditangani: { teks: "Sedang ditangani", nada: "aksen" },
  selesai: { teks: "Selesai", nada: "baik" },
};

function inisial(nama: string) {
  return (
    nama
      .split("·")[0]
      .split(/\s+/)
      .filter((k) => /^[A-Za-z0-9]/.test(k))
      .slice(0, 2)
      .map((k) => k[0].toUpperCase())
      .join("") || "K"
  );
}

function Bagian({
  id,
  judul,
  ikon,
  keterangan,
  children,
  aksi,
}: {
  id?: string;
  judul: string;
  ikon?: string;
  keterangan?: string;
  children: React.ReactNode;
  aksi?: React.ReactNode;
}) {
  return (
    <section id={id} className="kartu min-w-0 scroll-mt-32 p-5 sm:p-6 lg:scroll-mt-24">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {ikon && (
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#EAF0F9] text-aksen">
              <IkonPortal nama={ikon} />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="text-isi-lg leading-tight font-semibold text-teks">{judul}</h2>
            {keterangan && <p className="mt-0.5 text-label text-samar">{keterangan}</p>}
          </div>
        </div>
        {aksi}
      </div>
      {children}
    </section>
  );
}

export default async function PortalKlien({
  searchParams,
}: {
  searchParams: Promise<{ proyek?: string; ttd?: string }>;
}) {
  const { proyek, ttd } = await searchParams;
  let d: DataPortal;
  try {
    d = await muatPortal(proyek);
  } catch (e) {
    if (e instanceof GalatApi && (e.status === 401 || e.status === 403))
      redirect("/portal-masuk?tab=klien");
    throw e;
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-garis bg-kartu/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/portal" className="flex min-w-0 items-center gap-2.5" aria-label="Portal Klien">
            <Logo className="h-6 w-auto shrink-0" />
            <span className="leading-tight">
              <span className="block text-[13px] font-semibold tracking-tight text-teks">Magflow</span>
              <span className="block text-[11px] text-samar">Portal Klien</span>
            </span>
          </Link>
          <div className="flex min-w-0 items-center gap-3">
            {d.internal && (
              <Link href="/kantor" className="hidden rounded-lg px-3 py-1.5 text-label font-medium text-aksen hover:bg-aksen/[0.06] sm:inline-block">
                Panel Kantor
              </Link>
            )}
            <span className="hidden min-w-0 text-right md:block">
              <span className="block truncate text-label font-medium text-teks">{d.nama.split("·")[0].trim()}</span>
              {d.nama.includes("·") && <span className="block truncate text-[12px] text-samar">{d.nama.split("·").slice(1).join("·").trim()}</span>}
            </span>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-aksen text-[12px] font-semibold text-white" aria-hidden>
              {inisial(d.nama)}
            </span>
            <TombolKeluar className="rounded-lg px-2 py-1.5 hover:bg-latar" />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-5 pb-16 sm:px-6 sm:pt-7">
        {d.proyekDaftar.length > 1 && (
          <nav
            aria-label="Pilih proyek"
            className="geser-pudar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
          >
            <div className="flex w-max gap-2">
              {d.proyekDaftar.map((p) => {
                const aktif = p.id === d.proyek?.id;
                return (
                  <Link
                    key={p.id}
                    href={`/portal?proyek=${p.id}`}
                    aria-current={aktif ? "page" : undefined}
                    className={`block max-w-[17rem] truncate rounded-[8px] border px-3.5 py-1.5 text-label transition-colors ${
                      aktif
                        ? "border-pita bg-pita text-white"
                        : "border-garis bg-kartu text-teks-2 hover:border-zinc-300"
                    }`}
                  >
                    {p.nama}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}

        {!d.proyek ? (
          <section className="kartu flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-[#EAF0F9] text-aksen">
              <IkonPortal nama="proyek" className="size-7" />
            </span>
            <h1 className="text-isi-lg font-semibold text-teks">Belum ada proyek yang tertaut ke akun ini</h1>
            <p className="max-w-md text-label text-teks-2">
              Hubungi project manager Magflow yang menangani pekerjaan Anda agar akun ini ditautkan ke proyek.
            </p>
          </section>
        ) : (
          <IsiProyek key={d.proyek.id} d={d} ttd={ttd} />
        )}
      </main>
    </>
  );
}

function IsiProyek({ d, ttd }: { d: DataPortal; ttd?: string }) {
  const p = d.proyek!;
  const menunggu = d.bast.filter((b) => b.status === "menunggu_ttd");
  const riwayatBast = d.bast.filter((b) => b.status === "ditandatangani");
  const baruTtd = ttd ? riwayatBast.find((b) => b.id === ttd) : undefined;
  const totalProduksi = d.produksi.reduce((n, r) => n + r.produksi, 0);
  const totalTarget = d.produksi.reduce((n, r) => n + r.target, 0);
  const maksBatang = Math.max(1, ...d.produksi.map((r) => Math.max(r.produksi, r.target)));
  const belumBayar = d.invoice.filter((i) => i.status === "terkirim" || i.status === "lewat_tempo");
  const lewatTempo = d.invoice.some((i) => i.status === "lewat_tempo");
  const tiketAktif = d.tiket.filter((t) => t.status !== "selesai").length;
  const adaTagihan = riwayatBast.length > 0 || d.invoice.length > 0;

  const bagian: BagianPortal[] = [
    { id: "ringkasan", label: "Ringkasan", ikon: "hari-ini" },
    ...(menunggu.length ? [{ id: "tanda-tangan", label: "Tanda tangan", ikon: "ttd", jumlah: menunggu.length }] : []),
    { id: "lapangan", label: "Kabar lapangan", ikon: "lapangan" },
    { id: "layanan", label: "Layanan", ikon: "layanan", jumlah: tiketAktif || undefined },
    { id: "dokumen", label: "Dokumen uji", ikon: "dokumen" },
    ...(adaTagihan ? [{ id: "tagihan", label: "Tagihan & BAST", ikon: "keuangan" }] : []),
    ...(d.produksi.length ? [{ id: "produksi", label: "Produksi surya", ikon: "surya" }] : []),
  ];

  return (
    <div className="lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-8">
      <NavPortal bagian={bagian} />
      <div className="halaman-masuk min-w-0 space-y-5">
        <section id="ringkasan" className="sambutan scroll-mt-32 rounded-kartu lg:scroll-mt-24">
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-6 p-6 sm:p-8">
            <div className="max-w-lg min-w-[16rem] flex-1 space-y-2">
              <p className="text-label text-white/60">
                {p.kode} · {p.klien}
              </p>
              <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.01em] sm:text-[30px]">{p.nama}</h1>
              {(p.mulai || p.selesai) && (
                <p className="text-label text-white/70">
                  {p.mulai && p.selesai
                    ? `${formatTanggalPendek(p.mulai)} sampai ${formatTanggalPendek(p.selesai)}`
                    : p.mulai
                      ? `Mulai ${formatTanggalPendek(p.mulai)}`
                      : `Target selesai ${formatTanggalPendek(p.selesai!)}`}
                </p>
              )}
            </div>
            <div className="w-full sm:ml-auto sm:w-56">
              {d.progres === null ? (
                <p className="text-label text-white/70">Progres tampil setelah laporan harian pertama diperiksa.</p>
              ) : (
                <>
                  <p className="text-[12px] tracking-wide text-white/60 uppercase sm:text-right">Progres pekerjaan</p>
                  <p className="mt-1 text-[44px] leading-none font-semibold tabular-nums sm:text-right">{d.progres}%</p>
                  <ProgresMiring persen={d.progres} className="mt-3 bg-white/15" />
                  {d.progresDiperbarui && (
                    <p className="mt-2 text-[12px] text-white/60 sm:text-right">
                      Diperbarui {formatTanggalPendek(d.progresDiperbarui, false)}, {formatJam(d.progresDiperbarui)} WIB
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
          {d.sites.length > 1 && (
            <div className="relative z-10 grid gap-px border-t border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
              {d.sites.map((s) => (
                <div key={s.id} className="bg-pita/95 px-6 py-3.5">
                  <div className="flex items-baseline justify-between gap-3 text-label">
                    <span className="truncate text-white/80">{s.nama}</span>
                    <span className="font-medium tabular-nums">{s.progres === null ? "—" : `${s.progres}%`}</span>
                  </div>
                  {s.progres !== null && <ProgresMiring persen={s.progres} className="mt-2 !h-1 bg-white/15" />}
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="kartu flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="min-w-0">
            <p className="text-label font-medium text-teks">Dokumen proyek</p>
            <p className="text-[12px] text-samar">Laporan resmi berkop Magflow, siap dicetak atau diteruskan ke atasan Anda.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <TombolUnduh href={`/api/dokumen/proyek/${p.id}`} jenis="pdf" label="Laporan kemajuan proyek" kecil />
            {d.produksi.length > 0 && <TombolUnduh href={`/api/dokumen/plts/${p.id}`} jenis="pdf" label="Laporan produksi PLTS" kecil />}
          </div>
        </div>

        <div className="bertahap grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" style={{ "--jeda": "120ms" } as React.CSSProperties}>
          <Angka label="Nilai kontrak" nilai={formatRupiahRingkas(p.nilaiKontrak)} ikon="uang" nada="aksen" ket={`${riwayatBast.length} serah terima selesai`} />
          <Angka
            label="Belum dibayar"
            nilai={formatRupiahRingkas(belumBayar.reduce((n, i) => n + i.nominal, 0))}
            ikon="uang"
            nada={lewatTempo ? "bahaya" : belumBayar.length ? "peringatan" : "baik"}
            ket={belumBayar.length ? `${belumBayar.length} tagihan${lewatTempo ? ", ada yang lewat tempo" : ""}` : "Tidak ada tagihan terbuka"}
          />
          <Angka label="Tiket layanan aktif" nilai={tiketAktif} ikon="antrean" nada={tiketAktif ? "peringatan" : "baik"} ket={tiketAktif ? "Sedang kami tangani" : "Tidak ada gangguan"} />
          <Angka label="Dokumen uji" nilai={d.dokumenUji.length} ikon="laporan" nada="aksen" ket={`${d.dokumenUji.filter((u) => u.lulus).length} lulus`} />
        </div>

        {baruTtd && (
          <p role="status" className="flex items-center gap-3 rounded-kartu border border-baik/20 bg-[#E8F5EC] px-4 py-3 text-label text-baik">
            <svg viewBox="0 0 20 20" aria-hidden className="size-5 shrink-0">
              <path className="kabar-centang" d="M5 10.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {baruTtd.nomor} sudah Anda tandatangani. Terima kasih, tagihan termin {baruTtd.terminPersen}% akan dikirim bagian keuangan.
          </p>
        )}

        {menunggu.length > 0 && (
          <Bagian id="tanda-tangan" ikon="ttd" judul="Menunggu tanda tangan Anda" keterangan="Berita acara serah terima yang diajukan tim proyek.">
            <ul className="space-y-3">
              {menunggu.map((b) => (
                <li key={b.id} className="flex flex-col gap-3 rounded-daftar border border-aksen/25 bg-[#F3F6FB] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-isi font-medium text-teks">{b.judul}</p>
                    <p className="text-label text-teks-2">
                      {b.nomor} · termin {b.terminPersen}% · {formatRupiah(b.nilaiTermin)}
                    </p>
                    <p className="mt-0.5 text-[12px] text-samar">Diajukan {formatTanggalPendek(b.diajukanAt)}</p>
                  </div>
                  {d.bolehTandaTangan ? (
                    <TandaTanganBast key={b.id} bast={b} namaAwal={d.internal ? "" : d.nama.split("·")[0].trim()} />
                  ) : (
                    <span className="text-label text-samar">Ditandatangani oleh perwakilan klien</span>
                  )}
                </li>
              ))}
            </ul>
          </Bagian>
        )}

        <div className="grid gap-5 xl:grid-cols-5">
          <div className="min-w-0 xl:col-span-3">
            <Bagian id="lapangan" ikon="lapangan" judul="Kabar dari lapangan" keterangan="Laporan harian yang sudah diperiksa tim proyek.">
              {d.kabar.length === 0 ? (
                <Kosong>Belum ada laporan harian yang diperiksa untuk proyek ini.</Kosong>
              ) : (
                <ol className="relative space-y-5 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-garis">
                  {d.kabar.map((k, i) => (
                    <li key={k.id} className="relative flex gap-4 pl-6">
                      <span
                        aria-hidden
                        className={`absolute top-1.5 left-0 size-[11px] rounded-full ring-4 ring-kartu ${i === 0 ? "bg-aksen" : "bg-garis"}`}
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-[12px] text-samar">
                          {formatTanggalPendek(k.tanggal, false)} · {k.site}
                          {k.pelapor ? ` · ${k.pelapor}` : ""}
                        </p>
                        <p className="text-isi text-teks">{k.uraian}</p>
                        <Lencana nada="aksen">Progres {k.progres}%</Lencana>
                      </div>
                      {k.foto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={k.foto} alt={`Foto lapangan ${k.site}`} loading="lazy" className="h-16 w-20 shrink-0 rounded-lg bg-latar object-cover" />
                      ) : null}
                    </li>
                  ))}
                </ol>
              )}
            </Bagian>
          </div>

          <div className="min-w-0 space-y-5 xl:col-span-2">
            <Bagian id="layanan" ikon="layanan" judul="Layanan & gangguan" keterangan="Tim merespons paling lambat 4 jam.">
              <div className="space-y-4">
                {d.tiket.length > 0 && (
                  <ul className="divide-y divide-garis">
                    {d.tiket.slice(0, 5).map((t) => {
                      const st = LABEL_TIKET[t.status] ?? { teks: t.status, nada: "netral" as Nada };
                      return (
                        <li key={t.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0">
                          <div className="min-w-0">
                            <p className="text-label text-teks">{t.judul}</p>
                            <p className="text-[12px] text-samar">
                              {formatTanggalPendek(t.dibuat, false)}
                              {t.teknisi ? ` · ${t.teknisi}` : ""}
                            </p>
                          </div>
                          <Lencana nada={st.nada}>{st.teks}</Lencana>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <FormTiket projectId={p.id} />
              </div>
            </Bagian>
          </div>
        </div>

        <Bagian id="dokumen" ikon="dokumen" judul="Dokumen uji" keterangan="Setiap dokumen dapat diperiksa keasliannya lewat kode QR.">
          {d.dokumenUji.length === 0 ? (
            <Kosong>Belum ada laporan uji untuk proyek ini.</Kosong>
          ) : (
            <ul className="-mx-2 grid grid-cols-1 gap-x-4 gap-y-0.5 md:grid-cols-2 [&>li]:min-w-0">
              {d.dokumenUji.map((u) => (
                <li key={u.kode}>
                  <Link
                    href={`/verifikasi/${encodeURIComponent(u.kode)}`}
                    className="group flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-latar"
                  >
                    <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${u.lulus ? "bg-[#E8F5EC] text-baik" : "bg-[#FDECEC] text-bahaya"}`}>
                      <IkonPortal nama="dokumen" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-label font-medium text-teks">{u.judul}</span>
                      <span className="block text-[12px] text-samar">
                        {u.kode} · {formatTanggalPendek(u.tanggal)} · {u.lulus ? "Lulus" : "Tidak lulus"}
                      </span>
                    </span>
                    <svg viewBox="0 0 20 20" aria-hidden className="size-4 shrink-0 text-samar transition-transform group-hover:translate-x-0.5 group-hover:text-aksen">
                      <path d="M7.5 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Bagian>


        {(d.dokProyek.length > 0 || d.mingguan.length > 0) && (
          <Bagian id="arsip" ikon="dokumen" judul="Dokumen serah terima & laporan mingguan" keterangan="As-built drawing, manual, dan laporan kemajuan mingguan yang dikirim tim proyek.">
            <ul className="-mx-2 grid grid-cols-1 gap-x-4 gap-y-0.5 md:grid-cols-2">
              {d.dokProyek.map((x) => (
                <li key={x.id}>
                  <a href={`/api/portal/berkas/${x.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-latar">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#EAF0F9] text-aksen">
                      <IkonPortal nama="dokumen" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-label font-medium text-teks">{x.judul}</span>
                      <span className="block text-[12px] text-samar">
                        {{ as_built: "As-built", gambar: "Gambar kerja", manual: "Manual", sertifikat: "Sertifikat", lainnya: "Dokumen" }[x.jenis] ?? "Dokumen"} · {formatTanggalPendek(x.tanggal)}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
              {d.mingguan.map((m) => (
                <li key={m}>
                  <a href={`/api/dokumen/proyek/${p.id}?minggu=${m}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-latar">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#E8F5EC] text-baik">
                      <IkonPortal nama="dokumen" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-label font-medium text-teks">Laporan mingguan</span>
                      <span className="block text-[12px] text-samar">Minggu mulai {formatTanggalPendek(m)} · PDF</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Bagian>
        )}

        {d.aset.length > 0 && (
          <Bagian id="aset" ikon="layanan" judul="Aset terpasang & garansi" keterangan="Peralatan yang kami pasang, masa garansi, dan riwayat pengujiannya.">
            <ul className="divide-y divide-garis">
              {d.aset.map((a) => {
                const habis = a.garansiSampai ? a.garansiSampai < new Date().toISOString().slice(0, 10) : false;
                return (
                  <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-label font-medium text-teks">{a.nama}</p>
                      {a.keterangan && <p className="text-[12px] text-samar">{a.keterangan}</p>}
                      {a.uji.length > 0 && (
                        <p className="mt-1 text-[12px] text-teks-2">
                          Uji terakhir:{" "}
                          <Link className="text-aksen hover:underline" href={`/verifikasi/${encodeURIComponent(a.uji[0].kode)}`}>
                            {a.uji[0].judul}
                          </Link>{" "}
                          ({formatTanggalPendek(a.uji[0].tanggal)}, {a.uji[0].lulus ? "lulus" : "tidak lulus"}){a.uji.length > 1 ? ` · ${a.uji.length} riwayat uji` : ""}
                        </p>
                      )}
                    </div>
                    <span className={`rounded-[6px] px-2.5 py-1 text-[12px] font-medium ${!a.garansiSampai ? "bg-latar text-samar" : habis ? "bg-latar text-teks-2" : "bg-[#E8F5EC] text-baik"}`}>
                      {!a.garansiSampai ? "Tanpa data garansi" : habis ? `Garansi habis ${formatTanggalPendek(a.garansiSampai)}` : `Garansi s.d. ${formatTanggalPendek(a.garansiSampai)}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Bagian>
        )}

        {adaTagihan && (
          <div id="tagihan" className="grid scroll-mt-32 gap-5 lg:scroll-mt-24 xl:grid-cols-2">
            <Bagian ikon="keuangan" judul="Tagihan">
              {d.invoice.length === 0 ? (
                <Kosong>Belum ada tagihan yang diterbitkan.</Kosong>
              ) : (
                <ul className="divide-y divide-garis">
                  {d.invoice.map((i) => {
                    const st = LABEL_INVOICE[i.status] ?? { teks: i.status, nada: "netral" as Nada };
                    return (
                      <li key={i.nomor} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="min-w-0 truncate text-label font-medium text-teks">{i.nomor}</p>
                          <span className="shrink-0 text-label font-semibold text-teks tabular-nums">{formatRupiah(i.nominal)}</span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                          <p className="min-w-0 truncate text-[12px] text-samar">
                            {i.keterangan ? `${i.keterangan} · ` : ""}jatuh tempo {formatTanggalPendek(i.jatuhTempo)}
                          </p>
                          <Lencana nada={st.nada}>{st.teks}</Lencana>
                        </div>
                        {i.pdf && (
                          <div className="mt-2">
                            <TombolUnduh href={`/api/dokumen/invoice/${i.id}`} jenis="pdf" label="Invoice PDF" kecil />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Bagian>
            <Bagian ikon="ttd" judul="Riwayat serah terima">
              {riwayatBast.length === 0 ? (
                <Kosong>Belum ada BAST yang ditandatangani.</Kosong>
              ) : (
                <ul className="divide-y divide-garis">
                  {riwayatBast.map((b) => (
                    <li key={b.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="min-w-0 truncate text-label font-medium text-teks">{b.judul}</p>
                        <Lencana nada="baik">Termin {b.terminPersen}%</Lencana>
                      </div>
                      <p className="mt-0.5 text-[12px] text-samar">
                        {b.nomor}
                        {b.ditandatanganiAt ? ` · ${formatTanggalPendek(b.ditandatanganiAt)}` : ""}
                        {b.penandatangan ? ` · ${b.penandatangan}` : ""}
                      </p>
                      <div className="mt-2">
                        <TombolUnduh href={`/api/dokumen/bast/${b.id}`} jenis="pdf" label="BAST PDF" kecil />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Bagian>
          </div>
        )}

        {d.produksi.length > 0 && (
          <Bagian
            id="produksi"
            ikon="surya"
            judul="Produksi listrik surya"
            keterangan={`${d.produksi.length} bulan terakhir · ${totalProduksi.toLocaleString("id-ID")} kWh · hemat ${formatRupiahRingkas(
              d.produksi.reduce((n, r) => n + r.hemat, 0),
            )} · ${d.produksi.reduce((n, r) => n + r.co2, 0).toLocaleString("id-ID", { maximumFractionDigits: 1 })} ton CO₂`}
            aksi={
              totalTarget > 0 ? (
                <Lencana nada={totalProduksi >= totalTarget ? "baik" : "peringatan"}>{Math.round((totalProduksi / totalTarget) * 100)}% dari target</Lencana>
              ) : null
            }
          >
            <div className="flex h-44 items-end gap-2 sm:gap-3" role="img" aria-label="Grafik produksi bulanan">
              {d.produksi.map((r) => (
                <div key={r.bulan} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[11px] text-teks-2 tabular-nums">
                    {(r.produksi / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}k
                  </span>
                  <div className="relative w-full max-w-10 flex-1">
                    <div
                      className="batang-tumbuh absolute inset-x-0 bottom-0 rounded-t-md bg-aksen"
                      style={{ height: `${(r.produksi / maksBatang) * 100}%` }}
                      title={`${r.produksi.toLocaleString("id-ID")} kWh`}
                    />
                    {r.target > 0 && (
                      <div className="absolute inset-x-0 border-t-2 border-dashed border-logo-merah/60" style={{ bottom: `${(r.target / maksBatang) * 100}%` }} />
                    )}
                  </div>
                  <span className="text-[11px] text-samar">
                    {new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "Asia/Jakarta" }).format(new Date(`${r.bulan}T12:00:00+07:00`))}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-center gap-2 text-[12px] text-samar">
              <span className="inline-block w-5 border-t-2 border-dashed border-logo-merah/60" aria-hidden /> target bulanan
            </p>
          </Bagian>
        )}
      </div>
    </div>
  );
}
