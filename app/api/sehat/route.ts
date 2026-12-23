import { NextResponse } from "next/server";
import { ambilBinding } from "@/lib/cloudflare/env";

export const dynamic = "force-dynamic";

/** GET /api/sehat — untuk pemantau luar: 200 bila server dan database menjawab, 503 bila tidak. Tanpa rincian apa pun. */
export async function GET() {
  const kepala = { "Cache-Control": "no-store" };
  try {
    const { db } = await ambilBinding();
    await db.prepare("SELECT 1 AS ok").first();
    return NextResponse.json({ ok: true }, { headers: kepala });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503, headers: kepala });
  }
}
