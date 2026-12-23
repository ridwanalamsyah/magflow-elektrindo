import { NextResponse } from "next/server";
import { bacaKonteks, GalatApi, tangani } from "@/lib/server/konteks";
import { investorDiizinkan } from "@/lib/server/investor";

export const dynamic = "force-dynamic";

const TABEL = { setoran: ["investor_deposits", ["disetujui"]], bagi: ["investor_payouts", ["dibayar"]] } as const;

/** GET /api/investor/berkas?jenis=perjanjian|setoran|bagi&id=… — membuka berkas milik investor itu sendiri. */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  const q = new URL(req.url).searchParams;
  const investor = await investorDiizinkan(ctx, q.get("investor"));
  const jenis = q.get("jenis") ?? "";
  let path: string | null = null;
  if (jenis === "perjanjian") {
    const { data } = await ctx.admin.from("investors").select("perjanjian_url").eq("id", investor).maybeSingle();
    path = (data?.perjanjian_url as string) ?? null;
  } else if (jenis === "setoran" || jenis === "bagi") {
    const [tabel, status] = TABEL[jenis];
    let b = ctx.admin.from(tabel).select("bukti_url").eq("id", q.get("id") ?? "").eq("investor_id", investor);
    if (ctx.pegawai.jenis !== "internal") b = b.in("status", [...status]);
    path = ((await b.maybeSingle()).data?.bukti_url as string) ?? null;
  }
  if (!path) throw new GalatApi(404, "Berkas tidak ditemukan.", "tidak_ada");
  const { data, error } = await ctx.admin.storage.from("fieldops-media").createSignedUrl(path, 300);
  if (error || !data?.signedUrl) throw new GalatApi(404, "Berkas tidak ditemukan.", "tidak_ada");
  return NextResponse.redirect(new URL(data.signedUrl, req.url), 302);
});
