import { bacaKonteks, tangani } from "@/lib/server/konteks";
import { investorDiizinkan } from "@/lib/server/investor";
import { buatDokumenResmi, namaPdf, responsPdf } from "@/lib/server/pdf-dokumen";
import { pdfInvestor } from "@/lib/server/pdf-investor";

export const dynamic = "force-dynamic";

/** GET /api/investor/pdf?jenis=bulanan&bulan=YYYY-MM | tahunan&tahun=YYYY | setoran&id=… ; `investor` hanya dipakai finance dan direktur. */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  const q = new URL(req.url).searchParams;
  const id = await investorDiizinkan(ctx, q.get("investor"));
  const { dok, berkas } = await pdfInvestor(ctx, id, q.get("jenis") ?? "", q);
  const isi = await buatDokumenResmi(dok);
  if (ctx.pegawai.jenis === "internal") await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "CETAK_PDF", tabel: "investors", data_baru: { id, berkas } });
  return responsPdf(isi, namaPdf(berkas), Boolean(q.get("unduh")));
});
