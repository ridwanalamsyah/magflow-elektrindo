import { z } from "zod";
import { geserBulan, seimbang, tanggalBill } from "@/lib/buku";
import { hargaInvoice, nilaiPotong, OBJEK, PPH_KLIEN, type PphKlien } from "@/lib/pajak-masa";
import { hariIniWib, muatBuku, namaBulan, wajibBulanTerbuka } from "@/lib/server/buku";
import { galatDb, GalatApi, punyaPeranGlobal, wajibInternal, type Konteks } from "@/lib/server/konteks";

/** Pembukuan dan pajak. Semua hanya untuk finance dan direktur pusat; membuka kembali bulan tertutup hanya direktur. */

const uuid = z.guid();
const tanggal = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid").refine((v) => new Date(`${v}T00:00:00Z`).toISOString().startsWith(v), "Tanggal tidak valid");
const bulan = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/, "Bulan tidak valid");
/** Isian bulan di panel mengirim tanggal 1. */
const bulanForm = z.string().transform((v) => v.slice(0, 7)).pipe(bulan);
const uang = z.number().int().min(0).max(10_000_000_000_000);

export const SKEMA_BUKU = {
  buku_atur: z.object({ mulai: bulanForm }),
  buku_tutup: z.object({ bulan }),
  buku_buka: z.object({ bulan, alasan: z.string().trim().min(5, "Tulis alasan membuka kembali.").max(300) }),
  aset_lepas: z.object({ id: uuid, tanggal: tanggal.nullable() }),
  pajak_atur: z.object({ pkp: z.enum(["ya", "tidak"]), pphKlien: z.enum(Object.keys(PPH_KLIEN) as [PphKlien, ...PphKlien[]]), ppnAwal: uang.optional(), nitku: z.string().trim().max(30).optional() }),
  potong_klien: z.object({ invoiceId: uuid, jenis: z.enum(["pph23", "final_175", "final_265", "final_400"]), tanggal, nomorBukti: z.string().trim().max(60).optional(), tanggalBukti: tanggal.optional() }),
  potong_vendor: z.object({ billId: uuid, kode: z.enum(OBJEK.map((o) => o[0]) as [string, ...string[]]), tanggal, nomorBukti: z.string().trim().max(60).optional() }),
  pajak_lapor_simpan: z.object({
    masa: bulan, jenis: z.enum(["ppn", "pph21", "unifikasi", "pph25"]), setorTanggal: tanggal.optional(), setorNominal: uang.optional(),
    ntpn: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{16}$/, "NTPN 16 huruf atau angka").optional(), laporTanggal: tanggal.optional(), nomorBukti: z.string().trim().max(60).optional(),
  }),
  pajak_tahunan_simpan: z.object({ tahun: z.number().int().min(2015).max(2100), koreksiPositif: uang.optional(), koreksiNegatif: uang.optional(), kompensasiRugi: uang.optional(), pph25: uang.optional(), catatan: z.string().trim().max(1000).optional() }),
} as const;

export type AksiBuku = keyof typeof SKEMA_BUKU;
type D<A extends AksiBuku> = z.output<(typeof SKEMA_BUKU)[A]>;

async function audit(ctx: Konteks, aksi: string, tabel: string, data: unknown) {
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi, tabel, data_baru: data });
}
const kini = () => new Date().toISOString();

export async function jalankanBuku(ctx: Konteks, aksi: AksiBuku, data: unknown): Promise<Record<string, unknown>> {
  wajibInternal(ctx);
  if (!punyaPeranGlobal(ctx, ["finance", "direktur"])) throw new GalatApi(403, "Anda tidak punya hak untuk tindakan ini.", "tanpa_hak");
  switch (aksi) {
    case "buku_atur": {
      const d = data as D<"buku_atur">;
      if (d.mulai > hariIniWib().slice(0, 7)) throw new GalatApi(422, "Bulan mulai belum tiba.", "data_tidak_valid");
      const { data: t } = await ctx.admin.from("buku_tutup").select("bulan").limit(1);
      if (t?.length) throw new GalatApi(409, "Sudah ada bulan yang ditutup, jadi awal pembukuan tidak bisa dipindah.", "terkunci");
      const { error } = await ctx.admin.from("profil_perusahaan").update({ buku_mulai: `${d.mulai}-01` }).eq("id", true);
      if (error) galatDb(error, "Pengaturan gagal disimpan.");
      await ctx.admin.from("jurnal_manual").update({ tanggal: `${d.mulai}-01` }).eq("jenis", "saldo_awal");
      await audit(ctx, "BUKU_ATUR", "profil_perusahaan", d);
      return {};
    }

    case "buku_tutup": {
      const d = data as D<"buku_tutup">;
      if (d.bulan >= hariIniWib().slice(0, 7)) throw new GalatApi(409, "Bulan ini belum selesai. Tutup setelah bulannya berakhir.", "status_tidak_valid");
      const b = await muatBuku(ctx.admin, d.bulan);
      if (!b.atur.mulai) throw new GalatApi(409, "Atur dulu bulan mulai pembukuan.", "status_tidak_valid");
      const giliran = b.tertutup.length ? geserBulan(b.tertutup.at(-1)!, 1) : b.atur.mulai.slice(0, 7);
      if (b.tertutup.includes(d.bulan)) throw new GalatApi(409, "Bulan ini sudah ditutup.", "sudah_diputuskan");
      if (d.bulan !== giliran) throw new GalatApi(409, `Tutup berurutan. Yang berikutnya ${namaBulan(giliran)}.`, "status_tidak_valid");
      const isi = b.jurnal.filter((x) => x.tanggal.startsWith(d.bulan));
      if (!seimbang(isi)) throw new GalatApi(409, "Jurnal bulan ini tidak seimbang. Periksa dulu jurnal manualnya.", "status_tidak_valid");
      const { error } = await ctx.admin.from("buku_tutup").insert({ bulan: d.bulan, isi, ditutup_oleh: ctx.pegawai.id });
      if (error) galatDb(error, "Bulan gagal ditutup.");
      await audit(ctx, "BUKU_TUTUP", "buku_tutup", { bulan: d.bulan, baris: isi.length });
      return { nomor: namaBulan(d.bulan) };
    }

    case "buku_buka": {
      const d = data as D<"buku_buka">;
      if (!punyaPeranGlobal(ctx, ["direktur"])) throw new GalatApi(403, "Hanya direktur yang bisa membuka kembali bulan yang sudah ditutup.", "tanpa_hak");
      const { data: t } = await ctx.admin.from("buku_tutup").select("bulan").order("bulan", { ascending: false }).limit(1);
      if (!t?.length || t[0].bulan !== d.bulan) throw new GalatApi(409, "Buka dari bulan terakhir yang ditutup.", "status_tidak_valid");
      const { error } = await ctx.admin.from("buku_tutup").delete().eq("bulan", d.bulan);
      if (error) galatDb(error, "Bulan gagal dibuka.");
      await audit(ctx, "BUKU_BUKA", "buku_tutup", d);
      return { nomor: namaBulan(d.bulan) };
    }

    case "aset_lepas": {
      const d = data as D<"aset_lepas">;
      const { data: a } = await ctx.admin.from("aset_tetap").select("id, nama, tanggal, dilepas").eq("id", d.id).maybeSingle();
      if (!a) throw new GalatApi(404, "Aset tidak ditemukan.", "tidak_ada");
      if (Boolean(a.dilepas) === Boolean(d.tanggal)) throw new GalatApi(409, a.dilepas ? "Aset ini sudah dicatat dilepas." : "Aset ini belum dilepas.", "sudah_diputuskan");
      if (d.tanggal && (d.tanggal < String(a.tanggal) || d.tanggal > hariIniWib())) throw new GalatApi(422, "Tanggal harus sesudah tanggal beli dan tidak boleh di masa depan.", "data_tidak_valid");
      await wajibBulanTerbuka(ctx.admin, d.tanggal ?? a.dilepas);
      const { error } = await ctx.admin.from("aset_tetap").update({ dilepas: d.tanggal }).eq("id", d.id);
      if (error) galatDb(error, "Aset gagal disimpan.");
      await audit(ctx, "ASET_LEPAS", "aset_tetap", { ...d, nama: a.nama });
      return { id: d.id };
    }

    case "pajak_atur": {
      const d = data as D<"pajak_atur">;
      const nitku = (d.nitku ?? "").replace(/\D/g, "");
      if (nitku && nitku.length !== 22) throw new GalatApi(422, "NITKU terdiri dari 22 angka. Kosongkan bila hanya ada kantor pusat.", "data_tidak_valid");
      const { error } = await ctx.admin.from("profil_perusahaan").update({ pajak_pkp: d.pkp === "ya" ? 1 : 0, pajak_pph_klien: d.pphKlien, pajak_ppn_awal: d.ppnAwal ?? 0, pajak_nitku: nitku || null }).eq("id", true);
      if (error) galatDb(error, "Pengaturan gagal disimpan.");
      await audit(ctx, "PAJAK_ATUR", "profil_perusahaan", d);
      return {};
    }

    case "potong_klien": {
      const d = data as D<"potong_klien">;
      const { data: i } = await ctx.admin.from("invoices").select("id, nomor, nominal, ppn, status").eq("id", d.invoiceId).maybeSingle();
      if (!i || i.status === "draf") throw new GalatApi(404, "Tagihan tidak ditemukan atau belum dikirim.", "tidak_ada");
      await wajibBulanTerbuka(ctx.admin, d.tanggal);
      const k = PPH_KLIEN[d.jenis];
      const dpp = hargaInvoice(i);
      const { data: ada } = await ctx.admin.from("pajak_potong").select("id").eq("invoice_id", d.invoiceId).limit(1);
      if (ada?.length) throw new GalatApi(409, `Potongan pajak ${i.nomor} sudah dicatat. Ubah yang sudah ada.`, "sudah_diputuskan");
      const { data: r, error } = await ctx.admin.from("pajak_potong").insert({
        arah: "dipotong", jenis: k.jenis, invoice_id: d.invoiceId, tanggal: d.tanggal, dpp, tarif: k.tarif, nilai: nilaiPotong(dpp, k.tarif),
        nomor_bukti: d.nomorBukti || null, tanggal_bukti: d.tanggalBukti || null, dibuat_oleh: ctx.pegawai.id,
      }).select("id").single();
      if (error || !r) galatDb(error, "Potongan pajak gagal disimpan.");
      await audit(ctx, "POTONG_KLIEN", "pajak_potong", { id: r.id, ...d });
      return { id: r.id, nomor: i.nomor };
    }

    case "potong_vendor": {
      const d = data as D<"potong_vendor">;
      const { data: v } = await ctx.admin.from("vendor_bills").select("id, nomor, nominal, ppn, status, tanggal, created_at").eq("id", d.billId).maybeSingle();
      if (!v) throw new GalatApi(404, "Tagihan vendor tidak ditemukan.", "tidak_ada");
      await wajibBulanTerbuka(ctx.admin, d.tanggal);
      if (d.tanggal < tanggalBill(v)) throw new GalatApi(422, "Tanggal potong sebelum tanggal tagihan.", "data_tidak_valid");
      const [, , tarif, jenis] = OBJEK.find((o) => o[0] === d.kode)!;
      const dpp = hargaInvoice(v);
      const { data: ada } = await ctx.admin.from("pajak_potong").select("id").eq("bill_id", d.billId).limit(1);
      if (ada?.length) throw new GalatApi(409, `Potongan pajak ${v.nomor} sudah dicatat. Ubah yang sudah ada.`, "sudah_diputuskan");
      const nilai = nilaiPotong(dpp, tarif);
      const { data: r, error } = await ctx.admin.from("pajak_potong").insert({ arah: "memotong", jenis, bill_id: d.billId, tanggal: d.tanggal, kode_objek: d.kode, dpp, tarif, nilai, nomor_bukti: d.nomorBukti || null, dibuat_oleh: ctx.pegawai.id }).select("id").single();
      if (error || !r) galatDb(error, "Potongan pajak gagal disimpan.");
      await audit(ctx, "POTONG_VENDOR", "pajak_potong", { id: r.id, ...d });
      return { id: r.id, nomor: `${v.nomor}, bayar ke vendor Rp${(Number(v.nominal) - nilai).toLocaleString("id-ID")}` };
    }

    case "pajak_lapor_simpan": {
      const d = data as D<"pajak_lapor_simpan">;
      const hari = hariIniWib();
      if ((d.setorTanggal ?? "") > hari || (d.laporTanggal ?? "") > hari) throw new GalatApi(422, "Tanggal setor dan lapor tidak boleh di masa depan.", "data_tidak_valid");
      const isi = { setor_tanggal: d.setorTanggal ?? null, setor_nominal: d.setorNominal ?? null, ntpn: d.ntpn ?? null, lapor_tanggal: d.laporTanggal ?? null, nomor_bukti: d.nomorBukti || null, diperbarui: kini() };
      const { data: ada } = await ctx.admin.from("pajak_lapor").select("id").eq("masa", d.masa).eq("jenis", d.jenis).maybeSingle();
      const { error } = ada ? await ctx.admin.from("pajak_lapor").update(isi).eq("id", ada.id) : await ctx.admin.from("pajak_lapor").insert({ masa: d.masa, jenis: d.jenis, ...isi });
      if (error) galatDb(error, "Catatan setor gagal disimpan.");
      await audit(ctx, "PAJAK_LAPOR", "pajak_lapor", d);
      return {};
    }

    case "pajak_tahunan_simpan": {
      const d = data as D<"pajak_tahunan_simpan">;
      const { error } = await ctx.admin.from("pajak_tahunan").upsert({ tahun: d.tahun, koreksi_positif: d.koreksiPositif ?? 0, koreksi_negatif: d.koreksiNegatif ?? 0, kompensasi_rugi: d.kompensasiRugi ?? 0, pph25: d.pph25 ?? 0, catatan: d.catatan || null, diperbarui: kini() });
      if (error) galatDb(error, "Kertas kerja gagal disimpan.");
      await audit(ctx, "PAJAK_TAHUNAN", "pajak_tahunan", d);
      return {};
    }
  }
}

