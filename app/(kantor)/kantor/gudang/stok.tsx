import { TombolAksi } from "@/components/kantor/aksi";
import { FormLembar } from "@/components/kantor/form-lembar";
import { Kelola } from "@/components/kantor/kelola";
import { Angka, Bagian, Kepala, Kosong, Lencana, Saring, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { TombolUnduh } from "@/components/kantor/unduh";
import { rapikanQty, tulisQty } from "@/lib/barang";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { hariIniWib } from "@/lib/server/buku";
import { punya, type konteksKantor } from "@/lib/server/kantor";
import { bolehKelola } from "@/lib/server/kelola-data";
import { muatMutasiStok, muatStok } from "@/lib/server/stok";

const JENIS: Record<string, string> = { masuk: "Masuk", terima_po: "Datang dari PO", keluar: "Dipakai", kembali: "Kembali dari site", opname: "Hitung ulang" };

export async function StokBarang({ ctx, saring, barang }: { ctx: Awaited<ReturnType<typeof konteksKantor>>; saring?: string; barang?: string }) {
  const [stok, mutasi, { data: proyek }] = await Promise.all([
    muatStok(ctx.admin),
    muatMutasiStok(ctx.admin, barang && /^[0-9a-f-]{36}$/i.test(barang) ? barang : null, 60),
    ctx.sb.from("projects").select("id, kode, nama").neq("status", "selesai").order("kode"),
  ]);
  const tipis = stok.filter((s) => s.menipis);
  const menipis = saring === "menipis";
  const tampil = menipis ? tipis : stok;
  const urus = punya(ctx, ["pm", "finance", "direktur"]);
  const hariIni = hariIniWib();
  const opsi = (proyek ?? []).map((p) => ({ nilai: p.id as string, label: `${p.kode} · ${p.nama}` }));
  const dipilih = stok.find((s) => s.id === barang);
  const tanggal = { nama: "tanggal", label: "Tanggal", tipe: "tanggal" as const, wajib: true, bawaan: hariIni };
  return (
    <>
      <Kepala
        judul="Stok barang"
        keterangan="Jumlah barang di gudang. Bertambah saat barang PO datang, berkurang lewat surat jalan atau saat dipakai proyek."
        aksi={
          <>
            <TombolUnduh href="/api/kantor/ekspor/gudang" />
            {bolehKelola(ctx, "stok") && <Kelola jenis="stok" label="Barang baru" utama />}
          </>
        }
        angka={
          <>
            <Angka label="Jenis barang" nilai={stok.length} />
            <Angka label="Stok menipis" nilai={tipis.length} nada={tipis.length ? "peringatan" : undefined} ket="di bawah atau sama dengan minimum" />
            <Angka label="Nilai barang" nilai={formatRupiahRingkas(stok.reduce((n, s) => n + s.nilai, 0))} ket="harga beli rata-rata" />
          </>
        }
      />
      <Saring
        label="Saring stok"
        aktif={menipis ? "menipis" : ""}
        item={[
          { id: "", label: "Semua", href: "/kantor/gudang?tab=stok" },
          { id: "menipis", label: `Menipis (${tipis.length})`, href: "/kantor/gudang?tab=stok&saring=menipis" },
        ]}
      />
      <div className="space-y-5">
        <Bagian rapat>
          {tampil.length === 0 ? (
            <div className="p-5">
              <Kosong>{menipis ? "Tidak ada stok yang menipis." : "Belum ada barang di gudang. Tekan Barang baru, atau pilih “Masukkan ke stok gudang” saat barang PO datang."}</Kosong>
            </div>
          ) : (
            <div className="px-5">
              <Tabel kepala={["Barang", "Sisa", "Minimum", "Nilai", ""]} kanan={[1, 2, 3]} ringkas={1}>
                {tampil.map((s) => (
                  <tr key={s.id}>
                    <Sel>
                      <a href={`/kantor/gudang?tab=stok&barang=${s.id}#riwayat`} className="font-medium text-teks hover:text-aksen hover:underline">{s.nama}</a>
                      {s.lokasi && <Sub>{s.lokasi}</Sub>}
                    </Sel>
                    <Sel kanan>
                      <span className="font-semibold">{tulisQty(s.sisa)}</span> {s.satuan}
                      {s.menipis && <span className="mt-1 block"><Lencana nada={s.sisa <= 0 ? "bahaya" : "peringatan"}>{s.sisa <= 0 ? "Habis" : "Menipis"}</Lencana></span>}
                    </Sel>
                    <Sel kanan>{s.minimum ? `${tulisQty(s.minimum)} ${s.satuan}` : <span className="text-samar">–</span>}</Sel>
                    <Sel kanan>{s.nilai ? formatRupiah(s.nilai) : <span className="text-samar">–</span>}</Sel>
                    <Sel kanan>
                      <span className="inline-flex flex-wrap justify-end gap-2">
                        {s.sisa > 0 && (
                          <FormLembar
                            label="Pakai"
                            judul="Barang dipakai"
                            ket={`${s.nama}, sisa ${tulisQty(s.sisa)} ${s.satuan}`}
                            aksi="stok_catat"
                            tetap={{ stokId: s.id, jenis: "keluar" }}
                            tombol="Kurangi stok"
                            berhasil="Stok berkurang"
                            isian={[
                              { nama: "jumlah", label: `Jumlah (${s.satuan})`, tipe: "desimal", wajib: true },
                              tanggal,
                              { nama: "projectId", label: "Dipakai proyek", tipe: "pilih", opsi, petunjuk: "Biayanya masuk ke proyek ini" },
                              { nama: "keterangan", label: "Keperluan", petunjuk: "Wajib bila tidak untuk proyek" },
                            ]}
                          />
                        )}
                        <FormLembar
                          label="Kembali"
                          judul="Barang kembali dari site"
                          ket={s.nama}
                          aksi="stok_catat"
                          tetap={{ stokId: s.id, jenis: "kembali" }}
                          tombol="Tambah stok"
                          berhasil="Stok bertambah"
                          isian={[
                            { nama: "jumlah", label: `Jumlah (${s.satuan})`, tipe: "desimal", wajib: true },
                            tanggal,
                            { nama: "projectId", label: "Dari proyek", tipe: "pilih", wajib: true, opsi },
                            { nama: "keterangan", label: "Keterangan" },
                          ]}
                        />
                        {urus && (
                          <>
                            <FormLembar
                              label="Masuk"
                              judul="Barang masuk"
                              ket={`${s.nama}. Untuk barang tanpa PO, misalnya stok awal.`}
                              aksi="stok_catat"
                              tetap={{ stokId: s.id, jenis: "masuk" }}
                              tombol="Tambah stok"
                              berhasil="Stok bertambah"
                              isian={[
                                { nama: "jumlah", label: `Jumlah (${s.satuan})`, tipe: "desimal", wajib: true },
                                tanggal,
                                { nama: "harga", label: "Harga satuan (Rp)", tipe: "rupiah", petunjuk: "Kosongkan untuk memakai harga rata-rata" },
                                { nama: "keterangan", label: "Keterangan" },
                              ]}
                            />
                            <FormLembar
                              label="Hitung ulang"
                              judul="Hitung ulang stok"
                              ket={`${s.nama}, tercatat ${tulisQty(s.sisa)} ${s.satuan}`}
                              aksi="stok_catat"
                              tetap={{ stokId: s.id, jenis: "opname" }}
                              tombol="Sesuaikan stok"
                              berhasil="Stok disesuaikan"
                              isian={[
                                { nama: "jumlah", label: `Jumlah sebenarnya (${s.satuan})`, tipe: "desimal", wajib: true },
                                tanggal,
                                { nama: "keterangan", label: "Sebab selisih", lebar: "penuh", petunjuk: "Wajib bila jumlahnya berbeda" },
                              ]}
                            />
                          </>
                        )}
                        {bolehKelola(ctx, "stok") && <Kelola jenis="stok" id={s.id} />}
                      </span>
                    </Sel>
                  </tr>
                ))}
              </Tabel>
            </div>
          )}
        </Bagian>
        <Bagian
          rapat
          id="riwayat"
          judul={dipilih ? `Riwayat ${dipilih.nama}` : "Riwayat keluar masuk"}
          aksi={dipilih ? <a href="/kantor/gudang?tab=stok#riwayat" className="text-label font-medium text-aksen hover:underline">Lihat semua barang</a> : undefined}
        >
          {mutasi.length === 0 ? (
            <div className="p-5">
              <Kosong>Belum ada catatan keluar masuk.</Kosong>
            </div>
          ) : (
            <div className="px-5">
              <Tabel kepala={["Tanggal", "Barang", "Jumlah", "Keterangan", ""]} kanan={[2]} ringkas={2}>
                {mutasi.map((m) => (
                  <tr key={m.id}>
                    <Sel>{formatTanggalPendek(m.tanggal)}</Sel>
                    <Sel>{m.nama}</Sel>
                    <Sel kanan>
                      <span className={m.jumlah > 0 ? "text-baik" : ""}>{m.jumlah > 0 ? "+" : "−"}{tulisQty(Math.abs(rapikanQty(m.jumlah)))}</span> {m.satuan}
                    </Sel>
                    <Sel>
                      {JENIS[m.jenis] ?? m.jenis}
                      <Sub>{[m.surat_jalan, m.kode, m.keterangan, m.oleh].filter(Boolean).join(" · ")}</Sub>
                    </Sel>
                    <Sel kanan>{urus && !m.po_terima_id && !m.surat_jalan && <TombolAksi aksi="stok_catat_batal" payload={{ id: m.id }} label="Hapus catatan" varian="bahaya" tahan />}</Sel>
                  </tr>
                ))}
              </Tabel>
            </div>
          )}
        </Bagian>
      </div>
    </>
  );
}
