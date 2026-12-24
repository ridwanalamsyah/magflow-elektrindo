import Link from "next/link";
import { Kepala, Kosong, Saring } from "@/components/kantor/ui";
import { geserBulan } from "@/lib/buku";
import { JENIS_ACARA, jenisAcaraSah, kotakBulan, padaHari, type Acara, type JenisAcara } from "@/lib/kalender";
import { hariIniWib } from "@/lib/server/buku";
import { batasBulan, jenisUntuk, muatKalender } from "@/lib/server/kalender";
import { konteksKantor } from "@/lib/server/kantor";

export const dynamic = "force-dynamic";

/** Tiga kelompok, sama dengan saringan di Hari ini. */
const WARNA: Record<JenisAcara, string> = {
  cuti: "border-baik", kontrak: "border-baik", sertifikat: "border-baik",
  pajak: "border-grafik-kini", tagihan: "border-grafik-kini",
  proyek: "border-aksen", alat: "border-aksen", layanan: "border-aksen", dokumen: "border-aksen",
};
const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const fmt = (o: Intl.DateTimeFormatOptions, t: string) => new Intl.DateTimeFormat("id-ID", { ...o, timeZone: "UTC" }).format(new Date(`${t}T00:00:00Z`));
const panjang = (t: string) => fmt({ weekday: "long", day: "numeric", month: "long" }, t);

function BarisAcara({ a }: { a: Acara }) {
  const isi = (
    <>
      <span className="block text-isi text-teks group-hover:text-aksen">{a.judul}</span>
      <span className="block text-label text-samar">
        {[JENIS_ACARA[a.jenis], a.ket, a.selesai !== a.mulai ? `sampai ${fmt({ day: "numeric", month: "short" }, a.selesai)}` : null].filter(Boolean).join(" · ")}
      </span>
    </>
  );
  return (
    <li className={`border-l-[3px] pl-3 ${WARNA[a.jenis]}`}>
      {a.href ? <Link prefetch={false} href={a.href} className="group block py-0.5">{isi}</Link> : <div className="py-0.5">{isi}</div>}
    </li>
  );
}

export default async function Kalender({ searchParams }: { searchParams: Promise<{ bulan?: string; jenis?: string; hari?: string }> }) {
  const ctx = await konteksKantor();
  const q = await searchParams;
  const hariIni = hariIniWib();
  const bulan = q.bulan && /^20\d{2}-(0[1-9]|1[0-2])$/.test(q.bulan) ? q.bulan : hariIni.slice(0, 7);
  const boleh = jenisUntuk(ctx);
  const jenis = jenisAcaraSah(q.jenis) && boleh.includes(q.jenis) ? q.jenis : null;
  const kotak = kotakBulan(bulan);
  const semua = (await muatKalender(ctx, kotak[0], kotak[kotak.length - 1])).filter((a) => !jenis || a.jenis === jenis);
  const { dari, sampai } = batasBulan(bulan);
  const ke = (b: string, tambah = "") => `/kantor/kalender?bulan=${b}${jenis ? `&jenis=${jenis}` : ""}${tambah}`;
  const hari = q.hari && kotak.includes(q.hari) ? q.hari : bulan === hariIni.slice(0, 7) ? hariIni : dari;
  // Agenda ponsel: hari yang punya acara, mulai hari ini untuk bulan berjalan. Acara beberapa hari tampil di hari pertamanya.
  const mulaiAgenda = bulan === hariIni.slice(0, 7) ? hariIni : dari;
  const agenda = new Map<string, Acara[]>();
  for (const a of semua) {
    if (a.selesai < mulaiAgenda || a.mulai > sampai) continue;
    const t = a.mulai < mulaiAgenda ? mulaiAgenda : a.mulai;
    agenda.set(t, [...(agenda.get(t) ?? []), a]);
  }
  const lewat = mulaiAgenda > dari ? semua.filter((a) => a.selesai < mulaiAgenda && a.selesai >= dari).length : 0;

  return (
    <>
      <Kepala judul="Kalender" keterangan="Jadwal proyek, cuti, kontrak, pajak, kalibrasi alat, dan jatuh tempo dalam satu tampilan." />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[20px] font-semibold tracking-[-0.01em] text-teks">{fmt({ month: "long", year: "numeric" }, dari)}</h2>
        <nav aria-label="Ganti bulan" className="flex gap-2">
          <Link prefetch={false} scroll={false} href={ke(geserBulan(bulan, -1))} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">Sebelumnya</Link>
          {bulan !== hariIni.slice(0, 7) && <Link prefetch={false} scroll={false} href={ke(hariIni.slice(0, 7))} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">Bulan ini</Link>}
          <Link prefetch={false} scroll={false} href={ke(geserBulan(bulan, 1))} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">Berikutnya</Link>
        </nav>
      </div>
      <Saring
        label="Jenis acara"
        aktif={jenis ?? "semua"}
        item={[{ id: "semua", label: "Semua", href: `/kantor/kalender?bulan=${bulan}` }, ...boleh.map((j) => ({ id: j, label: JENIS_ACARA[j], href: `/kantor/kalender?bulan=${bulan}&jenis=${j}` }))]}
      />

      <div className="hidden md:block">
        <table className="w-full table-fixed border-collapse text-label" data-kalender={bulan}>
          <thead>
            <tr>{HARI.map((h) => <th key={h} scope="col" className="border-b border-garis px-2 py-2 text-left text-[12px] font-medium text-samar">{h}</th>)}</tr>
          </thead>
          <tbody>
            {Array.from({ length: kotak.length / 7 }, (_, w) => (
              <tr key={w}>
                {kotak.slice(w * 7, w * 7 + 7).map((t) => {
                  const isi = padaHari(semua, t);
                  const luar = !t.startsWith(bulan);
                  const kini = t === hariIni;
                  return (
                    <td key={t} data-tanggal={t} className={`h-28 border-b border-garis p-1.5 align-top ${t === hari ? "bg-lembar" : ""} ${luar ? "opacity-50" : ""}`}>
                      <Link
                        prefetch={false}
                        scroll={false}
                        href={ke(bulan, `&hari=${t}`)}
                        aria-label={`${panjang(t)}, ${isi.length} acara`}
                        aria-current={kini ? "date" : undefined}
                        className={`inline-grid size-7 place-items-center rounded-lg tabular-nums ${kini ? "bg-aksen font-semibold text-white" : "text-teks-2 hover:bg-latar"}`}
                      >
                        {Number(t.slice(8))}
                      </Link>
                      <ul className="mt-1 space-y-1">
                        {isi.slice(0, 3).map((a, i) => (
                          <li key={i} title={[a.judul, a.ket].filter(Boolean).join(", ")} className={`truncate border-l-[3px] pl-1.5 text-[12px] leading-[1.35] text-teks ${WARNA[a.jenis]}`}>{a.judul}</li>
                        ))}
                        {isi.length > 3 && <li><Link prefetch={false} scroll={false} href={ke(bulan, `&hari=${t}`)} className="pl-2 text-[12px] text-aksen hover:underline">{isi.length - 3} lagi</Link></li>}
                      </ul>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <section className="mt-6" aria-label="Acara hari terpilih">
          <h2 className="text-isi-lg font-semibold text-teks">{panjang(hari)}</h2>
          {padaHari(semua, hari).length ? <ul className="mt-3 space-y-3">{padaHari(semua, hari).map((a, i) => <BarisAcara key={i} a={a} />)}</ul> : <p className="mt-1 text-label text-samar">Tidak ada acara. Klik tanggal lain untuk melihat isinya.</p>}
        </section>
      </div>

      <div className="md:hidden" data-agenda>
        {agenda.size === 0 ? (
          <Kosong>{lewat ? "Tidak ada acara lagi bulan ini." : "Tidak ada acara di bulan ini."}</Kosong>
        ) : (
          <ol className="space-y-6">
            {[...agenda].sort(([a], [b]) => a.localeCompare(b)).map(([t, isi]) => (
              <li key={t}>
                <h3 className={`text-label font-semibold ${t === hariIni ? "text-aksen" : "text-teks"}`}>{t === hariIni ? "Hari ini, " : ""}{panjang(t)}</h3>
                <ul className="mt-2 space-y-3">{isi.map((a, i) => <BarisAcara key={i} a={a} />)}</ul>
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}
