import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatJam, formatTanggalPendek } from "@/lib/format";
import { konteksKantor, proyekSaya, punya } from "@/lib/server/kantor";
import { Aset, Perawatan } from "./lanjutan";
import { TombolUnduh } from "@/components/kantor/unduh";

export const dynamic = "force-dynamic";

const ST = { terbuka: ["Terbuka", "peringatan"], ditangani: ["Ditangani", "aksen"], selesai: ["Selesai", "baik"] } as const;
type N = "netral" | "baik" | "peringatan" | "bahaya" | "aksen";

export default async function Layanan({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const ctx = await konteksKantor();
  if (!punya(ctx, ["pm", "direktur"])) return <TanpaAkses />;
  const { tab: t } = await searchParams;
  const tab = t === "produksi" || t === "perawatan" || t === "aset" ? t : "tiket";
  const ids = proyekSaya(ctx);
  const kosong = ["00000000-0000-0000-0000-000000000000"];
  let qp = ctx.sb.from("projects").select("id, kode, nama, klien").order("kode");
  if (ids) qp = qp.in("id", ids.length ? ids : kosong);
  const { data: proyek } = await qp;
  const pid = (proyek ?? []).map((p) => p.id as string);
  const namaP = new Map((proyek ?? []).map((p) => [p.id as string, `${p.kode}`]));
  const [{ data: tiket }, { data: plts }, { data: teknisi }] = await Promise.all([
    ctx.sb.from("service_tickets").select("id, klien, judul, batas_respons, eskalasi_pm, teknisi_nama, status, created_at, project_id, foto").in("project_id", pid.length ? pid : kosong).order("status").order("batas_respons"),
    // batas-ok: laporan bulanan terbaru
    ctx.sb.from("plts_monthly_reports").select("id, project_id, bulan, produksi_kwh, target_kwh, penghematan_rp, co2_ton").in("project_id", pid.length ? pid : kosong).order("bulan", { ascending: false }).limit(60),
    ctx.admin.from("user_roles").select("employees(nama)").in("role", ["teknisi", "site_lead"]),
  ]);
  const namaTeknisi = [...new Set((teknisi ?? []).map((r) => (r.employees as unknown as { nama: string } | null)?.nama).filter(Boolean))] as string[];
  const kini = Date.now();

  return (
    <>
      <Kepala judul="Layanan" keterangan="Tiket gangguan dari klien dan laporan produksi bulanan untuk portal klien." aksi={<TombolUnduh href="/api/kantor/ekspor/layanan" />} />
      <Tab
        aktif={tab}
        item={[
          { id: "tiket", label: "Tiket gangguan", href: "/kantor/layanan", jumlah: (tiket ?? []).filter((x) => x.status === "terbuka").length },
          { id: "produksi", label: "Laporan produksi PLTS", href: "/kantor/layanan?tab=produksi" },
          { id: "perawatan", label: "Perawatan terjadwal", href: "/kantor/layanan?tab=perawatan" },
          { id: "aset", label: "Aset dan garansi", href: "/kantor/layanan?tab=aset" },
        ]}
      />
      {tab === "perawatan" ? (
        <Perawatan ctx={ctx} proyek={(proyek ?? []) as { id: string; kode: string; nama: string }[]} />
      ) : tab === "aset" ? (
        <Aset ctx={ctx} proyek={(proyek ?? []) as { id: string; kode: string; nama: string }[]} />
      ) : tab === "tiket" ? (
        <div className="space-y-5">
          <Bagian rapat>
            {(tiket ?? []).length === 0 ? (
              <div className="p-5">
                <Kosong>Belum ada tiket.</Kosong>
              </div>
            ) : (
              <div className="px-5">
                <Tabel kepala={["Tiket", "Batas respons", "Teknisi", "Status", ""]}>
                  {(tiket ?? []).map((x) => {
                    const lewat = x.status === "terbuka" && Date.parse(x.batas_respons as string) < kini;
                    const [l, n] = (lewat ? ["Lewat batas", "bahaya"] : (ST[x.status as keyof typeof ST] ?? [x.status, "netral"])) as readonly [string, N];
                    return (
                      <tr key={x.id as string}>
                        <Sel>
                          {x.judul as string}
                          <Sub>
                            {x.klien as string} · {namaP.get(x.project_id as string) ?? ""} · {formatTanggalPendek(x.created_at as string, false)}
                            {x.eskalasi_pm ? <span className="text-bahaya"> · dieskalasi ke PM</span> : null}
                          </Sub>
                          {((x.foto as string[] | null) ?? []).length > 0 && (
                            <span className="mt-2 flex flex-wrap gap-2">
                              {(x.foto as string[]).map((f, n) => (
                                <a key={f} href={`/api/kantor/berkas?path=${encodeURIComponent(f)}`} target="_blank" rel="noreferrer">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={`/api/kantor/berkas?path=${encodeURIComponent(f)}`} alt={`Foto gangguan ${n + 1}`} loading="lazy" className="size-12 rounded-lg bg-latar object-cover" />
                                </a>
                              ))}
                            </span>
                          )}
                        </Sel>
                        <Sel>
                          {formatTanggalPendek(x.batas_respons as string, false)}, {formatJam(x.batas_respons as string)} WIB
                        </Sel>
                        <Sel>{(x.teknisi_nama as string) ?? <span className="text-samar">–</span>}</Sel>
                        <Sel>
                          <Lencana nada={n}>{l}</Lencana>
                        </Sel>
                        <Sel kanan>
                          <span className="inline-flex flex-wrap justify-end gap-2">
                            {x.status === "terbuka" && (
                              <TombolAksi
                                aksi="tiket_tangani"
                                payload={{ id: x.id, status: "ditangani" }}
                                label="Tugaskan teknisi"
                                alasan={{ label: namaTeknisi.length ? `Nama teknisi, mis. ${namaTeknisi[0]}` : "Nama teknisi", wajib: true }}
                                kunciAlasan="teknisiNama"
                              />
                            )}
                            {x.status !== "selesai" && <TombolAksi aksi="tiket_tangani" payload={{ id: x.id, status: "selesai" }} label="Selesai" tahan />}
                            {bolehKelola(ctx, "tiket", x.project_id as string | null) && <Kelola jenis="tiket" id={x.id as string} terkunci={x.status === "selesai"} />}
                          </span>
                        </Sel>
                      </tr>
                    );
                  })}
                </Tabel>
              </div>
            )}
          </Bagian>
          {(proyek ?? []).length > 0 && (
            <Bagian judul="Catat tiket dari telepon atau WhatsApp">
              <FormAksi
                aksi="tiket_buat"
                bisaTutup="Catat tiket"
                tombol="Simpan tiket"
                berhasil="Tiket tercatat dengan batas respons 4 jam"
                isian={[
                  { nama: "projectId", label: "Proyek", tipe: "pilih", wajib: true, opsi: (proyek ?? []).map((p) => ({ nilai: p.id as string, label: `${p.kode} · ${p.klien}` })) },
                  { nama: "judul", label: "Gangguan yang dilaporkan", tipe: "panjang", wajib: true },
                ]}
              />
            </Bagian>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <Bagian rapat>
            {(plts ?? []).length === 0 ? (
              <div className="p-5">
                <Kosong>Belum ada laporan produksi.</Kosong>
              </div>
            ) : (
              <div className="px-5">
                <Tabel kepala={["Proyek", "Bulan", "Produksi", "Target", "Penghematan", "CO₂", ""]} kanan={[2, 3, 4, 5]}>
                  {(plts ?? []).map((r) => (
                    <tr key={r.id as string}>
                      <Sel>{namaP.get(r.project_id as string)}</Sel>
                      <Sel>{new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(`${r.bulan}T12:00:00+07:00`))}</Sel>
                      <Sel kanan>
                        <span className={Number(r.produksi_kwh) < Number(r.target_kwh) ? "text-peringatan" : ""}>{Number(r.produksi_kwh).toLocaleString("id-ID")} kWh</span>
                      </Sel>
                      <Sel kanan>{Number(r.target_kwh).toLocaleString("id-ID")} kWh</Sel>
                      <Sel kanan>Rp{Number(r.penghematan_rp).toLocaleString("id-ID")}</Sel>
                      <Sel kanan>{Number(r.co2_ton).toLocaleString("id-ID")} ton</Sel>
                      <Sel kanan>
                        <span className="inline-flex flex-wrap items-center justify-end gap-2">
                          <TombolUnduh href={`/api/dokumen/plts/${r.project_id}?bulan=${String(r.bulan).slice(0, 7)}`} jenis="pdf" label="PDF" />
                          {bolehKelola(ctx, "plts", r.project_id as string) && <Kelola jenis="plts" id={r.id as string} />}
                        </span>
                      </Sel>
                    </tr>
                  ))}
                </Tabel>
              </div>
            )}
          </Bagian>
          {(proyek ?? []).length > 0 && (
            <Bagian judul="Kirim laporan bulan ini" keterangan="Penghematan dan CO₂ dihitung otomatis. Klien menerima kabar di portal.">
              <FormAksi
                aksi="plts_laporan"
                tombol="Kirim ke portal klien"
                berhasil="Laporan terkirim"
                isian={[
                  { nama: "projectId", label: "Proyek", tipe: "pilih", wajib: true, opsi: (proyek ?? []).map((p) => ({ nilai: p.id as string, label: `${p.kode} · ${p.nama}` })) },
                  { nama: "bulan", label: "Bulan", tipe: "bulan", wajib: true },
                  { nama: "produksiKwh", label: "Produksi (kWh)", tipe: "angka", wajib: true },
                  { nama: "targetKwh", label: "Target (kWh)", tipe: "angka", wajib: true },
                  { nama: "tarifKwh", label: "Tarif listrik per kWh (Rp)", tipe: "angka", wajib: true, bawaan: "1444" },
                ]}
              />
            </Bagian>
          )}
        </div>
      )}
    </>
  );
}
