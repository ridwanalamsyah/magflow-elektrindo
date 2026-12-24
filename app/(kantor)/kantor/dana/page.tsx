import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Angka, Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import { konteksKantor, punya, punyaGlobal } from "@/lib/server/kantor";
import { punyaPeran } from "@/lib/server/konteks";
import { TombolUnduh } from "@/components/kantor/unduh";

export const dynamic = "force-dynamic";

const STATUS = {
  menunggu: ["Menunggu persetujuan", "peringatan"],
  disetujui: ["Disetujui, belum cair", "aksen"],
  dicairkan: ["Sudah cair", "aksen"],
  selesai: ["Selesai", "baik"],
  ditolak: ["Ditolak", "bahaya"],
  dibatalkan: ["Dibatalkan", "netral"],
} as const;
const TAB = ["aktif", "selesai"] as const;
const n = (v: unknown) => Number(v ?? 0);

const MUNDUR_DANA: Record<string, string> = { disetujui: "Batalkan persetujuan", ditolak: "Batalkan penolakan", dicairkan: "Batalkan pencairan", selesai: "Buka lagi realisasi" };

export default async function DanaSite({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const ctx = await konteksKantor();
  if (!punya(ctx, ["pm", "finance", "direktur"])) return <TanpaAkses />;
  const { tab: t } = await searchParams;
  const tab = TAB.includes(t as (typeof TAB)[number]) ? (t as (typeof TAB)[number]) : "aktif";
  const keuangan = punyaGlobal(ctx, ["finance", "direktur"]);

  const [{ data: ditutup }, { data: dana }, { data: sites }, { data: emp }] = await Promise.all([
    ctx.sb.from("dana_operasional").select("realisasi").eq("status", "selesai"),
    terbukaDanTerbaru(() => ctx.sb
      .from("dana_operasional")
      .select("id, site_id, diajukan_oleh, tanggal, keperluan, rincian, nominal, status, catatan_penyetuju, dicairkan_at, realisasi, created_at")
      .order("created_at", { ascending: false }), (q) => q.in("status", ["menunggu", "disetujui", "dicairkan"]), 300),
    ctx.sb.from("sites").select("id, nama, project_id, projects(nama, status)").order("nama"),
    ctx.admin.from("employees").select("id, nama"),
  ]);
  const site = new Map((sites ?? []).map((s) => [s.id as string, s]));
  const nama = new Map((emp ?? []).map((e) => [e.id as string, e.nama as string]));
  const aktif = (dana ?? []).filter((d) => ["menunggu", "disetujui", "dicairkan"].includes(d.status as string));
  const tampil = tab === "aktif" ? aktif : (dana ?? []).filter((d) => !aktif.includes(d));
  const jumlah = (s: string) => (dana ?? []).filter((d) => d.status === s).reduce((x, d) => x + n(d.nominal), 0);
  const bisaPutus = (d: Record<string, unknown>) => {
    const pid = site.get(d.site_id as string)?.project_id as string | undefined;
    return punyaPeran(ctx, ["pm", "finance", "direktur"], pid) && (d.diajukan_oleh !== ctx.pegawai.id || punyaGlobal(ctx, ["direktur"]));
  };

  return (
    <>
      <Kepala judul="Dana operasional site" keterangan="Permintaan dana dari site: disetujui PM atau Finance, dicairkan Finance, lalu ditutup dengan realisasi dan nota." aksi={<TombolUnduh href="/api/kantor/ekspor/dana" />}
        angka={
          <>
        <Angka label="Menunggu persetujuan" nilai={formatRupiahRingkas(jumlah("menunggu"))} nada={jumlah("menunggu") ? "peringatan" : undefined} />
        <Angka label="Disetujui, belum cair" nilai={formatRupiahRingkas(jumlah("disetujui"))} />
        <Angka label="Cair, belum dilaporkan" nilai={formatRupiahRingkas(jumlah("dicairkan"))} />
        <Angka label="Selesai" nilai={formatRupiahRingkas((ditutup ?? []).reduce((x, d) => x + n(d.realisasi), 0))} ket="nilai realisasi" />
          </>
        }
      />
      <Tab
        aktif={tab}
        item={[
          { id: "aktif", label: "Berjalan", href: "/kantor/dana", jumlah: aktif.length },
          { id: "selesai", label: "Riwayat", href: "/kantor/dana?tab=selesai" },
        ]}
      />
      <div className="space-y-5">
        <Bagian rapat>
          {tampil.length === 0 ? (
            <div className="p-5">
              <Kosong>{tab === "aktif" ? "Tidak ada permintaan dana yang berjalan." : "Belum ada riwayat."}</Kosong>
            </div>
          ) : (
            <div className="px-5">
              <Tabel kepala={["Site", "Keperluan", "Nominal", "Status", ""]} kanan={[2]} ringkas={2}>
                {tampil.map((d) => {
                  const [lb, nd] = STATUS[d.status as keyof typeof STATUS] ?? ["", "netral"];
                  const s = site.get(d.site_id as string);
                  const rinci = (d.rincian as { uraian: string; qty: number; satuan?: string; harga: number }[]) ?? [];
                  return (
                    <tr key={d.id as string}>
                      <Sel>
                        {(s?.nama as string) ?? "Site"}
                        <Sub>
                          {nama.get(d.diajukan_oleh as string) ?? "Karyawan"} · {formatTanggalPendek(d.tanggal as string)}
                        </Sub>
                      </Sel>
                      <Sel>
                        {d.keperluan as string}
                        {rinci.length > 1 || (rinci[0] && rinci[0].uraian !== d.keperluan) ? (
                          <Sub>{rinci.map((r) => `${r.uraian} ${r.qty}${r.satuan ? ` ${r.satuan}` : ""} × ${formatRupiah(r.harga)}`).join(" · ")}</Sub>
                        ) : null}
                        {d.catatan_penyetuju ? <Sub>Catatan: {d.catatan_penyetuju as string}</Sub> : null}
                      </Sel>
                      <Sel kanan>
                        {formatRupiah(n(d.nominal))}
                        {d.status === "selesai" && <Sub>realisasi {formatRupiah(n(d.realisasi))}</Sub>}
                      </Sel>
                      <Sel>
                        <Lencana nada={nd}>{lb}</Lencana>
                      </Sel>
                      <Sel>
                        <div className="flex flex-wrap gap-2">
                          {d.status === "menunggu" && bisaPutus(d) && (
                            <>
                              <TombolAksi aksi="dana_putuskan" payload={{ id: d.id as string, setuju: true }} label="Setujui" varian="utama" />
                              <TombolAksi aksi="dana_putuskan" payload={{ id: d.id as string, setuju: false }} label="Tolak" varian="bahaya" alasan={{ label: "Alasan ditolak", wajib: true }} kunciAlasan="catatan" />
                            </>
                          )}
                          {d.status === "disetujui" && keuangan && <TombolAksi aksi="dana_cairkan" payload={{ id: d.id as string }} label="Tandai sudah cair" varian="utama" tahan />}
                          {keuangan && MUNDUR_DANA[d.status as string] && <TombolAksi aksi="kelola_mundur" payload={{ jenis: "dana", id: d.id as string }} label={MUNDUR_DANA[d.status as string]} tahan />}
                          {["menunggu", "ditolak", "dibatalkan"].includes(d.status as string) && d.diajukan_oleh === ctx.pegawai.id && bolehKelola(ctx, "dana", s?.project_id as string | undefined) && <Kelola jenis="dana" id={d.id as string} terkunci={d.status !== "menunggu"} />}
                        </div>
                        {d.status === "dicairkan" && keuangan && (
                          <div className="mt-2 max-w-xs">
                            <FormAksi aksi="dana_selesai" tetap={{ id: d.id as string }} tombol="Tutup dengan realisasi" bisaTutup="Isi realisasi" isian={[{ nama: "realisasi", label: "Total realisasi sesuai nota", tipe: "rupiah", wajib: true }]} />
                          </div>
                        )}
                      </Sel>
                    </tr>
                  );
                })}
              </Tabel>
            </div>
          )}
        </Bagian>

        <Bagian judul="Ajukan dana untuk site" keterangan="Site lead mengajukan dari aplikasi. PM bisa mengajukan dari sini; persetujuan tetap oleh orang lain.">
          <FormAksi
            aksi="dana_buat"
            tombol="Ajukan dana"
            berhasil="Permintaan dana terkirim"
            isian={[
              {
                nama: "siteId",
                label: "Site",
                tipe: "pilih",
                wajib: true,
                opsi: (sites ?? [])
                  .filter((s) => (s.projects as { status?: string } | null)?.status !== "selesai" && punyaPeran(ctx, ["pm", "finance", "direktur"], s.project_id as string))
                  .map((s) => ({ nilai: s.id as string, label: s.nama as string })),
              },
              { nama: "nominal", label: "Nominal", tipe: "rupiah", wajib: true },
              { nama: "tanggal", label: "Dibutuhkan tanggal", tipe: "tanggal" },
              { nama: "keperluan", label: "Keperluan", tipe: "panjang", wajib: true, petunjuk: "Misal: BBM genset minggu 2, sewa mobil, konsumsi lembur." },
            ]}
          />
        </Bagian>
      </div>
    </>
  );
}
