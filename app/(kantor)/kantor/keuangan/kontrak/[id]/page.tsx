import Link from "next/link";
import { notFound } from "next/navigation";
import { TombolAksi } from "@/components/kantor/aksi";
import { Kelola } from "@/components/kantor/kelola";
import { AksiTagihan } from "../../aksi-tagihan";
import { FormLembar } from "@/components/kantor/form-lembar";
import { posisiKontrak } from "@/lib/server/kontrak-nilai";
import { TambahKurang } from "./tambah-kurang";
import { FormTermin, UnggahArsip } from "@/components/kantor/penagihan";
import { Angka, Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";
import { JENIS_ARSIP, urutDariNomor } from "@/lib/tagihan";

export const dynamic = "force-dynamic";

const INV = { draf: ["Draf", "netral"], terkirim: ["Terkirim", "aksen"], lunas: ["Lunas", "baik"], lewat_tempo: ["Lewat tempo", "bahaya"] } as const;
type N = "netral" | "baik" | "peringatan" | "bahaya" | "aksen";

interface Arsip {
  id: string;
  jenis: string;
  judul: string;
  nomor: string | null;
  invoice_id: string | null;
  created_at: string;
}

function DaftarArsip({ arsip, kelola }: { arsip: Arsip[]; kelola: boolean }) {
  if (!arsip.length) return null;
  return (
    <ul className="divide-y divide-garis rounded-daftar border border-garis">
      {arsip.map((a) => (
        <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-label text-teks">{a.judul}</p>
            <p className="text-[12px] text-samar">
              {JENIS_ARSIP[a.jenis] ?? a.jenis}
              {a.nomor ? ` · ${a.nomor}` : ""} · {formatTanggalPendek(a.created_at.slice(0, 10))}
            </p>
          </div>
          <span className="inline-flex items-center gap-3">
            <a href={`/api/kantor/arsip?id=${a.id}`} target="_blank" rel="noreferrer" className="text-label font-medium text-aksen hover:underline">
              Buka
            </a>
            {kelola && <TombolAksi aksi="arsip_hapus" payload={{ id: a.id }} label="Hapus" varian="bahaya" tahan />}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Cek({ ada, children }: { ada: boolean; children: React.ReactNode }) {
  return (
    <li className={`flex items-center gap-2 text-label ${ada ? "text-teks" : "text-teks-2"}`}>
      <span aria-hidden className={`grid size-4.5 shrink-0 place-items-center rounded-full text-[11px] ${ada ? "bg-baik text-white" : "border border-garis bg-kartu"}`}>
        {ada ? "✓" : ""}
      </span>
      {children}
      <span className="sr-only">{ada ? "(sudah ada)" : "(belum ada)"}</span>
    </li>
  );
}

export default async function DetailKontrak({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await konteksKantor();
  if (!punyaGlobal(ctx, ["finance", "direktur"])) return <TanpaAkses />;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [{ data: k }, { data: item }, { data: termin }, { data: arsip }, { data: semuaNomor }, { data: ubah }, posisi] = await Promise.all([
    ctx.sb.from("kontrak_klien").select("*, projects(kode, nama)").eq("id", id).maybeSingle(),
    ctx.sb.from("kontrak_item").select("id, judul, uraian, qty, satuan, harga_satuan").eq("kontrak_id", id).order("urut"),
    ctx.sb.from("invoices").select("id, nomor, tanggal, progres_ke, persen, nilai_progres, dpp, ppn, nominal, jatuh_tempo, status, nomor_faktur, batal_at, batal_alasan, retensi").eq("kontrak_id", id).order("progres_ke"),
    ctx.sb.from("arsip_dokumen").select("id, jenis, judul, nomor, invoice_id, created_at").eq("kontrak_id", id).order("created_at"),
    ctx.sb.from("invoices").select("nomor"),
    ctx.sb.from("kontrak_ubah").select("id, nomor, tanggal, judul, nilai, hari_tambah, status, penandatangan, ditandatangani_at, catatan_klien").eq("kontrak_id", id).order("created_at"),
    posisiKontrak(ctx, id),
  ]);
  if (!k) notFound();

  const { total, retensi, retensiSampai, sudahRetensi } = posisi;
  const nilaiUbah = Number(k.nilai_ubah ?? 0);
  const rows = termin ?? [];
  const langsung = Boolean(k.langsung);
  const hidup = rows.filter((t) => !t.batal_at);
  const ditagih = posisi.ditagih;
  const bisaDitagih = total - ditagih - (sudahRetensi ? 0 : retensi);
  const lunas = hidup.filter((t) => t.status === "lunas").reduce((n, t) => n + Number(t.nominal), 0);
  const persenTagih = total ? (ditagih / total) * 100 : 0;
  const saranUrut = Math.max(0, ...(semuaNomor ?? []).map((r) => urutDariNomor(r.nomor as string) ?? 0)) + 1;
  const ubahItem = !langsung && hidup.length === 0 && k.status === "berjalan";
  const ars = (arsip ?? []) as Arsip[];
  const arsipKontrak = ars.filter((a) => !a.invoice_id);
  const adaPo = arsipKontrak.some((a) => a.jenis === "po_klien" || a.jenis === "kontrak");
  const proyek = k.projects as unknown as { kode: string; nama: string } | null;
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

  return (
    <>
      <Kepala
        atas={
          <>
            {langsung ? <Link prefetch={false} href="/kantor/keuangan">Tagihan</Link> : <Link prefetch={false} href="/kantor/keuangan?tab=kontrak">Kontrak klien</Link>}
            <span> / {k.nomor_po as string}</span>
          </>
        }
        judul={k.klien_nama as string}
        keterangan={
          <>
            {langsung ? "Invoice tanpa PO" : `PO ${k.nomor_po}`} · {formatTanggalPendek(k.tanggal_po as string)} · {k.judul as string}
            {proyek && (
              <>
                {" · "}
                <Link prefetch={false} href={`/kantor/proyek/${k.project_id}`} className="underline underline-offset-4">
                  {proyek.kode}
                </Link>
              </>
            )}
          </>
        }
        aksi={
          langsung ? (
            <Link prefetch={false} href={`/kantor/keuangan/invoice?ulang=${id}`} className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
              Buat invoice serupa
            </Link>
          ) : (
          <>
          <Kelola jenis="kontrak" id={id} label="Ubah kontrak" kembali="/kantor/keuangan?tab=kontrak" />
          {k.status === "berjalan" ? (
            <TombolAksi aksi="kontrak_status" payload={{ id, status: "selesai" }} label="Tandai kontrak selesai" tahan />
          ) : (
            <TombolAksi aksi="kontrak_status" payload={{ id, status: "berjalan" }} label="Buka kembali kontrak" />
          )}
          </>
          )
        }
        angka={
          <>
        <Angka label={langsung ? "Nilai invoice" : nilaiUbah ? "Nilai kontrak kini" : "Nilai PO"} nilai={formatRupiahRingkas(total)} ket={nilaiUbah ? `PO ${formatRupiahRingkas(total - nilaiUbah)} ${nilaiUbah < 0 ? "−" : "+"} ${formatRupiahRingkas(Math.abs(nilaiUbah))}` : "sebelum pajak"} />
        {!langsung && <Angka label="Sudah ditagih" nilai={`${persenTagih.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`} ket={formatRupiah(ditagih)} />}
        {!langsung && <Angka label="Sisa belum ditagih" nilai={formatRupiahRingkas(total - ditagih)} ket={retensi && !sudahRetensi ? `termasuk retensi ${formatRupiahRingkas(retensi)}` : undefined} />}
        <Angka label="Sudah dibayar" nilai={formatRupiahRingkas(lunas)} ket="termasuk PPN" />
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          <Bagian judul={langsung ? "Invoice" : "Tagihan progres"} keterangan={langsung ? "Invoice, surat permohonan, dan payment receipt dibuat otomatis. Faktur pajak diunggah dari sini." : "Invoice, surat permohonan, dan payment receipt dibuat otomatis. Faktur pajak, BAPP, dan lembar progres yang sudah diteken diunggah dari sini."}>
            {rows.length === 0 ? (
              <Kosong>Belum ada tagihan untuk PO ini.</Kosong>
            ) : (
              <div className="space-y-4">
                {rows.map((t) => {
                  const ini = ars.filter((a) => a.invoice_id === t.id);
                  const adaFaktur = ini.some((a) => a.jenis === "faktur_pajak");
                  const adaBapp = ini.some((a) => a.jenis === "bapp");
                  const adaProgres = ini.some((a) => a.jenis === "progres");
                  const lewat = (t.status === "terkirim" || t.status === "lewat_tempo") && (t.jatuh_tempo as string) < hariIni;
                  const [l, n] = t.batal_at ? (["Dibatalkan", "netral"] as const) : lewat ? (["Lewat tempo", "bahaya"] as const) : ((INV[t.status as keyof typeof INV] ?? [t.status, "netral"]) as readonly [string, N]);
                  const pdf = (dok: string, unduh = false) => `/api/kantor/tagihan/${t.id}/pdf?dok=${dok}${unduh ? "&unduh=1" : ""}`;
                  return (
                    <article key={t.id as string} className="rounded-daftar border border-garis p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          {!langsung && <p className="text-[12px] font-medium text-samar">{t.retensi ? "Retensi" : `Progres ${t.progres_ke}`}</p>}
                          <h3 className="text-isi font-semibold break-all text-teks">{t.nomor as string}</h3>
                          <p className="text-label text-teks-2 tabular-nums">
                            {langsung ? "" : `${Number(t.persen).toLocaleString("id-ID", { maximumFractionDigits: 2 })}% · `}{formatRupiah(Number(t.nilai_progres))} + PPN {formatRupiah(Number(t.ppn))}
                          </p>
                        </div>
                        <div className="w-full sm:w-auto sm:text-right">
                          <p className="text-isi-lg font-semibold text-teks tabular-nums">{formatRupiah(Number(t.nominal))}</p>
                          <p className="mt-1 flex items-center gap-2 text-[12px] text-samar sm:justify-end">
                            <Lencana nada={n}>{l}</Lencana>
                            jatuh tempo {formatTanggalPendek(t.jatuh_tempo as string)}
                          </p>
                        </div>
                      </div>

                      {t.batal_at ? <p className="mt-3 text-label text-teks-2">Dibatalkan {formatTanggalPendek((t.batal_at as string).slice(0, 10))}: {t.batal_alasan as string}</p> : (
                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <p className="text-[12px] font-medium text-samar">Dokumen Magflow</p>
                          <div className="flex flex-wrap gap-2">
                            <a href={pdf("invoice")} target="_blank" rel="noreferrer" className="tombol tombol-kedua !min-h-9 !px-3 text-label">
                              Invoice
                            </a>
                            <a href={pdf("surat")} target="_blank" rel="noreferrer" className="tombol tombol-kedua !min-h-9 !px-3 text-label">
                              Surat permohonan
                            </a>
                            <a href={pdf("kwitansi")} target="_blank" rel="noreferrer" className="tombol tombol-kedua !min-h-9 !px-3 text-label">
                              Payment receipt
                            </a>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <p className="text-[12px] font-medium text-samar">Kelengkapan paket</p>
                          <ul className="space-y-1.5">
                            <Cek ada={adaFaktur}>Faktur pajak{t.nomor_faktur ? ` ${t.nomor_faktur}` : ""}</Cek>
                            {!langsung && (
                              <>
                                <Cek ada={adaPo}>PO bertanda tangan</Cek>
                                <Cek ada={adaBapp}>BAPP bertanda tangan</Cek>
                                <Cek ada={adaProgres}>Lembar progres bertanda tangan</Cek>
                              </>
                            )}
                          </ul>
                        </div>
                      </div>
                      )}

                      {ini.length > 0 && (
                        <div className="mt-4">
                          <DaftarArsip arsip={ini} kelola />
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-start gap-2 border-t border-garis pt-4">
                        {!t.batal_at && (
                          <a href={pdf("paket", true)} className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
                            Unduh paket lengkap
                          </a>
                        )}
                        {!t.batal_at && <UnggahArsip invoiceId={t.id as string} jenis={["faktur_pajak", "bapp", "progres", "bukti_transfer", "lainnya"]} label="Unggah dokumen" />}
                        <AksiTagihan rinci t={{ id: t.id as string, status: t.status as string, batal: Boolean(t.batal_at), kontrakId: id, langsung }} />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
            {!langsung && k.status === "berjalan" && bisaDitagih > 0 && (
              <div className={rows.length ? "mt-5 border-t border-garis pt-5" : "mt-4"}>
                <FormTermin
                  kontrakId={id}
                  kodeKlien={k.klien_kode as string}
                  progresKe={Math.max(0, ...rows.map((t) => Number(t.progres_ke))) + 1}
                  saranUrut={saranUrut}
                  total={total}
                  pajak={{ ppnPersen: Number(k.ppn_persen), dppPembilang: Number(k.dpp_pembilang), dppPenyebut: Number(k.dpp_penyebut) }}
                  sisa={bisaDitagih}
                  retensi={sudahRetensi ? 0 : retensi}
                />
              </div>
            )}
            {!langsung && retensi > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-garis pt-5">
                <p className="text-label text-teks-2">
                  <span className="font-medium text-teks">Retensi {Number(k.retensi_persen).toLocaleString("id-ID")}%, {formatRupiah(retensi)}.</span>{" "}
                  {sudahRetensi ? "Sudah ditagih." : retensiSampai ? (retensiSampai <= hariIni ? "Masa pemeliharaan sudah selesai, jadi bisa ditagih." : `Bisa ditagih setelah masa pemeliharaan selesai, ${formatTanggalPendek(retensiSampai)}.`) : "Isi tanggal akhir masa pemeliharaan lewat Ubah kontrak supaya diingatkan."}
                </p>
                {!sudahRetensi && total > ditagih && (
                  <FormLembar
                    label="Tagih retensi"
                    varian={retensiSampai && retensiSampai <= hariIni ? "utama" : "kedua"}
                    judul="Tagih retensi"
                    ket={`${formatRupiah(Math.min(retensi, total - ditagih))} sebelum pajak`}
                    aksi="termin_buat"
                    tetap={{ kontrakId: id, retensi: true }}
                    tombol="Buat tagihan retensi"
                    berhasil="Tagihan retensi dibuat"
                    isian={[
                      { nama: "urut", label: "Nomor urut invoice", tipe: "angka", wajib: true, bawaan: String(saranUrut) },
                      { nama: "tanggal", label: "Tanggal invoice", tipe: "tanggal", wajib: true, bawaan: hariIni },
                    ]}
                  />
                )}
              </div>
            )}
          </Bagian>

          {!langsung && <TambahKurang kontrakId={id} ubah={ubah ?? []} berjalan={k.status === "berjalan"} adaProyek={Boolean(k.project_id)} hariIni={hariIni} />}

          <Bagian rapat judul={langsung ? "Isi invoice" : "Item PO"} keterangan={!langsung && hidup.length ? "Item terkunci karena tagihan sudah dibuat dari PO ini." : undefined} aksi={ubahItem ? <Kelola jenis="kontrak_item" tetap={{ kontrak_id: id }} label="Tambah item" /> : undefined}>
            <div className="px-5">
              <Tabel kepala={["Item", "Jumlah", "Harga satuan", "Total", ""]} kanan={[1, 2, 3]}>
                {(item ?? []).map((i) => (
                  <tr key={i.id as string}>
                    <Sel>
                      {i.judul as string}
                      {i.uraian ? <Sub>{i.uraian as string}</Sub> : null}
                    </Sel>
                    <Sel kanan>
                      {Number(i.qty).toLocaleString("id-ID")} {i.satuan as string}
                    </Sel>
                    <Sel kanan>{formatRupiah(Number(i.harga_satuan))}</Sel>
                    <Sel kanan>{formatRupiah(Math.round(Number(i.qty) * Number(i.harga_satuan)))}</Sel>
                    <Sel kanan>{ubahItem && <Kelola jenis="kontrak_item" id={i.id as string} />}</Sel>
                  </tr>
                ))}
              </Tabel>
            </div>
          </Bagian>
        </div>

        <div className="space-y-5">
          <Bagian judul={langsung ? "Dokumen pendukung" : "Dokumen kontrak"} keterangan={langsung ? "Surat pesanan atau bukti lain dari klien, bila ada." : "PO dari klien ikut digabung ke setiap paket tagihan."}>
            <div className="space-y-3">
              {arsipKontrak.length ? <DaftarArsip arsip={arsipKontrak} kelola /> : <Kosong>{langsung ? "Belum ada dokumen." : "PO bertanda tangan belum diunggah."}</Kosong>}
              <UnggahArsip kontrakId={id} jenis={["po_klien", "kontrak", "surat", "lainnya"]} label={langsung ? "Unggah dokumen" : "Unggah PO / dokumen"} varian={adaPo || langsung ? "kedua" : "utama"} />
            </div>
          </Bagian>
          <Bagian judul="Data penagihan">
            <dl className="space-y-3 text-label">
              <div>
                <dt className="text-samar">Ditagihkan ke</dt>
                <dd className="whitespace-pre-line text-teks">{k.klien_alamat as string}</dd>
              </div>
              {(k.kontak_nama || k.kontak_hp) && (
                <div>
                  <dt className="text-samar">Kontak</dt>
                  <dd className="text-teks">{[k.kontak_nama, k.kontak_hp].filter(Boolean).join(" · ")}</dd>
                </div>
              )}
              {k.klien_npwp && (
                <div>
                  <dt className="text-samar">NPWP</dt>
                  <dd className="text-teks tabular-nums">{k.klien_npwp as string}</dd>
                </div>
              )}
              <div>
                <dt className="text-samar">Pekerjaan</dt>
                <dd className="text-teks">{k.pekerjaan as string}</dd>
              </div>
              <div>
                <dt className="text-samar">Pajak dan tempo</dt>
                <dd className="text-teks">
                  DPP {k.dpp_pembilang as number}/{k.dpp_penyebut as number} · PPN {Number(k.ppn_persen).toLocaleString("id-ID")}% · {k.termin_hari as number} hari
                </dd>
              </div>
            </dl>
          </Bagian>
        </div>
      </div>
    </>
  );
}
