import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Mengembalikan jam resmi server untuk absen (tidak bergantung pada jam HP). */
export async function GET() {
  const sekarang = new Date();
  return NextResponse.json(
    {
      waktu_server: sekarang.toISOString(),
      epoch_ms: sekarang.getTime(),
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
