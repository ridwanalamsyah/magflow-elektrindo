import Link from "next/link";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { FormLembar } from "@/components/kantor/form-lembar";
import { Kelola } from "@/components/kantor/kelola";
import { Bagian, Kepala, Kosong, Lencana, Saring, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { TombolUnduh } from "@/components/kantor/unduh";
import { hitungTerima, tulisQty, type BarisPesanan } from "@/lib/barang";
import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import { KOLOM_PESANAN } from "@/lib/kolom-barang";
import { PERAN_GUDANG } from "@/lib/server/aksi-erp";
import { hariIniWib } from "@/lib/server/buku";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import { proyekSaya, punya, punyaGlobal, type konteksKantor } from "@/lib/server/kantor";
import { bolehKelola } from "@/lib/server/kelola-data";
import { saranVendor } from "@/lib/server/klien-tersimpan";
import { punyaPeran } from "@/lib/server/konteks";
import type { Peran } from "@/lib/peran";

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;
type N = "netral" | "baik" | "peringatan" | "bahaya" | "aksen";
const PO: Record<string, readonly [string, N]> = { menunggu: ["Menunggu finance", "peringatan"], menunggu_direktur: ["Menunggu direktur", "peringatan"], disetujui: ["Disetujui", "baik"], ditolak: ["Ditolak", "bahaya"] };
const KOSONG = "00000000-0000-0000-0000-000000000000";
const SKOR = [5, 4, 3, 2, 1].map((n) => ({ nilai: String(n), label: `${n} · ${["", "Buruk", "Kurang", "Cukup", "Baik", "Sangat baik"][n]}` }));

interface Terima {
  id: string;
  po_id: string;
  baris: number;
  qty: number;
  tanggal: string;
  ke_gudang: number;
  catatan: string | null;
}

export async function PurchaseOrder({ ctx, saring }: { ctx: Ctx; saring?: string }) {
  const ids = proyekSaya(ctx);
  const fin = punyaGlobal(ctx, ["finance", "direktur"]);
  const dir = punyaGlobal(ctx, ["direktur"]);
  const pusat = punyaGlobal(ctx, ["pm", "finance", "direktur"]);
  const buatQ = () => {
    const q = ctx.sb.from("purchase_orders").select("id, nomor, vendor, uraian, nominal, status, created_at, project_id, rincian, dibutuhkan, dibuat_oleh, projects(kode, nama)").order("created_at", { ascending: false });
    return ids ? q.in("project_id", ids.length ? ids : [KOSONG]) : q;
  };
  let qp = ctx.sb.from("projects").select("id, kode, nama").neq("status", "selesai").order("kode");
  if (ids) qp = qp.in("id", ids.length ? ids : [KOSONG]);
  const [{ data }, { data: proyek }, vendor, { data: belum }] = await Promise.all([
    terbukaDanTerbaru(buatQ, (q) => q.in("status", ["menunggu", "menunggu_direktur"]), 100),
    qp,
    saranVendor(ctx),
    // PO disetujui yang barangnya belum lengkap tetap tampil walau sudah lama.
    ctx.admin.db
      .prepare(
        "SELECT p.id FROM purchase_orders p WHERE p.status = 'disetujui' AND p.rincian IS NOT NULL AND (SELECT COALESCE(SUM(qty), 0) FROM po_terima WHERE po_id = p.id) + 0.00001 < (SELECT COALESCE(SUM(json_extract(j.value, '$.qty')), 0) FROM json_each(p.rincian) j) ORDER BY p.created_at DESC LIMIT 90",
      )
      .all<{ id: string }>()
      .then((r) => ({ data: (r.results ?? []).map((x) => x.id) })),
  ]);
  const tambahan = belum.filter((id) => !data.some((d) => d.id === id));
  const { data: lama } = tambahan.length ? await buatQ().in("id", tambahan) : { data: [] };
  const semua = [...data, ...((lama ?? []) as typeof data)];
  const idSemua = JSON.stringify(semua.map((r) => r.id));
  const [terima, tagihan, nilai, rataVendor] = await Promise.all([
    ctx.admin.db.prepare("SELECT id, po_id, baris, qty, tanggal, ke_gudang, catatan FROM po_terima WHERE po_id IN (SELECT value FROM json_each(?)) ORDER BY tanggal DESC, created_at DESC").bind(idSemua).all<Terima>().then((r) => r.results ?? []),
    ctx.admin.db.prepare("SELECT po_id, SUM(nominal) AS total FROM vendor_bills WHERE po_id IN (SELECT value FROM json_each(?)) GROUP BY po_id").bind(idSemua).all<{ po_id: string; total: number }>().then((r) => r.results ?? []),
    ctx.admin.db.prepare("SELECT po_id, harga, waktu, mutu, catatan FROM vendor_nilai WHERE po_id IN (SELECT value FROM json_each(?))").bind(idSemua).all<{ po_id: string; harga: number; waktu: number; mutu: number; catatan: string | null }>().then((r) => r.results ?? []),
    ctx.admin.db.prepare("SELECT LOWER(TRIM(vendor)) AS vendor, AVG(harga) AS harga, AVG(waktu) AS waktu, AVG(mutu) AS mutu, COUNT(*) AS kali, MAX(vendor) AS nama FROM vendor_nilai GROUP BY LOWER(TRIM(vendor)) ORDER BY AVG(harga + waktu + mutu) DESC").all<{ vendor: string; nama: string; harga: number; waktu: number; mutu: number; kali: number }>().then((r) => r.results ?? []),
  ]);
  const hariIni = hariIniWib();
  const rows = semua.map((r) => {
    const rincian = (Array.isArray(r.rincian) ? r.rincian : []) as unknown as BarisPesanan[];
    const datang = terima.filter((t) => t.po_id === r.id);
    const h = hitungTerima(rincian, datang);
    const tunggu = r.status === "disetujui" && rincian.length > 0 && !h.lengkap;
    return { r, rincian, datang, h, tunggu, telat: tunggu && Boolean(r.dibutuhkan) && (r.dibutuhkan as string) < hariIni };
  });
  const pilihan = saring === "barang" || saring === "putusan" ? saring : "";
  const putusan = (s: unknown) => s === "menunggu" || s === "menunggu_direktur";
  const tampil = rows.filter((x) => (pilihan === "barang" ? x.tunggu : pilihan === "putusan" ? putusan(x.r.status) : true));

  return (
    <>
      <Kepala
        judul="Purchase order"
        keterangan="Disetujui finance; di atas Rp200 juta perlu persetujuan direktur. Barang yang datang dicocokkan dengan pesanannya di sini."
        aksi={<TombolUnduh href="/api/kantor/ekspor/po" />}
      />
      <Saring
        label="Saring PO"
        aktif={pilihan}
        item={[
          { id: "", label: "Semua", href: "/kantor/keuangan?tab=po" },
          { id: "putusan", label: `Menunggu persetujuan (${rows.filter((x) => putusan(x.r.status)).length})`, href: "/kantor/keuangan?tab=po&saring=putusan" },
          { id: "barang", label: `Barang belum lengkap (${rows.filter((x) => x.tunggu).length})`, href: "/kantor/keuangan?tab=po&saring=barang" },
        ]}
      />
      <div className="space-y-5">
        <Bagian rapat>
          {tampil.length === 0 ? (
            <div className="p-5">
              <Kosong>{rows.length ? "Tidak ada PO di kelompok ini." : "Belum ada purchase order."}</Kosong>
            </div>
          ) : (
            <div className="px-5">
              <Tabel kepala={["PO", "Untuk", "Nominal", "Status", "Barang", ""]} kanan={[2]} ringkas={2}>
                {tampil.map(({ r, rincian, datang, h, tunggu, telat }) => {
                  const [l, n] = PO[r.status as string] ?? [String(r.status), "netral"];
                  const p = r.projects as unknown as { kode: string; nama: string } | null;
                  const pid = r.project_id as string | null;
                  const sendiri = r.dibuat_oleh === ctx.pegawai.id && !dir;
                  const bisa = (r.status === "menunggu" && fin && !sendiri) || (r.status === "menunggu_direktur" && dir);
                  const ditagih = Number(tagihan.find((t) => t.po_id === r.id)?.total ?? 0);
                  const v = nilai.find((x) => x.po_id === r.id);
                  const urus = punyaPeran(ctx, ["pm", "finance", "direktur"], pid ?? undefined);
                  return (
                    <tr key={r.id as string}>
                      <Sel>
                        {r.vendor as string}
                        <Sub>{r.nomor as string}</Sub>
                        <Sub>{r.uraian as string}</Sub>
                      </Sel>
                      <Sel>
                        {p ? <Link prefetch={false} href={`/kantor/proyek/${pid}?tab=keuangan`} className="text-aksen hover:underline">{p.kode}</Link> : "Gudang atau kantor"}
                        {r.dibutuhkan ? <Sub><span className={telat ? "font-medium text-bahaya" : ""}>Dibutuhkan {formatTanggalPendek(r.dibutuhkan as string)}</span></Sub> : null}
                      </Sel>
                      <Sel kanan>
                        {formatRupiah(Number(r.nominal))}
                        {ditagih > 0 && <Sub><span className={ditagih > Number(r.nominal) ? "font-medium text-bahaya" : ""}>Ditagih vendor {formatRupiah(ditagih)}</span></Sub>}
                      </Sel>
                      <Sel>
                        <Lencana nada={n}>{l}</Lencana>
                      </Sel>
                      <Sel>
                        {r.status !== "disetujui" || !rincian.length ? (
                          <span className="text-samar">–</span>
                        ) : (
                          <>
                            <Lencana nada={h.lengkap ? "baik" : telat ? "bahaya" : h.sebagian ? "aksen" : "netral"}>{h.lengkap ? "Lengkap" : telat ? "Terlambat" : h.sebagian ? "Datang sebagian" : "Belum datang"}</Lencana>
                            {h.sebagian && <Sub>Kurang {h.baris.filter((b) => b.sisa > 0).map((b) => `${tulisQty(b.sisa)} ${b.satuan} ${b.nama}`).join(", ")}</Sub>}
                            {v && <Sub>Nilai vendor {((v.harga + v.waktu + v.mutu) / 3).toLocaleString("id-ID", { maximumFractionDigits: 1 })} dari 5</Sub>}
                          </>
                        )}
                      </Sel>
                      <Sel kanan>
                        <span className="inline-flex flex-wrap justify-end gap-2">
                          <TombolUnduh href={`/api/dokumen/po/${r.id}`} jenis="pdf" label="PDF" />
                          {sendiri && fin && r.status === "menunggu" && <span className="self-center text-label text-samar">Disetujui direktur atau finance lain</span>}
                          {bisa && (
                            <>
                              <TombolAksi aksi="po_putuskan" payload={{ id: r.id, keputusan: "disetujui" }} label="Setujui" tahan />
                              <TombolAksi aksi="po_putuskan" payload={{ id: r.id, keputusan: "ditolak" }} label="Tolak" varian="bahaya" />
                            </>
                          )}
                          {tunggu && punyaPeran(ctx, [...PERAN_GUDANG] as Peran[], pid ?? undefined) && (
                            <FormLembar
                              label="Terima barang"
                              varian="utama"
                              judul="Barang yang datang"
                              ket={`${r.nomor} · ${r.vendor}`}
                              aksi="po_terima"
                              tetap={{ poId: r.id }}
                              tombol="Simpan penerimaan"
                              berhasil="Penerimaan tercatat"
                              isian={[
                                {
                                  nama: "isi", label: "Jumlah yang datang", tipe: "baris", wajib: true, barisTetap: true,
                                  kolom: [{ nama: "qty", label: "Jumlah datang", tipe: "desimal" }],
                                  awalBaris: h.baris.filter((b) => b.sisa > 0).map((b) => ({ baris: String(b.baris), qty: tulisQty(b.sisa), _judul: b.nama, _ket: `Belum datang ${tulisQty(b.sisa)} dari ${tulisQty(b.qty)} ${b.satuan}` })),
                                  petunjuk: "Kosongkan barang yang belum datang",
                                },
                                { nama: "tanggal", label: "Tanggal datang", tipe: "tanggal", wajib: true, bawaan: hariIni },
                                { nama: "catatan", label: "Catatan (kondisi, nomor surat jalan vendor)" },
                                { nama: "keGudang", label: "Masukkan ke stok gudang", tipe: "centang", bawaan: pid ? "" : "ya", petunjuk: "Biarkan kosong bila barangnya langsung dipakai di site" },
                              ]}
                            />
                          )}
                          {r.status === "disetujui" && (h.sebagian || h.lengkap) && urus && (
                            <FormLembar
                              label={v ? "Ubah nilai" : "Nilai vendor"}
                              judul="Nilai vendor"
                              ket={`${r.vendor} · ${r.nomor}`}
                              aksi="vendor_nilai"
                              tetap={{ poId: r.id }}
                              tombol="Simpan nilai"
                              berhasil="Nilai vendor tersimpan"
                              isian={[
                                { nama: "harga", label: "Harga", tipe: "pilih", wajib: true, opsi: SKOR, bawaan: v ? String(v.harga) : undefined },
                                { nama: "waktu", label: "Ketepatan waktu", tipe: "pilih", wajib: true, opsi: SKOR, bawaan: v ? String(v.waktu) : undefined },
                                { nama: "mutu", label: "Mutu barang", tipe: "pilih", wajib: true, opsi: SKOR, bawaan: v ? String(v.mutu) : undefined },
                                { nama: "catatan", label: "Catatan", bawaan: v?.catatan ?? "" },
                              ]}
                            />
                          )}
                          {bolehKelola(ctx, "po", pid) && <Kelola jenis="po" id={r.id as string} terkunci={!putusan(r.status)} />}
                        </span>
                        {datang.length > 0 && (
                          <details className="mt-2 text-left">
                            <summary className="cursor-pointer text-[12px] text-aksen">Riwayat barang datang ({datang.length})</summary>
                            <ul className="mt-1.5 space-y-1.5">
                              {datang.map((t) => (
                                <li key={t.id} className="flex items-start justify-between gap-3 text-[12px] text-teks-2">
                                  <span>
                                    {formatTanggalPendek(t.tanggal)}: {tulisQty(t.qty)} {rincian[t.baris]?.satuan} {rincian[t.baris]?.nama}
                                    {t.ke_gudang ? ", masuk gudang" : ""}
                                    {t.catatan ? ` · ${t.catatan}` : ""}
                                  </span>
                                  {urus && <TombolAksi aksi="po_terima_batal" payload={{ id: t.id }} label="Batalkan" varian="bahaya" />}
                                </li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </Sel>
                    </tr>
                  );
                })}
              </Tabel>
            </div>
          )}
        </Bagian>
        {punya(ctx, ["pm", "finance", "direktur"]) && (pusat || (proyek ?? []).length > 0) && (
          <Bagian judul="Purchase order baru" keterangan={pusat ? "Kosongkan proyeknya bila barangnya untuk stok gudang atau kantor." : undefined}>
            <FormAksi
              aksi="po_buat"
              bisaTutup="Buat purchase order"
              tombol="Kirim untuk persetujuan"
              berhasil="PO dibuat"
              isian={[
                { nama: "vendor", label: "Vendor", wajib: true, saran: vendor },
                { nama: "projectId", label: "Proyek", tipe: "pilih", wajib: !pusat, kosongNull: true, opsi: (proyek ?? []).map((p) => ({ nilai: p.id as string, label: `${p.kode} · ${p.nama}` })) },
                { nama: "rincian", label: "Barang yang dipesan", tipe: "baris", wajib: true, kolom: KOLOM_PESANAN, ringkas: "pesanan" },
                { nama: "dibutuhkan", label: "Dibutuhkan tanggal", tipe: "tanggal" },
                { nama: "uraian", label: "Catatan untuk vendor" },
              ]}
            />
          </Bagian>
        )}
        {rataVendor.length > 0 && (
          <Bagian rapat judul="Nilai vendor" keterangan="Rata-rata dari setiap PO yang sudah dinilai, dari 1 sampai 5.">
            <div className="px-5">
              <Tabel kepala={["Vendor", "Harga", "Ketepatan waktu", "Mutu", "PO dinilai"]} kanan={[1, 2, 3, 4]}>
                {rataVendor.map((v) => (
                  <tr key={v.vendor}>
                    <Sel>{v.nama}</Sel>
                    {[v.harga, v.waktu, v.mutu].map((x, i) => (
                      <Sel key={i} kanan>{Number(x).toLocaleString("id-ID", { maximumFractionDigits: 1 })}</Sel>
                    ))}
                    <Sel kanan>{v.kali}</Sel>
                  </tr>
                ))}
              </Tabel>
            </div>
          </Bagian>
        )}
      </div>
    </>
  );
}
