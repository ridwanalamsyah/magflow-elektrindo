import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Bagian, Kepala, Kosong, Lencana, Saring, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { TombolUnduh } from "@/components/kantor/unduh";
import { saranVendor } from "@/lib/server/klien-tersimpan";
import { tulisQty, type BarisPesanan } from "@/lib/barang";
import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import { proyekSaya, punya, type konteksKantor } from "@/lib/server/kantor";

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;
type R = Record<string, unknown>;
type N = "netral" | "baik" | "peringatan" | "bahaya" | "aksen";
const KOSONG = "00000000-0000-0000-0000-000000000000";
const rel = (v: unknown) => ((Array.isArray(v) ? v[0] : v) ?? null) as R | null;

const STATUS_MR: Record<string, readonly [string, N]> = {
  menunggu: ["Menunggu PM", "peringatan"],
  disetujui: ["Cari vendor", "aksen"],
  dipesan: ["Dipesan (PO)", "aksen"],
  diterima: ["Diterima", "baik"],
  ditolak: ["Ditolak", "bahaya"],
  dibatalkan: ["Dibatalkan", "netral"],
};

export async function Permintaan({ ctx, status }: { ctx: Ctx; status: string }) {
  const ids = proyekSaya(ctx);
  const filter = ["aktif", "selesai", "semua"].includes(status) ? status : "aktif";
  let q = ctx.sb
    .from("material_requests")
    .select("id, nomor, project_id, dibutuhkan, barang, catatan, status, alasan, po_id, created_at, projects(kode, nama), sites(nama), employees(nama), vendor_quotes(id, vendor, nilai, waktu_hari, catatan, dipilih, rincian)")
    .order("created_at", { ascending: false });
  // Yang masih berjalan tampil semua; riwayat cukup yang terbaru.
  if (filter === "aktif") q = q.in("status", ["menunggu", "disetujui", "dipesan"]);
  if (filter === "selesai") q = q.in("status", ["diterima", "ditolak", "dibatalkan"]).limit(100); // batas-ok: riwayat
  if (ids) q = q.in("project_id", ids.length ? ids : [KOSONG]);
  let pq = ctx.sb.from("projects").select("id, kode, nama").in("status", ["rencana", "berjalan"]).order("kode");
  if (ids) pq = pq.in("id", ids.length ? ids : [KOSONG]);
  const [{ data, error }, { data: proyek }, { data: po }, vendor] = await Promise.all([q, pq, ctx.sb.from("purchase_orders").select("id, nomor, status"), saranVendor(ctx)]);
  const poMap = new Map((po ?? []).map((p) => [p.id as string, p]));
  const finance = punya(ctx, ["finance", "direktur"]);
  const rows = (data ?? []) as R[];

  return (
    <>
      <Kepala
        judul="Permintaan barang"
        keterangan="Alur: site meminta dari aplikasi atau panel → PM menyetujui → finance membandingkan penawaran vendor → vendor terpilih otomatis menjadi PO → barang yang datang dicocokkan dengan PO-nya."
        aksi={<TombolUnduh href="/api/kantor/ekspor/permintaan" />}
      />
      <Saring
        label="Saring status"
        aktif={filter}
        item={(["aktif", "selesai", "semua"] as const).map((s) => ({ id: s, label: s === "aktif" ? "Berjalan" : s === "selesai" ? "Selesai" : "Semua", href: `/kantor/gudang?tab=permintaan&status=${s}` }))}
      />
      <div className="space-y-4">
        {error ? <Kosong>Data permintaan gagal dimuat.</Kosong> : null}
        {!error && rows.length === 0 && (
          <Bagian>
            <Kosong>Tidak ada permintaan {filter === "aktif" ? "yang sedang berjalan" : ""}.</Kosong>
          </Bagian>
        )}
        {rows.map((r) => {
          const [l, n] = STATUS_MR[r.status as string] ?? [String(r.status), "netral"];
          const p = rel(r.projects);
          const barang = (Array.isArray(r.barang) ? r.barang : []) as { nama: string; qty: number; satuan: string }[];
          const quotes = ((r.vendor_quotes ?? []) as R[]).slice().sort((a, b) => Number(a.nilai) - Number(b.nilai));
          const termurah = quotes[0]?.nilai;
          const pmBoleh = ctx.peran.some((x) => ["pm", "direktur"].includes(x.role) && (x.project_id === null || x.project_id === r.project_id));
          const poR = r.po_id ? poMap.get(r.po_id as string) : null;
          return (
            <Bagian
              key={r.id as string}
              judul={`${r.nomor as string} · ${p ? `${p.kode as string}` : ""}`}
              keterangan={`${rel(r.employees)?.nama ?? "–"}${rel(r.sites)?.nama ? ` · ${rel(r.sites)!.nama as string}` : ""} · diajukan ${formatTanggalPendek(String(r.created_at).slice(0, 10))}${r.dibutuhkan ? ` · dibutuhkan ${formatTanggalPendek(r.dibutuhkan as string)}` : ""}`}
              aksi={<Lencana nada={n}>{l}</Lencana>}
            >
              <ul className="grid gap-1 text-isi sm:grid-cols-2">
                {barang.map((b, i) => (
                  <li key={i} className="flex justify-between rounded-md bg-latar px-3 py-1.5">
                    <span>{b.nama}</span>
                    <span className="tabular-nums text-teks-2">
                      {b.qty} {b.satuan}
                    </span>
                  </li>
                ))}
              </ul>
              {r.catatan ? <p className="mt-2 text-label text-teks-2">Catatan: {r.catatan as string}</p> : null}
              {r.alasan ? <p className="mt-2 text-label text-bahaya">Alasan: {r.alasan as string}</p> : null}
              {poR ? (
                <p className="mt-2 text-label">
                  PO{" "}
                  <a className="text-aksen hover:underline" href={`/api/dokumen/po/${poR.id as string}`} target="_blank" rel="noreferrer">
                    {poR.nomor as string}
                  </a>{" "}
                  · {poR.status === "disetujui" ? "disetujui" : poR.status === "ditolak" ? "ditolak" : "menunggu persetujuan"}
                </p>
              ) : null}

              {quotes.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 text-label font-medium text-teks">Perbandingan penawaran vendor</p>
                  <Tabel kepala={["Vendor", "Harga", "Selisih", "Waktu kirim", ""]} kanan={[1, 2]}>
                    {quotes.map((v) => (
                      <tr key={v.id as string}>
                        <Sel>
                          {v.vendor as string}
                          {Array.isArray(v.rincian) ? <Sub>{(v.rincian as BarisPesanan[]).map((b) => `${b.nama} ${formatRupiah(Number(b.harga ?? 0))}`).join(", ")}</Sub> : null}
                          {v.catatan ? <Sub>{v.catatan as string}</Sub> : null}
                        </Sel>
                        <Sel kanan>
                          {formatRupiah(Number(v.nilai))}
                          {v.nilai === termurah && quotes.length > 1 ? <Sub>Termurah</Sub> : null}
                        </Sel>
                        <Sel kanan>{v.nilai === termurah ? "–" : `+${formatRupiah(Number(v.nilai) - Number(termurah))}`}</Sel>
                        <Sel>{v.waktu_hari != null ? `${v.waktu_hari as number} hari` : "–"}</Sel>
                        <Sel>
                          {v.dipilih ? (
                            <Lencana nada="baik">Dipilih</Lencana>
                          ) : r.status === "disetujui" && finance ? (
                            <TombolAksi aksi="vendor_pilih" payload={{ id: v.id as string }} label="Pilih & buat PO" tahan />
                          ) : null}{" "}
                          {!v.dipilih && bolehKelola(ctx, "vendor_penawaran") && <Kelola jenis="vendor_penawaran" id={v.id as string} />}
                        </Sel>
                      </tr>
                    ))}
                  </Tabel>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {r.status === "menunggu" && pmBoleh && (
                  <>
                    <TombolAksi aksi="permintaan_putuskan" payload={{ id: r.id as string, setuju: true }} label="Setujui" />
                    <TombolAksi aksi="permintaan_putuskan" payload={{ id: r.id as string, setuju: false }} label="Tolak" varian="bahaya" alasan={{ label: "Alasan penolakan", wajib: true }} />
                  </>
                )}
                {r.status === "disetujui" && punya(ctx, ["pm", "finance", "direktur"]) && (
                  <FormAksi
                    aksi="vendor_penawaran"
                    tetap={{ requestId: r.id as string }}
                    bisaTutup="Catat penawaran vendor"
                    tombol="Simpan penawaran"
                    berhasil="Penawaran dicatat"
                    isian={[
                      { nama: "vendor", label: "Vendor", wajib: true, saran: vendor },
                      {
                        nama: "harga", label: "Harga satuan per barang", tipe: "baris", barisTetap: true, datar: "harga",
                        kolom: [{ nama: "harga", label: "Harga satuan (Rp)", tipe: "rupiah" }],
                        awalBaris: barang.map((b) => ({ _judul: b.nama, _ket: `${tulisQty(b.qty)} ${b.satuan}`, harga: "" })),
                        petunjuk: "Isi semuanya, atau kosongkan bila vendor memberi harga borongan",
                      },
                      { nama: "nilai", label: "Total borongan (Rp)", tipe: "rupiah", petunjuk: "Diisi hanya bila harga per barang kosong" },
                      { nama: "waktuHari", label: "Waktu kirim (hari)", tipe: "angka", kosongNull: true },
                      { nama: "catatan", label: "Catatan (merek, garansi, ongkir)", kosongNull: true },
                    ]}
                  />
                )}
                {r.status === "dipesan" && <TombolAksi aksi="permintaan_terima" payload={{ id: r.id as string }} label="Semua barang diterima" />}
                {r.status === "dipesan" && poR?.status === "disetujui" && punya(ctx, ["pm", "finance", "direktur"]) && (
                  <a href="/kantor/keuangan?tab=po&saring=barang" className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">Datang sebagian</a>
                )}
                {bolehKelola(ctx, "permintaan", r.project_id as string) && <Kelola jenis="permintaan" id={r.id as string} terkunci={!["menunggu", "ditolak", "dibatalkan"].includes(r.status as string)} />}
              </div>
            </Bagian>
          );
        })}

        {(proyek ?? []).length > 0 && punya(ctx, ["pm", "hse", "direktur"]) && (
          <Bagian judul="Buat permintaan" keterangan="Tulis satu barang per baris, misalnya “50 m kabel NYY 4x16” atau “MCB 3P 63A; 4; pcs”.">
            <FormAksi
              aksi="permintaan_buat"
              bisaTutup="Buat permintaan barang"
              tombol="Kirim permintaan"
              berhasil="Permintaan dikirim ke PM"
              isian={[
                { nama: "projectId", label: "Proyek", tipe: "pilih", wajib: true, opsi: (proyek ?? []).map((p) => ({ nilai: p.id as string, label: `${p.kode} · ${p.nama}` })) },
                { nama: "dibutuhkan", label: "Dibutuhkan tanggal", tipe: "tanggal", kosongNull: true },
                { nama: "barangTeks", label: "Daftar barang", tipe: "panjang", wajib: true },
                { nama: "catatan", label: "Catatan", kosongNull: true, lebar: "penuh" },
              ]}
            />
          </Bagian>
        )}
      </div>
    </>
  );
}

// ===================================================================== KENDARAAN

const STATUS_KD: Record<string, readonly [string, N]> = { tersedia: ["Tersedia", "baik"], dipakai: ["Dipakai", "aksen"], servis: ["Servis", "peringatan"] };

export async function Kendaraan({ ctx }: { ctx: Ctx }) {
  const hari = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const duaMinggu = new Date(Date.now() + 7 * 3_600_000 + 14 * 86_400_000).toISOString().slice(0, 10);
  const [{ data: ken }, { data: log }, { data: emp }, { data: proyek }] = await Promise.all([
    ctx.sb.from("vehicles").select("id, nopol, nama, pajak_sampai, kir_sampai, servis_km, km, dipegang_oleh, status").eq("arsip", 0).order("nopol"),
    terbukaDanTerbaru(() => ctx.sb.from("vehicle_logs").select("id, vehicle_id, employee_id, project_id, tanggal, tujuan, km_awal, km_akhir, bbm_rp").order("created_at", { ascending: false }), (q) => q.is("km_akhir", null), 100),
    ctx.admin.from("employees").select("id, nama"),
    ctx.sb.from("projects").select("id, kode, nama").in("status", ["rencana", "berjalan"]).order("kode"),
  ]);
  const nama = new Map((emp ?? []).map((e) => [e.id as string, e.nama as string]));
  const nopol = new Map((ken ?? []).map((k) => [k.id as string, k.nopol as string]));
  const kodeP = new Map((proyek ?? []).map((p) => [p.id as string, p.kode as string]));
  const kelola = punya(ctx, ["pm", "finance", "direktur"]);
  const tgl = (s: unknown) => {
    if (!s) return <span className="text-samar">–</span>;
    const v = String(s);
    return <span className={v < hari ? "font-medium text-bahaya" : v <= duaMinggu ? "text-peringatan" : ""}>{formatTanggalPendek(v)}</span>;
  };

  return (
    <>
      <Kepala judul="Kendaraan operasional" keterangan="Pajak dan KIR yang habis dalam 14 hari diingatkan otomatis ke finance. Kendaraan berpajak habis tidak bisa dipakai." aksi={<TombolUnduh href="/api/kantor/ekspor/kendaraan" />} />
      <div className="space-y-5">
        <Bagian rapat>
          <div className="px-5">
            {(ken ?? []).length === 0 ? (
              <div className="py-5">
                <Kosong>Belum ada kendaraan terdaftar.</Kosong>
              </div>
            ) : (
              <Tabel kepala={["Kendaraan", "Status", "Pajak", "KIR", "KM", ""]} kanan={[4]}>
                {(ken ?? []).map((k) => {
                  const [l, n] = STATUS_KD[k.status as string] ?? [String(k.status), "netral"];
                  const aktif = (log ?? []).find((g) => g.vehicle_id === k.id && g.km_akhir == null);
                  const perluServis = k.servis_km != null && Number(k.km) >= Number(k.servis_km);
                  return (
                    <tr key={k.id as string}>
                      <Sel>
                        {k.nama as string}
                        <Sub>{k.nopol as string}</Sub>
                      </Sel>
                      <Sel>
                        <Lencana nada={n}>{l}</Lencana>
                        {k.dipegang_oleh ? <Sub>{nama.get(k.dipegang_oleh as string)}</Sub> : null}
                      </Sel>
                      <Sel>{tgl(k.pajak_sampai)}</Sel>
                      <Sel>{tgl(k.kir_sampai)}</Sel>
                      <Sel kanan>
                        {Number(k.km).toLocaleString("id-ID")}
                        {k.servis_km != null && <Sub>{perluServis ? <span className="text-bahaya">Waktunya servis</span> : `Servis di ${Number(k.servis_km).toLocaleString("id-ID")}`}</Sub>}
                      </Sel>
                      <Sel>
                        <div className="flex flex-wrap justify-end gap-2">
                          {k.status === "tersedia" && (
                            <FormAksi
                              aksi="kendaraan_pakai"
                              tetap={{ vehicleId: k.id as string }}
                              bisaTutup="Pakai"
                              tombol="Catat pemakaian"
                              berhasil="Pemakaian dicatat"
                              isian={[
                                { nama: "tujuan", label: "Tujuan", wajib: true, lebar: "penuh" },
                                { nama: "projectId", label: "Untuk proyek", tipe: "pilih", kosongNull: true, opsi: [{ nilai: "", label: "Bukan proyek" }, ...(proyek ?? []).map((p) => ({ nilai: p.id as string, label: `${p.kode} · ${p.nama}` }))] },
                              ]}
                            />
                          )}
                          {aktif && (
                            <FormAksi
                              aksi="kendaraan_kembali"
                              tetap={{ logId: aktif.id as string }}
                              bisaTutup="Kembalikan"
                              tombol="Simpan"
                              berhasil="Kendaraan dikembalikan"
                              isian={[
                                { nama: "kmAkhir", label: `KM akhir (awal ${Number(aktif.km_awal).toLocaleString("id-ID")})`, tipe: "angka", wajib: true },
                                { nama: "bbm", label: "Biaya BBM (Rp)", tipe: "rupiah" },
                              ]}
                            />
                          )}
                          {kelola && k.status !== "dipakai" && (
                            <TombolAksi aksi="kendaraan_servis" payload={{ id: k.id as string, servis: k.status !== "servis" }} label={k.status === "servis" ? "Selesai servis" : "Masuk servis"} varian="kedua" />
                          )}
                          {kelola && k.status !== "dipakai" && <Kelola jenis="kendaraan" id={k.id as string} />}
                        </div>
                      </Sel>
                    </tr>
                  );
                })}
              </Tabel>
            )}
          </div>
          {kelola && (
            <div className="p-5">
              <FormAksi
                aksi="kendaraan_buat"
                bisaTutup="Tambah kendaraan"
                tombol="Simpan"
                berhasil="Kendaraan ditambahkan"
                isian={[
                  { nama: "nama", label: "Nama/merek", wajib: true },
                  { nama: "nopol", label: "Nomor polisi", wajib: true },
                  { nama: "pajakSampai", label: "Pajak berlaku sampai", tipe: "tanggal", kosongNull: true },
                  { nama: "kirSampai", label: "KIR berlaku sampai", tipe: "tanggal", kosongNull: true },
                  { nama: "km", label: "KM saat ini", tipe: "angka", wajib: true },
                  { nama: "servisKm", label: "Servis berikut di KM", tipe: "angka", kosongNull: true },
                ]}
              />
            </div>
          )}
        </Bagian>

        <Bagian judul="Riwayat pemakaian" keterangan="BBM yang dicatat untuk proyek ikut dihitung sebagai biaya operasional proyek.">
          {(log ?? []).length === 0 ? (
            <Kosong>Belum ada pemakaian.</Kosong>
          ) : (
            <Tabel kepala={["Tanggal", "Kendaraan", "Pemakai", "Tujuan", "Jarak", "BBM"]} kanan={[4, 5]}>
              {(log ?? []).map((g) => (
                <tr key={g.id as string}>
                  <Sel>{formatTanggalPendek(g.tanggal as string)}</Sel>
                  <Sel>{nopol.get(g.vehicle_id as string)}</Sel>
                  <Sel>{nama.get(g.employee_id as string)}</Sel>
                  <Sel>
                    {g.tujuan as string}
                    {g.project_id ? <Sub>{kodeP.get(g.project_id as string) ?? "Proyek"}</Sub> : null}
                  </Sel>
                  <Sel kanan>{g.km_akhir == null ? <Lencana nada="aksen">Berjalan</Lencana> : `${(Number(g.km_akhir) - Number(g.km_awal)).toLocaleString("id-ID")} km`}</Sel>
                  <Sel kanan>{Number(g.bbm_rp) ? formatRupiah(Number(g.bbm_rp)) : "–"}</Sel>
                </tr>
              ))}
            </Tabel>
          )}
        </Bagian>
      </div>
    </>
  );
}
