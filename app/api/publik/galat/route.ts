import { NextResponse } from "next/server";
import { z } from "zod";
import { ambilBinding } from "@/lib/cloudflare/env";
import { cekBatasLajuPersisten, ipDari } from "@/lib/server/batas-laju";
import { catatGalat } from "@/lib/server/galat";

const Isi = z.object({
  sumber: z.enum(["situs", "panel", "portal", "aplikasi"]),
  pesan: z.string().trim().min(1).max(1000),
  lokasi: z.string().max(400).optional(),
  rincian: z.string().max(8000).optional(),
  versi: z.string().max(60).optional(),
});

/** POST — laporan galat dari browser dan aplikasi. Tidak menerima data akun; isinya disamarkan sebelum disimpan. */
export async function POST(request: Request) {
  const diam = () => new NextResponse(null, { status: 204 });
  if (Number(request.headers.get("content-length") ?? 0) > 16_000) return diam();
  const parsed = Isi.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 422 });
  if (!(await cekBatasLajuPersisten(`galat:${ipDari(request)}`, 30, 60 * 60_000))) return diam();
  try {
    await catatGalat((await ambilBinding()).db, parsed.data);
  } catch (e) {
    console.error("[galat]", e);
  }
  return diam();
}
