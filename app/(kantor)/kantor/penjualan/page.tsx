import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import Link from "next/link";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { FormLembar } from "@/components/kantor/form-lembar";
import { KOLOM_PENAWARAN } from "@/lib/kolom-barang";
import { hariIniWib } from "@/lib/server/buku";
import { Angka, Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import { konteksKantor, proyekSaya, punya, punyaGlobal } from "@/lib/server/kantor";
import { RincianProspek } from "@/components/kantor/rincian-prospek";
import { saranKlien } from "@/lib/server/klien-tersimpan";
import { TombolUnduh } from "@/components/kantor/unduh";
import { SurveiAtap, Tender } from "./lanjutan";

export const dynamic = "force-dynamic";

const SUMBER: Record<string, string> = { kontak: "Formulir kontak", kalkulator_plts: "Kalkulator PLTS", estimator_tc: "Estimator T&C" };
const PROSPEK = { baru: ["Baru", "aksen"], dihubungi: ["Sudah dihubungi", "peringatan"], penawaran: ["Jadi penawaran", "baik"], batal: ["Batal", "netral"] } as const;
const QT = { draf: ["Draf", "netral"], menunggu_direktur: ["Menunggu direktur", "peringatan"], dikirim: ["Terkirim ke klien", "aksen"], menang: ["Menang", "baik"], kalah: ["Kalah", "netral"] } as const;
type N = "netral" | "baik" | "peringatan" | "bahaya" | "aksen";
const lb = (m: Record<string, readonly [string, string]>, k: unknown) => (m[k as string] ?? [String(k), "netral"]) as readonly [string, N];

export default async function Penjualan({ searchParams }: { searchParams: Promise<{ tab?: string; dari?: string }> }) {
  const ctx = await konteksKantor();
  if (!punya(ctx, ["pm", "finance", "direktur"])) return <TanpaAkses />;
  const { tab: t, dari } = await searchParams;
  const tab = t === "penawaran" || t === "tender" || t === "survei" ? t : "prospek";
  const dir = punyaGlobal(ctx, ["direktur"]);
  const ids = proyekSaya(ctx);
  let qp = ctx.sb.from("projects").select("id, kode, nama").neq("status", "selesai").order("kode");
  if (ids) qp = qp.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const [{ data: prospek }, { data: qt }, { data: tutup }, { data: proyek }] = await Promise.all([
    terbukaDanTerbaru(() => ctx.sb.from("prospects").select("id, sumber, nama, perusahaan, no_hp, email, layanan, ringkasan, estimasi_nilai, status, created_at, detail").order("created_at", { ascending: false }), (q) => q.in("status", ["baru", "dihubungi", "penawaran"]), 200),
    terbukaDanTerbaru(() => ctx.sb.from("quotations").select("id, nomor, klien, judul, subtotal, total, hpp, margin_persen, perlu_direktur, status, created_at, rincian, dikirim_at, tindak_lanjut, catatan_tindak, alasan_kalah, rab_at, project_id").order("created_at", { ascending: false }), (q) => q.in("status", ["draf", "menunggu_direktur", "dikirim"]), 200),
    // Nilai menang dan rasionya dari seluruh penawaran, bukan hanya yang tampil di daftar.
    ctx.sb.from("quotations").select("total, status, alasan_kalah").in("status", ["menang", "kalah"]),
    qp,
  ]);
  const klien = await saranKlien(ctx);
  const p = prospek ?? [];
  const q = qt ?? [];
  const dariProspek = dari ? p.find((x) => x.id === dari) : undefined;
  const wa = (n: string) => `https://wa.me/${n.replace(/\D/g, "").replace(/^0/, "62")}`;
  const tertutup = tutup ?? [];
  const menang = tertutup.filter((x) => x.status === "menang");
  const hariIni = hariIniWib();
  const pilihProyek = (proyek ?? []).map((x) => ({ nilai: x.id as string, label: `${x.kode} · ${x.nama}` }));
  const uang = punyaGlobal(ctx, ["finance", "direktur"]);
  const perluDihubungi = q.filter((x) => x.status === "dikirim" && x.tindak_lanjut && (x.tindak_lanjut as string) <= hariIni).length;

  return (
    <>
      <Kepala judul="Penjualan" keterangan="Prospek dari website, telepon, atau WhatsApp, dan penawaran yang sedang berjalan." aksi={<TombolUnduh href={tab === "tender" ? "/api/kantor/ekspor/tender" : "/api/kantor/ekspor/penjualan"} />}
        angka={
          <>
        <Angka label="Prospek baru" nilai={p.filter((x) => x.status === "baru").length} nada={p.some((x) => x.status === "baru") ? "peringatan" : undefined} />
        <Angka label="Penawaran berjalan" nilai={formatRupiahRingkas(q.filter((x) => x.status === "dikirim").reduce((n, x) => n + Number(x.total), 0))} ket={`${q.filter((x) => x.status === "dikirim").length} penawaran`} />
        <Angka label="Nilai menang" nilai={formatRupiahRingkas(menang.reduce((n, x) => n + Number(x.total), 0))} />
        <Angka label="Rasio menang" nilai={tertutup.length ? `${Math.round((menang.length / tertutup.length) * 100)}%` : "–"} ket={`${tertutup.length} penawaran selesai`} />
          </>
        }
      />
      <Tab
        aktif={tab}
        item={[
          { id: "prospek", label: "Prospek", href: "/kantor/penjualan", jumlah: p.filter((x) => x.status === "baru").length },
          { id: "penawaran", label: "Penawaran", href: "/kantor/penjualan?tab=penawaran", jumlah: perluDihubungi },
          { id: "tender", label: "Tender", href: "/kantor/penjualan?tab=tender" },
          { id: "survei", label: "Survei atap", href: "/kantor/penjualan?tab=survei" },
        ]}
      />
      {tab === "survei" ? (
        <SurveiAtap ctx={ctx} />
      ) : tab === "tender" ? (
        <Tender ctx={ctx} />
      ) : tab === "prospek" ? (
        <Bagian rapat>
          {p.length === 0 ? (
            <div className="p-5">
              <Kosong>Belum ada prospek dari website.</Kosong>
            </div>
          ) : (
            <ul className="divide-y divide-garis">
              {p.map((x) => {
                const [l, n] = lb(PROSPEK, x.status);
                const punyaHp = x.no_hp && x.no_hp !== "-";
                return (
                  <li key={x.id as string} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-isi font-medium text-teks">
                        {x.nama as string}
                        {x.perusahaan ? <span className="font-normal text-teks-2"> · {x.perusahaan as string}</span> : null}
                      </p>
                      <p className="text-label text-teks-2">
                        {x.ringkasan as string}
                        {x.estimasi_nilai ? ` · estimasi ${formatRupiahRingkas(Number(x.estimasi_nilai))}` : ""}
                      </p>
                      <p className="text-[12px] text-samar">
                        {(x.detail as { input?: string } | null)?.input === "manual" ? "Dicatat manual" : SUMBER[x.sumber as string]} · {formatTanggalPendek(x.created_at as string)}
                        {punyaHp ? (
                          <>
                            {" · "}
                            <a href={wa(x.no_hp as string)} target="_blank" rel="noreferrer" className="text-aksen underline underline-offset-2">
                              {String(x.no_hp).replace(/^\+62/, "0")}
                            </a>
                          </>
                        ) : (
                          " · tanpa kontak"
                        )}
                        {x.email ? (
                          <>
                            {" · "}
                            <a href={`mailto:${x.email}`} className="text-aksen underline underline-offset-2">
                              {x.email as string}
                            </a>
                          </>
                        ) : null}
                      </p>
                      <RincianProspek detail={x.detail} />
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Lencana nada={n}>{l}</Lencana>
                      {(x.status === "baru" || x.status === "dihubungi") && (
                        <>
                          {x.status === "baru" && <TombolAksi aksi="prospek_status" payload={{ id: x.id, status: "dihubungi" }} label="Sudah dihubungi" />}
                          <a href={`/kantor/penjualan?tab=penawaran&dari=${x.id}#penawaran-baru`} className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
                            Buat penawaran
                          </a>
                          <TombolAksi aksi="prospek_status" payload={{ id: x.id, status: "batal" }} label="Batal" varian="bahaya" />
                        </>
                      )}
                      {bolehKelola(ctx, "prospek") && <Kelola jenis="prospek" id={x.id as string} />}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="border-t border-garis p-5">
            <FormAksi
              aksi="prospek_buat"
              bisaTutup="Catat prospek dari telepon atau WhatsApp"
              tombol="Simpan prospek"
              berhasil="Prospek tercatat"
              isian={[
                { nama: "nama", label: "Nama kontak", wajib: true },
                { nama: "perusahaan", label: "Perusahaan", saran: klien },
                { nama: "noHp", label: "Nomor HP / WhatsApp", tipe: "hp" },
                { nama: "email", label: "Email", tipe: "email" },
                { nama: "layanan", label: "Layanan yang ditanyakan", petunjuk: "Contoh: T&C GI, PLTS atap" },
                { nama: "estimasiNilai", label: "Estimasi nilai (Rp)", tipe: "rupiah" },
                { nama: "ringkasan", label: "Ringkasan kebutuhan", tipe: "panjang", wajib: true },
              ]}
            />
          </div>
        </Bagian>
      ) : (
        <div className="space-y-5">
          <Bagian rapat>
            {q.length === 0 ? (
              <div className="p-5">
                <Kosong>Belum ada penawaran.</Kosong>
              </div>
            ) : (
              <div className="px-5">
                <Tabel kepala={["Penawaran", "Total (termasuk PPN)", "Margin", "Status", ""]} kanan={[1, 2]}>
                  {q.map((x) => {
                    const [l, n] = lb(QT, x.status);
                    return (
                      <tr key={x.id as string}>
                        <Sel>
                          {x.klien as string}
                          <Sub>
                            {x.nomor as string} · {x.judul as string}
                          </Sub>
                          {Array.isArray(x.rincian) && x.rincian.length > 0 && <Sub>{x.rincian.length} barang dan jasa</Sub>}
                          {x.catatan_tindak && x.status === "dikirim" ? <Sub>Kabar terakhir: {String(x.catatan_tindak).split("\n")[0]}</Sub> : null}
                        </Sel>
                        <Sel kanan>{formatRupiah(Number(x.total))}</Sel>
                        <Sel kanan>
                          <span className={Number(x.margin_persen) < 15 ? "text-peringatan" : ""}>{Number(x.margin_persen).toLocaleString("id-ID")}%</span>
                        </Sel>
                        <Sel>
                          <Lencana nada={n}>{l}</Lencana>
                          {x.status === "dikirim" && x.tindak_lanjut ? (
                            <Sub>
                              <span className={(x.tindak_lanjut as string) <= hariIni ? "font-medium text-peringatan" : ""}>
                                {(x.tindak_lanjut as string) <= hariIni ? "Hubungi lagi hari ini" : `Hubungi lagi ${formatTanggalPendek(x.tindak_lanjut as string, false)}`}
                              </span>
                            </Sub>
                          ) : null}
                          {x.alasan_kalah ? <Sub>{x.alasan_kalah as string}</Sub> : null}
                          {x.rab_at && x.project_id ? (
                            <Sub>
                              <Link prefetch={false} href={`/kantor/proyek/${x.project_id}?tab=biaya`} className="text-aksen hover:underline">RAB sudah disalin</Link>
                            </Sub>
                          ) : null}
                        </Sel>
                        <Sel kanan>
                          <span className="inline-flex flex-wrap justify-end gap-2">
                            <TombolUnduh href={`/api/dokumen/penawaran/${x.id}`} jenis="pdf" label="PDF" />
                            {x.status === "draf" && <TombolAksi aksi="penawaran_status" payload={{ id: x.id, status: x.perlu_direktur ? "menunggu_direktur" : "dikirim" }} label={x.perlu_direktur ? "Ajukan ke direktur" : "Tandai terkirim"} />}
                            {x.status === "menunggu_direktur" && dir && <TombolAksi aksi="penawaran_status" payload={{ id: x.id, status: "dikirim" }} label="Setujui dan kirim" tahan />}
                            {x.status === "dikirim" && (
                              <>
                                <TombolAksi aksi="penawaran_status" payload={{ id: x.id, status: "menang" }} label="Menang" varian="utama" />
                                <TombolAksi aksi="penawaran_status" payload={{ id: x.id, status: "kalah" }} label="Kalah" alasan={{ label: "Kenapa kalah? Misalnya harga, waktu, atau pesaing", wajib: true }} />
                                <FormLembar
                                  label="Catat kabar"
                                  judul="Kabar dari klien"
                                  ket={`${x.nomor} · ${x.klien}`}
                                  aksi="penawaran_tindak"
                                  tetap={{ id: x.id }}
                                  tombol="Simpan kabar"
                                  berhasil="Kabar tersimpan"
                                  isian={[
                                    { nama: "catatan", label: "Apa kata klien?", tipe: "panjang", wajib: true },
                                    { nama: "berikut", label: "Hubungi lagi tanggal", tipe: "tanggal", petunjuk: "Kosongkan bila tidak perlu diingatkan" },
                                  ]}
                                >
                                  {x.catatan_tindak ? <p className="rounded-lg bg-latar px-4 py-3 text-label whitespace-pre-line text-teks-2">{x.catatan_tindak as string}</p> : null}
                                </FormLembar>
                              </>
                            )}
                            {x.status === "menang" && uang && (
                              <Link prefetch={false} href={`/kantor/keuangan?tab=kontrak&dari=${x.id}#kontrak-baru`} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label whitespace-nowrap">
                                Buat kontrak
                              </Link>
                            )}
                            {x.status === "menang" && !x.rab_at && Array.isArray(x.rincian) && x.rincian.length > 0 && pilihProyek.length > 0 && (
                              <FormLembar
                                label="Salin ke RAB"
                                judul="Salin rincian ke RAB"
                                ket="Biaya kita di tiap baris menjadi anggaran proyek."
                                aksi="penawaran_ke_rab"
                                tetap={{ id: x.id }}
                                tombol="Salin ke RAB"
                                berhasil="RAB terisi dari penawaran"
                                isian={[{ nama: "projectId", label: "Proyek", tipe: "pilih", wajib: true, opsi: pilihProyek, lebar: "penuh" }]}
                              />
                            )}
                            {bolehKelola(ctx, "penawaran") && <Kelola jenis="penawaran" id={x.id as string} terkunci={x.status !== "draf" && x.status !== "menunggu_direktur"} />}
                          </span>
                        </Sel>
                      </tr>
                    );
                  })}
                </Tabel>
              </div>
            )}
          </Bagian>
          <Bagian id="penawaran-baru" judul="Penawaran baru" keterangan="Isi barang dan jasanya satu per satu; total, PPN 11%, dan margin dihitung otomatis. Biaya kita tidak tampil di dokumen klien. Margin di bawah 15% atau total di atas Rp1 miliar perlu persetujuan direktur.">
            <FormAksi
              key={dariProspek?.id as string | undefined}
              aksi="penawaran_buat"
              tombol="Simpan penawaran"
              berhasil="Penawaran tersimpan"
              bisaTutup={dariProspek ? undefined : "Buat penawaran"}
              tetap={dariProspek ? { prospectId: dariProspek.id } : {}}
              isian={[
                { nama: "klien", label: "Klien", wajib: true, saran: klien, bawaan: (dariProspek?.perusahaan as string) ?? (dariProspek?.nama as string) ?? "" },
                { nama: "judul", label: "Lingkup pekerjaan", wajib: true, bawaan: (dariProspek?.ringkasan as string) ?? "" },
                { nama: "rincian", label: "Barang dan jasa", tipe: "baris", wajib: true, kolom: KOLOM_PENAWARAN, ringkas: "penawaran", tambah: "Tambah barang atau jasa" },
              ]}
            />
          </Bagian>
        </div>
      )}
    </>
  );
}
