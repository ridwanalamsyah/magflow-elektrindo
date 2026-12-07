import { NextResponse } from "next/server";
import { bacaKonteks, GalatApi, punyaPeran, tangani } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/**
 * GET /api/hp/berkas?path=… — URL bertanda tangan 10 menit untuk foto privat.
 * Pemilik foto, atasan lapangan (site lead/HSE/PM), dan kantor boleh melihat.
 */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  const path = new URL(req.url).searchParams.get("path") ?? "";
  const bagian = path.split("/");
  if (bagian.length !== 3 || path.includes("..")) throw new GalatApi(400, "Berkas tidak valid.", "berkas_tidak_valid");
  const milikSendiri = bagian[1] === ctx.pegawai.id;
  const boleh =
    milikSendiri ||
    punyaPeran(ctx, ["site_lead", "hse", "pm", "hr", "finance", "direktur"]);
  if (!boleh) throw new GalatApi(403, "Anda tidak punya hak melihat berkas ini.", "tanpa_hak");
  const { data, error } = await ctx.admin.storage.from("fieldops-media").createSignedUrl(path, 600);
  if (error || !data) throw new GalatApi(404, "Berkas tidak ditemukan.", "tidak_ada");
  return NextResponse.json({ ok: true, url: data.signedUrl });
});
