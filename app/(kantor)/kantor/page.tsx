import Link from "next/link";
import { TombolAksi } from "@/components/kantor/aksi";
import { Angka, Bagian, IkonPanel, type NamaIkon } from "@/components/kantor/ui";
import { JALUR_IKON } from "@/lib/ikon-kantor";
import { formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { muatAntrean, type GrupAntrean } from "@/lib/server/antrean";
import { konteksKantor, menuUntuk, punyaGlobal } from "@/lib/server/kantor";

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
};
const GRUP_DARURAT = new Set<GrupAntrean["id"]>(["sos", "insiden"]);

function inisial(judul: string) {
  const nama = judul.split(" · ")[0];
  return (
    nama
      .split(/\s+/)
      .filter((k) => /^[A-Za-z0-9]/.test(k))
      .slice(0, 2)
      .map((k) => k[0].toUpperCase())
      .join("") || "•"
  );
}

const WARNA_AVATAR = ["bg-[#EAF0F9] text-aksen", "bg-[#E8F5EC] text-baik", "bg-[#FDF3E1] text-peringatan", "bg-[#F1ECFB] text-[#5B3FA8]", "bg-[#E6F4F7] text-[#0E6A7E]"];
function warnaAvatar(teks: string) {
  let h = 0;
  for (const c of teks.split(" · ")[0]) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return WARNA_AVATAR[h % WARNA_AVATAR.length];
}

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

export default async function HariIni() {
  const ctx = await konteksKantor();
  const zona = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
  const hariIni = zona.format(new Date());
  const hari7 = Array.from({ length: 7 }, (_, i) => zona.format(new Date(Date.now() - (6 - i) * 86_400_000)));
  const lihatUang = punyaGlobal(ctx, ["finance", "direktur"]);
  const tujuhHari = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);

  const lihatRingkasan = punyaGlobal(ctx, ["direktur", "finance", "hr"]);
  const [antrean, hadir, ditugaskan, proyek, tempo, ringkasan, umum] = await Promise.all([
    muatAntrean(ctx),
    ctx.sb.from("attendance").select("employee_id, waktu_server").eq("jenis", "masuk").gte("waktu_server", `${hari7[0]}T00:00:00+07:00`),
    ctx.sb.from("assignments").select("employee_id").is("tanggal_selesai", null),
    ctx.sb.from("projects").select("id", { count: "exact", head: true }).eq("status", "berjalan"),
    lihatUang
      ? ctx.sb.from("invoices").select("nominal").in("status", ["terkirim", "lewat_tempo"]).lte("jatuh_tempo", tujuhHari)
      : Promise.resolve({ data: null }),
    lihatRingkasan ? ctx.sb.from("daily_summaries").select("tanggal, isi").order("tanggal", { ascending: false }).limit(1).maybeSingle() : Promise.resolve({ data: null }),
    ctx.sb.from("announcements").select("id, judul, isi, penting, sampai, created_at").order("created_at", { ascending: false }).limit(10),
  ]);
  const ringkas = (ringkasan.data?.isi ?? null) as Record<string, number> | null;
  const pengumuman = (umum.data ?? []).filter((a) => !a.sampai || (a.sampai as string) >= hariIni).slice(0, 3);
  const perHari = new Map<string, Set<string>>(hari7.map((h) => [h, new Set()]));
  for (const r of hadir.data ?? []) perHari.get(zona.format(new Date(r.waktu_server as string)))?.add(r.employee_id as string);
  const jumlahHadir = perHari.get(hariIni)?.size ?? 0;
  const namaHari = new Intl.DateTimeFormat("id-ID", { weekday: "short", timeZone: "Asia/Jakarta" });
  const grafik = hari7.map((h) => ({ label: namaHari.format(new Date(`${h}T12:00:00+07:00`)).replace(".", ""), nilai: perHari.get(h)!.size, hariIni: h === hariIni }));
  const rataMentah = grafik.slice(0, 6).reduce((n, d) => n + d.nilai, 0) / 6;
  const rataRata = rataMentah > 0 && rataMentah < 10 ? rataMentah.toLocaleString("id-ID", { maximumFractionDigits: 1 }) : String(Math.round(rataMentah));
  const jumlahTugas = new Set((ditugaskan.data ?? []).map((r) => r.employee_id)).size;
  const total = antrean.reduce((n, g) => n + g.butir.length, 0);
  const tanggal = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date());
  const pintasan = menuUntuk(ctx).filter((m) => m.id !== "hari-ini");
  const jam = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Jakarta" }).format(new Date()));
  const sapa = jam < 11 ? "Selamat pagi" : jam < 15 ? "Selamat siang" : jam < 19 ? "Selamat sore" : "Selamat malam";
  const darurat = antrean.filter((g) => GRUP_DARURAT.has(g.id)).reduce((n, g) => n + g.butir.length, 0);

  return (
    <>
      <section className="kartu mb-5 border-t-2 border-t-aksen bg-gradient-to-br from-[#f7faff] via-white to-white px-5 py-5 sm:px-7 sm:py-6">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <p className="text-[12px] font-medium tracking-wide text-aksen/80">{tanggal}</p>
            <h1 className="mt-1 text-[24px] leading-tight font-semibold tracking-[-0.015em] text-teks sm:text-[26px]">
              {sapa}, {ctx.pegawai.nama.split(" ")[0]}
            </h1>
            <p className="mt-1.5 max-w-xl text-label text-teks-2">
              {total ? (
                <>
                  Ada <span className="font-semibold text-teks">{total} hal</span> yang menunggu keputusan Anda
                  {darurat ? (
                    <>
                      , termasuk <span className="font-semibold text-bahaya">{darurat} darurat</span>
                    </>
                  ) : null}
                  .
                </>
              ) : (
                "Semua pengajuan sudah ditangani. Selamat bekerja."
              )}
            </p>
          </div>
          {total > 0 && (
            <a
              href="#antrean"
              className="inline-flex items-center gap-2 rounded-tombol bg-aksen px-4 py-2.5 text-label font-medium text-white transition hover:bg-[#0d3677] active:scale-[0.98]"
            >
              Mulai tinjau
              <svg viewBox="0 0 20 20" aria-hidden className="size-4">
                <path d="M4 10h11m-4-4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          )}
        </div>
      </section>

      <div className="bertahap mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" style={{ "--jeda": "120ms" } as React.CSSProperties}>
        <Angka label="Menunggu keputusan" nilai={total} ikon="antrean" nada={total ? "peringatan" : "baik"} ket={total ? "Perlu ditindaklanjuti" : "Semua beres"} />
        <Angka
          label="Hadir hari ini"
          nilai={jumlahHadir}
          ikon="hadir"
          nada="aksen"
          ket={jumlahTugas ? `dari ${jumlahTugas} orang bertugas di site` : `rata-rata ${rataRata}/hari`}
          href="/kantor/tim/absensi"
        />
        <Angka label="Proyek berjalan" nilai={proyek.count ?? 0} ikon="proyek" nada="aksen" ket="Status berjalan" href="/kantor/proyek" />
        {lihatUang && tempo.data ? (
          <Angka
            label="Jatuh tempo 7 hari"
            nilai={formatRupiahRingkas(tempo.data.reduce((n, r) => n + Number(r.nominal), 0))}
            ket={`${tempo.data.length} tagihan`}
            ikon="uang"
            nada={tempo.data.length ? "peringatan" : "baik"}
            href="/kantor/keuangan"
          />
        ) : (
          <Angka label="Rata-rata hadir" nilai={rataRata} ikon="kalender" nada="aksen" ket="6 hari terakhir" />
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div id="antrean" className="min-w-0 scroll-mt-24 space-y-5">
          {antrean.length === 0 ? (
            <Bagian>
              <div className="flex flex-col items-center py-10 text-center">
                <span className="mb-4 grid size-14 place-items-center rounded-full bg-[#E8F5EC] text-baik">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-7">
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                </span>
                <p className="text-isi-lg font-semibold text-teks">Semua beres</p>
                <p className="mt-1 max-w-sm text-label text-teks-2">Tidak ada yang menunggu keputusan Anda. Pengajuan, laporan, dan persetujuan baru akan muncul di sini.</p>
              </div>
            </Bagian>
          ) : (
            antrean.map((g) => {
              const merah = GRUP_DARURAT.has(g.id);
              return (
                <section key={g.id} className="kartu min-w-0 overflow-hidden">
                  <div className="flex items-center gap-3 border-b border-garis px-5 py-4">
                    <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${merah ? "bg-[#FDECEC] text-bahaya" : "bg-[#EAF0F9] text-aksen"}`}>
                      <IkonPanel nama={IKON_GRUP[g.id]} className="size-[18px]" />
                    </span>
                    <h2 className="flex-1 text-isi font-semibold text-teks">{g.judul}</h2>
                    <span className={`rounded-[6px] px-2.5 py-0.5 text-[12px] font-semibold tabular-nums ${merah ? "bg-bahaya text-white" : "bg-latar text-teks-2"}`}>{g.butir.length}</span>
                  </div>
                  <ul className="bertahap divide-y divide-garis" style={{ "--jeda": "250ms" } as React.CSSProperties}>
                    {g.butir.map((b) => (
                      <li key={b.id} data-baris className="baris-antrean flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[#FAFAFA] md:flex-row md:items-center md:justify-between">
                        <div className="flex min-w-0 gap-3">
                          <span className={`grid size-10 shrink-0 place-items-center rounded-full text-[13px] font-semibold ${warnaAvatar(b.judul)}`}>{inisial(b.judul)}</span>
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-isi font-medium text-teks">{b.judul}</p>
                            {b.rincian && <p className="text-label break-words text-teks-2">{b.rincian}</p>}
                            <p className="text-[12px] text-samar">
                              {b.waktu}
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
                        <div className="flex shrink-0 flex-wrap items-start gap-2 pl-[52px] md:pl-0">
                          <Tindakan grup={g.id} id={b.id} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })
          )}
        </div>

        <aside className="min-w-0 space-y-5">
          {ringkas && ringkasan.data && (
            <Bagian judul="Ringkasan harian" keterangan={`Rekap otomatis pukul 18.00 · ${formatTanggalPendek(ringkasan.data.tanggal as string)}`}>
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
                  <li key={a.id as string} className={`rounded-lg px-3 py-2.5 ${a.penting ? "bg-[#FEF2F2]" : "bg-latar"}`}>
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
          {pintasan.length > 0 && (
            <Bagian judul="Pintasan">
              <ul className="bertahap grid grid-cols-3 gap-2" style={{ "--jeda": "300ms" } as React.CSSProperties}>
                {pintasan.map((m) => (
                  <li key={m.id}>
                    <Link
                      prefetch={true}
                      href={m.href}
                      className="ubin-pintas flex h-[76px] flex-col items-center justify-center gap-1.5 rounded-xl bg-latar text-[12px] font-medium text-teks-2 transition-colors hover:bg-[#EAF0F9] hover:text-aksen"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-[22px]">
                        <path d={JALUR_IKON[m.id] ?? JALUR_IKON.lainnya} />
                      </svg>
                      {m.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </Bagian>
          )}
        </aside>
      </div>
    </>
  );
}
