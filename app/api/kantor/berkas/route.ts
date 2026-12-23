import { NextResponse } from "next/server";
import { bacaKonteks, GalatApi, PERAN_KANTOR, punyaPeranGlobal, tangani, wajibInternal, wajibPeran } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/** GET /api/kantor/berkas?path=… — membuka foto/struk lapangan lewat tautan bertanda tangan 5 menit. */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  wajibPeran(ctx, PERAN_KANTOR);
  const path = new URL(req.url).searchParams.get("path") ?? "";
  if (!path || path.includes("..") || path.startsWith("/")) throw new GalatApi(400, "Berkas tidak valid.", "data_tidak_valid");
  if (path.startsWith("investor") && !punyaPeranGlobal(ctx, ["finance", "direktur"])) throw new GalatApi(403, "Berkas ini hanya untuk bagian keuangan.", "tanpa_hak");
  const { data, error } = await ctx.admin.storage.from("fieldops-media").createSignedUrl(path, 300);
  if (error || !data?.signedUrl) throw new GalatApi(404, "Berkas tidak ditemukan.", "tidak_ada");
  return NextResponse.redirect(new URL(data.signedUrl, req.url), 302);
});
