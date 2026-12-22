import Link from "next/link";
import { JalankanTugas } from "@/components/kantor/jalankan-tugas";
import { Angka, Bagian, Kepala, Kosong, Saring, Sel, Sub, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";
import type { RingkasanMingguan } from "@/lib/server/tugas-terjadwal";

export const dynamic = "force-dynamic";

/** Rekap satu minggu untuk direktur, dibuat otomatis tiap Senin 08.00 WIB. */
export default async function Mingguan({ searchParams }: { searchParams: Promise<{ minggu?: string }> }) {
  const ctx = await konteksKantor();
  if (!punyaGlobal(ctx, ["direktur"])) return <TanpaAkses />;
  const { minggu } = await searchParams;
  const { data } = await ctx.sb.from("weekly_summaries").select("minggu, isi").order("minggu", { ascending: false }).limit(8);
  const daftar = (data ?? []) as { minggu: string; isi: RingkasanMingguan }[];
  const r = (daftar.find((d) => d.minggu === minggu) ?? daftar[0])?.isi;

  if (!r)
    return (
      <>
        <Kepala judul="Ringkasan mingguan" keterangan="Kas, piutang, proyek, dan K3 minggu lalu. Dibuat sendiri tiap Senin pukul 08.00 WIB." />
        <Bagian>
          <Kosong>Belum ada ringkasan. Yang pertama muncul Senin depan, atau buat sekarang dari data minggu lalu.</Kosong>
          <div className="mt-4">
            <JalankanTugas jenis="ringkasan-mingguan" label="Buat ringkasan minggu lalu" />
          </div>
        </Bagian>
      </>
    );

  const selisih = r.orangHari - r.orangHariLalu;
  return (
    <>
      <Kepala
        judul="Ringkasan mingguan"
        keterangan={`${formatTanggalPendek(r.mulai, false)} sampai ${formatTanggalPendek(r.sampai)}`}
        angka={
          <>
            <Angka label="Kas masuk" nilai={formatRupiahRingkas(r.kasMasuk)} ket={`Keluar ${formatRupiahRingkas(r.kasKeluar)}`} href="/kantor/keuangan?tab=arus" />
            <Angka label="Piutang lewat tempo" nilai={formatRupiahRingkas(r.piutangLewat)} nada={r.piutangLewat ? "bahaya" : "baik"} ket={r.tempoDepanJumlah ? `${r.tempoDepanJumlah} tagihan lagi jatuh tempo 7 hari ke depan` : "Tidak ada yang jatuh tempo minggu ini"} href="/kantor/keuangan" />
            <Angka label="Orang-hari kerja" nilai={r.orangHari} ket={selisih === 0 ? "Sama dengan minggu sebelumnya" : `${Math.abs(selisih)} ${selisih > 0 ? "lebih banyak" : "lebih sedikit"} dari minggu sebelumnya`} href="/kantor/tim/absensi" />
            <Angka label="Insiden K3" nilai={r.insiden} nada={r.insiden ? "bahaya" : "baik"} ket={r.insiden ? `${r.cedera} dengan cedera` : r.sos ? `${r.sos} panggilan SOS` : "Tidak ada kejadian"} href="/kantor/k3" />
          </>
        }
      />
      {daftar.length > 1 && (
        <Saring label="Pilih minggu" aktif={r.mulai} item={daftar.map((d) => ({ id: d.minggu, label: formatTanggalPendek(d.minggu, false), href: `/kantor/mingguan?minggu=${d.minggu}` }))} />
      )}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <Bagian judul="Proyek berjalan" keterangan="Kenaikan dihitung dari laporan harian yang diterima sampai Minggu.">
            {r.proyek.length === 0 ? (
              <Kosong>Tidak ada proyek berjalan.</Kosong>
            ) : (
              <Tabel kepala={["Proyek", "Progres", "Minggu ini", "Lewat jadwal"]} kanan={[1, 2, 3]}>
                {r.proyek.map((p) => (
                  <tr key={p.id}>
                    <Sel>
                      <Link prefetch={false} href={`/kantor/proyek/${p.id}`} className="font-medium text-teks hover:text-aksen">
                        {p.nama}
                      </Link>
                      <Sub>{p.kode}</Sub>
                    </Sel>
                    <Sel kanan lebar="md:whitespace-nowrap">{p.progres === null ? "Belum ada laporan" : `${p.progres}%`}</Sel>
                    <Sel kanan>{p.naik === null ? "–" : <span className={p.naik > 0 ? "text-baik" : "text-peringatan"}>{p.naik > 0 ? `+${p.naik}%` : p.naik === 0 ? "Tetap" : `${p.naik}%`}</span>}</Sel>
                    <Sel kanan>{p.terlambat ? <span className="text-bahaya">{p.terlambat} pekerjaan</span> : "Tidak ada"}</Sel>
                  </tr>
                ))}
              </Tabel>
            )}
          </Bagian>
          <Bagian judul="Tagihan yang belum dibayar klien" keterangan="Urut dari yang paling lama lewat jatuh tempo.">
            {r.menungguLewat.length === 0 ? (
              <Kosong>Tidak ada tagihan yang lewat jatuh tempo.</Kosong>
            ) : (
              <ul className="divide-y divide-garis">
                {r.menungguLewat.map((i) => (
                  <li key={i.nomor} className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <span className="min-w-0">
                      <span className="block text-isi font-medium text-teks">{i.klien}</span>
                      <span className="block text-label text-samar">
                        {i.nomor} · <span className="text-bahaya">lewat {i.hari} hari</span>
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold text-teks tabular-nums">{formatRupiah(i.nominal)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Bagian>
        </div>
        <aside className="min-w-0">
          <Bagian judul="Catatan minggu itu">
            <dl className="text-label">
              {[
                ["Tagihan terbit", formatRupiahRingkas(r.tagihanTerbit)],
                ["Jatuh tempo 7 hari ke depan", formatRupiahRingkas(r.tempoDepan)],
                ["Hutang vendor sampai 7 hari", formatRupiahRingkas(r.hutangDepan)],
                ["Laporan harian", String(r.laporan)],
                ["Prospek baru", String(r.prospekBaru)],
                ["Menunggu keputusan", String(r.keputusan)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 border-b border-garis py-2.5 last:border-0">
                  <dt className="text-teks-2">{k}</dt>
                  <dd className="font-semibold text-teks tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          </Bagian>
        </aside>
      </div>
    </>
  );
}
