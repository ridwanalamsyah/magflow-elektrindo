import { nomorWa } from "@/lib/server/wa";
import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import Link from "next/link";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Angka, Bagian, Kepala, Kosong, Lencana, Saring, Sel, Sub, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import { konteksKantor, proyekSaya, punya, punyaGlobal } from "@/lib/server/kantor";
import { saranVendor } from "@/lib/server/klien-tersimpan";
import { AksiTagihan } from "./aksi-tagihan";
import { Arsip, DaftarKontrak, ProfilKop } from "./penagihan";
import { ArusKasHalaman, Jaminan } from "./lanjutan";
import { Pembukuan } from "./buku";
import { Pajak } from "./pajak";
import { akunSah, AKUN, OPSI_TAGIHAN_VENDOR } from "@/lib/akun";
import { TombolUnduh } from "@/components/kantor/unduh";

export const dynamic = "force-dynamic";

const INV = { draf: ["Draf", "netral"], terkirim: ["Terkirim", "aksen"], lunas: ["Lunas", "baik"], lewat_tempo: ["Lewat tempo", "bahaya"] } as const;
const VB = { terbuka: ["Belum dijadwalkan", "peringatan"], dijadwalkan: ["Dijadwalkan", "aksen"], lunas: ["Lunas", "baik"] } as const;
const PO = { menunggu: ["Menunggu finance", "peringatan"], menunggu_direktur: ["Menunggu direktur", "peringatan"], disetujui: ["Disetujui", "baik"], ditolak: ["Ditolak", "bahaya"] } as const;
const BANK = { cocok: ["Cocok", "baik"], perlu_cek: ["Perlu dicek", "peringatan"], manual: ["Dicek manual", "netral"] } as const;
type N = "netral" | "baik" | "peringatan" | "bahaya" | "aksen";
const lb = (m: Record<string, readonly [string, string]>, k: unknown) => (m[k as string] ?? [String(k), "netral"]) as readonly [string, N];

/** Pesan pengingat yang sudah terisi; staf membaca dan mengirimnya sendiri dari WhatsApp. */
function pesanPenagihan(t: { nomor: string; nominal: number; jatuhTempo: string; lewat: boolean; kontak: string | null; hp: string | null }) {
  const isi = [
    `Yth. ${t.kontak || "Bapak/Ibu"},`,
    `kami dari PT. Magflow Elektrindo Persada mengingatkan invoice ${t.nomor} sebesar ${formatRupiah(t.nominal)} yang ${t.lewat ? "sudah jatuh tempo pada" : "jatuh tempo"} ${formatTanggalPendek(t.jatuhTempo)}.`,
    "Bila sudah ditransfer, mohon kirim bukti transfernya agar segera kami cocokkan. Terima kasih.",
  ].join("\n\n");
  return `https://wa.me/${(nomorWa([t.hp])[0] ?? "").replace(/^0/, "62")}?text=${encodeURIComponent(isi)}`;
}

export default async function Keuangan({ searchParams }: { searchParams: Promise<{ tab?: string; jenis?: string; saring?: string; lihat?: string; bulan?: string; akun?: string; tahun?: string; saldo?: string }> }) {
  const ctx = await konteksKantor();
  if (!punya(ctx, ["finance", "direktur", "pm"])) return <TanpaAkses />;
  const fin = punyaGlobal(ctx, ["finance", "direktur"]);
  const { tab: t, jenis, saring, lihat, bulan, akun, tahun, saldo } = await searchParams;
  const tab = !fin ? "po" : t === "hutang" || t === "po" || t === "bank" || t === "kontrak" || t === "arsip" || t === "profil" || t === "arus" || t === "jaminan" || t === "buku" || t === "pajak" ? t : "tagihan";

  if (tab === "kontrak") return <DaftarKontrak ctx={ctx} />;
  if (tab === "arsip") return <Arsip ctx={ctx} jenis={jenis} />;
  if (tab === "profil") return <ProfilKop ctx={ctx} />;
  if (tab === "arus") return <ArusKasHalaman ctx={ctx} saldo={saldo} />;
  if (tab === "buku") return <Pembukuan ctx={ctx} lihat={lihat} bulan={bulan} akun={akun} />;
  if (tab === "pajak") return <Pajak ctx={ctx} lihat={lihat} bulan={bulan} tahun={tahun} />;
  if (tab === "jaminan") return <Jaminan ctx={ctx} />;
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

  if (tab === "tagihan") {
    const [{ data }, { data: bk }] = await Promise.all([
      ctx.sb.from("invoices").select("id, nomor, keterangan, nominal, jatuh_tempo, status, batal_at, batal_alasan, kontrak_id, projects(kode, klien), kontrak_klien(klien_nama, nomor_po, langsung, referensi, kontak_nama, kontak_hp)").order("jatuh_tempo", { ascending: false }),
      ctx.sb.from("arsip_dokumen").select("id, invoice_id").eq("jenis", "bukti_transfer").order("created_at", { ascending: true }),
    ]);
    const bukti = new Map((bk ?? []).map((b) => [b.invoice_id as string, b.id as string]));
    const rows = (data ?? []).map((i) => ({ ...i, lewat: (i.status === "terkirim" || i.status === "lewat_tempo") && (i.jatuh_tempo as string) < hariIni }));
    const kelompok = (r: (typeof rows)[number]) => (r.batal_at ? "batal" : r.status === "draf" ? "draf" : r.status === "lunas" ? "lunas" : "belum");
    const pilihan = ["belum", "draf", "lunas", "batal"].includes(saring ?? "") ? (saring as string) : "";
    const tampil = pilihan ? rows.filter((r) => kelompok(r) === pilihan) : rows;
    const jml = (k: string) => rows.filter((r) => kelompok(r) === k).length;
    const tempoDekat = new Date(Date.parse(`${hariIni}T00:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
    const piutang = rows.filter((r) => r.status === "terkirim" || r.status === "lewat_tempo");
    return (
      <>
        <Kepala
          judul="Tagihan"
          keterangan="Buat invoice langsung, dari PO klien, atau dari BAST yang sudah ditandatangani. Kirim, lalu tandai lunas saat dana masuk."
          aksi={
            <>
              <TombolUnduh href="/api/kantor/ekspor/tagihan" />
              <Link prefetch={false} href="/kantor/keuangan?tab=kontrak" className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                Dari PO klien
              </Link>
              <Link prefetch={false} href="/kantor/keuangan/invoice" className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
                Buat invoice
              </Link>
            </>
          }
        angka={
          <>
          <Angka label="Draf siap dikirim" nilai={jml("draf")} />
          <Angka label="Piutang berjalan" nilai={formatRupiahRingkas(piutang.reduce((n, r) => n + Number(r.nominal), 0))} ket={`${piutang.length} tagihan`} />
          <Angka label="Lewat jatuh tempo" nilai={formatRupiahRingkas(rows.filter((r) => r.lewat).reduce((n, r) => n + Number(r.nominal), 0))} nada={rows.some((r) => r.lewat) ? "bahaya" : undefined} ket={`${rows.filter((r) => r.lewat).length} tagihan`} />
          <Angka label="Sudah lunas" nilai={formatRupiahRingkas(rows.filter((r) => r.status === "lunas").reduce((n, r) => n + Number(r.nominal), 0))} />
          </>
        }
      />
        <Saring
          label="Saring tagihan"
          aktif={pilihan}
          item={[
            { id: "", label: "Semua", href: "/kantor/keuangan" },
            { id: "belum", label: `Belum dibayar (${jml("belum")})`, href: "/kantor/keuangan?saring=belum" },
            { id: "draf", label: `Draf (${jml("draf")})`, href: "/kantor/keuangan?saring=draf" },
            { id: "lunas", label: `Lunas (${jml("lunas")})`, href: "/kantor/keuangan?saring=lunas" },
            { id: "batal", label: `Dibatalkan (${jml("batal")})`, href: "/kantor/keuangan?saring=batal" },
          ]}
        />
        <Bagian rapat>
          {tampil.length === 0 ? (
            <div className="p-5">
              <Kosong>{rows.length ? "Tidak ada tagihan di kelompok ini." : "Belum ada tagihan."}</Kosong>
            </div>
          ) : (
            <div className="px-5">
              <Tabel kepala={["Tagihan", "Proyek", "Nominal", "Jatuh tempo", "Status", ""]} kanan={[2]} ringkas={2}>
                {tampil.map((r) => {
                  const [l, n] = r.batal_at ? (["Dibatalkan", "netral"] as const) : r.lewat ? (["Lewat tempo", "bahaya"] as const) : lb(INV, r.status);
                  const p = r.projects as unknown as { kode: string; klien: string } | null;
                  const k = r.kontrak_klien as unknown as { klien_nama: string; nomor_po: string; langsung: boolean; referensi: string | null; kontak_nama: string | null; kontak_hp: string | null } | null;
                  const terbuka = r.status === "terkirim" || r.status === "lewat_tempo";
                  return (
                    <tr key={r.id as string}>
                      <Sel>
                        {k ? (
                          <Link prefetch={false} href={`/kantor/keuangan/kontrak/${r.kontrak_id}`} className="font-medium text-teks hover:text-aksen">
                            {r.nomor as string}
                          </Link>
                        ) : (
                          (r.nomor as string)
                        )}
                        <Sub>{r.keterangan as string}</Sub>
                      </Sel>
                      <Sel lebar="xl:min-w-[112px]">
                        {k?.klien_nama ?? p?.klien ?? "–"}
                        <Sub>{k ? (k.langsung ? (k.referensi ?? "Tanpa PO") : `PO ${k.nomor_po}`) : (p?.kode ?? "")}</Sub>
                      </Sel>
                      <Sel kanan>{formatRupiah(Number(r.nominal))}</Sel>
                      <Sel>{formatTanggalPendek(r.jatuh_tempo as string)}</Sel>
                      <Sel>
                        <Lencana nada={n}>{l}</Lencana>
                        {r.batal_alasan ? <Sub>{r.batal_alasan as string}</Sub> : null}
                        {bukti.has(r.id as string) && (
                          <a href={`/api/kantor/arsip?id=${bukti.get(r.id as string)}`} target="_blank" rel="noreferrer" className="mt-1 block text-[12px] font-medium text-aksen hover:underline">
                            Lihat bukti transfer
                          </a>
                        )}
                      </Sel>
                      <Sel kanan>
                        <span className="inline-flex flex-wrap items-center justify-end gap-2">
                        {k && !r.batal_at && <TombolUnduh href={`/api/kantor/tagihan/${r.id}/pdf?dok=paket&unduh=1`} jenis="pdf" label="PDF" />}
                        {terbuka && (r.jatuh_tempo as string) <= tempoDekat && (
                          <a href={pesanPenagihan({ nomor: r.nomor as string, nominal: Number(r.nominal), jatuhTempo: r.jatuh_tempo as string, lewat: r.lewat, kontak: k?.kontak_nama ?? null, hp: k?.kontak_hp ?? null })} target="_blank" rel="noreferrer" className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                            Ingatkan klien
                          </a>
                        )}
                        <AksiTagihan t={{ id: r.id as string, status: r.status as string, batal: Boolean(r.batal_at), kontrakId: r.kontrak_id as string | null, langsung: Boolean(k?.langsung) }} />
                        </span>
                      </Sel>
                    </tr>
                  );
                })}
              </Tabel>
            </div>
          )}
        </Bagian>
      </>
    );
  }

  if (tab === "hutang") {
    const [{ data }, { data: proyekHutang }] = await Promise.all([
      ctx.sb.from("vendor_bills").select("id, nomor, vendor, proyek_nama, nominal, jatuh_tempo, status").order("jatuh_tempo"),
      ctx.sb.from("projects").select("id, kode, nama").order("kode"),
    ]);
    const rows = data ?? [];
    const bolehCatat = punya(ctx, ["finance", "direktur"]);
    return (
      <>
        <Kepala judul="Hutang vendor" keterangan="Tagihan vendor dan subkon. Opname subkon yang disetujui otomatis masuk ke sini." aksi={<TombolUnduh href="/api/kantor/ekspor/hutang" />} />
        <Bagian rapat>
          {rows.length === 0 ? (
            <div className="p-5">
              <Kosong>Tidak ada hutang vendor.</Kosong>
            </div>
          ) : (
            <div className="px-5">
              <Tabel kepala={["Tagihan vendor", "Proyek", "Nominal", "Jatuh tempo", "Status", ""]} kanan={[2]} ringkas={2}>
                {rows.map((r) => {
                  const lewat = r.status !== "lunas" && (r.jatuh_tempo as string) < hariIni;
                  const [l, n] = lewat ? (["Lewat tempo", "bahaya"] as const) : lb(VB, r.status);
                  return (
                    <tr key={r.id as string}>
                      <Sel>
                        {r.vendor as string}
                        <Sub>{r.nomor as string}</Sub>
                      </Sel>
                      <Sel>{r.proyek_nama as string}</Sel>
                      <Sel kanan>{formatRupiah(Number(r.nominal))}</Sel>
                      <Sel>{formatTanggalPendek(r.jatuh_tempo as string)}</Sel>
                      <Sel>
                        <Lencana nada={n}>{l}</Lencana>
                      </Sel>
                      <Sel kanan>
                        <span className="inline-flex flex-wrap justify-end gap-2">
                          {r.status === "terbuka" && <TombolAksi aksi="hutang_status" payload={{ id: r.id, status: "dijadwalkan" }} label="Jadwalkan bayar" />}
                          {r.status !== "lunas" && <TombolAksi aksi="hutang_status" payload={{ id: r.id, status: "lunas" }} label="Tandai lunas" tahan />}
                          {bolehCatat && <Kelola jenis="hutang" id={r.id as string} terkunci={r.status === "lunas"} />}
                        </span>
                      </Sel>
                    </tr>
                  );
                })}
              </Tabel>
            </div>
          )}
        </Bagian>
        <Opname ctx={ctx} />
        {bolehCatat && (
          <div className="mt-5">
            <Bagian judul="Catat tagihan vendor" keterangan="Untuk invoice supplier atau jasa yang bukan opname subkon.">
              <FormAksi
                aksi="hutang_buat"
                bisaTutup="Catat tagihan vendor"
                tombol="Simpan tagihan"
                berhasil="Tagihan vendor tercatat"
                isian={[
                  { nama: "vendor", label: "Vendor", wajib: true, saran: await saranVendor(ctx) },
                  { nama: "nomor", label: "Nomor invoice vendor", wajib: true },
                  {
                    nama: "projectId",
                    label: "Proyek",
                    tipe: "pilih",
                    kosongNull: true,
                    opsi: (proyekHutang ?? []).map((p) => ({ nilai: p.id as string, label: `${p.kode} · ${p.nama}` })),
                    petunjuk: "Kosongkan untuk biaya umum kantor",
                  },
                  { nama: "akun", label: "Jenis biaya", tipe: "pilih", opsi: OPSI_TAGIHAN_VENDOR, petunjuk: "Kosongkan untuk biaya proyek atau operasional kantor" },
                  { nama: "nominal", label: "Total tagihan termasuk PPN (Rp)", tipe: "rupiah", wajib: true },
                  { nama: "ppn", label: "PPN di dalamnya (Rp)", tipe: "rupiah" },
                  { nama: "tanggal", label: "Tanggal tagihan", tipe: "tanggal", bawaan: hariIni },
                  { nama: "jatuhTempo", label: "Jatuh tempo", tipe: "tanggal", wajib: true },
                  { nama: "nomorFaktur", label: "Nomor faktur pajak" },
                  { nama: "tanggalFaktur", label: "Tanggal faktur pajak", tipe: "tanggal" },
                  { nama: "npwp", label: "NPWP atau NIK vendor", petunjuk: "16 angka, dipakai untuk bukti potong" },
                ]}
              />
            </Bagian>
          </div>
        )}
      </>
    );
  }

  if (tab === "po") {
    const ids = proyekSaya(ctx);
    const buatQ = () => {
      const q = ctx.sb.from("purchase_orders").select("id, nomor, vendor, uraian, nominal, status, created_at, project_id, projects(kode, nama)").order("created_at", { ascending: false });
      return ids ? q.in("project_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]) : q;
    };
    let qp = ctx.sb.from("projects").select("id, kode, nama").neq("status", "selesai").order("kode");
    if (ids) qp = qp.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
    const [{ data }, { data: proyek }] = await Promise.all([terbukaDanTerbaru(buatQ, (q) => q.in("status", ["menunggu", "menunggu_direktur"]), 100), qp]);
    const dir = punyaGlobal(ctx, ["direktur"]);
    return (
      <>
        <Kepala judul="Purchase order" keterangan="Disetujui finance. Di atas Rp200 juta perlu persetujuan direktur." aksi={<TombolUnduh href="/api/kantor/ekspor/po" />} />
        <div className="space-y-5">
          <Bagian rapat>
            {(data ?? []).length === 0 ? (
              <div className="p-5">
                <Kosong>Belum ada purchase order.</Kosong>
              </div>
            ) : (
              <div className="px-5">
                <Tabel kepala={["PO", "Proyek", "Nominal", "Status", ""]} kanan={[2]} ringkas={2}>
                  {(data ?? []).map((r) => {
                    const [l, n] = lb(PO, r.status);
                    const p = r.projects as unknown as { kode: string; nama: string } | null;
                    const bisa = (r.status === "menunggu" && fin) || (r.status === "menunggu_direktur" && dir);
                    return (
                      <tr key={r.id as string}>
                        <Sel>
                          {r.vendor as string}
                          <Sub>
                            {r.nomor as string}
                            {r.uraian ? ` · ${r.uraian}` : ""}
                          </Sub>
                        </Sel>
                        <Sel>{p ? <Link prefetch={false} href={`/kantor/proyek/${r.project_id}?tab=keuangan`} className="text-aksen hover:underline">{p.kode}</Link> : "–"}</Sel>
                        <Sel kanan>{formatRupiah(Number(r.nominal))}</Sel>
                        <Sel>
                          <Lencana nada={n}>{l}</Lencana>
                        </Sel>
                        <Sel kanan>
                          <span className="inline-flex flex-wrap justify-end gap-2">
                            <TombolUnduh href={`/api/dokumen/po/${r.id}`} jenis="pdf" label="PDF" />
                          {bisa && (
                            <span className="inline-flex gap-2">
                              <TombolAksi aksi="po_putuskan" payload={{ id: r.id, keputusan: "disetujui" }} label="Setujui" tahan />
                              <TombolAksi aksi="po_putuskan" payload={{ id: r.id, keputusan: "ditolak" }} label="Tolak" varian="bahaya" />
                            </span>
                          )}
                          {bolehKelola(ctx, "po", r.project_id as string | null) && <Kelola jenis="po" id={r.id as string} terkunci={r.status !== "menunggu" && r.status !== "menunggu_direktur"} />}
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
            <Bagian judul="Purchase order baru">
              <FormAksi
                aksi="po_buat"
                tombol="Kirim untuk persetujuan"
                berhasil="PO dibuat"
                isian={[
                  { nama: "projectId", label: "Proyek", tipe: "pilih", wajib: true, opsi: (proyek ?? []).map((p) => ({ nilai: p.id as string, label: `${p.kode} · ${p.nama}` })) },
                  { nama: "vendor", label: "Vendor", wajib: true, saran: await saranVendor(ctx) },
                  { nama: "nominal", label: "Nominal (Rp)", tipe: "rupiah", wajib: true },
                  { nama: "uraian", label: "Uraian", tipe: "panjang", wajib: true },
                ]}
              />
            </Bagian>
          )}
        </div>
      </>
    );
  }

  const { data } = await terbukaDanTerbaru(() => ctx.sb.from("bank_transactions").select("id, tanggal, keterangan, arah, nominal, referensi_tipe, referensi_no, akun, status").order("tanggal", { ascending: false }), (q) => q.eq("status", "perlu_cek"), 200);
  const rows = data ?? [];
  return (
    <>
      <Kepala judul="Mutasi bank" keterangan="Impor mutasi rekening, lalu sistem mencocokkan dengan tagihan dan hutang vendor yang masih terbuka." aksi={
          <>
            <TombolUnduh href="/api/kantor/ekspor/mutasi_bank" />
            <Kelola jenis="mutasi_bank" label="Catat mutasi" utama />
          </>
        } />
      <div className="space-y-5">
        <Bagian judul="Impor mutasi">
          <FormAksi
            aksi="bank_impor"
            tombol="Impor dan cocokkan"
            berhasil="Impor selesai"
            isian={[
              {
                nama: "csv",
                label: "Berkas CSV",
                tipe: "berkas",
                wajib: true,
                lebar: "penuh",
                petunjuk: "Satu baris per transaksi: tanggal,keterangan,masuk atau keluar,nominal. Contoh: 2026-12-01,Transfer PLN termin 2,masuk,1212500000",
              },
            ]}
          />
        </Bagian>
        <Bagian rapat>
          {rows.length === 0 ? (
            <div className="p-5">
              <Kosong>Belum ada mutasi yang diimpor.</Kosong>
            </div>
          ) : (
            <div className="px-5">
              <Tabel kepala={["Tanggal", "Keterangan", "Nominal", "Untuk", "Status", ""]} kanan={[2]} ringkas={2}>
                {rows.map((r) => {
                  const [l, n] = lb(BANK, r.status);
                  return (
                    <tr key={r.id as string}>
                      <Sel>{formatTanggalPendek(r.tanggal as string)}</Sel>
                      <Sel>{r.keterangan as string}</Sel>
                      <Sel kanan>
                        <span className={r.arah === "masuk" ? "text-baik" : ""}>
                          {r.arah === "masuk" ? "+" : "−"}
                          {formatRupiah(Number(r.nominal))}
                        </span>
                      </Sel>
                      <Sel>{r.referensi_no ? `${r.referensi_tipe === "biaya_bank" ? "Biaya bank" : r.referensi_no}` : akunSah(r.akun) ? AKUN[r.akun][1] : <span className="text-samar">–</span>}</Sel>
                      <Sel>
                        <Lencana nada={n}>{l}</Lencana>
                      </Sel>
                      <Sel kanan>
                        <span className="inline-flex flex-wrap justify-end gap-2">
                          {r.status === "perlu_cek" && <TombolAksi aksi="bank_tandai" payload={{ id: r.id }} label="Sudah dicek" />}
                          <Kelola jenis="mutasi_bank" id={r.id as string} terkunci={r.status === "cocok"} />
                        </span>
                      </Sel>
                    </tr>
                  );
                })}
              </Tabel>
            </div>
          )}
        </Bagian>
      </div>
    </>
  );
}

/** Opname subkon: dicatat PM, disetujui PM/direktur, lalu otomatis menjadi hutang vendor. */
async function Opname({ ctx }: { ctx: Awaited<ReturnType<typeof konteksKantor>> }) {
  const { data } = await terbukaDanTerbaru(() => ctx.sb.from("subcon_opnames").select("id, subkon, pekerjaan, proyek_nama, persen_opname, nominal_termin, status").order("created_at", { ascending: false }), (q) => q.eq("status", "menunggu"), 60);
  const boleh = bolehKelola(ctx, "opname");
  if (!boleh && !(data ?? []).length) return null;
  return (
    <div className="mt-5">
      <Bagian judul="Opname subkon" keterangan="Hasil pekerjaan subkon yang ditagihkan. Setelah disetujui, tagihannya otomatis masuk ke daftar hutang." aksi={boleh ? <Kelola jenis="opname" label="Catat opname" utama /> : undefined}>
        {(data ?? []).length === 0 ? (
          <Kosong>Belum ada opname subkon.</Kosong>
        ) : (
          <Tabel kepala={["Subkon", "Proyek", "Progres", "Nilai", "Status", ""]} kanan={[2, 3]}>
            {(data ?? []).map((o) => (
              <tr key={o.id as string}>
                <Sel>
                  {o.subkon as string}
                  <Sub>{o.pekerjaan as string}</Sub>
                </Sel>
                <Sel>{o.proyek_nama as string}</Sel>
                <Sel kanan>{o.persen_opname as number}%</Sel>
                <Sel kanan>{formatRupiah(Number(o.nominal_termin))}</Sel>
                <Sel>
                  <Lencana nada={o.status === "menunggu" ? "peringatan" : "baik"}>{o.status === "menunggu" ? "Menunggu persetujuan" : o.status === "lunas" ? "Lunas" : "Disetujui"}</Lencana>
                </Sel>
                <Sel kanan>
                  {(o.status === "menunggu" || boleh) && (
                    <span className="inline-flex flex-wrap justify-end gap-2">
                      {o.status === "menunggu" && punyaGlobal(ctx, ["pm", "direktur"]) && <TombolAksi aksi="subkon_setujui" payload={{ id: o.id }} label="Setujui opname" tahan />}
                      {boleh && <Kelola jenis="opname" id={o.id as string} terkunci={o.status !== "menunggu"} />}
                    </span>
                  )}
                </Sel>
              </tr>
            ))}
          </Tabel>
        )}
      </Bagian>
    </div>
  );
}
