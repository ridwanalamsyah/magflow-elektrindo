import Link from "next/link";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { FormKontrak, UnggahArsip, UnggahTtd, type AwalKontrak } from "@/components/kantor/penagihan";
import { Angka, Bagian, Kepala, Kosong, Lencana, Saring, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { proyekSaya, type konteksKantor } from "@/lib/server/kantor";
import { muatKlienTersimpan } from "@/lib/server/klien-tersimpan";
import { tulisQty, type BarisPenawaran } from "@/lib/barang";
import { nilaiKontrakKini } from "@/lib/server/kontrak-nilai";
import { JENIS_ARSIP } from "@/lib/tagihan";

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;

export async function DaftarKontrak({ ctx, dari }: { ctx: Ctx; dari?: string }) {
  const ids = proyekSaya(ctx);
  let qp = ctx.sb.from("projects").select("id, kode, nama").order("kode");
  if (ids) qp = qp.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const [{ data: kontrak }, { data: proyek }, klien, { data: qt }] = await Promise.all([
    ctx.sb
      .from("kontrak_klien")
      .select("id, klien_nama, klien_kode, nomor_po, tanggal_po, judul, status, nilai_ubah, kontrak_item(qty, harga_satuan), invoices(nilai_progres, nominal, status, progres_ke, batal_at)")
      .eq("langsung", false)
      .order("tanggal_po", { ascending: false }),
    qp,
    muatKlienTersimpan(ctx),
    dari ? ctx.sb.from("quotations").select("nomor, klien, judul, subtotal, rincian, project_id").eq("id", dari).eq("status", "menang").maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const barang = (qt?.rincian ?? []) as BarisPenawaran[];
  const awal: AwalKontrak | undefined = qt
    ? {
        nomor: qt.nomor as string, klien: qt.klien as string, judul: qt.judul as string, proyek: (qt.project_id as string | null) ?? "",
        item: barang.length ? barang.map((b) => ({ judul: b.nama, uraian: b.uraian ?? "", qty: tulisQty(b.qty), satuan: b.satuan, harga: String(b.harga) })) : [{ judul: qt.judul as string, uraian: "", qty: "1", satuan: "Lot", harga: String(qt.subtotal) }],
      }
    : undefined;
  const rows = (kontrak ?? []).map((k) => {
    const total = nilaiKontrakKini(k.kontrak_item as { qty: number; harga_satuan: number }[], k.nilai_ubah);
    const inv = ((k.invoices as { nilai_progres: number; nominal: number; status: string; batal_at: string | null }[]) ?? []).filter((i) => !i.batal_at);
    const ditagih = inv.reduce((n, i) => n + Number(i.nilai_progres ?? 0), 0);
    const lunas = inv.filter((i) => i.status === "lunas").reduce((n, i) => n + Number(i.nominal), 0);
    const piutang = inv.filter((i) => i.status === "terkirim" || i.status === "lewat_tempo").reduce((n, i) => n + Number(i.nominal), 0);
    return { ...k, total, ditagih, lunas, piutang, termin: inv.length };
  });
  const berjalan = rows.filter((r) => r.status === "berjalan");
  return (
    <>
      <Kepala
        judul="Kontrak klien"
        keterangan="Catat PO, SPK, atau WO dari klien. Tiap tagihan progres menerbitkan Invoice, Surat Permohonan Pembayaran, dan Payment Receipt, lalu digabung dengan PO, faktur pajak, dan BAPP yang diunggah menjadi satu paket PDF."
        angka={
          <>
        <Angka label="Kontrak berjalan" nilai={berjalan.length} />
        <Angka label="Nilai kontrak berjalan" nilai={formatRupiahRingkas(berjalan.reduce((n, r) => n + r.total, 0))} ket="sebelum pajak" />
        <Angka label="Sisa belum ditagih" nilai={formatRupiahRingkas(berjalan.reduce((n, r) => n + r.total - r.ditagih, 0))} />
        <Angka label="Piutang berjalan" nilai={formatRupiahRingkas(rows.reduce((n, r) => n + r.piutang, 0))} />
          </>
        }
      />
      <div className="space-y-5">
        <Bagian rapat>
          {rows.length === 0 ? (
            <div className="p-5">
              <Kosong>Belum ada kontrak klien. Mulai dengan mencatat PO yang sudah diterima.</Kosong>
            </div>
          ) : (
            <div className="px-5">
              <Tabel kepala={["Kontrak", "PO", "Nilai kontrak", "Ditagih", "Status", ""]} kanan={[2]} ringkas={2}>
                {rows.map((r) => {
                  const persen = r.total ? Math.round((r.ditagih / r.total) * 1000) / 10 : 0;
                  return (
                    <tr key={r.id as string}>
                      <Sel>
                        <Link prefetch={false} href={`/kantor/keuangan/kontrak/${r.id}`} className="font-medium text-teks hover:text-aksen">
                          {r.klien_nama as string}
                        </Link>
                        <Sub>{r.judul as string}</Sub>
                      </Sel>
                      <Sel>
                        {r.nomor_po as string}
                        <Sub>{formatTanggalPendek(r.tanggal_po as string)}</Sub>
                      </Sel>
                      <Sel kanan>{formatRupiah(r.total)}</Sel>
                      <Sel>
                        {persen.toLocaleString("id-ID")}%
                        <Sub>{r.termin} tagihan</Sub>
                      </Sel>
                      <Sel>
                        <Lencana nada={r.status === "berjalan" ? "aksen" : "baik"}>{r.status === "berjalan" ? "Berjalan" : "Selesai"}</Lencana>
                      </Sel>
                      <Sel kanan>
                        <Link prefetch={false} href={`/kantor/keuangan/kontrak/${r.id}`} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label whitespace-nowrap">
                          Buka
                        </Link>
                      </Sel>
                    </tr>
                  );
                })}
              </Tabel>
            </div>
          )}
        </Bagian>
        <Bagian id="kontrak-baru" judul="PO / kontrak baru" keterangan={awal ? `Terisi dari penawaran ${awal.nomor}. Lengkapi nomor dan tanggal PO dari klien.` : undefined}>
          <FormKontrak key={awal?.nomor} awal={awal} klien={klien} proyek={(proyek ?? []).map((p) => ({ id: p.id as string, label: `${p.kode} · ${p.nama}` }))} />
        </Bagian>
      </div>
    </>
  );
}

export async function Arsip({ ctx, jenis }: { ctx: Ctx; jenis?: string }) {
  let q = ctx.sb
    .from("arsip_dokumen")
    .select("id, jenis, judul, nomor, tanggal, ukuran, created_at, kontrak_id, kontrak_klien(klien_nama, nomor_po, langsung), invoices(nomor)")
    .order("created_at", { ascending: false })
    // batas-ok: arsip terbaru, saring per jenis untuk yang lama
    .limit(300);
  if (jenis && jenis in JENIS_ARSIP) q = q.eq("jenis", jenis);
  const { data } = await q;
  const filter = [["", "Semua"], ...Object.entries(JENIS_ARSIP)];
  return (
    <>
      <Kepala
        judul="Arsip dokumen"
        keterangan="PO klien, faktur pajak, BAPP bertanda tangan, bukti transfer, dan dokumen penagihan lain. Unggah dari halaman kontrak agar terhubung ke tagihan dan ikut ke paket PDF."
        aksi={<UnggahArsip jenis={["lainnya", "surat", "kontrak", "bukti_transfer", "faktur_pajak"]} label="Unggah dokumen lepas" />}
      />
      <Saring
        label="Saring jenis"
        aktif={jenis ?? ""}
        item={filter.map(([k, l]) => ({ id: k, label: l, href: k ? `/kantor/keuangan?tab=arsip&jenis=${k}` : "/kantor/keuangan?tab=arsip" }))}
      />
      <Bagian rapat>
        {(data ?? []).length === 0 ? (
          <div className="p-5">
            <Kosong>Belum ada dokumen di arsip.</Kosong>
          </div>
        ) : (
          <div className="px-5">
            <Tabel kepala={["Dokumen", "Jenis", "Kontrak", "Tanggal", ""]}>
              {(data ?? []).map((a) => {
                const k = a.kontrak_klien as unknown as { klien_nama: string; nomor_po: string } | null;
                const inv = a.invoices as unknown as { nomor: string } | null;
                return (
                  <tr key={a.id as string}>
                    <Sel>
                      {a.judul as string}
                      <Sub>{[a.nomor, `${Math.max(1, Math.round(Number(a.ukuran) / 1024)).toLocaleString("id-ID")} KB`].filter(Boolean).join(" · ")}</Sub>
                    </Sel>
                    <Sel>{JENIS_ARSIP[a.jenis as string] ?? (a.jenis as string)}</Sel>
                    <Sel>
                      {k ? (
                        <Link prefetch={false} href={`/kantor/keuangan/kontrak/${a.kontrak_id}`} className="text-aksen hover:underline">
                          {k.klien_nama}
                        </Link>
                      ) : (
                        "–"
                      )}
                      <Sub>{inv?.nomor ?? (k ? `PO ${k.nomor_po}` : "")}</Sub>
                    </Sel>
                    <Sel>{formatTanggalPendek(((a.tanggal as string) ?? (a.created_at as string)).slice(0, 10))}</Sel>
                    <Sel kanan>
                      <a href={`/api/kantor/arsip?id=${a.id}`} target="_blank" rel="noreferrer" className="text-label font-medium text-aksen hover:underline">
                        Buka
                      </a>{" "}
                      <TombolAksi aksi="arsip_hapus" payload={{ id: a.id }} label="Hapus" varian="bahaya" tahan />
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

export async function ProfilKop({ ctx }: { ctx: Ctx }) {
  const { data: p } = await ctx.sb.from("profil_perusahaan").select("*").maybeSingle();
  const v = (k: string) => ((p?.[k] as string | null) ?? "") || undefined;
  let ttdUrl: string | null = null;
  if (p?.ttd_url) {
    const { data } = await ctx.admin.storage.from("fieldops-media").createSignedUrl(p.ttd_url as string, 300);
    ttdUrl = data?.signedUrl ?? null;
  }
  return (
    <>
      <Kepala judul="Kop dan tanda tangan" keterangan="Data ini dicetak di invoice, surat permohonan pembayaran, kwitansi, dan BAPP." />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Bagian judul="Data perusahaan">
          <FormAksi
            aksi="profil_simpan"
            tombol="Simpan"
            berhasil="Tersimpan"
            isian={[
              { nama: "nama", label: "Nama perusahaan", wajib: true, bawaan: v("nama") ?? "PT. MAGFLOW ELEKTRINDO PERSADA" },
              { nama: "tagline", label: "Bidang usaha di kop", bawaan: v("tagline") },
              { nama: "alamat", label: "Alamat kantor", lebar: "penuh", bawaan: v("alamat") },
              { nama: "email", label: "Email", bawaan: v("email") },
              { nama: "telepon", label: "Telepon", bawaan: v("telepon") },
              { nama: "npwp", label: "NPWP", bawaan: v("npwp") },
              { nama: "kotaSurat", label: "Kota di tanggal surat", wajib: true, bawaan: v("kota_surat") ?? "Bandung" },
              { nama: "workshop", label: "Alamat workshop (kaki surat)", lebar: "penuh", bawaan: v("workshop") },
              { nama: "bankNama", label: "Bank", bawaan: v("bank_nama") },
              { nama: "bankRekening", label: "Nomor rekening", bawaan: v("bank_rekening") },
              { nama: "bankAtasNama", label: "Atas nama rekening", bawaan: v("bank_atas_nama") },
              { nama: "bankCabang", label: "Cabang", bawaan: v("bank_cabang") },
              { nama: "penandatanganNama", label: "Penanda tangan", bawaan: v("penandatangan_nama") },
              { nama: "penandatanganJabatan", label: "Jabatan penanda tangan", bawaan: v("penandatangan_jabatan") },
            ]}
          />
        </Bagian>
        <Bagian judul="Cap dan tanda tangan">
          <div className="space-y-4">
            <div className="flex h-40 items-center justify-center rounded-daftar border border-dashed border-garis bg-latar">
              {ttdUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ttdUrl} alt="Cap dan tanda tangan" className="max-h-36 max-w-full object-contain" />
              ) : (
                <span className="text-label text-samar">Belum ada gambar</span>
              )}
            </div>
            <UnggahTtd ada={Boolean(ttdUrl)} />
          </div>
        </Bagian>
      </div>
    </>
  );
}

