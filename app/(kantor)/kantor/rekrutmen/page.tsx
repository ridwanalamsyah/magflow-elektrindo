import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatTanggalPendek } from "@/lib/format";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";
import { TombolUnduh } from "@/components/kantor/unduh";

export const dynamic = "force-dynamic";

const STATUS = { baru: ["Baru", "aksen"], seleksi: ["Seleksi", "peringatan"], diterima: ["Diterima", "baik"], ditolak: ["Ditolak", "netral"] } as const;

export default async function Rekrutmen() {
  const ctx = await konteksKantor();
  if (!punyaGlobal(ctx, ["hr", "direktur"])) return <TanpaAkses />;
  const [{ data: low }, { data: lamaran }] = await Promise.all([
    ctx.sb.from("job_openings").select("id, judul, lokasi, jenis_kontrak, kuota, syarat_ak3, aktif, created_at").order("aktif", { ascending: false }).order("created_at", { ascending: false }),
    terbukaDanTerbaru(() => ctx.sb.from("daily_worker_applications").select("id, opening_id, nama, no_hp, domisili, pengalaman, punya_ak3, status, created_at").order("created_at", { ascending: false }), (q) => q.in("status", ["baru", "seleksi"]), 200),
  ]);
  const judul = new Map((low ?? []).map((l) => [l.id as string, l.judul as string]));
  const hp = (n: string) => n.replace(/^\+?62/, "0");

  return (
    <>
      <Kepala judul="Rekrutmen" keterangan="Lowongan aktif tampil di halaman karier website. Lamaran masuk langsung ke sini." aksi={<TombolUnduh href="/api/kantor/ekspor/rekrutmen" />} />
      <div className="space-y-5">
        <Bagian judul="Lamaran" keterangan={`${(lamaran ?? []).filter((l) => l.status === "baru").length} lamaran baru`} rapat>
          {(lamaran ?? []).length === 0 ? (
            <div className="px-5 pb-5">
              <Kosong>Belum ada lamaran masuk.</Kosong>
            </div>
          ) : (
            <div className="px-5">
              <Tabel kepala={["Pelamar", "Lowongan", "Pengalaman", "Status", ""]}>
                {(lamaran ?? []).map((l) => {
                  const [lb, nd] = STATUS[l.status as keyof typeof STATUS] ?? ["", "netral"];
                  return (
                    <tr key={l.id as string}>
                      <Sel>
                        {l.nama as string}
                        <Sub>
                          <a href={`https://wa.me/${String(l.no_hp).replace(/\D/g, "").replace(/^0/, "62")}`} target="_blank" rel="noreferrer" className="text-aksen underline underline-offset-2">
                            {hp(l.no_hp as string)}
                          </a>{" "}
                          · {l.domisili as string}
                        </Sub>
                      </Sel>
                      <Sel>
                        {judul.get(l.opening_id as string) ?? "Umum"}
                        <Sub>{formatTanggalPendek(l.created_at as string)}</Sub>
                      </Sel>
                      <Sel>
                        {((l.pengalaman as string | null) ?? "").replace(/^\[[^\]]*\]\s*/, "") || <span className="text-samar">–</span>}
                        {l.punya_ak3 ? <Sub>Punya sertifikat AK3</Sub> : null}
                      </Sel>
                      <Sel>
                        <Lencana nada={nd}>{lb}</Lencana>
                      </Sel>
                      <Sel kanan>
                        <span className="inline-flex flex-wrap justify-end gap-2">
                          {l.status === "baru" && <TombolAksi aksi="pelamar_status" payload={{ id: l.id, status: "seleksi" }} label="Seleksi" />}
                          {(l.status === "baru" || l.status === "seleksi") && (
                            <>
                              <TombolAksi aksi="pelamar_status" payload={{ id: l.id, status: "diterima" }} label="Terima" varian="utama" />
                              <TombolAksi aksi="pelamar_status" payload={{ id: l.id, status: "ditolak" }} label="Tolak" varian="bahaya" />
                            </>
                          )}
                          {bolehKelola(ctx, "pelamar") && <Kelola jenis="pelamar" id={l.id as string} />}
                        </span>
                      </Sel>
                    </tr>
                  );
                })}
              </Tabel>
            </div>
          )}
        </Bagian>

        <Bagian judul="Lowongan">
          {(low ?? []).length === 0 ? (
            <Kosong>Belum ada lowongan.</Kosong>
          ) : (
            <ul className="divide-y divide-garis">
              {(low ?? []).map((l) => (
                <li key={l.id as string} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0">
                  <div>
                    <p className="text-isi font-medium text-teks">{l.judul as string}</p>
                    <p className="text-[12px] text-samar">
                      {[l.lokasi, l.jenis_kontrak, `${l.kuota} orang`, l.syarat_ak3 ? "wajib AK3" : null].filter(Boolean).join(" · ")} ·{" "}
                      {(lamaran ?? []).filter((a) => a.opening_id === l.id).length} pelamar
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Lencana nada={l.aktif ? "baik" : "netral"}>{l.aktif ? "Tayang" : "Ditutup"}</Lencana>
                    <TombolAksi aksi="lowongan_aktif" payload={{ id: l.id, aktif: !l.aktif }} label={l.aktif ? "Tutup" : "Tayangkan lagi"} />
                    {bolehKelola(ctx, "lowongan") && <Kelola jenis="lowongan" id={l.id as string} />}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 border-t border-garis pt-5">
            <FormAksi
              aksi="lowongan_buat"
              bisaTutup="Buka lowongan"
              tombol="Tayangkan"
              berhasil="Lowongan tayang di website"
              isian={[
                { nama: "judul", label: "Posisi", wajib: true, petunjuk: "Contoh: Helper instalasi PLTS" },
                { nama: "lokasi", label: "Lokasi", wajib: true },
                { nama: "jenisKontrak", label: "Jenis kontrak", petunjuk: "Contoh: Harian, 3 bulan" },
                { nama: "kuota", label: "Kebutuhan (orang)", tipe: "angka", wajib: true, bawaan: "1" },
                { nama: "syaratAk3", label: "Syarat", tipe: "centang", petunjuk: "Wajib punya sertifikat AK3" },
              ]}
            />
          </div>
        </Bagian>
      </div>
    </>
  );
}
