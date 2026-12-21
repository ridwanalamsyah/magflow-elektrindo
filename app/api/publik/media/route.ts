import { NextResponse } from "next/server";
import { ambilBinding } from "@/lib/cloudflare/env";

export const dynamic = "force-dynamic";

const MIME: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", pdf: "application/pdf" };

/** GET /api/publik/media?path=situs/… — foto & video situs yang diunggah dari panel (publik, hanya prefiks situs/). */
export async function GET(req: Request) {
  const path = (new URL(req.url).searchParams.get("path") ?? "").trim();
  if (!/^situs\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|mp4|pdf)$/i.test(path)) {
    return NextResponse.json({ ok: false, galat: "Berkas tidak valid." }, { status: 400 });
  }
  const { media } = await ambilBinding();
  const obj = await media.get(path);
  if (!obj) return NextResponse.json({ ok: false, galat: "Berkas tidak ditemukan." }, { status: 404 });
  const ext = path.split(".").pop()!.toLowerCase();
  const isi = await obj.arrayBuffer();
  const kepala: Record<string, string> = {
    "Content-Type": obj.httpMetadata?.contentType || MIME[ext] || "application/octet-stream",
    "Cache-Control": "public, max-age=86400, immutable",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
  };
  // Safari/iOS meminta video per potongan (Range); tanpa 206 video tidak diputar.
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (m && (m[1] || m[2])) {
    const total = isi.byteLength;
    let a = m[1] ? Number(m[1]) : total - Number(m[2]);
    let b = m[1] && m[2] ? Number(m[2]) : total - 1;
    a = Math.max(0, a);
    b = Math.min(total - 1, b);
    if (a > b) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    return new NextResponse(isi.slice(a, b + 1), { status: 206, headers: { ...kepala, "Content-Range": `bytes ${a}-${b}/${total}`, "Content-Length": String(b - a + 1) } });
  }
  return new NextResponse(isi, { headers: kepala });
}
