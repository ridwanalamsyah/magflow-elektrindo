import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormTanya } from "@/components/investor/form-tanya";
import { PilihLaporan } from "@/components/investor/pilih-laporan";
import { PutusanPindah } from "@/components/investor/putusan-pindah";
import { Kosong, Lencana, Saring, type Nada } from "@/components/kantor/ui";
import { TombolUnduh } from "@/components/kantor/unduh";
import { Logo } from "@/components/logo";
import { IsiPortal, type BagianPortal, type TabPortal } from "@/components/portal/nav-portal";
import { PemberitahuanPortal } from "@/components/portal/pemberitahuan";
import { ProgresMiring } from "@/components/ui-moments";
import { PerangkatMasuk } from "@/components/web/perangkat-masuk";
import { GantiSandi } from "@/components/web/ganti-sandi";
import { TombolKeluar } from "@/components/web/tombol-keluar";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { kalimatBagiHasil, LABEL_KELOMPOK_UMUM } from "@/lib/investor";
import { GalatApi } from "@/lib/server/konteks";
import { muatPortalInvestor, type DataInvestor, type ProyekInvestor } from "@/lib/server/investor";
import { LABEL_STATUS_PROYEK } from "@/lib/server/proyek";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Portal Investor — PT. Magflow Elektrindo Persada", robots: { index: false } };

const TAGIHAN: Record<string, { teks: string; nada: Nada }> = {
  terkirim: { teks: "Menunggu pembayaran", nada: "peringatan" },
  lunas: { teks: "Sudah dibayar", nada: "baik" },
  lewat_tempo: { teks: "Lewat jatuh tempo", nada: "bahaya" },
};
/** Satu warna per tempat modal; urutannya tetap supaya batang dan daftar selalu cocok. */
const WARNA = ["#154a9c", "#4d86cf", "#0e8f8f", "#d08a1d", "#7a6bb8", "#5f7180"];
const WARNA_SISA = "#c9d1dc";

const inisial = (nama: string) =>
  nama
    .split(/\s+/)
    .filter((k) => /^[A-Za-z0-9]/.test(k))
    .slice(0, 2)
    .map((k) => k[0].toUpperCase())
    .join("") || "I";

function Bagian({ id, kel, judul, keterangan, aksi, children }: { id?: string; kel: string; judul: string; keterangan?: string; aksi?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} data-kel={kel} className="kartu min-w-0 scroll-mt-24 p-5 sm:p-7">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-isi-lg leading-tight font-semibold text-teks">{judul}</h2>
          {keterangan && <p className="mt-1 max-w-xl text-label text-pretty text-samar">{keterangan}</p>}
        </div>
        {aksi}
      </div>
      {children}
    </section>
  );
}

export default async function PortalInvestor({ searchParams }: { searchParams: Promise<{ proyek?: string; investor?: string }> }) {
  const q = await searchParams;
  let d: DataInvestor;
  let internal: boolean;
  try {
    ({ d, internal } = await muatPortalInvestor(q.investor));
  } catch (e) {
    if (e instanceof GalatApi && e.kode === "perlu_dua_langkah") redirect("/pengaman");
    if (e instanceof GalatApi && e.kode === "bukan_investor") redirect("/portal");
    if (e instanceof GalatApi && e.status === 404) redirect(q.investor ? "/investor" : "/kantor/investor");
    if (e instanceof GalatApi && e.kode === "tanpa_hak") redirect("/kantor");
    if (e instanceof GalatApi && (e.status === 401 || e.status === 403)) redirect("/portal-masuk");
    throw e;
  }
  const pilih = d.proyek.find((p) => p.id === q.proyek) ?? d.proyek[0];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-garis bg-kartu/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href={internal ? `/investor?investor=${d.id}` : "/investor"} className="flex min-w-0 items-center gap-2.5">
            <Logo className="h-6 w-auto shrink-0" />
            <span className="leading-tight">
              <span className="block text-[13px] font-semibold tracking-tight text-teks">Magflow</span>
              <span className="block text-[11px] text-samar">Portal Investor</span>
            </span>
          </Link>
          <div className="flex min-w-0 items-center gap-3">
            {internal && (
              <Link href={`/kantor/investor/${d.id}`} className="rounded-lg px-3 py-1.5 text-label font-medium text-aksen hover:bg-aksen/[0.06]">
                Kembali ke panel
              </Link>
            )}
            <span className="hidden min-w-0 truncate text-label font-medium text-teks md:block">{d.nama}</span>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-aksen text-[12px] font-semibold text-white" aria-hidden>
              {inisial(d.nama)}
            </span>
            {!internal && <PemberitahuanPortal daftar={d.notif} />}
            {!internal && <TombolKeluar className="rounded-lg px-2 py-1.5 hover:bg-latar" />}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-5 pb-28 sm:px-6 sm:pt-7 lg:pb-16">
        <Isi d={d} internal={internal} pilih={pilih} />
      </main>
    </>
  );
}

function Isi({ d, internal, pilih }: { d: DataInvestor; internal: boolean; pilih?: ProyekInvestor }) {
  const usulan = d.pindah.filter((p) => p.status === "menunggu_investor");
  const riwayatPindah = d.pindah.filter((p) => p.status !== "menunggu_investor");
  const tautan = (proyek: string) => `/investor?${internal ? `investor=${d.id}&` : ""}proyek=${proyek}`;
  const tempat = [
    ...d.proyek.map((p, i) => ({ id: p.id, nama: p.nama, nominal: p.modal, warna: WARNA[i % WARNA.length], proyek: p as ProyekInvestor | null })),
    ...(d.modalUmum ? [{ id: "umum", nama: "Perusahaan secara umum", nominal: d.modalUmum, warna: WARNA[Math.min(d.proyek.length, WARNA.length - 1)], proyek: null }] : []),
    ...(d.belumDitempatkan > 0 ? [{ id: "sisa", nama: "Belum ditempatkan", nominal: d.belumDitempatkan, warna: WARNA_SISA, proyek: null }] : []),
  ];

  const bagian: BagianPortal[] = [
    { id: "ringkasan", label: "Ringkasan", ikon: "hari-ini", tab: "ringkasan" },
    ...(usulan.length ? [{ id: "persetujuan", label: "Persetujuan", ikon: "ttd", jumlah: usulan.length, tab: "ringkasan" }] : []),
    { id: "kabar", label: "Kabar penting", ikon: "lapangan", tab: "ringkasan" },
    { id: "proyek", label: "Proyek", ikon: "proyek", tab: "proyek" },
    { id: "hasil", label: "Bagi hasil", ikon: "keuangan", tab: "hasil" },
    { id: "dokumen", label: "Dokumen", ikon: "dokumen", tab: "dokumen" },
    { id: "tanya", label: "Tanya", ikon: "layanan", tab: "tanya" },
    ...(internal ? [] : [{ id: "perangkat", label: "Akun", ikon: "dokumen", tab: "tanya" }]),
  ];
  const tab: TabPortal[] = [
    { id: "ringkasan", label: "Ringkasan", ikon: "hari-ini", jumlah: usulan.length || undefined },
    { id: "proyek", label: "Proyek", ikon: "proyek" },
    { id: "hasil", label: "Bagi hasil", ikon: "keuangan" },
    { id: "dokumen", label: "Dokumen", ikon: "dokumen" },
    { id: "tanya", label: "Tanya", ikon: "layanan" },
  ];

  return (
    <IsiPortal bagian={bagian} tab={tab}>
      <section id="ringkasan" data-kel="ringkasan" className="kartu scroll-mt-24 p-5 sm:p-8">
        <div className="grid gap-x-12 gap-y-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="min-w-0">
            <h1 className="text-label text-teks-2">Modal Anda di Magflow</h1>
            <p className="mt-1.5 text-[34px] leading-none font-semibold tracking-[-0.03em] text-teks tabular-nums sm:text-[46px]">{formatRupiah(d.totalSetoran)}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-10 gap-y-4 text-label">
            <div>
              <dt className="text-samar">Bagi hasil diterima</dt>
              <dd className="mt-1 text-[18px] font-semibold text-baik tabular-nums">{formatRupiahRingkas(d.diterima)}</dd>
            </div>
            <div>
              <dt className="text-samar">Pembayaran berikutnya</dt>
              <dd className="mt-1 text-[18px] font-semibold text-teks tabular-nums">{d.berikutnya ? formatTanggalPendek(d.berikutnya.jadwal) : "Belum dijadwalkan"}</dd>
            </div>
          </dl>
        </div>

        {tempat.length === 0 ? (
          <p className="mt-7 text-label text-teks-2">Setoran Anda tampil di sini setelah disetujui perusahaan.</p>
        ) : (
          <>
            <div className="mt-8 flex h-3 gap-[2px] overflow-hidden rounded-[4px]" role="img" aria-label={`Penempatan modal: ${tempat.map((t) => `${t.nama} ${formatRupiah(t.nominal)}`).join(", ")}`}>
              {tempat.map((t) => (
                <span key={t.id} style={{ flexGrow: t.nominal, flexBasis: 0, background: t.warna }} />
              ))}
            </div>
            <ul className="mt-3 divide-y divide-garis">
              {tempat.map((t) => (
                <li key={t.id} className="grid grid-cols-[12px_minmax(0,1fr)_auto] items-start gap-x-3 py-3.5 last:pb-0">
                  <span aria-hidden className="mt-1.5 size-3 rounded-[3px]" style={{ background: t.warna }} />
                  <div className="min-w-0">
                    {t.proyek ? (
                      <a href={`${tautan(t.id)}#proyek`} className="text-isi font-medium text-teks hover:text-aksen">
                        {t.nama}
                      </a>
                    ) : (
                      <p className="text-isi font-medium text-teks">{t.nama}</p>
                    )}
                    <p className="mt-0.5 text-label text-samar">
                      {t.proyek
                        ? `${LABEL_STATUS_PROYEK[t.proyek.status] ?? t.proyek.status}${t.proyek.progres !== null ? `, selesai ${t.proyek.progres}%` : ""}`
                        : t.id === "umum"
                          ? "Dipakai bersama untuk kebutuhan perusahaan"
                          : "Menunggu ditempatkan"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-isi font-semibold whitespace-nowrap text-teks tabular-nums">{formatRupiahRingkas(t.nominal)}</p>
                    <p className="mt-0.5 text-label text-samar tabular-nums">{Math.round((t.nominal / d.totalSetoran) * 100)}%</p>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
        {d.pakaiUmum.length > 0 && (
          <div className="mt-6 border-t border-garis pt-5">
            <h3 className="text-label font-semibold text-teks">Pemakaian modal umum</h3>
            <p className="mt-0.5 text-label text-samar">Porsi dari seluruh modal umum yang sudah dipakai, termasuk dari investor lain.</p>
            <ul className="mt-4 grid gap-x-10 gap-y-3 sm:grid-cols-2">
              {d.pakaiUmum.map((x) => (
                <li key={x.kelompok}>
                  <div className="flex justify-between text-label">
                    <span className="text-teks-2">{LABEL_KELOMPOK_UMUM[x.kelompok] ?? x.kelompok}</span>
                    <span className="font-semibold text-teks tabular-nums">{x.persen}%</span>
                  </div>
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-[3px] bg-latar">
                    <span className="block h-full rounded-[3px] bg-aksen" style={{ width: `${x.persen}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {usulan.length > 0 && (
        <Bagian id="persetujuan" kel="ringkasan" judul="Menunggu persetujuan Anda" keterangan="Modal tidak dipindah sebelum Anda setuju.">
          <ul className="space-y-8">
            {usulan.map((u) => (
              <li key={u.id} className="grid gap-x-12 gap-y-6 md:grid-cols-2">
                <div className="min-w-0">
                  <p className="text-[24px] leading-tight font-semibold tracking-[-0.02em] text-teks tabular-nums">{formatRupiah(u.nominal)}</p>
                  <dl className="mt-4 space-y-3 text-isi">
                    <div>
                      <dt className="text-label text-samar">Dari</dt>
                      <dd className="text-teks">{u.dari}</dd>
                    </div>
                    <div>
                      <dt className="text-label text-samar">Ke</dt>
                      <dd className="text-teks">{u.ke}</dd>
                    </div>
                    <div>
                      <dt className="text-label text-samar">Alasan</dt>
                      <dd className="text-pretty text-teks">{u.keterangan}</dd>
                    </div>
                  </dl>
                  {u.diputus && <p className="mt-4 text-label text-samar">Disetujui direktur {formatTanggalPendek(u.diputus)}</p>}
                </div>
                <PutusanPindah id={u.id} terkunci={internal} />
              </li>
            ))}
          </ul>
        </Bagian>
      )}

      <Bagian id="kabar" kel="ringkasan" judul="Kabar penting">
        {d.perhatian.length === 0 && d.kabar.length === 0 ? (
          <Kosong>Semua proyek Anda berjalan sesuai rencana. Belum ada kabar khusus.</Kosong>
        ) : (
          <div className="space-y-6">
            {d.perhatian.length > 0 && (
              <ul className="space-y-4">
                {d.perhatian.map((p) => (
                  <li key={p.proyek + p.judul} className="flex gap-3.5">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="mt-0.5 size-5 shrink-0 text-peringatan">
                      <path d="M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" />
                    </svg>
                    <div className="min-w-0">
                      <p className="text-isi font-medium text-teks">{p.judul}</p>
                      <p className="text-label text-teks-2">{p.isi}</p>
                      <p className="mt-0.5 text-label text-samar">{p.proyek}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {d.kabar.length > 0 && (
              <ul className={`divide-y divide-garis ${d.perhatian.length ? "border-t border-garis pt-2" : ""}`}>
                {d.kabar.slice(0, 6).map((k) => (
                  <li key={k.id} className="py-4 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <p className="text-isi font-medium text-teks">{k.judul}</p>
                      <span className="text-label text-samar">{formatTanggalPendek(k.waktu)}</span>
                    </div>
                    <p className="mt-1 max-w-2xl text-label whitespace-pre-line text-pretty text-teks-2">{k.isi}</p>
                    {k.proyek && <p className="mt-1 text-label text-samar">{k.proyek}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Bagian>

      <div id="proyek" data-kel="proyek" className="scroll-mt-24 space-y-5">
        {d.proyek.length > 1 && <Saring label="Pilih proyek" aktif={pilih?.id ?? ""} item={d.proyek.map((p) => ({ id: p.id, label: p.nama, href: tautan(p.id) }))} />}
        {pilih ? <Proyek p={pilih} persen={d.perjanjian.skema === "laba_proyek" ? d.perjanjian.persen : null} /> : (
          <section className="kartu p-6">
            <Kosong>Modal Anda belum ditempatkan di proyek tertentu.</Kosong>
          </section>
        )}
      </div>

      <Hasil d={d} />

      <Bagian id="dokumen" kel="dokumen" judul="Dokumen">
        <div className="space-y-7">
          <div className="grid gap-7 sm:grid-cols-2">
            <div>
              <h3 className="text-isi font-medium text-teks">Laporan bulanan</h3>
              <p className="mt-0.5 mb-3 text-label text-samar">Progres, biaya, dan foto tiap proyek Anda.</p>
              <PilihLaporan jenis="bulanan" opsi={bulanTersedia(d)} investor={internal ? d.id : undefined} />
            </div>
            <div>
              <h3 className="text-isi font-medium text-teks">Rekap tahunan</h3>
              <p className="mt-0.5 mb-3 text-label text-samar">Setoran, penempatan, dan bagi hasil untuk arsip Anda.</p>
              <PilihLaporan jenis="tahunan" opsi={tahunTersedia(d)} investor={internal ? d.id : undefined} />
            </div>
          </div>
          <div className="border-t border-garis pt-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-isi font-medium text-teks">Perjanjian {d.perjanjian.nomor}</h3>
                <p className="mt-0.5 text-label text-teks-2">Tanggal {formatTanggalPendek(d.perjanjian.tanggal)}. Bagi hasil: {kalimatBagiHasil(d.perjanjian)}.</p>
                {d.perjanjian.ketentuan && <p className="mt-2 max-w-2xl text-label whitespace-pre-line text-teks-2">{d.perjanjian.ketentuan}</p>}
              </div>
              {d.perjanjian.berkas ? <TautanBerkas href={berkas(d, internal, "perjanjian")} label="Buka perjanjian" /> : <span className="text-label text-samar">Salinan belum diunggah</span>}
            </div>
          </div>
          <div className="border-t border-garis pt-6">
            <h3 className="text-isi font-medium text-teks">Setoran modal</h3>
            {d.setoran.length === 0 ? (
              <p className="mt-2 text-label text-samar">Belum ada setoran yang disetujui.</p>
            ) : (
              <ul className="mt-2 divide-y divide-garis">
                {d.setoran.map((x) => (
                  <li key={x.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-isi font-semibold text-teks tabular-nums">{formatRupiah(x.nominal)}</p>
                      <p className="text-label text-samar">
                        {formatTanggalPendek(x.tanggal)}
                        {x.keterangan ? `, ${x.keterangan}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {x.bukti && <TautanBerkas href={berkas(d, internal, "setoran", x.id)} label="Bukti transfer" />}
                      <TombolUnduh href={`/api/investor/pdf?jenis=setoran&id=${x.id}${internal ? `&investor=${d.id}` : ""}`} jenis="pdf" label="Tanda terima" besar />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {riwayatPindah.length > 0 && (
            <div className="border-t border-garis pt-6">
              <h3 className="text-isi font-medium text-teks">Riwayat pindah modal</h3>
              <ul className="mt-2 divide-y divide-garis">
                {riwayatPindah.map((x) => (
                  <li key={x.id} className="py-3.5 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <p className="text-isi font-semibold text-teks tabular-nums">{formatRupiah(x.nominal)}</p>
                      <Lencana nada={x.status === "selesai" ? "baik" : "netral"}>{x.status === "selesai" ? "Anda setujui" : "Anda tolak"}</Lencana>
                    </div>
                    <p className="mt-0.5 text-label text-teks-2">
                      Dari {x.dari} ke {x.ke}
                    </p>
                    <p className="mt-0.5 text-label text-samar">
                      Dijawab {x.investorNama}, {x.investorAt ? formatTanggalPendek(x.investorAt) : ""}
                      {x.investorCatatan ? `. ${x.investorCatatan}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Bagian>

      <Bagian id="tanya" kel="tanya" judul="Tanya langsung" keterangan="Dijawab bagian keuangan atau direktur. Pertanyaan dan jawabannya tersimpan di sini.">
        {!internal && <FormTanya proyek={d.proyek.map((p) => ({ id: p.id, nama: p.nama }))} />}
        {d.tanya.length > 0 && (
          <ul className={`divide-y divide-garis ${internal ? "" : "mt-6 border-t border-garis pt-1"}`}>
            {d.tanya.map((t) => (
              <li key={t.id} className="py-4 last:pb-0">
                <p className="text-isi font-medium whitespace-pre-line text-teks">{t.tanya}</p>
                <p className="mt-0.5 text-label text-samar">
                  {formatTanggalPendek(t.dibuat)}
                  {t.proyek ? `, ${t.proyek}` : ""}
                </p>
                {t.jawab ? (
                  <div className="mt-3 rounded-daftar bg-latar px-4 py-3">
                    <p className="text-isi whitespace-pre-line text-teks">{t.jawab}</p>
                    <p className="mt-1 text-label text-teks/75">Dijawab {t.dijawab ? formatTanggalPendek(t.dijawab) : ""}</p>
                  </div>
                ) : (
                  <p className="mt-2 text-label text-peringatan">Menunggu jawaban</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Bagian>
      {!internal && (
        <Bagian id="perangkat" kel="tanya" judul="Akun Anda" keterangan={`Masuk memakai ${d.email}.`}>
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

const berkas = (d: DataInvestor, internal: boolean, jenis: string, id?: string) => `/api/investor/berkas?jenis=${jenis}${id ? `&id=${id}` : ""}${internal ? `&investor=${d.id}` : ""}`;

function TautanBerkas({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="tombol tombol-kedua !min-h-10 !px-3.5 text-label">
      {label}
    </a>
  );
}

function awalModal(d: DataInvestor) {
  return d.setoran.reduce((m, x) => (x.tanggal < m ? x.tanggal : m), d.sampai);
}
function bulanTersedia(d: DataInvestor) {
  const awal = awalModal(d).slice(0, 7);
  const hasil: { nilai: string; label: string }[] = [];
  let [th, bl] = d.sampai.slice(0, 7).split("-").map(Number);
  while (hasil.length < 24) {
    const nilai = `${th}-${String(bl).padStart(2, "0")}`;
    if (nilai < awal && hasil.length) break;
    hasil.push({ nilai, label: new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${nilai}-01T00:00:00Z`)) });
    if (--bl === 0) {
      bl = 12;
      th--;
    }
  }
  return hasil;
}
function tahunTersedia(d: DataInvestor) {
  const akhir = Number(d.sampai.slice(0, 4));
  return Array.from({ length: Math.min(10, akhir - Number(awalModal(d).slice(0, 4)) + 1) }, (_, i) => ({ nilai: String(akhir - i), label: String(akhir - i) }));
}

/** Batang rencana dan kenyataan pada skala yang sama. */
function Banding({ label, rencana, nyata, maks }: { label: string; rencana: number; nyata: number; maks: number }) {
  const lebih = rencana > 0 && nyata > rencana;
  return (
    <li className="grid gap-x-6 gap-y-2 py-3.5 sm:grid-cols-[130px_minmax(0,1fr)_190px] sm:items-center">
      <span className="text-isi text-teks">{label}</span>
      <span className="relative block h-2.5 overflow-hidden rounded-[3px] bg-latar" aria-hidden>
        <span className="absolute inset-y-0 left-0 rounded-[3px] bg-aksen/25" style={{ width: `${(rencana / maks) * 100}%` }} />
        <span className={`absolute inset-y-0 left-0 rounded-[3px] ${lebih ? "bg-peringatan" : "bg-aksen"}`} style={{ width: `${(nyata / maks) * 100}%` }} />
      </span>
      <span className="text-label text-samar tabular-nums sm:text-right">
        <span className={`font-semibold ${lebih ? "text-peringatan" : "text-teks"}`}>{formatRupiahRingkas(nyata)}</span> {rencana ? `dari ${formatRupiahRingkas(rencana)}` : "di luar rencana"}
      </span>
    </li>
  );
}

function Proyek({ p, persen }: { p: ProyekInvestor; persen: number | null }) {
  const utama = p.foto[0];
  const maks = Math.max(1, ...p.biaya.map((b) => Math.max(b.rencana, b.terpakai)));
  const lunas = p.tagihan.filter((t) => t.status === "lunas").reduce((a, t) => a + (t.nominal ?? 0), 0);
  const banding = [
    { nama: "Pekerjaan", rencana: p.jadwal ? `${p.jadwal.rencana}%` : "Belum ada", nyata: p.jadwal ? `${p.jadwal.realisasi}%` : p.progres !== null ? `${p.progres}%` : "Belum ada", awas: Boolean(p.jadwal && p.jadwal.rencana - p.jadwal.realisasi >= 5) },
    { nama: "Biaya", rencana: p.rencanaBiaya ? formatRupiahRingkas(p.rencanaBiaya) : "Belum ada", nyata: formatRupiahRingkas(p.terpakai), awas: p.rencanaBiaya > 0 && p.terpakai > p.rencanaBiaya },
    ...(p.tampilNilai
      ? [{ nama: "Laba proyek", rencana: p.labaRencana === null ? "Belum ada" : formatRupiahRingkas(p.labaRencana), nyata: p.labaSekarang === null ? "Belum ada" : formatRupiahRingkas(p.labaSekarang), awas: p.labaRencana !== null && p.labaSekarang !== null && p.labaSekarang < p.labaRencana }]
      : []),
  ];
  return (
    <>
      <section className="kartu overflow-hidden">
        <div className={utama ? "grid md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]" : ""}>
          <div className="p-5 sm:p-8">
            <p className="text-label text-samar">{p.klien}</p>
            <h2 className="mt-1.5 text-[22px] leading-tight font-semibold tracking-[-0.02em] text-balance text-teks sm:text-[27px]">{p.nama}</h2>
            <p className="mt-2 text-label text-teks-2">
              {LABEL_STATUS_PROYEK[p.status] ?? p.status}
              {p.selesai ? `, target selesai ${formatTanggalPendek(p.selesai)}` : ""}
            </p>
            <div className="mt-7">
              <div className="flex items-end justify-between gap-4">
                <p className="text-[44px] leading-none font-semibold tracking-[-0.04em] text-teks tabular-nums">{p.progres === null ? "–" : `${p.progres}%`}</p>
                <p className="pb-1 text-right text-label text-teks-2">
                  pekerjaan selesai
                  {p.progresPada && <span className="block text-samar">laporan {formatTanggalPendek(p.progresPada, false)}</span>}
                </p>
              </div>
              <ProgresMiring persen={p.progres ?? 0} className="mt-4 bg-latar" />
            </div>
            <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-4 text-label">
              <div>
                <dt className="text-samar">Modal Anda di sini</dt>
                <dd className="mt-1 text-[18px] font-semibold text-teks tabular-nums">{formatRupiahRingkas(p.modal)}</dd>
              </div>
              {p.kontrak !== null && (
                <div>
                  <dt className="text-samar">Nilai kontrak</dt>
                  <dd className="mt-1 text-[18px] font-semibold text-teks tabular-nums">{formatRupiahRingkas(p.kontrak)}</dd>
                </div>
              )}
            </dl>
          </div>
          {utama && (
            <figure className="relative min-h-64 bg-latar">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={utama.url} alt={`Foto lapangan ${utama.site}`} className="absolute inset-0 size-full object-cover" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-5 pt-12 pb-4 text-label text-white">
                {utama.site}, {formatTanggalPendek(utama.tanggal, false)}
              </figcaption>
            </figure>
          )}
        </div>
        {p.foto.length > 1 && (
          <ul className="grid grid-cols-3 gap-2 p-2">
            {p.foto.slice(1).map((f) => (
              <li key={f.path}>
                <a href={f.url} target="_blank" rel="noopener" title={f.uraian} className="block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.url} alt={`${f.site}, ${formatTanggalPendek(f.tanggal)}`} loading="lazy" className="aspect-[4/3] w-full rounded-lg bg-latar object-cover" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Bagian kel="proyek" judul="Rencana dan kenyataan">
        <table className="w-full text-isi">
          <thead>
            <tr className="text-left text-label text-samar">
              <th className="pb-2 font-normal" />
              <th className="pb-2 text-right font-normal">Rencana</th>
              <th className="pb-2 text-right font-normal">Sekarang</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-garis border-t border-garis">
            {banding.map((b) => (
              <tr key={b.nama}>
                <th scope="row" className="py-3.5 text-left font-normal text-teks">
                  {b.nama}
                </th>
                <td className="py-3.5 text-right text-teks-2 tabular-nums">{b.rencana}</td>
                <td className={`py-3.5 text-right font-semibold tabular-nums ${b.awas ? "text-peringatan" : "text-teks"}`}>{b.nyata}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 max-w-2xl text-label text-pretty text-samar">
          {p.tampilNilai ? "Laba sekarang adalah perkiraan: nilai kontrak dikurangi biaya, memakai angka terbesar antara rencana dan yang sudah terpakai." : "Nilai kontrak dan laba proyek ini tidak ditampilkan. Tanyakan lewat bagian Tanya bila perlu."}
        </p>
        {persen !== null && p.bagianSekarang !== null && (
          <p className="mt-3 text-isi text-teks">
            Perkiraan bagian Anda dari proyek ini <span className="font-semibold tabular-nums">{formatRupiah(p.bagianSekarang)}</span>
          </p>
        )}
      </Bagian>

      <Bagian kel="proyek" judul="Dana proyek dipakai untuk" keterangan="Warna tua sudah terpakai, warna muda sisa rencana.">
        {p.biaya.length === 0 ? (
          <Kosong>Belum ada biaya yang tercatat untuk proyek ini.</Kosong>
        ) : (
          <ul className="divide-y divide-garis">
            {p.biaya.map((b) => (
              <Banding key={b.kelompok} label={b.label} rencana={b.rencana} nyata={b.terpakai} maks={maks} />
            ))}
          </ul>
        )}
      </Bagian>

      <Bagian kel="proyek" judul="Pembayaran dari klien" keterangan={p.kontrak ? `${formatRupiahRingkas(lunas)} dari ${formatRupiahRingkas(p.kontrak)} sudah dibayar.` : undefined}>
        {p.tagihan.length === 0 ? (
          <Kosong>Belum ada tagihan ke klien untuk proyek ini.</Kosong>
        ) : (
          <ul className="divide-y divide-garis">
            {p.tagihan.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 py-3.5 first:pt-0 last:pb-0">
                <div>
                  <p className="text-isi font-medium text-teks">{t.nama}</p>
                  <p className="text-label text-samar">Jatuh tempo {formatTanggalPendek(t.jatuhTempo)}</p>
                </div>
                <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
                  {t.nominal !== null && <span className="text-isi font-semibold text-teks tabular-nums">{formatRupiahRingkas(t.nominal)}</span>}
                  <Lencana nada={TAGIHAN[t.status]?.nada ?? "netral"}>{TAGIHAN[t.status]?.teks ?? t.status}</Lencana>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Bagian>
    </>
  );
}

function Hasil({ d }: { d: DataInvestor }) {
  const perkiraan = d.perkiraan ?? d.terkumpul;
  return (
    <Bagian id="hasil" kel="hasil" judul="Bagi hasil" keterangan={`${kalimatBagiHasil(d.perjanjian)}.`}>
      <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-3">
        <div>
          <dt className="text-label text-samar">Sudah diterima</dt>
          <dd className="mt-1 text-[22px] font-semibold text-baik tabular-nums">{formatRupiahRingkas(d.diterima)}</dd>
          {d.diterima !== d.sudahDibayar && <dd className="text-label text-teks-2">setelah pajak {formatRupiahRingkas(d.sudahDibayar - d.diterima)}</dd>}
        </div>
        <div>
          <dt className="text-label text-samar">Pembayaran berikutnya</dt>
          <dd className="mt-1 text-[22px] font-semibold text-teks tabular-nums">{d.berikutnya ? formatRupiahRingkas(d.berikutnya.nominal - d.berikutnya.pajak) : "Belum ada"}</dd>
          {d.berikutnya && <dd className="text-label text-teks-2">{formatTanggalPendek(d.berikutnya.jadwal)}</dd>}
        </div>
        <div>
          <dt className="text-label text-samar">{d.perjanjian.skema === "tetap_tahunan" ? "Terkumpul, belum dibayar" : "Perkiraan total saat proyek selesai"}</dt>
          <dd className="mt-1 text-[22px] font-semibold text-teks tabular-nums">{perkiraan === null ? "Belum bisa dihitung" : formatRupiahRingkas(perkiraan)}</dd>
          {d.perkiraan !== null && <dd className="text-label text-teks-2">bukan jaminan, mengikuti laba proyek</dd>}
        </div>
      </dl>
      {d.bagiHasil.length > 0 && (
        <ul className="mt-7 divide-y divide-garis border-t border-garis">
          {d.bagiHasil.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4 last:pb-0">
              <div className="min-w-0">
                <p className="text-isi font-medium text-teks">{b.periode}</p>
                <p className="text-label text-samar">{b.proyek}</p>
                {b.keterangan && <p className="text-label text-samar">{b.keterangan}</p>}
              </div>
              <div className="flex w-full items-center justify-between gap-x-4 sm:w-auto">
                <div className="sm:text-right">
                  <p className="text-isi font-semibold text-teks tabular-nums">{formatRupiah(b.nominal - b.pajak)}</p>
                  {b.pajak > 0 && <p className="text-label text-samar tabular-nums">setelah pajak {formatRupiah(b.pajak)}</p>}
                </div>
                <Lencana nada={b.status === "dibayar" ? "baik" : "aksen"}>{b.status === "dibayar" ? `Dibayar ${formatTanggalPendek(b.dibayar ?? b.jadwal, false)}` : `Dijadwalkan ${formatTanggalPendek(b.jadwal, false)}`}</Lencana>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Bagian>
  );
}
