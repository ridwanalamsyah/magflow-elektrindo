import { NextResponse } from "next/server";
import { bacaKonteks, GalatApi, punyaPeranGlobal, tangani, type Konteks } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/**
 * GET /api/hp/berkas?path=… — URL bertanda tangan 10 menit untuk foto privat.
 * Pemilik foto, kantor (HR/finance/direktur), dan atasan lapangan (site lead/HSE/PM)
 * yang memegang proyek tempat pemilik foto ditugaskan boleh melihat.
 */
async function atasanPemilik(ctx: Konteks, pemilik: string): Promise<boolean> {
  const proyekSaya = ctx.peran
    .filter((p) => ["site_lead", "hse", "pm"].includes(p.role) && p.project_id)
    .map((p) => p.project_id as string);
  if (!proyekSaya.length) return false;
  const { data } = await ctx.admin
    .from("assignments")
    .select("sites!inner(project_id)")
    .eq("employee_id", pemilik)
    .in("sites.project_id", proyekSaya)
    .limit(1);
  return (data?.length ?? 0) > 0;
}

export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req, { wajibPerangkat: true });
  const path = new URL(req.url).searchParams.get("path") ?? "";
  const bagian = path.split("/");
  if (bagian.length !== 3 || path.includes("..")) throw new GalatApi(400, "Berkas tidak valid.", "berkas_tidak_valid");
  if (!/^[0-9a-f-]{36}$/i.test(bagian[1])) throw new GalatApi(400, "Berkas tidak valid.", "berkas_tidak_valid");
  const boleh =
    bagian[1] === ctx.pegawai.id ||
    punyaPeranGlobal(ctx, ["hr", "finance", "direktur"]) ||
    (await atasanPemilik(ctx, bagian[1]));
  if (!boleh) throw new GalatApi(403, "Anda tidak punya hak melihat berkas ini.", "tanpa_hak");
  const { data, error } = await ctx.admin.storage.from("fieldops-media").createSignedUrl(path, 600);
  if (error || !data) throw new GalatApi(404, "Berkas tidak ditemukan.", "tidak_ada");
  return NextResponse.json({ ok: true, url: data.signedUrl });
});
