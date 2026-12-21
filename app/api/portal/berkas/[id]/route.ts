import { NextResponse } from "next/server";
import { bacaKonteks, GalatApi, tangani } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/** GET /api/portal/berkas/{id} — klien membuka dokumen proyek (as-built, manual) yang ditandai tampil. */
export const GET = tangani(async (req: Request, context: { params: Promise<{ id: string }> }) => {
  const ctx = await bacaKonteks(req);
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new GalatApi(400, "Dokumen tidak valid.", "data_tidak_valid");
  const { data: d } = await ctx.admin.from("project_documents").select("project_id, file_url, tampil_klien").eq("id", id).maybeSingle();
  if (!d) throw new GalatApi(404, "Dokumen tidak ditemukan.", "tidak_ada");
  const internal = ctx.pegawai.jenis === "internal" && ctx.peran.some((p) => p.project_id === null || p.project_id === d.project_id);
  const klien = ctx.peran.some((p) => p.role === "klien" && p.project_id === d.project_id) && Boolean(d.tampil_klien);
  if (!internal && !klien) throw new GalatApi(403, "Anda tidak punya akses ke dokumen ini.", "tanpa_hak");
  const { data, error } = await ctx.admin.storage.from("fieldops-media").createSignedUrl(d.file_url as string, 300);
  if (error || !data?.signedUrl) throw new GalatApi(404, "Berkas tidak ditemukan.", "tidak_ada");
  return NextResponse.redirect(new URL(data.signedUrl, req.url), 302);
});
