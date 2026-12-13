import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormTiket } from "@/components/portal/form-tiket";
import { TandaTanganBast } from "@/components/portal/tanda-tangan-bast";
import { ProgresMiring } from "@/components/ui-moments";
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

const LABEL_INVOICE: Record<string, { teks: string; kelas: string }> = {
  terkirim: { teks: "Menunggu pembayaran", kelas: "text-peringatan" },
  lunas: { teks: "Lunas", kelas: "text-baik" },
  lewat_tempo: { teks: "Lewat jatuh tempo", kelas: "text-bahaya" },
};
const LABEL_TIKET: Record<string, string> = {
  terbuka: "Terbuka",
  ditangani: "Sedang ditangani",
  selesai: "Selesai",
};

function Bagian({
  judul,
  keterangan,
  children,
  aksi,
}: {
  judul: string;
  keterangan?: string;
  children: React.ReactNode;
  aksi?: React.ReactNode;
}) {
  return (
    <section className="kartu min-w-0 p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-isi-lg font-semibold text-teks">{judul}</h2>
          {keterangan && (
            <p className="mt-0.5 text-label text-samar">{keterangan}</p>
          )}
        </div>
        {aksi}
      </div>
      {children}
    </section>
  );
}

function Kosong({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-daftar bg-latar px-4 py-3 text-label text-teks-2">
      {children}
    </p>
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
      <header className="sticky top-0 z-30 border-b border-garis bg-kartu/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/portal"
            className="flex min-w-0 items-center gap-2.5"
            aria-label="Portal Klien"
          >
            <Logo className="h-6 w-auto shrink-0" />
            <span className="min-w-0 leading-tight">
              <span className="block text-label font-medium text-teks">Portal Klien</span>
              <span className="block truncate text-[12px] text-samar md:hidden">{d.nama}</span>
            </span>
          </Link>
          <div className="flex min-w-0 items-center gap-4">
            <span className="hidden truncate text-label text-teks-2 md:inline">
              {d.nama}
            </span>
            {d.internal && (
              <Link
                href="/kantor"
                className="text-label font-medium text-aksen hover:underline"
              >
                Panel Kantor
              </Link>
            )}
            <TombolKeluar />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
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
                    className={`block max-w-[17rem] truncate rounded-tombol border px-3.5 py-2 text-label transition-colors ${
                      aktif
                        ? "border-aksen bg-aksen text-white"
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
          <section className="kartu space-y-2 p-6">
            <h1 className="text-isi-lg font-semibold text-teks">
              Belum ada proyek yang tertaut ke akun ini
            </h1>
            <p className="text-label text-teks-2">
              Hubungi project manager Magflow yang menangani pekerjaan Anda agar
              akun ini ditautkan ke proyek.
            </p>
          </section>
        ) : (
          <IsiProyek d={d} ttd={ttd} />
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
  const maksBatang = Math.max(
    1,
    ...d.produksi.map((r) => Math.max(r.produksi, r.target)),
  );

  return (
    <>
      <section className="overflow-hidden rounded-kartu bg-pita text-white">
        <div className="flex flex-wrap items-end justify-between gap-6 p-6 sm:p-8">
          <div className="max-w-xl space-y-2">
            <p className="text-label text-white/60">
              {p.kode} · {p.klien}
            </p>
            <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.01em] sm:text-judul">
              {p.nama}
            </h1>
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
          <div className="w-full sm:w-56">
            {d.progres === null ? (
              <p className="text-label text-white/70">
                Progres tampil setelah laporan harian pertama diperiksa.
              </p>
            ) : (
              <>
                <p className="text-[40px] leading-none font-semibold tabular-nums sm:text-right">
                  {d.progres}%
                </p>
                <ProgresMiring
                  persen={d.progres}
                  className="mt-3 bg-white/15"
                />
                {d.progresDiperbarui && (
                  <p className="mt-2 text-[12px] text-white/60 sm:text-right">
                    Diperbarui {formatTanggalPendek(d.progresDiperbarui, false)}
                    , {formatJam(d.progresDiperbarui)} WIB
                  </p>
                )}
              </>
            )}
          </div>
        </div>
        {d.sites.length > 1 && (
          <div className="grid gap-px bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {d.sites.map((s) => (
              <div key={s.id} className="bg-pita px-6 py-3.5">
                <div className="flex items-baseline justify-between gap-3 text-label">
                  <span className="truncate text-white/80">{s.nama}</span>
                  <span className="font-medium tabular-nums">
                    {s.progres === null ? "—" : `${s.progres}%`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {baruTtd && (
        <p role="status" className="rounded-daftar border border-baik/20 bg-[#E8F5EC] px-4 py-3 text-label text-baik">
          {baruTtd.nomor} sudah Anda tandatangani. Terima kasih, tagihan termin {baruTtd.terminPersen}% akan dikirim bagian keuangan.
        </p>
      )}

      {menunggu.length > 0 && (
        <Bagian
          judul="Menunggu tanda tangan Anda"
          keterangan="Berita acara serah terima yang diajukan tim proyek."
        >
          <ul className="space-y-3">
            {menunggu.map((b) => (
              <li
                key={b.id}
                className="flex flex-col gap-3 rounded-daftar border border-aksen/25 bg-[#F3F6FB] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-isi font-medium text-teks">{b.judul}</p>
                  <p className="text-label text-teks-2">
                    {b.nomor} · termin {b.terminPersen}% ·{" "}
                    {formatRupiah(b.nilaiTermin)}
                  </p>
                </div>
                {d.bolehTandaTangan ? (
                  <TandaTanganBast
                    bast={b}
                    namaAwal={d.internal ? "" : d.nama.split("·")[0].trim()}
                  />
                ) : (
                  <span className="text-label text-samar">
                    Ditandatangani oleh perwakilan klien
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Bagian>
      )}

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">
          <Bagian
            judul="Kabar dari lapangan"
            keterangan="Laporan harian yang sudah diperiksa tim proyek."
          >
            {d.kabar.length === 0 ? (
              <Kosong>
                Belum ada laporan harian yang diperiksa untuk proyek ini.
              </Kosong>
            ) : (
              <ul className="divide-y divide-garis">
                {d.kabar.map((k) => (
                  <li
                    key={k.id}
                    className="flex gap-4 py-3.5 first:pt-0 last:pb-0"
                  >
                    {k.foto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={k.foto}
                        alt={`Foto lapangan ${k.site}`}
                        loading="lazy"
                        className="h-16 w-20 shrink-0 rounded-lg bg-latar object-cover"
                      />
                    ) : null}
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-isi text-teks">{k.uraian}</p>
                      <p className="text-[12px] text-samar">
                        {formatTanggalPendek(k.tanggal, false)} · {k.site}
                        {k.pelapor ? ` · ${k.pelapor}` : ""} · progres{" "}
                        {k.progres}%
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Bagian>
        </div>

        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Bagian
            judul="Dokumen uji"
            keterangan="Setiap dokumen dapat diperiksa keasliannya lewat kode QR."
          >
            {d.dokumenUji.length === 0 ? (
              <Kosong>Belum ada laporan uji untuk proyek ini.</Kosong>
            ) : (
              <ul className="divide-y divide-garis">
                {d.dokumenUji.map((u) => (
                  <li
                    key={u.kode}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-label font-medium text-teks">
                        {u.judul}
                      </p>
                      <p className="text-[12px] text-samar">
                        {u.kode} · {formatTanggalPendek(u.tanggal)} ·{" "}
                        {u.lulus ? "Lulus" : "Tidak lulus"}
                      </p>
                    </div>
                    <Link
                      href={`/verifikasi/${encodeURIComponent(u.kode)}`}
                      className="shrink-0 text-label font-medium text-aksen hover:underline"
                    >
                      Buka
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Bagian>

          <Bagian
            judul="Layanan & gangguan"
            keterangan="Tim merespons paling lambat 4 jam."
          >
            <div className="space-y-4">
              {d.tiket.length > 0 && (
                <ul className="divide-y divide-garis">
                  {d.tiket.slice(0, 5).map((t) => (
                    <li key={t.id} className="py-2.5 first:pt-0">
                      <p className="text-label text-teks">{t.judul}</p>
                      <p className="text-[12px] text-samar">
                        {formatTanggalPendek(t.dibuat, false)} ·{" "}
                        {LABEL_TIKET[t.status] ?? t.status}
                        {t.teknisi ? ` · ${t.teknisi}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <FormTiket projectId={p.id} />
            </div>
          </Bagian>
        </div>
      </div>

      {(riwayatBast.length > 0 || d.invoice.length > 0) && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Bagian judul="Riwayat serah terima">
            {riwayatBast.length === 0 ? (
              <Kosong>Belum ada BAST yang ditandatangani.</Kosong>
            ) : (
              <ul className="divide-y divide-garis">
                {riwayatBast.map((b) => (
                  <li key={b.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="min-w-0 truncate text-label font-medium text-teks">
                        {b.judul}
                      </p>
                      <span className="shrink-0 text-label text-teks tabular-nums">
                        {b.terminPersen}%
                      </span>
                    </div>
                    <p className="text-[12px] text-samar">
                      {b.nomor}
                      {b.ditandatanganiAt
                        ? ` · ${formatTanggalPendek(b.ditandatanganiAt)}`
                        : ""}
                      {b.penandatangan ? ` · ${b.penandatangan}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Bagian>
          <Bagian judul="Tagihan">
            {d.invoice.length === 0 ? (
              <Kosong>Belum ada tagihan yang diterbitkan.</Kosong>
            ) : (
              <ul className="divide-y divide-garis">
                {d.invoice.map((i) => {
                  const s = LABEL_INVOICE[i.status] ?? {
                    teks: i.status,
                    kelas: "text-teks-2",
                  };
                  return (
                    <li key={i.nomor} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="min-w-0 truncate text-label font-medium text-teks">
                          {i.nomor}
                        </p>
                        <span className="shrink-0 text-label text-teks tabular-nums">
                          {formatRupiah(i.nominal)}
                        </span>
                      </div>
                      <p className="text-[12px] text-samar">
                        Jatuh tempo {formatTanggalPendek(i.jatuhTempo)} ·{" "}
                        <span className={s.kelas}>{s.teks}</span>
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </Bagian>
        </div>
      )}

      {d.produksi.length > 0 && (
        <Bagian
          judul="Produksi listrik surya"
          keterangan={`${d.produksi.length} bulan terakhir · ${totalProduksi.toLocaleString("id-ID")} kWh · hemat ${formatRupiahRingkas(
            d.produksi.reduce((n, r) => n + r.hemat, 0),
          )} · ${d.produksi.reduce((n, r) => n + r.co2, 0).toLocaleString("id-ID", { maximumFractionDigits: 1 })} ton CO₂`}
          aksi={
            totalTarget > 0 ? (
              <span
                className={`text-label font-medium ${totalProduksi >= totalTarget ? "text-baik" : "text-peringatan"}`}
              >
                {Math.round((totalProduksi / totalTarget) * 100)}% dari target
              </span>
            ) : null
          }
        >
          <div
            className="flex h-40 items-end gap-2 sm:gap-3"
            role="img"
            aria-label="Grafik produksi bulanan"
          >
            {d.produksi.map((r) => (
              <div
                key={r.bulan}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
              >
                <span className="text-[11px] text-teks-2 tabular-nums">
                  {(r.produksi / 1000).toLocaleString("id-ID", {
                    maximumFractionDigits: 1,
                  })}
                  k
                </span>
                <div className="relative w-full max-w-9 flex-1">
                  <div
                    className="absolute inset-x-0 bottom-0 rounded-t bg-aksen"
                    style={{ height: `${(r.produksi / maksBatang) * 100}%` }}
                    title={`${r.produksi.toLocaleString("id-ID")} kWh`}
                  />
                  {r.target > 0 && (
                    <div
                      className="absolute inset-x-0 border-t border-dashed border-teks/40"
                      style={{ bottom: `${(r.target / maksBatang) * 100}%` }}
                    />
                  )}
                </div>
                <span className="text-[11px] text-samar">
                  {new Intl.DateTimeFormat("id-ID", {
                    month: "short",
                    timeZone: "Asia/Jakarta",
                  }).format(new Date(`${r.bulan}T12:00:00+07:00`))}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-samar">
            Garis putus-putus menandai target bulanan.
          </p>
        </Bagian>
      )}
    </>
  );
}
