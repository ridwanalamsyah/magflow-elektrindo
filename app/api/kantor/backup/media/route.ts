import { NextResponse } from "next/server";
import { ambilBinding } from "@/lib/cloudflare/env";
import { semuaKunciMedia } from "@/lib/server/cadangan-luar";
import { bacaKonteks, GalatApi, punyaPeranGlobal, tangani, wajibInternal } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

async function direktur(req: Request) {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  if (!punyaPeranGlobal(ctx, ["direktur"])) throw new GalatApi(403, "Khusus direktur.", "tanpa_hak");
}
const kunciSah = (k: string) => /^[\w./-]{3,300}$/.test(k) && !k.includes("..") && !k.startsWith("/") && !k.startsWith("backup/");

/** GET: daftar semua foto dan dokumen; ?berkas=<kunci> mengirim isi satu berkas (untuk cadangan lengkap). */
export const GET = tangani(async (req: Request) => {
  await direktur(req);
  const { media } = await ambilBinding();
  const kunci = new URL(req.url).searchParams.get("berkas");
  if (kunci === null) return NextResponse.json({ ok: true, berkas: await semuaKunciMedia(media) });
  if (!kunciSah(kunci)) throw new GalatApi(400, "Berkas tidak valid.", "data_tidak_valid");
  const o = await media.get(kunci);
  if (!o) throw new GalatApi(404, "Berkas tidak ditemukan.", "tidak_ada");
  return new Response(await o.arrayBuffer(), { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } });
});

const JENIS: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf", mp4: "video/mp4" };

/** PUT ?berkas=<kunci>: mengembalikan satu foto dari cadangan. Berkas yang masih ada tidak ditimpa. */
export const PUT = tangani(async (req: Request) => {
  await direktur(req);
  const kunci = new URL(req.url).searchParams.get("berkas") ?? "";
  if (!kunciSah(kunci)) throw new GalatApi(400, "Berkas tidak valid.", "data_tidak_valid");
  const mime = JENIS[kunci.split(".").pop()!.toLowerCase()];
  if (!mime) throw new GalatApi(415, "Jenis berkas tidak dikenal.", "data_tidak_valid");
  const { media } = await ambilBinding();
  if (await media.head(kunci)) return NextResponse.json({ ok: true, dilewati: true });
  const isi = new Uint8Array(await req.arrayBuffer());
  if (!isi.length || isi.length > 24 * 1024 * 1024) throw new GalatApi(413, "Ukuran berkas tidak valid.", "data_tidak_valid");
  await media.put(kunci, isi, { httpMetadata: { contentType: mime } });
  return NextResponse.json({ ok: true });
});
