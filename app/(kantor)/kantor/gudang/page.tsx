import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import { konteksKantor, punya } from "@/lib/server/kantor";
import { TombolUnduh } from "@/components/kantor/unduh";
import { tulisQty } from "@/lib/barang";
import { muatStok } from "@/lib/server/stok";
import { Kendaraan, Permintaan } from "./lanjutan";
import { StokBarang } from "./stok";

export const dynamic = "force-dynamic";

const ALAT = { tersedia: ["Di gudang", "baik"], dipinjam: ["Dipinjam", "aksen"], kalibrasi: ["Kalibrasi", "peringatan"] } as const;
const SJ = { draf: ["Draf", "netral"], dikirim: ["Dalam perjalanan", "aksen"], diterima: ["Diterima", "baik"] } as const;
type N = "netral" | "baik" | "peringatan" | "bahaya" | "aksen";
const lb = (m: Record<string, readonly [string, string]>, k: unknown) => (m[k as string] ?? [String(k), "netral"]) as readonly [string, N];

export default async function Gudang({ searchParams }: { searchParams: Promise<{ tab?: string; status?: string; saring?: string; barang?: string }> }) {
  const ctx = await konteksKantor();
  if (!punya(ctx, ["pm", "finance", "hse", "direktur"])) return <TanpaAkses />;
  const { tab: t, status, saring, barang } = await searchParams;
  if (t === "permintaan") return <Permintaan ctx={ctx} status={status ?? "aktif"} />;
  if (t === "stok") return <StokBarang ctx={ctx} saring={saring} barang={barang} />;
  if (t === "kendaraan") return <Kendaraan ctx={ctx} />;
  const tab = t === "sewa" || t === "surat" ? t : "alat";
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const sebulan = new Date(Date.now() + 7 * 3_600_000 + 30 * 86_400_000).toISOString().slice(0, 10);
  const kelolaSewa = punya(ctx, ["pm", "finance", "direktur"]);

  if (tab === "alat") {
    const [{ data: alat }, { data: riwayat }, { data: emp }] = await Promise.all([
      ctx.sb.from("equipment_assets").select("id, kode_aset, nama, kalibrasi_sampai, dipegang_oleh, lokasi, status").eq("arsip", 0).order("kode_aset"),
      ctx.sb.from("equipment_handovers").select("asset_id, employee_id, arah, kondisi, waktu").order("waktu", { ascending: false }),
      ctx.admin.from("employees").select("id, nama"),
    ]);
    const nama = new Map((emp ?? []).map((e) => [e.id as string, e.nama as string]));
    return (
      <>
        <Kepala judul="Alat ukur" keterangan="Serah terima dicatat dari aplikasi lewat pindai QR. Alat yang kalibrasinya habis tidak bisa dipakai untuk form uji." aksi={<TombolUnduh href="/api/kantor/ekspor/gudang" />} />
        <div className="space-y-5">
          <Bagian rapat>
            {(alat ?? []).length === 0 ? (
              <div className="p-5">
                <Kosong>Belum ada alat terdaftar.</Kosong>
              </div>
            ) : (
              <div className="px-5">
                <Tabel kepala={["Alat", "Posisi", "Kalibrasi", "Serah terima terakhir", ""]} ringkas={2}>
                  {(alat ?? []).map((a) => {
                    const [l, n] = lb(ALAT, a.status);
                    const habis = (a.kalibrasi_sampai as string) < hariIni;
                    const segera = !habis && (a.kalibrasi_sampai as string) <= sebulan;
                    const h = (riwayat ?? []).find((r) => r.asset_id === a.id);
                    return (
                      <tr key={a.id as string}>
                        <Sel>
                          {a.nama as string}
                          <Sub>{a.kode_aset as string}</Sub>
                        </Sel>
                        <Sel>
                          <Lencana nada={n}>{l}</Lencana>
                          <Sub>{a.dipegang_oleh ? nama.get(a.dipegang_oleh as string) : ((a.lokasi as string) ?? "Gudang")}</Sub>
                        </Sel>
                        <Sel>
                          <span className={habis ? "text-bahaya" : segera ? "text-peringatan" : ""}>{formatTanggalPendek(a.kalibrasi_sampai as string)}</span>
                          {habis && <Sub>Sudah habis</Sub>}
                        </Sel>
                        <Sel>
                          {h ? (
                            <>
                              {h.arah === "pinjam" ? "Dipinjam" : "Dikembalikan"} {nama.get(h.employee_id as string)}
                              <Sub>
                                {formatTanggalPendek(h.waktu as string, false)}
                                {h.kondisi ? ` · ${h.kondisi}` : ""}
                              </Sub>
                            </>
                          ) : (
                            <span className="text-samar">–</span>
                          )}
                        </Sel>
                        <Sel kanan>
                          <span className="inline-flex flex-wrap items-start justify-end gap-2">
                            <TombolAksi aksi="alat_kalibrasi" payload={{ id: a.id }} label="Perbarui kalibrasi" alasan={{ label: "Kalibrasi berlaku sampai", wajib: true, tipe: "tanggal" }} kunciAlasan="sampai" />
                            {bolehKelola(ctx, "alat") && <Kelola jenis="alat" id={a.id as string} />}
                          </span>
                        </Sel>
                      </tr>
                    );
                  })}
                </Tabel>
              </div>
            )}
          </Bagian>
          <Bagian judul="Alat baru">
            <FormAksi
              aksi="alat_buat"
              bisaTutup="Daftarkan alat"
              tombol="Simpan alat"
              berhasil="Alat terdaftar. Tempel label QR berisi kode aset"
              isian={[
                { nama: "kodeAset", label: "Kode aset", wajib: true, petunjuk: "Dicetak sebagai QR pada alat, contoh MEP-AU-014" },
                { nama: "nama", label: "Nama alat", wajib: true },
                { nama: "kalibrasiSampai", label: "Kalibrasi berlaku sampai", tipe: "tanggal", wajib: true },
                { nama: "lokasi", label: "Lokasi simpan", bawaan: "Gudang Bandung" },
              ]}
            />
          </Bagian>
        </div>
      </>
    );
  }

  if (tab === "sewa") {
    const [{ data: sewa }, { data: alat }] = await Promise.all([
      ctx.sb.from("equipment_rentals").select("id, asset_id, penyewa, mulai, selesai, tarif_harian, status, equipment_assets(kode_aset, nama)").order("mulai", { ascending: false }),
      ctx.sb.from("equipment_assets").select("id, kode_aset, nama, status").eq("status", "tersedia").eq("arsip", 0).order("kode_aset"),
    ]);
    return (
      <>
        <Kepala judul="Sewa alat" keterangan="Alat Magflow yang disewakan ke pihak lain." aksi={<TombolUnduh href="/api/kantor/ekspor/gudang" />} />
        <div className="space-y-5">
          <Bagian rapat>
            {(sewa ?? []).length === 0 ? (
              <div className="p-5">
                <Kosong>Belum ada sewa alat.</Kosong>
              </div>
            ) : (
              <div className="px-5">
                <Tabel kepala={["Alat", "Penyewa", "Periode", "Nilai sewa", "Status", ""]} kanan={[3]}>
                  {(sewa ?? []).map((s) => {
                    const a = s.equipment_assets as unknown as { kode_aset: string; nama: string } | null;
                    const hari = Math.round((Date.parse(s.selesai as string) - Date.parse(s.mulai as string)) / 86_400_000) + 1;
                    const lewat = s.status === "aktif" && (s.selesai as string) < hariIni;
                    return (
                      <tr key={s.id as string}>
                        <Sel>
                          {a?.nama ?? "Alat"}
                          <Sub>{a?.kode_aset ?? ""}</Sub>
                        </Sel>
                        <Sel>{s.penyewa as string}</Sel>
                        <Sel>
                          {formatTanggalPendek(s.mulai as string, false)} sampai {formatTanggalPendek(s.selesai as string)}
                          <Sub>{hari} hari</Sub>
                        </Sel>
                        <Sel kanan>
                          {formatRupiah(hari * Number(s.tarif_harian))}
                          <Sub>{formatRupiah(Number(s.tarif_harian))} per hari</Sub>
                        </Sel>
                        <Sel>
                          <Lencana nada={lewat ? "bahaya" : s.status === "aktif" ? "aksen" : "baik"}>{lewat ? "Lewat jadwal kembali" : s.status === "aktif" ? "Disewa" : "Kembali"}</Lencana>
                        </Sel>
                        <Sel kanan>
                          {kelolaSewa && (
                            <span className="inline-flex flex-wrap justify-end gap-2">
                              {s.status === "aktif" && <TombolAksi aksi="sewa_kembali" payload={{ id: s.id }} label="Sudah kembali" />}
                              <Kelola jenis="sewa" id={s.id as string} terkunci={s.status === "kembali"} />
                            </span>
                          )}
                        </Sel>
                      </tr>
                    );
                  })}
                </Tabel>
              </div>
            )}
          </Bagian>
          {kelolaSewa && (
            <Bagian judul="Sewa baru">
              {(alat ?? []).length === 0 ? (
                <Kosong>Tidak ada alat yang sedang di gudang.</Kosong>
              ) : (
                <FormAksi
                  aksi="sewa_alat"
                  tombol="Catat sewa"
                  berhasil="Sewa tercatat"
                  isian={[
                    { nama: "assetId", label: "Alat", tipe: "pilih", wajib: true, opsi: (alat ?? []).map((a) => ({ nilai: a.id as string, label: `${a.kode_aset} · ${a.nama}` })) },
                    { nama: "penyewa", label: "Penyewa", wajib: true },
                    { nama: "mulai", label: "Mulai", tipe: "tanggal", wajib: true, bawaan: hariIni },
                    { nama: "hari", label: "Lama (hari)", tipe: "angka", wajib: true },
                    { nama: "tarifHarian", label: "Tarif per hari (Rp)", tipe: "rupiah", wajib: true },
                  ]}
                />
              )}
            </Bagian>
          )}
        </div>
      </>
    );
  }

  const [{ data: proyek }, stok] = await Promise.all([ctx.sb.from("projects").select("id, kode, nama").neq("status", "selesai").order("kode"), muatStok(ctx.admin)]);
  const tersedia = stok.filter((s) => s.sisa > 0);
  const { data: sj } = await terbukaDanTerbaru(() => ctx.sb.from("delivery_notes").select("id, nomor, tujuan, isi, status, created_at, rincian, projects(kode)").order("created_at", { ascending: false }), (q) => q.in("status", ["draf", "dikirim"]), 100);
  return (
    <>
      <Kepala judul="Surat jalan" keterangan="Setiap pengiriman mendapat nomor otomatis. Barang yang dipilih dari stok langsung mengurangi stok gudang." aksi={<TombolUnduh href="/api/kantor/ekspor/gudang" />} />
      <div className="space-y-5">
        <Bagian rapat>
          {(sj ?? []).length === 0 ? (
            <div className="p-5">
              <Kosong>Belum ada surat jalan.</Kosong>
            </div>
          ) : (
            <div className="px-5">
              <Tabel kepala={["Surat jalan", "Isi", "Status", ""]}>
                {(sj ?? []).map((s) => {
                  const [l, n] = lb(SJ, s.status);
                  return (
                    <tr key={s.id as string}>
                      <Sel>
                        {s.tujuan as string}
                        <Sub>
                          {s.nomor as string} · {formatTanggalPendek(s.created_at as string)}{(s.projects as unknown as { kode: string } | null)?.kode ? ` · ${(s.projects as unknown as { kode: string }).kode}` : ""}
                        </Sub>
                      </Sel>
                      <Sel>
                        <span className="whitespace-pre-line">{s.isi as string}</span>
                        {Array.isArray(s.rincian) && s.rincian.length > 0 && <Sub>Diambil dari stok gudang</Sub>}
                      </Sel>
                      <Sel>
                        <Lencana nada={n}>{l}</Lencana>
                      </Sel>
                      <Sel kanan>
                        <div className="flex flex-wrap items-center gap-2">
                        <TombolUnduh href={`/api/dokumen/surat_jalan/${s.id}`} jenis="pdf" label="PDF" />
                        {s.status === "draf" && <TombolAksi aksi="surat_jalan_kirim" payload={{ id: s.id }} label="Kirim" varian="utama" />}
                        {bolehKelola(ctx, "surat_jalan") && <Kelola jenis="surat_jalan" id={s.id as string} terkunci={s.status !== "draf"} />}
                        {s.status === "dikirim" && <TombolAksi aksi="surat_jalan_terima" payload={{ id: s.id }} label="Sudah diterima" />}
                        </div>
                      </Sel>
                    </tr>
                  );
                })}
              </Tabel>
            </div>
          )}
        </Bagian>
        <Bagian judul="Pengiriman baru">
          <FormAksi
            aksi="mutasi_surat_jalan"
            tombol="Buat surat jalan"
            berhasil="Surat jalan dibuat"
            isian={[
              { nama: "tujuan", label: "Tujuan", wajib: true, petunjuk: "Nama site atau alamat penerima" },
              { nama: "projectId", label: "Untuk proyek", tipe: "pilih", kosongNull: true, opsi: (proyek ?? []).map((p) => ({ nilai: p.id as string, label: `${p.kode} · ${p.nama}` })), petunjuk: "Biaya barang dari stok masuk ke proyek ini" },
              ...(tersedia.length
                ? [{
                    nama: "barang", label: "Barang dari stok gudang", tipe: "baris" as const, tambah: "Tambah barang",
                    kolom: [
                      { nama: "stokId", label: "Barang", tipe: "pilih" as const, wajib: true, opsi: tersedia.map((s) => ({ nilai: s.id, label: `${s.nama} (sisa ${tulisQty(s.sisa)} ${s.satuan})` })) },
                      { nama: "qty", label: "Jumlah", tipe: "desimal" as const, wajib: true },
                    ],
                  }]
                : []),
              { nama: "isi", label: tersedia.length ? "Barang lain" : "Daftar barang", tipe: "panjang", wajib: !tersedia.length, petunjuk: "Satu barang per baris beserta jumlahnya. Tidak mengurangi stok" },
            ]}
          />
        </Bagian>
      </div>
    </>
  );
}
