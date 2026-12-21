import { NextResponse } from "next/server";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { muatKontenSitus } from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";

/** GET /api/publik/situs — kontak perusahaan untuk footer situs (diedit dari Panel Kantor › Situs web › Kontak). */
export async function GET() {
  const k = await muatKontenSitus(await buatKlienAdmin());
  return NextResponse.json({ kontak: k.kontak }, { headers: { "Cache-Control": "public, max-age=60" } });
}
