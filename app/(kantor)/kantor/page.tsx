import Link from "next/link";
import { TombolAksi } from "@/components/kantor/aksi";
import { Angka, Bagian, Kepala } from "@/components/kantor/ui";
import { formatRupiahRingkas } from "@/lib/format";
import { muatAntrean, type GrupAntrean } from "@/lib/server/antrean";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";

export const dynamic = "force-dynamic";
import { ukur, laporanWaktu } from "@/lib/server/waktu"; // SEMENTARA-UKUR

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

export default async function HariIni() {
  const ctx = await konteksKantor();
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const lihatUang = punyaGlobal(ctx, ["finance", "direktur"]);
  const tujuhHari = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);

  const [antrean, hadir, ditugaskan, proyek, tempo] = await ukur("halaman.data", Promise.all([ // SEMENTARA-UKUR
    muatAntrean(ctx),
    ctx.sb.from("attendance").select("employee_id").eq("jenis", "masuk").gte("waktu_server", `${hariIni}T00:00:00+07:00`),
    ctx.sb.from("assignments").select("employee_id").is("tanggal_selesai", null),
    ctx.sb.from("projects").select("id", { count: "exact", head: true }).eq("status", "berjalan"),
    lihatUang
      ? ctx.sb.from("invoices").select("nominal").in("status", ["terkirim", "lewat_tempo"]).lte("jatuh_tempo", tujuhHari)
      : Promise.resolve({ data: null }),
  ])); // SEMENTARA-UKUR
  const jumlahHadir = new Set((hadir.data ?? []).map((r) => r.employee_id)).size;
  const jumlahTugas = new Set((ditugaskan.data ?? []).map((r) => r.employee_id)).size;
  const total = antrean.reduce((n, g) => n + g.butir.length, 0);
  const tanggal = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" }).format(new Date());

  return (
    <>
      <script type="application/json" id="waktu-server" dangerouslySetInnerHTML={{ __html: laporanWaktu() }} />{/* SEMENTARA-UKUR */}
      <Kepala judul={`Selamat bekerja, ${ctx.pegawai.nama.split(" ")[0]}`} keterangan={tanggal} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Angka label="Menunggu keputusan Anda" nilai={total} nada={total ? "peringatan" : undefined} />
        <Angka label="Hadir hari ini" nilai={jumlahHadir} ket={jumlahTugas ? `dari ${jumlahTugas} orang bertugas di site` : undefined} />
        <Angka label="Proyek berjalan" nilai={proyek.count ?? 0} />
        {lihatUang && tempo.data ? (
          <Angka
            label="Tagihan jatuh tempo 7 hari"
            nilai={formatRupiahRingkas(tempo.data.reduce((n, r) => n + Number(r.nominal), 0))}
            ket={`${tempo.data.length} tagihan`}
            nada={tempo.data.length ? "peringatan" : undefined}
          />
        ) : (
          <Angka label="Tanggal" nilai={new Intl.DateTimeFormat("id-ID", { day: "numeric", timeZone: "Asia/Jakarta" }).format(new Date())} ket={tanggal.split(",")[0]} />
        )}
      </div>

      {antrean.length === 0 ? (
        <Bagian>
          <div className="py-6 text-center">
            <p className="text-isi font-medium text-teks">Tidak ada yang menunggu keputusan Anda</p>
            <p className="mt-1 text-label text-teks-2">Pengajuan, laporan, dan persetujuan baru akan muncul di sini.</p>
          </div>
        </Bagian>
      ) : (
        <div className="space-y-5">
          {antrean.map((g) => (
            <Bagian key={g.id} judul={g.judul} keterangan={`${g.butir.length} menunggu`} rapat>
              <ul className="divide-y divide-garis border-t border-garis">
                {g.butir.map((b) => (
                  <li key={b.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-start md:justify-between">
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
                    <div className="flex shrink-0 flex-wrap items-start gap-2">
                      <Tindakan grup={g.id} id={b.id} />
                    </div>
                  </li>
                ))}
              </ul>
            </Bagian>
          ))}
        </div>
      )}
    </>
  );
}
