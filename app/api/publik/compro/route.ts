import { NextResponse } from "next/server";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { muatKontenSitus } from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";

/** GET /api/publik/compro — arahkan ke company profile terbaru (bisa diganti dari Panel Kantor › Situs web). */
export async function GET(req: Request) {
  const k = await muatKontenSitus(await buatKlienAdmin());
  return NextResponse.redirect(new URL(k.dokumen.compro, req.url), { status: 302, headers: { "Cache-Control": "no-store" } });
}
