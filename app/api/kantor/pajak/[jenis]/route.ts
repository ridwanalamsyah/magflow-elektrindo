import { berkasCoretax, muatBuku, muatPajakMasa } from "@/lib/server/buku";
import { bacaKonteks, GalatApi, punyaPeranGlobal, tangani, wajibInternal } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

const NAMA = { faktur: "Faktur-keluaran", unifikasi: "Bukti-potong-unifikasi", pph21: "Bukti-potong-PPh21", bpa1: "Bukti-potong-tahunan-A1", bp21: "Bukti-potong-pekerja-harian" } as const;

/** GET /api/kantor/pajak/[jenis]?masa=YYYY-MM: berkas XML untuk diimpor ke Coretax. */
export const GET = tangani(async (req: Request, context: { params: Promise<{ jenis: string }> }) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  if (!punyaPeranGlobal(ctx, ["finance", "direktur"])) throw new GalatApi(403, "Anda tidak punya hak untuk tindakan ini.", "tanpa_hak");
  const { jenis } = await context.params;
  if (!Object.hasOwn(NAMA, jenis)) throw new GalatApi(404, "Berkas pajak tidak dikenal.", "tidak_ada");
  const masa = new URL(req.url).searchParams.get("masa") ?? "";
  if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(masa)) throw new GalatApi(400, "Pilih bulan.", "data_tidak_valid");
  const buku = await muatBuku(ctx.admin, masa);
  const h = berkasCoretax(buku, await muatPajakMasa(ctx.admin, buku, masa), jenis as keyof typeof NAMA);
  if (!h.jumlah) throw new GalatApi(409, h.masalah[0]?.pesan ?? "Tidak ada data yang perlu diimpor bulan ini.", "tidak_ada");
  const berkas = `${NAMA[jenis as keyof typeof NAMA]}-${masa}.xml`;
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "EKSPOR_CORETAX", tabel: jenis, data_baru: { berkas, jumlah: h.jumlah } });
  return new Response(h.xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Content-Disposition": `attachment; filename="${berkas}"`, "Cache-Control": "no-store" } });
});
