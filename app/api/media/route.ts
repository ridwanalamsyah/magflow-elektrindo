import { NextResponse } from "next/server";
import { ambilBinding } from "@/lib/cloudflare/env";
import { verifikasiMedia } from "@/lib/cloudflare/jwt";

export const dynamic = "force-dynamic";

function mimeDariPath(path: string): string {
  const p = path.toLowerCase();
  if (p.endsWith(".pdf")) return "application/pdf";
  if (p.endsWith(".png")) return "image/png";
  if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

/**
 * GET /api/media?path=…&exp=…&sig=…
 * Menyajikan objek privat dari bucket Cloudflare R2 (`fieldops-media`) setelah memverifikasi
 * tanda tangan HMAC-SHA256 dan batas waktu kedaluwarsa.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const path = (url.searchParams.get("path") ?? "").trim();
  const exp = Number(url.searchParams.get("exp") ?? "0");
  const sig = (url.searchParams.get("sig") ?? "").trim();

  if (!path || path.includes("..") || path.startsWith("/") || path.startsWith("backup/") || !sig || !Number.isFinite(exp)) {
    return NextResponse.json({ ok: false, galat: "Tautan berkas tidak valid." }, { status: 400 });
  }

  const { media, authSecret } = await ambilBinding();
  const sah = await verifikasiMedia(path, exp, sig, authSecret);
  if (!sah) {
    return NextResponse.json({ ok: false, galat: "Tautan berkas kedaluwarsa atau tidak sah." }, { status: 403 });
  }

  const obj = await media.get(path);
  if (!obj) {
    return NextResponse.json({ ok: false, galat: "Berkas tidak ditemukan." }, { status: 404 });
  }

  const bytes = await obj.arrayBuffer();
  const contentType = obj.httpMetadata?.contentType || mimeDariPath(path);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
