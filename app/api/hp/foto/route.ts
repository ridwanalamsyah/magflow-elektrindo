import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { bacaKonteks, GalatApi, tangani, wajibInternal } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

const FOLDER_FOTO = new Set([
  "absen", "laporan", "insiden", "tbm", "reimburse", "bast", "timesheet", "alat", "survei", "inspeksi",
]);
const MAKS_BYTE = 600 * 1024;

function jenisBerkas(b: Uint8Array): "jpg" | "png" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  return null;
}

/**
 * POST /api/hp/foto (multipart: folder, file) — foto lapangan yang sudah dikompres
 * (≤ 400 KB) dan diberi watermark di HP. Disimpan privat di `<folder>/<id karyawan>/<uuid>.jpg`.
 */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req, { wajibPerangkat: true });
  wajibInternal(ctx);
  const form = await req.formData().catch(() => null);
  const folder = String(form?.get("folder") ?? "");
  const file = form?.get("file");
  if (!FOLDER_FOTO.has(folder)) throw new GalatApi(400, "Jenis foto tidak dikenal.", "folder_tidak_valid");
  if (!(file instanceof Blob) || file.size === 0) throw new GalatApi(400, "Foto kosong.", "foto_kosong");
  if (file.size > MAKS_BYTE) throw new GalatApi(413, "Ukuran foto terlalu besar.", "foto_terlalu_besar");

  const isi = new Uint8Array(await file.arrayBuffer());
  const ext = jenisBerkas(isi);
  if (!ext) throw new GalatApi(415, "Berkas harus berupa foto JPG atau PNG.", "bukan_foto");

  const path = `${folder}/${ctx.pegawai.id}/${randomUUID()}.${ext}`;
  const { error } = await ctx.admin.storage
    .from("fieldops-media")
    .upload(path, isi, { contentType: ext === "jpg" ? "image/jpeg" : "image/png", upsert: false });
  if (error) throw new GalatApi(500, "Foto gagal disimpan. Coba lagi.", "simpan_gagal");
  return NextResponse.json({ ok: true, path });
});
