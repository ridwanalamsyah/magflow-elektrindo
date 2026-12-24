import { z } from "zod";
import { formatRupiah } from "@/lib/format";
import { hitungTermin, nomorInvoice, totalKontrak, urutDariNomor } from "@/lib/tagihan";
import { kabari, penerimaProyek } from "@/lib/server/aksi-hp";
import { galatDb, GalatApi, wajibInternal, wajibPeran, type Konteks } from "@/lib/server/konteks";

/** Invoice tanpa PO, pembatalan, dan pengembalian status tagihan. Semua hanya untuk finance dan direktur. */

const uuid = z.guid();
const teks = (maks: number) => z.string().trim().min(2).max(maks);
const opsi = (maks: number) => z.string().trim().max(maks).optional();
const tanggal = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid").refine((v) => new Date(`${v}T00:00:00Z`).toISOString().startsWith(v), "Tanggal tidak valid");

export const SKEMA_TAGIHAN = {
  tagihan_langsung: z.object({
    /** Diisi saat mengubah draf invoice langsung, atau melengkapi draf dari BAST. */
    id: uuid.optional(),
    projectId: uuid.nullable().optional(),
    klienNama: teks(160),
    klienKode: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,10}$/, "Kode klien 2-10 huruf/angka"),
    klienAlamat: teks(500),
    klienNpwp: opsi(30),
    kontakNama: opsi(120),
    kontakHp: opsi(40),
    urut: z.number().int().min(1).max(999999),
    tanggal,
    terminHari: z.number().int().min(0).max(365),
    judul: teks(200),
    pekerjaan: opsi(400),
    lokasi: opsi(200),
    referensi: opsi(80),
    ppnPersen: z.number().min(0).max(100),
    dppPembilang: z.number().int().min(1).max(100),
    dppPenyebut: z.number().int().min(1).max(100),
    item: z
      .array(z.object({ judul: teks(200), uraian: opsi(500), qty: z.number().positive().max(1e9), satuan: z.string().trim().min(1).max(20), hargaSatuan: z.number().int().min(0).max(1e13) }))
      .min(1, "Isi minimal satu barang atau jasa.")
      .max(100),
  }),
  tagihan_batal: z.object({ id: uuid, alasan: z.string().trim().min(3, "Tulis alasan pembatalannya.").max(300) }),
  tagihan_aktifkan: z.object({ id: uuid }),
  tagihan_mundur: z.object({ id: uuid }),
  termin_hapus: z.object({ id: uuid }),
} as const;

export type AksiTagihan = keyof typeof SKEMA_TAGIHAN;
type D<A extends AksiTagihan> = z.output<(typeof SKEMA_TAGIHAN)[A]>;
type Baris = Record<string, unknown>;

async function ambilInvoice(ctx: Konteks, id: string) {
  const { data } = await ctx.admin.from("invoices").select("*, kontrak_klien(langsung)").eq("id", id).maybeSingle();
  if (!data) throw new GalatApi(404, "Tagihan tidak ditemukan. Mungkin sudah dihapus.", "tidak_ada");
  return { ...(data as Baris), langsung: Boolean((data.kontrak_klien as unknown as { langsung?: boolean } | null)?.langsung) } as Baris & { langsung: boolean };
}

async function audit(ctx: Konteks, aksi: string, data: unknown) {
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi, tabel: "invoices", data_baru: data });
}

/** Ubah hanya bila status dan penanda batalnya masih seperti yang dibaca. */
async function ubah(ctx: Konteks, inv: Baris, nilai: Baris) {
  const q = ctx.admin.from("invoices").update(nilai).eq("id", inv.id as string).eq("status", inv.status as string);
  const { data, error } = await (inv.batal_at ? q.not("batal_at", "is", null) : q.is("batal_at", null)).select("id");
  if (error?.code === "23505") throw new GalatApi(409, "Nomor invoice itu sudah dipakai. Ganti nomor urutnya.", "duplikat");
  if (error) galatDb(error, "Tagihan gagal disimpan.");
  if (!data?.length) throw new GalatApi(409, "Tagihan sudah diubah orang lain. Muat ulang halaman.", "sudah_diputuskan");
}

async function kabariKlien(ctx: Konteks, inv: Baris, judul: string, isi: string) {
  if (!inv.project_id) return;
  await kabari(ctx, await penerimaProyek(ctx.admin, inv.project_id as string, ["klien"]), "tugas", judul, isi, `/portal?proyek=${inv.project_id}#tagihan`);
}

/** Nomor urut berikutnya: satu di atas nomor terbesar yang pernah dipakai. */
export async function urutBerikutnya(ctx: Konteks): Promise<number> {
  const { data } = await ctx.admin.from("invoices").select("nomor");
  return Math.max(0, ...(data ?? []).map((r) => urutDariNomor(r.nomor as string) ?? 0)) + 1;
}

async function simpanLangsung(ctx: Konteks, d: D<"tagihan_langsung">) {
  const lama = d.id ? await ambilInvoice(ctx, d.id) : null;
  if (lama) {
    if (lama.status !== "draf" || lama.batal_at) throw new GalatApi(409, "Hanya invoice draf yang bisa diubah isinya. Kembalikan ke draf dulu.", "terkunci");
    if (lama.kontrak_id && !lama.langsung) throw new GalatApi(409, "Tagihan ini berasal dari PO. Ubah lewat halaman kontraknya.", "terkunci");
  }
  const total = totalKontrak(d.item.map((i) => ({ qty: i.qty, hargaSatuan: i.hargaSatuan })));
  if (total <= 0) throw new GalatApi(422, "Total invoice harus lebih dari nol.", "data_tidak_valid");
  const h = hitungTermin(total, { ppnPersen: d.ppnPersen, dppPembilang: d.dppPembilang, dppPenyebut: d.dppPenyebut }, { persen: 100 });
  const nomor = nomorInvoice(d.urut, d.klienKode, 1, d.tanggal);
  const { data: kembar } = await ctx.admin.from("invoices").select("id").eq("nomor", nomor).maybeSingle();
  if (kembar && kembar.id !== d.id) throw new GalatApi(409, `Nomor ${nomor} sudah dipakai. Ganti nomor urutnya.`, "duplikat");

  const kepala: Baris = {
    project_id: d.projectId ?? null,
    klien_nama: d.klienNama,
    klien_kode: d.klienKode,
    klien_alamat: d.klienAlamat,
    klien_npwp: d.klienNpwp || null,
    kontak_nama: d.kontakNama || null,
    kontak_hp: d.kontakHp || null,
    nomor_po: nomor,
    tanggal_po: d.tanggal,
    referensi: d.referensi || null,
    judul: d.judul,
    pekerjaan: d.pekerjaan || d.judul,
    lokasi: d.lokasi || null,
    ppn_persen: d.ppnPersen,
    dpp_pembilang: d.dppPembilang,
    dpp_penyebut: d.dppPenyebut,
    termin_hari: d.terminHari,
  };
  const jatuh = new Date(`${d.tanggal}T00:00:00Z`);
  jatuh.setUTCDate(jatuh.getUTCDate() + d.terminHari);
  const isi: Baris = {
    nomor,
    project_id: d.projectId ?? null,
    progres_ke: 1,
    persen: 100,
    nilai_progres: h.nilaiProgres,
    dpp: h.dpp,
    ppn: h.ppn,
    nominal: h.total,
    tanggal: d.tanggal,
    jatuh_tempo: jatuh.toISOString().slice(0, 10),
    keterangan: d.judul,
  };
  const itemBaru = (kontrakId: string) => d.item.map((i, n) => ({ kontrak_id: kontrakId, urut: n + 1, judul: i.judul, uraian: i.uraian || null, qty: i.qty, satuan: i.satuan, harga_satuan: i.hargaSatuan }));

  if (lama?.kontrak_id) {
    const kontrakId = lama.kontrak_id as string;
    // Invoice diubah lebih dulu: bila statusnya sudah bergeser, isinya tidak ikut berubah.
    await ubah(ctx, lama, isi);
    const { error } = await ctx.admin.from("kontrak_klien").update(kepala).eq("id", kontrakId);
    if (error) galatDb(error, "Data klien gagal disimpan.");
    const { data: itemLama } = await ctx.admin.from("kontrak_item").select("id").eq("kontrak_id", kontrakId);
    const { error: e1 } = await ctx.admin.from("kontrak_item").insert(itemBaru(kontrakId));
    if (e1) galatDb(e1, "Isi invoice gagal disimpan.");
    if (itemLama?.length) await ctx.admin.from("kontrak_item").delete().in("id", itemLama.map((i) => i.id as string));
    await audit(ctx, "INVOICE_UBAH", { id: d.id, nomor, nomor_lama: lama.nomor, total: h.total });
    return { id: d.id as string, kontrakId, nomor };
  }

  const { data: k, error } = await ctx.admin.from("kontrak_klien").insert({ ...kepala, langsung: true, dibuat_oleh: ctx.pegawai.id }).select("id").single();
  if (error?.code === "23505") throw new GalatApi(409, `Nomor ${nomor} sudah dipakai. Ganti nomor urutnya.`, "duplikat");
  if (error || !k) galatDb(error, "Invoice gagal disimpan.");
  const kontrakId = k!.id as string;
  try {
    const { error: e1 } = await ctx.admin.from("kontrak_item").insert(itemBaru(kontrakId));
    if (e1) galatDb(e1, "Isi invoice gagal disimpan.");
    let id = d.id;
    if (lama) await ubah(ctx, lama, { ...isi, kontrak_id: kontrakId });
    else {
      const { data: inv, error: e2 } = await ctx.admin.from("invoices").insert({ ...isi, kontrak_id: kontrakId, status: "draf" }).select("id").single();
      if (e2 || !inv) galatDb(e2, "Invoice gagal disimpan.");
      id = inv!.id as string;
    }
    await audit(ctx, lama ? "INVOICE_LENGKAPI" : "INVOICE_BUAT", { id, nomor, ...(lama ? { nomor_lama: lama.nomor } : {}), total: h.total });
    return { id: id as string, kontrakId, nomor };
  } catch (e) {
    await ctx.admin.from("kontrak_klien").delete().eq("id", kontrakId);
    throw e;
  }
}

export async function jalankanTagihan(ctx: Konteks, aksi: AksiTagihan, data: unknown): Promise<Record<string, unknown>> {
  wajibInternal(ctx);
  wajibPeran(ctx, ["finance", "direktur"]);
  switch (aksi) {
    case "tagihan_langsung":
      return simpanLangsung(ctx, data as D<"tagihan_langsung">);

    case "tagihan_batal": {
      const d = data as D<"tagihan_batal">;
      const inv = await ambilInvoice(ctx, d.id);
      if (inv.batal_at) throw new GalatApi(409, "Tagihan ini sudah dibatalkan.", "status_tidak_valid");
      if (inv.status === "lunas") throw new GalatApi(409, "Tagihan ini sudah lunas. Batalkan tanda lunasnya dulu.", "status_tidak_valid");
      await ubah(ctx, inv, { status: "draf", batal_at: new Date().toISOString(), batal_alasan: d.alasan, batal_oleh: ctx.pegawai.id });
      await audit(ctx, "INVOICE_BATAL", { id: d.id, nomor: inv.nomor, status_lama: inv.status, nominal: inv.nominal, alasan: d.alasan });
      if (inv.status !== "draf") await kabariKlien(ctx, inv, "Tagihan dibatalkan", `${inv.nomor} sebesar ${formatRupiah(Number(inv.nominal))} dibatalkan dan tidak perlu dibayar.`);
      return { id: d.id };
    }

    case "tagihan_aktifkan": {
      const d = data as D<"tagihan_aktifkan">;
      const inv = await ambilInvoice(ctx, d.id);
      if (!inv.batal_at) throw new GalatApi(409, "Tagihan ini tidak sedang dibatalkan.", "status_tidak_valid");
      if (inv.kontrak_id && !inv.langsung) {
        // Selama dibatalkan, nilainya mungkin sudah ditagih lewat termin lain.
        const [{ data: item }, { data: lain }] = await Promise.all([
          ctx.admin.from("kontrak_item").select("qty, harga_satuan").eq("kontrak_id", inv.kontrak_id as string),
          ctx.admin.from("invoices").select("nilai_progres").eq("kontrak_id", inv.kontrak_id as string).is("batal_at", null),
        ]);
        const total = totalKontrak((item ?? []).map((i) => ({ qty: Number(i.qty), hargaSatuan: Number(i.harga_satuan) })));
        const terpakai = (lain ?? []).reduce((n, i) => n + Number(i.nilai_progres ?? 0), 0);
        if (terpakai + Number(inv.nilai_progres ?? 0) > total) throw new GalatApi(409, "Nilai PO sudah habis ditagih lewat tagihan lain.", "data_tidak_valid");
      }
      await ubah(ctx, inv, { batal_at: null, batal_alasan: null, batal_oleh: null });
      await audit(ctx, "INVOICE_AKTIFKAN", { id: d.id, nomor: inv.nomor });
      return { id: d.id };
    }

    // Salah tekan: lunas kembali ke terkirim, terkirim kembali ke draf.
    case "tagihan_mundur": {
      const d = data as D<"tagihan_mundur">;
      const inv = await ambilInvoice(ctx, d.id);
      if (inv.status === "draf") throw new GalatApi(409, "Tagihan ini masih draf.", "status_tidak_valid");
      const ke = inv.status === "lunas" ? "terkirim" : "draf";
      await ubah(ctx, inv, { status: ke });
      await audit(ctx, "INVOICE_MUNDUR", { id: d.id, nomor: inv.nomor, dari: inv.status, ke });
      if (ke === "draf") await kabariKlien(ctx, inv, "Tagihan ditarik", `${inv.nomor} sedang kami perbaiki. Versi barunya menyusul.`);
      else await kabariKlien(ctx, inv, "Status pembayaran diperbaiki", `${inv.nomor} belum kami terima pembayarannya. Maaf atas kekeliruan catatan sebelumnya.`);
      return { id: d.id };
    }

    case "termin_hapus": {
      const d = data as D<"termin_hapus">;
      const inv = await ambilInvoice(ctx, d.id);
      if (inv.status === "lunas") throw new GalatApi(409, "Tagihan ini sudah lunas. Tekan Batalkan tanda lunas dulu, lalu hapus.", "status_tidak_valid");
      // Progres sesudahnya dihitung dari tagihan ini; yang sudah dibatalkan tidak ikut dihitung.
      if (inv.kontrak_id && !inv.batal_at) {
        const { data: sesudah } = await ctx.admin.from("invoices").select("id").eq("kontrak_id", inv.kontrak_id as string).gt("progres_ke", inv.progres_ke as number).limit(1);
        if (sesudah?.length) throw new GalatApi(409, "Ada tagihan progres sesudahnya. Hapus yang terakhir dulu, atau batalkan tagihan ini.", "status_tidak_valid");
      }
      const { data: arsip } = await ctx.admin.from("arsip_dokumen").select("file_url").eq("invoice_id", d.id);
      const { data: hilang, error } = await ctx.admin.from("invoices").delete().eq("id", d.id).eq("status", inv.status as string).select("id");
      if (error) galatDb(error, "Tagihan gagal dihapus.");
      if (!hilang?.length) throw new GalatApi(409, "Tagihan sudah diubah orang lain. Muat ulang halaman.", "sudah_diputuskan");
      const berkas = (arsip ?? []).map((a) => a.file_url as string);
      if (inv.langsung) {
        const { data: sisa } = await ctx.admin.from("arsip_dokumen").select("file_url").eq("kontrak_id", inv.kontrak_id as string);
        berkas.push(...(sisa ?? []).map((a) => a.file_url as string));
        await ctx.admin.from("kontrak_klien").delete().eq("id", inv.kontrak_id as string);
      }
      if (berkas.length) await ctx.admin.storage.from("fieldops-media").remove([...new Set(berkas)]);
      await audit(ctx, "TERMIN_HAPUS", { id: d.id, nomor: inv.nomor, nominal: inv.nominal, status_lama: inv.batal_at ? "dibatalkan" : inv.status });
      if (inv.status !== "draf") await kabariKlien(ctx, inv, "Tagihan ditarik", `${inv.nomor} sebesar ${formatRupiah(Number(inv.nominal))} ditarik dan tidak perlu dibayar.`);
      return { id: d.id };
    }
  }
}
