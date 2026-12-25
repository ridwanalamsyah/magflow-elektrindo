import type { KlienCloudflare } from "@/lib/cloudflare/client";
import { GalatApi } from "@/lib/server/konteks";
import type { DataTagihan, Item, Kontrak, Lampiran, Profil } from "@/lib/server/pdf-tagihan";

const BUCKET = "fieldops-media";

export async function unduhBerkas(admin: KlienCloudflare, path: string): Promise<Uint8Array | null> {
  const { data } = await admin.storage.from(BUCKET).download(path);
  return data ? new Uint8Array(await data.arrayBuffer()) : null;
}

/** Semua data satu termin untuk dibuat dokumennya. */
export async function muatTagihan(admin: KlienCloudflare, invoiceId: string): Promise<{ data: DataTagihan; kontrakId: string }> {
  const { data: inv } = await admin
    .from("invoices")
    .select("id, nomor, tanggal, progres_ke, persen, nilai_progres, dpp, ppn, nominal, kontrak_id, batal_at, retensi, created_at")
    .eq("id", invoiceId)
    .maybeSingle();
  if (!inv || !inv.kontrak_id) throw new GalatApi(404, "Tagihan tidak ditemukan atau bukan tagihan kontrak.", "tidak_ada");
  if (inv.batal_at) throw new GalatApi(409, "Tagihan ini sudah dibatalkan. Aktifkan lagi untuk membuat dokumennya.", "terkunci");
  const kontrakId = inv.kontrak_id as string;
  const [{ data: profil }, { data: kontrak }, { data: item }, { data: ubah }] = await Promise.all([
    admin.from("profil_perusahaan").select("*").maybeSingle(),
    admin.from("kontrak_klien").select("*").eq("id", kontrakId).single(),
    admin.from("kontrak_item").select("judul, uraian, qty, satuan, harga_satuan").eq("kontrak_id", kontrakId).order("urut"),
    // Tambah kurang yang sudah disetujui saat tagihan ini dibuat ikut dicetak; yang sesudahnya tidak mengubah tagihan lama.
    admin.from("kontrak_ubah").select("nomor, judul, nilai").eq("kontrak_id", kontrakId).eq("status", "disetujui").neq("nilai", 0).lte("ditandatangani_at", inv.created_at as string).order("ditandatangani_at"),
  ]);
  if (!profil || !kontrak) throw new GalatApi(500, "Profil perusahaan atau kontrak belum lengkap.", "data_tidak_lengkap");

  const ttd = profil.ttd_url ? await unduhBerkas(admin, profil.ttd_url as string) : null;
  const angka = <T extends Record<string, unknown>>(r: T, k: (keyof T)[]) => ({ ...r, ...Object.fromEntries(k.map((x) => [x, Number(r[x])])) });

  return {
    kontrakId,
    data: {
      profil: profil as unknown as Profil,
      ttd,
      kontrak: angka(kontrak, ["ppn_persen", "dpp_pembilang", "dpp_penyebut"]) as unknown as Kontrak,
      item: [
        ...((item ?? []).map((i) => angka(i, ["qty", "harga_satuan"])) as unknown as Item[]),
        ...(ubah ?? []).map((u): Item => ({ judul: Number(u.nilai) < 0 ? "Pekerjaan kurang" : "Pekerjaan tambah", uraian: `${u.judul}\n${u.nomor}`, qty: 1, satuan: "Lot", harga_satuan: Number(u.nilai) })),
      ],
      termin: {
        nomor: inv.nomor as string,
        tanggal: (inv.tanggal as string) ?? new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10),
        progres_ke: Number(inv.progres_ke),
        persen: Number(inv.persen),
        nilai_progres: Number(inv.nilai_progres),
        dpp: Number(inv.dpp),
        ppn: Number(inv.ppn),
        nominal: Number(inv.nominal),
        retensi: Boolean(Number(inv.retensi)),
      },
    },
  };
}

/** Berkas arsip untuk paket: faktur, BAPP, dan progres milik termin ini; PO milik kontrak. */
export async function muatLampiran(admin: KlienCloudflare, kontrakId: string, invoiceId: string) {
  const { data } = await admin
    .from("arsip_dokumen")
    .select("jenis, judul, mime, file_url, invoice_id, created_at")
    .or(`invoice_id.eq.${invoiceId},and(kontrak_id.eq.${kontrakId},invoice_id.is.null)`)
    .order("created_at");
  const hasil = { faktur: [] as Lampiran[], po: [] as Lampiran[], bapp: [] as Lampiran[], lain: [] as Lampiran[] };
  for (const a of data ?? []) {
    const ke =
      a.jenis === "faktur_pajak" && a.invoice_id
        ? hasil.faktur
        : a.jenis === "po_klien" || a.jenis === "kontrak"
          ? hasil.po
          : (a.jenis === "bapp" || a.jenis === "progres") && a.invoice_id
            ? hasil.bapp
            : null;
    if (!ke) continue;
    const isi = await unduhBerkas(admin, a.file_url as string);
    if (isi) ke.push({ judul: a.judul as string, mime: a.mime as string, isi });
  }
  return hasil;
}
