import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Bagian, Kosong, Lencana, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import type { konteksKantor } from "@/lib/server/kantor";

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;
type R = Record<string, unknown>;
type P = { id: string; kode: string; nama: string };
const KOSONG = "00000000-0000-0000-0000-000000000000";
const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

export async function Perawatan({ ctx, proyek }: { ctx: Ctx; proyek: P[] }) {
  const pid = proyek.map((p) => p.id);
  const kode = new Map(proyek.map((p) => [p.id, p.kode]));
  const { data } = await ctx.sb.from("maintenance_plans").select("id, project_id, judul, interval_bulan, berikut, sampai, nilai_per_kunjungan, aktif").in("project_id", pid.length ? pid : [KOSONG]).order("aktif", { ascending: false }).order("berikut");
  const hari = hariIni();
  const minggu = new Date(Date.now() + 7 * 3_600_000 + 7 * 86_400_000).toISOString().slice(0, 10);
  return (
    <div className="space-y-5">
      <Bagian
        judul="Kontrak perawatan terjadwal"
        keterangan="Setiap pagi sistem membuat tiket kunjungan untuk jadwal yang jatuh dalam 7 hari, lalu memajukan tanggal berikutnya sesuai interval. Jadwal berhenti otomatis setelah tanggal kontrak berakhir."
      >
        {(data ?? []).length === 0 ? (
          <Kosong>Belum ada kontrak perawatan.</Kosong>
        ) : (
          <Tabel kepala={["Perawatan", "Interval", "Kunjungan berikut", "Kontrak s.d.", "Nilai/kunjungan", ""]} kanan={[4]}>
            {((data ?? []) as R[]).map((m) => (
              <tr key={m.id as string}>
                <Sel>
                  {m.judul as string}
                  <Sub>{kode.get(m.project_id as string)}</Sub>
                </Sel>
                <Sel>Tiap {m.interval_bulan as number} bulan</Sel>
                <Sel>
                  {m.aktif ? (
                    <span className={String(m.berikut) < hari ? "text-bahaya" : String(m.berikut) <= minggu ? "text-peringatan" : ""}>{formatTanggalPendek(m.berikut as string)}</span>
                  ) : (
                    <Lencana>Nonaktif</Lencana>
                  )}
                </Sel>
                <Sel>{m.sampai ? formatTanggalPendek(m.sampai as string) : "Tanpa batas"}</Sel>
                <Sel kanan>{Number(m.nilai_per_kunjungan) ? formatRupiah(Number(m.nilai_per_kunjungan)) : "–"}</Sel>
                <Sel>
                  <TombolAksi aksi="perawatan_aktif" payload={{ id: m.id as string, aktif: !m.aktif }} label={m.aktif ? "Hentikan" : "Aktifkan"} varian="kedua" />{" "}
                  {bolehKelola(ctx, "perawatan", m.project_id as string) && <Kelola jenis="perawatan" id={m.id as string} />}
                </Sel>
              </tr>
            ))}
          </Tabel>
        )}
        {proyek.length > 0 && (
          <div className="mt-4">
            <FormAksi
              aksi="perawatan_buat"
              bisaTutup="Tambah kontrak perawatan"
              tombol="Simpan"
              berhasil="Jadwal perawatan dibuat"
              isian={[
                { nama: "projectId", label: "Proyek / klien", tipe: "pilih", wajib: true, opsi: proyek.map((p) => ({ nilai: p.id, label: `${p.kode} · ${p.nama}` })) },
                { nama: "judul", label: "Nama perawatan", wajib: true, petunjuk: "Mis. Preventive maintenance panel & trafo" },
                { nama: "intervalBulan", label: "Interval", tipe: "pilih", wajib: true, bawaan: "3", opsi: [1, 2, 3, 4, 6, 12].map((n) => ({ nilai: String(n), label: `Tiap ${n} bulan` })) },
                { nama: "berikut", label: "Kunjungan pertama", tipe: "tanggal", wajib: true },
                { nama: "sampai", label: "Kontrak berakhir", tipe: "tanggal", kosongNull: true },
                { nama: "nilai", label: "Nilai per kunjungan (Rp)", tipe: "rupiah" },
              ]}
            />
          </div>
        )}
      </Bagian>
    </div>
  );
}

export async function Aset({ ctx, proyek }: { ctx: Ctx; proyek: P[] }) {
  const pid = proyek.map((p) => p.id);
  const kode = new Map(proyek.map((p) => [p.id, p.kode]));
  const { data: aset } = await ctx.sb.from("client_assets").select("id, project_id, nama, merek, tipe, nomor_seri, lokasi, dipasang, garansi_sampai, uji_ulang").in("project_id", pid.length ? pid : [KOSONG]).order("project_id").order("nama");
  const aid = (aset ?? []).map((a) => a.id as string);
  const { data: tautan } = await ctx.sb.from("asset_tests").select("asset_id, test_record_id").in("asset_id", aid.length ? aid : [KOSONG]);
  const tid = [...new Set((tautan ?? []).map((t) => t.test_record_id as string))];
  const { data: uji } = await ctx.sb.from("test_records").select("id, kode_verif, judul, tanggal, lulus").in("id", tid.length ? tid : [KOSONG]);
  const ujiMap = new Map((uji ?? []).map((u) => [u.id as string, u]));
  const hari = hariIni();
  const tigaBulan = new Date(Date.now() + 7 * 3_600_000 + 90 * 86_400_000).toISOString().slice(0, 10);
  return (
    <div className="space-y-5">
      <Bagian judul="Aset terpasang dan garansi" keterangan="Peralatan yang dipasang di klien, masa garansinya, dan riwayat uji yang ditautkan lewat kode verifikasi laporan uji. Klien melihat daftar ini di Portal.">
        {(aset ?? []).length === 0 ? (
          <Kosong>Belum ada aset tercatat.</Kosong>
        ) : (
          <Tabel kepala={["Aset", "Lokasi", "Garansi", "Uji ulang", "Riwayat uji", ""]}>
            {((aset ?? []) as R[]).map((a) => {
              const g = a.garansi_sampai as string | null;
              const riwayat = (tautan ?? [])
                .filter((t) => t.asset_id === a.id)
                .map((t) => ujiMap.get(t.test_record_id as string))
                .filter(Boolean)
                .sort((x, y) => String(y!.tanggal).localeCompare(String(x!.tanggal)));
              return (
                <tr key={a.id as string}>
                  <Sel>
                    {a.nama as string}
                    <Sub>
                      {[kode.get(a.project_id as string), a.merek, a.tipe, a.nomor_seri ? `SN ${a.nomor_seri}` : null].filter(Boolean).join(" · ")}
                    </Sub>
                  </Sel>
                  <Sel>
                    {(a.lokasi as string) ?? "–"}
                    {a.dipasang ? <Sub>Dipasang {formatTanggalPendek(a.dipasang as string)}</Sub> : null}
                  </Sel>
                  <Sel>{g ? <Lencana nada={g < hari ? "netral" : g <= tigaBulan ? "peringatan" : "baik"}>{g < hari ? "Habis" : "s.d."} {formatTanggalPendek(g)}</Lencana> : <span className="text-samar">–</span>}</Sel>
                  <Sel>{a.uji_ulang ? <Lencana nada={String(a.uji_ulang) < hari ? "bahaya" : String(a.uji_ulang) <= tigaBulan ? "peringatan" : "netral"}>{formatTanggalPendek(a.uji_ulang as string)}</Lencana> : <span className="text-samar">–</span>}</Sel>
                  <Sel>
                    {riwayat.length ? (
                      <ul className="space-y-0.5">
                        {riwayat.slice(0, 4).map((u) => (
                          <li key={u!.id as string} className="text-label">
                            <a className="text-aksen hover:underline" href={`/verifikasi/${u!.kode_verif as string}`} target="_blank" rel="noreferrer">
                              {u!.judul as string}
                            </a>{" "}
                            <span className="text-samar">
                              {formatTanggalPendek(u!.tanggal as string)} · {u!.lulus ? "lulus" : "gagal"}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-samar">Belum ada</span>
                    )}
                  </Sel>
                  <Sel>
                    <div className="flex flex-wrap justify-end gap-2">
                      <TombolAksi aksi="aset_uji" payload={{ assetId: a.id as string }} label="Tautkan uji" varian="kedua" alasan={{ label: "Kode verifikasi laporan uji", wajib: true }} kunciAlasan="kodeVerif" />
                      {bolehKelola(ctx, "aset", a.project_id as string) && <Kelola jenis="aset" id={a.id as string} />}
                    </div>
                  </Sel>
                </tr>
              );
            })}
          </Tabel>
        )}
        {proyek.length > 0 && (
          <div className="mt-4">
            <FormAksi
              aksi="aset_buat"
              bisaTutup="Tambah aset"
              tombol="Simpan"
              berhasil="Aset dicatat"
              isian={[
                { nama: "projectId", label: "Proyek / klien", tipe: "pilih", wajib: true, opsi: proyek.map((p) => ({ nilai: p.id, label: `${p.kode} · ${p.nama}` })) },
                { nama: "nama", label: "Nama aset", wajib: true, petunjuk: "Mis. Trafo 1000 kVA, Inverter 50 kW" },
                { nama: "merek", label: "Merek", kosongNull: true },
                { nama: "tipe", label: "Tipe / model", kosongNull: true },
                { nama: "nomorSeri", label: "Nomor seri", kosongNull: true },
                { nama: "lokasi", label: "Lokasi pasang", kosongNull: true },
                { nama: "dipasang", label: "Tanggal pasang", tipe: "tanggal", kosongNull: true },
                { nama: "garansiSampai", label: "Garansi sampai", tipe: "tanggal", kosongNull: true },
                { nama: "ujiUlang", label: "Uji ulang berikutnya", tipe: "tanggal", kosongNull: true, petunjuk: "Anda diingatkan 30 hari sebelumnya" },
              ]}
            />
          </div>
        )}
      </Bagian>
    </div>
  );
}
