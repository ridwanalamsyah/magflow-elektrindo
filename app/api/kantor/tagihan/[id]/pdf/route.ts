import { z } from "zod";
import { bacaKonteks, GalatApi, tangani, wajibInternal, wajibPeran } from "@/lib/server/konteks";
import { buatDokumen, buatPaket, judulDokumen, type JenisDokumen } from "@/lib/server/pdf-tagihan";
import { muatLampiran, muatTagihan } from "@/lib/server/tagihan-data";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DOK = z.enum(["invoice", "surat", "kwitansi", "paket"]);

/** GET /api/kantor/tagihan/[id]/pdf?dok=invoice|surat|kwitansi|paket */
export const GET = tangani(async (req: Request, context: { params: Promise<{ id: string }> }) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  wajibPeran(ctx, ["finance", "direktur"]);
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) throw new GalatApi(400, "Tagihan tidak valid.", "data_tidak_valid");
  const u = new URL(req.url);
  const dok = DOK.safeParse(u.searchParams.get("dok") ?? "paket");
  if (!dok.success) throw new GalatApi(400, "Jenis dokumen tidak dikenal.", "data_tidak_valid");

  const { data, kontrakId } = await muatTagihan(ctx.admin, id);
  let isi: Uint8Array;
  let judul: string;
  const header: Record<string, string> = {};
  if (dok.data === "paket") {
    const hasil = await buatPaket(data, await muatLampiran(ctx.admin, kontrakId, id));
    isi = hasil.pdf;
    judul = `Payment Request ${data.termin.nomor} - ${data.kontrak.klien_nama}`;
    if (hasil.dilewati.length) header["X-Lampiran-Dilewati"] = encodeURIComponent(hasil.dilewati.join(", "));
  } else {
    isi = await buatDokumen(data, dok.data as JenisDokumen);
    judul = `${judulDokumen(dok.data as JenisDokumen)} ${data.termin.nomor}`;
  }
  const nama = `${judul.replace(/[\\/:*?"<>|]+/g, "-")}.pdf`;
  const unduh = u.searchParams.get("unduh") === "1";
  return new Response(Buffer.from(isi), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${unduh ? "attachment" : "inline"}; filename="${nama.replace(/[^\x20-\x7E]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(nama)}`,
      "Cache-Control": "private, no-store",
      ...header,
    },
  });
});
