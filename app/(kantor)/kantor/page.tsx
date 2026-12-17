import Link from "next/link";
import { TombolAksi } from "@/components/kantor/aksi";
import { Angka, Bagian, Kepala, Lencana } from "@/components/kantor/ui";
import { formatRupiahRingkas } from "@/lib/format";
import { muatAntrean, type GrupAntrean } from "@/lib/server/antrean";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";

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

const GRUP_DARURAT = new Set<GrupAntrean["id"]>(["sos", "insiden"]);

function GrafikHadir({ data }: { data: { label: string; nilai: number; hariIni: boolean }[] }) {
  const maks = Math.max(1, ...data.map((d) => d.nilai));
  if (data.every((d) => d.nilai === 0)) {
    return <p className="rounded-daftar border border-dashed border-garis bg-[#FAFBFD] px-3 py-5 text-center text-[12.5px] text-samar">Belum ada absen masuk dalam 7 hari terakhir.</p>;
  }
  return (
    <div className="flex h-32 items-end gap-2 pt-1" role="img" aria-label={`Kehadiran 7 hari: ${data.map((d) => `${d.label} ${d.nilai}`).join(", ")}`}>
      {data.map((d) => (
        <div key={d.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
          <span className={`text-[11px] tabular-nums ${d.hariIni ? "font-semibold text-teks" : "text-samar"}`}>{d.nilai}</span>
          <div
            className={`w-full max-w-7 rounded-[2px] ${d.hariIni ? "bg-aksen" : "bg-[#DCE4F2]"}`}
            style={{ height: `${Math.max(5, (d.nilai / maks) * 100)}%` }}
          />
          <span className={`text-[11px] ${d.hariIni ? "font-medium text-teks" : "text-samar"}`}>{d.label}</span>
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

  const [antrean, hadir, ditugaskan, proyek, tempo] = await Promise.all([
    muatAntrean(ctx),
    ctx.sb.from("attendance").select("employee_id, waktu_server").eq("jenis", "masuk").gte("waktu_server", `${hari7[0]}T00:00:00+07:00`),
    ctx.sb.from("assignments").select("employee_id").is("tanggal_selesai", null),
    ctx.sb.from("projects").select("id", { count: "exact", head: true }).eq("status", "berjalan"),
    lihatUang
      ? ctx.sb.from("invoices").select("nominal").in("status", ["terkirim", "lewat_tempo"]).lte("jatuh_tempo", tujuhHari)
      : Promise.resolve({ data: null }),
  ]);

  const perHari = new Map<string, Set<string>>(hari7.map((h) => [h, new Set()]));
  for (const r of hadir.data ?? []) perHari.get(zona.format(new Date(r.waktu_server as string)))?.add(r.employee_id as string);
  const jumlahHadir = perHari.get(hariIni)?.size ?? 0;
  const namaHari = new Intl.DateTimeFormat("id-ID", { weekday: "short", timeZone: "Asia/Jakarta" });
  const grafik = hari7.map((h) => ({ label: namaHari.format(new Date(`${h}T12:00:00+07:00`)).replace(".", ""), nilai: perHari.get(h)!.size, hariIni: h === hariIni }));
  const rataRata = Math.round(grafik.slice(0, 6).reduce((n, d) => n + d.nilai, 0) / 6);
  const jumlahTugas = new Set((ditugaskan.data ?? []).map((r) => r.employee_id)).size;
  const total = antrean.reduce((n, g) => n + g.butir.length, 0);
  const darurat = antrean.filter((g) => GRUP_DARURAT.has(g.id)).reduce((n, g) => n + g.butir.length, 0);
  const tanggal = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date());

  return (
    <>
      <Kepala
        judul="Hari ini"
        keterangan={`${tanggal} · ${ctx.pegawai.nama}${ctx.pegawai.jabatan ? ` (${ctx.pegawai.jabatan})` : ""}`}
        aksi={
          darurat > 0 ? (
            <Lencana nada="bahaya">{darurat} laporan darurat terbuka</Lencana>
          ) : undefined
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Angka
          label="Menunggu keputusan"
          nilai={total}
          nada={darurat ? "bahaya" : total ? "peringatan" : undefined}
          ket={total ? `${antrean.length} kategori antrean` : "Tidak ada antrean tertunda"}
        />
        <Angka
          label="Hadir hari ini"
          nilai={jumlahHadir}
          ket={jumlahTugas ? `dari ${jumlahTugas} personel ditugaskan` : `rata-rata ${rataRata} orang/hari`}
          href="/kantor/tim/absensi"
        />
        <Angka
          label="Proyek berjalan"
          nilai={proyek.count ?? 0}
          ket="Kontrak aktif di lapangan"
          href="/kantor/proyek"
        />
        {lihatUang && tempo.data ? (
          <Angka
            label="Jatuh tempo 7 hari"
            nilai={formatRupiahRingkas(tempo.data.reduce((n, r) => n + Number(r.nominal), 0))}
            ket={`${tempo.data.length} tagihan klien`}
            nada={tempo.data.length ? "peringatan" : undefined}
            href="/kantor/keuangan"
          />
        ) : (
          <Angka label="Rata-rata hadir" nilai={rataRata} ket="6 hari kerja sebelumnya" />
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div id="antrean" className="min-w-0 space-y-4">
          {antrean.length === 0 ? (
            <Bagian>
              <div className="py-6 text-center">
                <p className="text-[14px] font-medium text-teks">Tidak ada antrean persetujuan</p>
                <p className="mx-auto mt-1 max-w-sm text-[12.5px] text-samar">
                  Pengajuan baru, pemeriksaan laporan harian, dan persetujuan dokumen akan tampil di sini.
                </p>
              </div>
            </Bagian>
          ) : (
            antrean.map((g) => {
              const merah = GRUP_DARURAT.has(g.id);
              return (
                <section key={g.id} className="kartu min-w-0 overflow-hidden">
                  <div className="flex items-center justify-between gap-3 border-b border-garis bg-[#FAFBFD] px-4 py-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      {merah && <span className="size-2 shrink-0 rounded-full bg-bahaya" aria-hidden="true" />}
                      <h2 className="truncate text-[13.5px] font-semibold text-teks">{g.judul}</h2>
                    </div>
                    <span
                      className={`rounded-[3px] px-1.5 py-0.5 text-[11.5px] font-medium tabular-nums ${
                        merah ? "bg-[#FEF2F2] text-bahaya" : "bg-[#EEF1F6] text-teks-2"
                      }`}
                    >
                      {g.butir.length}
                    </span>
                  </div>
                  <ul className="divide-y divide-garis">
                    {g.butir.map((b) => (
                      <li
                        key={b.id}
                        data-baris
                        className="flex flex-col gap-3 px-4 py-3.5 transition-colors duration-100 hover:bg-[#FAFBFD] md:flex-row md:items-center md:justify-between"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-[13.5px] font-medium text-teks">{b.judul}</p>
                          {b.rincian && <p className="text-[12.5px] break-words text-teks-2">{b.rincian}</p>}
                          <p className="text-[12px] text-samar">
                            {b.waktu}
                            {b.tautan && (
                              <>
                                {" · "}
                                <Link
                                  prefetch={false}
                                  href={b.tautan.href}
                                  target={b.tautan.href.startsWith("/api/") ? "_blank" : undefined}
                                  className="font-medium text-aksen hover:underline"
                                >
                                  {b.tautan.label}
                                </Link>
                              </>
                            )}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-start gap-2">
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

        <aside className="min-w-0 space-y-4">
          <Bagian judul="Kehadiran 7 hari" keterangan={`Rata-rata ${rataRata} personel per hari`}>
            <GrafikHadir data={grafik} />
          </Bagian>

          <Bagian judul="Ringkasan lapangan">
            <dl className="divide-y divide-garis text-[12.5px]">
              <div className="flex items-center justify-between py-2 first:pt-0">
                <dt className="text-samar">Personel ditugaskan</dt>
                <dd className="font-medium text-teks tabular-nums">{jumlahTugas} orang</dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-samar">Absen masuk hari ini</dt>
                <dd className="font-medium text-teks tabular-nums">{jumlahHadir} orang</dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-samar">Proyek aktif</dt>
                <dd className="font-medium text-teks tabular-nums">{proyek.count ?? 0} kontrak</dd>
              </div>
              <div className="flex items-center justify-between py-2 last:pb-0">
                <dt className="text-samar">Kategori antrean terbuka</dt>
                <dd className="font-medium text-teks tabular-nums">{antrean.length} grup</dd>
              </div>
            </dl>
          </Bagian>
        </aside>
      </div>
    </>
  );
}
