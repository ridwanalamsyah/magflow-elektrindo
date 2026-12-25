import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BuktiBayar } from "@/components/portal/bukti-bayar";
import { FormTiket } from "@/components/portal/form-tiket";
import { TombolUnduh } from "@/components/kantor/unduh";
import { PemberitahuanPortal } from "@/components/portal/pemberitahuan";
import { TandaTanganBast } from "@/components/portal/tanda-tangan-bast";
import { SetujuiUbah } from "@/components/portal/setujui-ubah";
import { NilaiKerja } from "@/components/portal/nilai-kerja";
import { PerangkatMasuk } from "@/components/web/perangkat-masuk";
import { ProgresMiring } from "@/components/ui-moments";
import { Angka, Kosong, Lencana, Saring, type Nada } from "@/components/kantor/ui";
import { IkonPortal, IsiPortal, type BagianPortal, type TabPortal } from "@/components/portal/nav-portal";
import { Logo } from "@/components/logo";
import { GantiSandi } from "@/components/web/ganti-sandi";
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
  className = "",
  kel,
}: {
  id?: string;
  /** Tab ponsel tempat bagian ini tampil. */
  kel?: string;
  judul: string;
  ikon?: string;
  keterangan?: string;
  children: React.ReactNode;
  aksi?: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} data-kel={kel} className={`kartu min-w-0 scroll-mt-24 p-5 sm:p-6 ${className}`}>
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
    if (e instanceof GalatApi && e.kode === "perlu_dua_langkah") redirect("/pengaman");
    if (e instanceof GalatApi && e.kode === "investor") redirect("/investor");
    if (e instanceof GalatApi && (e.status === 401 || e.status === 403))
      redirect("/portal-masuk?tab=klien");
    throw e;
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-garis bg-kartu/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/portal" className="flex min-w-0 items-center gap-2.5">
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
              <span className="line-clamp-2 text-label font-medium text-teks">{d.nama.split("·")[0].trim()}</span>
              {d.nama.includes("·") && <span className="block truncate text-[12px] text-samar">{d.nama.split("·").slice(1).join("·").trim()}</span>}
            </span>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-aksen text-[12px] font-semibold text-white" aria-hidden>
              {inisial(d.nama)}
            </span>
            {!d.internal && <PemberitahuanPortal daftar={d.notif} />}
            <TombolKeluar className="rounded-lg px-2 py-1.5 hover:bg-latar" />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-5 pb-28 lg:pb-16 sm:px-6 sm:pt-7">
        {d.proyekDaftar.length > 1 && (
          <Saring
            label="Pilih proyek"
            aktif={d.proyek?.id ?? ""}
            item={d.proyekDaftar.map((p) => ({ id: p.id, label: p.nama, href: `/portal?proyek=${p.id}` }))}
          />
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

const TAHAP_AWAL = 6;

/** Tahap pekerjaan dengan target tanggal dan progres masing-masing. */
function JadwalProyek({ j }: { j: NonNullable<DataPortal["jadwal"]> }) {
  // Yang sudah selesai lama tidak perlu memenuhi layar; tetap bisa dibuka.
  const aktif = j.tahap.filter((t) => t.keadaan !== "selesai");
  const utama = (aktif.length ? aktif : j.tahap).slice(0, TAHAP_AWAL);
  const lainnya = j.tahap.filter((t) => !utama.includes(t));
  const baris = (t: (typeof j.tahap)[number]) => (
    <li key={t.id} className="grid gap-x-6 gap-y-2 py-3.5 sm:grid-cols-[minmax(0,1fr)_200px] sm:items-center">
      <div className="min-w-0">
        <p className="text-isi font-medium text-teks">{t.nama}</p>
        <p className={`text-label ${t.keadaan === "lewat" ? "text-peringatan" : "text-samar"}`}>
          {t.keadaan === "lewat"
            ? `Target ${formatTanggalPendek(t.selesai)}, masih dikerjakan`
            : t.keadaan === "nanti"
              ? `Mulai ${formatTanggalPendek(t.mulai)}`
              : `${formatTanggalPendek(t.mulai, false)} sampai ${formatTanggalPendek(t.selesai)}`}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="h-1.5 flex-1 overflow-hidden rounded-[3px] bg-latar">
          <span className={`block h-full rounded-[3px] ${t.keadaan === "selesai" ? "bg-baik" : "bg-aksen"}`} style={{ width: `${t.progres}%` }} />
        </span>
        <span className="w-14 text-right text-label font-semibold text-teks tabular-nums">{t.keadaan === "selesai" ? "Selesai" : `${t.progres}%`}</span>
      </div>
    </li>
  );
  return (
    <Bagian id="jadwal" kel="ringkasan" ikon="proyek" judul="Jadwal pekerjaan" keterangan={`${j.selesai} dari ${j.tahap.length} tahap selesai${j.berikutnya ? `. Berikutnya ${j.berikutnya.nama}, ${formatTanggalPendek(j.berikutnya.mulai, false)}` : ""}.`}>
      <div className="relative mb-3 pt-1" role="img" aria-label={`Realisasi ${j.realisasi} persen, rencana sampai hari ini ${j.rencana} persen`}>
        <div className="relative h-2 rounded-[4px] bg-latar">
          <span className="absolute inset-y-0 left-0 rounded-[4px] bg-aksen" style={{ width: `${j.realisasi}%` }} />
          <span className="absolute -inset-y-1 w-[2px] rounded-[1px] bg-teks" style={{ left: `calc(${Math.min(j.rencana, 100)}% - 1px)` }} />
        </div>
        <div className="mt-2.5 flex flex-wrap justify-between gap-x-6 gap-y-1 text-label text-teks-2">
          <span>
            Selesai menurut tahap <span className="font-semibold text-teks tabular-nums">{j.realisasi}%</span>
          </span>
          <span>
            Rencana sampai hari ini <span className="font-semibold text-teks tabular-nums">{j.rencana}%</span>
          </span>
        </div>
      </div>
      <ul className="divide-y divide-garis">{utama.map(baris)}</ul>
      {lainnya.length > 0 && (
        <details className="mt-1 border-t border-garis pt-3">
          <summary className="cursor-pointer py-1 text-label font-medium text-aksen">Lihat {lainnya.length} tahap lainnya</summary>
          <ul className="divide-y divide-garis">{lainnya.map(baris)}</ul>
        </details>
      )}
    </Bagian>
  );
}

function IsiProyek({ d, ttd }: { d: DataPortal; ttd?: string }) {
  const p = d.proyek!;
  const menunggu = d.bast.filter((b) => b.status === "menunggu_ttd");
  const ubahMenunggu = d.ubah.filter((u) => u.status === "diajukan");
  const perluAnda = menunggu.length + ubahMenunggu.length;
  const riwayatBast = d.bast.filter((b) => b.status === "ditandatangani");
  // Penilaian cukup diminta untuk serah terima terbaru.
  const mintaNilai = riwayatBast.find((b) => b.ditandatanganiAt && Date.now() - Date.parse(b.ditandatanganiAt) < 60 * 86_400_000)?.id;
  const baruTtd = ttd ? riwayatBast.find((b) => b.id === ttd) : undefined;
  const totalProduksi = d.produksi.reduce((n, r) => n + r.produksi, 0);
  const totalTarget = d.produksi.reduce((n, r) => n + r.target, 0);
  const maksBatang = Math.max(1, ...d.produksi.map((r) => Math.max(r.produksi, r.target)));
  const belumBayar = d.invoice.filter((i) => i.status === "terkirim" || i.status === "lewat_tempo");
  const lewatTempo = d.invoice.some((i) => i.status === "lewat_tempo");
  const tiketAktif = d.tiket.filter((t) => t.status !== "selesai").length;
  const adaTagihan = riwayatBast.length > 0 || d.invoice.length > 0;

  const kabarFoto = d.kabar.find((k) => k.foto);
  const totalBelumBayar = belumBayar.reduce((n, i) => n + i.sisa, 0);

  const bagian: BagianPortal[] = [
    { id: "ringkasan", label: "Ringkasan", ikon: "hari-ini", tab: "ringkasan" },
    ...(menunggu.length ? [{ id: "tanda-tangan", label: "Tanda tangan", ikon: "ttd", jumlah: menunggu.length, tab: "ringkasan" }] : []),
    ...(d.ubah.length ? [{ id: "tambah-kurang", label: "Tambah kurang", ikon: "opname", jumlah: ubahMenunggu.length || undefined, tab: "ringkasan" }] : []),
    ...(d.jadwal ? [{ id: "jadwal", label: "Jadwal", ikon: "proyek", tab: "ringkasan" }] : []),
    { id: "lapangan", label: "Kabar lapangan", ikon: "lapangan", tab: "kabar" },
    ...(adaTagihan ? [{ id: "tagihan", label: "Tagihan & BAST", ikon: "keuangan", tab: "tagihan" }] : []),
    { id: "dokumen", label: "Dokumen", ikon: "dokumen", tab: "dokumen" },
    ...(d.produksi.length ? [{ id: "produksi", label: "Produksi surya", ikon: "surya", tab: "ringkasan" }] : []),
    { id: "layanan", label: "Bantuan", ikon: "layanan", jumlah: tiketAktif || undefined, tab: "bantuan" },
    ...(d.internal ? [] : [{ id: "akun", label: "Keamanan akun", ikon: "dokumen", tab: "bantuan" }]),
  ];
  const tab: TabPortal[] = [
    { id: "ringkasan", label: "Ringkasan", ikon: "hari-ini", jumlah: perluAnda || undefined },
    { id: "kabar", label: "Kabar", ikon: "lapangan" },
    ...(adaTagihan ? [{ id: "tagihan", label: "Tagihan", ikon: "keuangan" }] : []),
    { id: "dokumen", label: "Dokumen", ikon: "dokumen" },
    { id: "bantuan", label: "Bantuan", ikon: "layanan", jumlah: tiketAktif || undefined },
  ];

  return (
    <IsiPortal bagian={bagian} tab={tab}>
        <section id="ringkasan" data-kel="ringkasan" className="kartu scroll-mt-24 overflow-hidden">
          <div className={kabarFoto ? "grid md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]" : ""}>
            <div className={`p-5 sm:p-8 ${kabarFoto ? "" : "md:flex md:items-end md:justify-between md:gap-12"}`}>
              <div className="min-w-0">
              <p className="text-label text-samar">
                {p.kode} · {p.klien}
              </p>
              <h1 className="mt-1.5 text-[24px] leading-tight font-semibold tracking-[-0.02em] text-balance text-teks sm:text-[30px]">{p.nama}</h1>
              {(p.mulai || p.selesai) && (
                <p className="mt-2 text-label text-teks-2">
                  {p.mulai && p.selesai
                    ? `${formatTanggalPendek(p.mulai)} sampai ${formatTanggalPendek(p.selesai)}`
                    : p.mulai
                      ? `Mulai ${formatTanggalPendek(p.mulai)}`
                      : `Target selesai ${formatTanggalPendek(p.selesai!)}`}
                </p>
              )}
              </div>
              {d.progres === null ? (
                <p className="mt-6 text-label text-teks-2">Progres tampil setelah laporan harian pertama diperiksa.</p>
              ) : (
                <div className={`mt-6 max-w-sm ${kabarFoto ? "" : "md:mt-0 md:w-80 md:shrink-0"}`}>
                  <div className="flex items-end justify-between gap-4">
                    <p className="text-[52px] leading-none font-semibold tracking-[-0.04em] text-teks tabular-nums">{d.progres}%</p>
                    <p className="pb-1 text-right text-label text-teks-2">
                      pekerjaan selesai
                      {d.progresDiperbarui && (
                        <span className="block text-[12px] text-samar">
                          {formatTanggalPendek(d.progresDiperbarui, false)}, {formatJam(d.progresDiperbarui)} WIB
                        </span>
                      )}
                    </p>
                  </div>
                  <ProgresMiring persen={d.progres} className="mt-4 bg-latar" />
                </div>
              )}
            </div>
            {kabarFoto && (
              <figure className="relative min-h-52 bg-latar md:min-h-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={kabarFoto.foto!} alt={`Foto lapangan ${kabarFoto.site}`} className="absolute inset-0 size-full object-cover" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-5 pt-12 pb-4 text-label text-white">
                  {kabarFoto.site}, {formatTanggalPendek(kabarFoto.tanggal, false)}
                </figcaption>
              </figure>
            )}
          </div>
          {d.sites.length > 1 && (
            <ul className="grid gap-x-8 gap-y-4 border-t border-garis px-5 py-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-3">
              {d.sites.map((s) => (
                <li key={s.id} className="min-w-0">
                  <div className="flex items-baseline justify-between gap-3 text-label">
                    <span className="truncate text-teks-2">{s.nama}</span>
                    <span className="font-semibold text-teks tabular-nums">{s.progres === null ? "–" : `${s.progres}%`}</span>
                  </div>
                  {s.progres !== null && <ProgresMiring persen={s.progres} className="mt-2 !h-1 bg-latar" />}
                </li>
              ))}
            </ul>
          )}
        </section>

        {baruTtd && (
          <p role="status" data-kel="ringkasan" className="flex items-center gap-3 rounded-kartu border border-baik/20 bg-[#E8F5EC] px-4 py-3 text-label text-baik">
            <svg viewBox="0 0 20 20" aria-hidden className="size-5 shrink-0">
              <path className="kabar-centang" d="M5 10.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {baruTtd.nomor} sudah Anda tandatangani. Terima kasih, tagihan termin {baruTtd.terminPersen}% akan dikirim bagian keuangan.
          </p>
        )}

        {menunggu.length > 0 && (
          <Bagian id="tanda-tangan" kel="ringkasan" ikon="ttd" judul="Menunggu tanda tangan Anda" keterangan="Berita acara serah terima yang diajukan tim proyek.">
            <ul className="space-y-3">
              {menunggu.map((b) => (
                <li key={b.id} className="flex flex-col gap-4 rounded-daftar bg-[#F3F6FB] p-4 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <p className="text-isi font-medium text-teks">{b.judul}</p>
                    <p className="text-label text-teks-2">
                      {b.nomor} · termin {b.terminPersen}% · {formatRupiah(b.nilaiTermin)}
                    </p>
                    <p className="mt-0.5 text-[12px] text-samar">Diajukan {formatTanggalPendek(b.diajukanAt)}</p>
                    {b.revisi !== null && (
                      <p className="mt-2 text-label text-teks-2">
                        <span className="font-medium text-teks">Sedang diperbaiki tim proyek.</span> Catatan Anda: {b.revisi}
                      </p>
                    )}
                  </div>
                  {b.revisi !== null ? (
                    <TombolUnduh href={`/api/dokumen/bast/${b.id}`} jenis="pdf" label="Baca BAST" buka besar />
                  ) : d.bolehTandaTangan ? (
                    <TandaTanganBast key={b.id} bast={b} namaAwal={d.internal ? "" : d.nama.split("·")[0].trim()} />
                  ) : (
                    <span className="text-label text-samar">Ditandatangani oleh perwakilan klien</span>
                  )}
                </li>
              ))}
            </ul>
          </Bagian>
        )}

        {d.ubah.length > 0 && (
          <Bagian id="tambah-kurang" kel="ringkasan" ikon="opname" judul="Pekerjaan tambah kurang" keterangan="Perubahan pekerjaan di luar kontrak awal. Nilai kontrak baru berubah setelah Anda setujui.">
            <ul className="divide-y divide-garis">
              {d.ubah.map((u) => (
                <li key={u.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <p className="text-isi font-medium text-teks">{u.judul}</p>
                    <p className="text-label text-teks-2 tabular-nums">
                      {u.nilai < 0 ? "−" : "+"}{formatRupiah(Math.abs(u.nilai))} sebelum PPN{u.hari ? `, waktu ${u.hari > 0 ? "bertambah" : "berkurang"} ${Math.abs(u.hari)} hari` : ""}
                    </p>
                    <p className="mt-0.5 text-[12px] text-samar">
                      {u.nomor} · {formatTanggalPendek(u.tanggal)}
                      {u.status === "disetujui" && u.penandatangan ? ` · disetujui ${u.penandatangan}` : ""}
                    </p>
                    {u.status === "ditolak" && u.catatan && <p className="mt-1.5 text-label text-teks-2">Alasan penolakan: {u.catatan}</p>}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {u.status !== "diajukan" && <Lencana nada={u.status === "disetujui" ? "baik" : "bahaya"}>{u.status === "disetujui" ? "Disetujui" : "Ditolak"}</Lencana>}
                    <TombolUnduh href={`/api/dokumen/kontrak_ubah/${u.id}`} jenis="pdf" label="Rincian" buka besar />
                    {u.status === "diajukan" && d.bolehTandaTangan && <SetujuiUbah ubah={u} namaAwal={d.internal ? "" : d.nama.split("·")[0].trim()} />}
                  </div>
                </li>
              ))}
            </ul>
          </Bagian>
        )}

        <div data-kel="ringkasan" className="bertahap grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <Angka label="Nilai kontrak" nilai={formatRupiahRingkas(p.nilaiKontrak)} ikon="uang" nada="aksen" ket={`${riwayatBast.length} serah terima selesai`} />
          <Angka
            label="Belum dibayar"
            nilai={formatRupiahRingkas(totalBelumBayar)}
            ikon="uang"
            nada={lewatTempo ? "bahaya" : belumBayar.length ? "peringatan" : "baik"}
            ket={belumBayar.length ? `${belumBayar.length} tagihan${lewatTempo ? ", ada yang lewat tempo" : ""}` : "Tidak ada tagihan terbuka"}
          />
          <Angka label="Tiket aktif" nilai={tiketAktif} ikon="antrean" nada={tiketAktif ? "peringatan" : "baik"} ket={tiketAktif ? "Sedang kami tangani" : "Tidak ada gangguan"} />
          <Angka label="Dokumen uji" nilai={d.dokumenUji.length} ikon="laporan" nada="aksen" ket={`${d.dokumenUji.filter((u) => u.lulus).length} lulus`} />
        </div>

        {d.jadwal && <JadwalProyek j={d.jadwal} />}

            <Bagian id="lapangan" kel="kabar" ikon="lapangan" judul="Kabar dari lapangan" keterangan="Laporan harian yang sudah diperiksa tim proyek.">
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

        {adaTagihan && (
          <div id="tagihan" data-kel="tagihan" className="grid scroll-mt-24 gap-5 xl:grid-cols-2">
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
                          <p className="min-w-0 text-label font-medium text-teks">{i.nomor}</p>
                          <span className="shrink-0 text-label font-semibold text-teks tabular-nums">{formatRupiah(i.nominal)}</span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                          <p className="min-w-0 text-[12px] text-samar">
                            {i.keterangan ? `${i.keterangan} · ` : ""}jatuh tempo {formatTanggalPendek(i.jatuhTempo)}
                          </p>
                          <Lencana nada={st.nada}>{st.teks}</Lencana>
                        </div>
                        {i.status !== "lunas" && i.sisa < i.nominal && <p className="mt-1.5 text-label text-teks-2">Sisa yang belum dibayar <span className="font-semibold text-teks tabular-nums">{formatRupiah(i.sisa)}</span></p>}
                        {i.bukti && i.status !== "lunas" && (
                          <p className="mt-1.5 text-label text-baik">Bukti transfer diterima {formatTanggalPendek(i.bukti, false)}, sedang kami cocokkan.</p>
                        )}
                        {(i.pdf || i.status !== "lunas") && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            {i.pdf && <TombolUnduh href={`/api/dokumen/invoice/${i.id}`} jenis="pdf" label="Invoice PDF" besar />}
                            {i.status !== "lunas" && <BuktiBayar invoiceId={i.id} nomor={i.nomor} sudahAda={Boolean(i.bukti)} />}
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
                        <p className="min-w-0 text-label font-medium text-teks">{b.judul}</p>
                        <Lencana nada="baik">Termin {b.terminPersen}%</Lencana>
                      </div>
                      <p className="mt-0.5 text-[12px] text-samar">
                        {b.nomor}
                        {b.ditandatanganiAt ? ` · ${formatTanggalPendek(b.ditandatanganiAt)}` : ""}
                        {b.penandatangan ? ` · ${b.penandatangan}` : ""}
                      </p>
                      <div className="mt-2">
                        <TombolUnduh href={`/api/dokumen/bast/${b.id}`} jenis="pdf" label="BAST PDF" besar />
                      </div>
                      {b.nilai !== null ? <p className="mt-2 text-label text-teks-2">Penilaian Anda: {b.nilai} dari 5. Terima kasih.</p> : !d.internal && d.bolehTandaTangan && b.id === mintaNilai ? <NilaiKerja bastId={b.id} judul={b.judul} /> : null}
                    </li>
                  ))}
                </ul>
              )}
            </Bagian>
          </div>
        )}

        <Bagian id="dokumen" kel="dokumen" ikon="dokumen" judul="Dokumen uji" keterangan="Hasil uji yang sudah diperiksa tim proyek. Keasliannya bisa dicek lewat kode QR.">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <TombolUnduh href={`/api/dokumen/proyek/${p.id}`} jenis="pdf" label="Laporan kemajuan proyek" besar />
            {d.produksi.length > 0 && <TombolUnduh href={`/api/dokumen/plts/${p.id}`} jenis="pdf" label="Laporan produksi PLTS" besar />}
          </div>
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
                      <span className="line-clamp-2 text-label font-medium text-teks">{u.judul}</span>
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
          <Bagian id="arsip" kel="dokumen" ikon="dokumen" judul="Dokumen serah terima & laporan mingguan" keterangan="As-built drawing, manual, dan laporan kemajuan mingguan yang dikirim tim proyek.">
            <ul className="-mx-2 grid grid-cols-1 gap-x-4 gap-y-0.5 md:grid-cols-2 [&>li]:min-w-0">
              {d.dokProyek.map((x) => (
                <li key={x.id}>
                  <a href={`/api/portal/berkas/${x.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-latar">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#EAF0F9] text-aksen">
                      <IkonPortal nama="dokumen" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-label font-medium text-teks">{x.judul}</span>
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
                      <span className="line-clamp-2 text-label font-medium text-teks">Laporan mingguan</span>
                      <span className="block text-[12px] text-samar">Minggu mulai {formatTanggalPendek(m)} · PDF</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Bagian>
        )}



        {d.produksi.length > 0 && (
          <Bagian
            id="produksi"
            kel="ringkasan"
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

            <Bagian id="layanan" kel="bantuan" ikon="layanan" judul="Bantuan teknis" keterangan="Kami respons paling lambat 4 jam.">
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
                            {t.foto.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-2">
                                {t.foto.map((u, n) => (
                                  <a key={u} href={u} target="_blank" rel="noreferrer">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={u} alt={`Foto ${n + 1} untuk ${t.judul}`} loading="lazy" className="size-14 rounded-lg bg-latar object-cover" />
                                  </a>
                                ))}
                              </div>
                            )}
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

        {d.aset.length > 0 && (
          <Bagian id="aset" kel="bantuan" ikon="layanan" judul="Aset terpasang & garansi" keterangan="Peralatan yang kami pasang, masa garansi, dan riwayat pengujiannya.">
            <ul className="divide-y divide-garis">
              {d.aset.map((a) => {
                const habis = a.garansiSampai ? a.garansiSampai < new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10) : false;
                return (
                  <li key={a.id} className="flex flex-col items-start gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:justify-between sm:gap-3">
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
                    <span className={`shrink-0 rounded-md px-2 py-0.5 text-[12px] font-medium whitespace-nowrap ${!a.garansiSampai ? "bg-latar text-samar" : habis ? "bg-latar text-teks-2" : "bg-[#E8F5EC] text-baik"}`}>
                      {!a.garansiSampai ? "Tanpa data garansi" : habis ? `Garansi habis ${formatTanggalPendek(a.garansiSampai)}` : `Garansi s.d. ${formatTanggalPendek(a.garansiSampai)}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Bagian>
        )}
        {!d.internal && (
          <Bagian id="akun" kel="bantuan" ikon="dokumen" judul="Keamanan akun" keterangan="Kata sandi dan perangkat yang memakai akun ini.">
            <GantiSandi />
            <div className="mt-6 border-t border-garis pt-5">
              <p className="mb-3 text-label font-medium text-teks">Perangkat yang sedang masuk</p>
              <PerangkatMasuk />
            </div>
          </Bagian>
        )}
    </IsiPortal>
  );
}
