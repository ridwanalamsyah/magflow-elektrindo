import { NextResponse } from "next/server";
import { bolehBukaBerkas } from "@/lib/server/izin-berkas";
import { bacaKonteks, GalatApi, PERAN_KANTOR, tangani, wajibInternal, wajibPeran } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/** GET /api/kantor/berkas?path=… — membuka foto/struk lapangan lewat tautan bertanda tangan 5 menit. */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  wajibPeran(ctx, PERAN_KANTOR);
  const path = new URL(req.url).searchParams.get("path") ?? "";
  if (!bolehBukaBerkas(path, ctx.peran)) throw new GalatApi(403, "Anda tidak punya hak membuka berkas ini.", "tanpa_hak");
  const { data, error } = await ctx.admin.storage.from("fieldops-media").createSignedUrl(path, 300);
  if (error || !data?.signedUrl) throw new GalatApi(404, "Berkas tidak ditemukan.", "tidak_ada");
  return NextResponse.redirect(new URL(data.signedUrl, req.url), 302);
});
