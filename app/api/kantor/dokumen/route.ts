import { tanggalSah } from "@/lib/tanggal-sah";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { bacaKonteks, galatDb, GalatApi, tangani, wajibPeran } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

const JENIS = new Map([
  ["application/pdf", "pdf"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
]);

/** POST multipart — unggah dokumen perusahaan (PDF/JPG/PNG ≤ 10 MB) beserta datanya. */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibPeran(ctx, ["hse", "finance", "hr", "direktur"]);
  const f = await req.formData().catch(() => null);
  if (!f) throw new GalatApi(400, "Data tidak terbaca.", "data_tidak_valid");
  const kategori = String(f.get("kategori") ?? "").trim();
  const nama = String(f.get("nama") ?? "").trim();
  const nomor = String(f.get("nomor") ?? "").trim();
  const berlaku = String(f.get("berlakuSampai") ?? "").trim();
  const id = String(f.get("id") ?? "").trim();
  const berkas = f.get("berkas");
  if (!id && (!kategori || !nama || !nomor)) throw new GalatApi(422, "Kategori, nama, dan nomor dokumen wajib diisi.", "isian_tidak_lengkap");
  if (berlaku && !tanggalSah(berlaku)) throw new GalatApi(422, "Tanggal berlaku tidak valid.", "data_tidak_valid");

  let path: string | null = null;
  if (berkas instanceof File && berkas.size > 0) {
    const ext = JENIS.get(berkas.type);
    if (!ext) throw new GalatApi(422, "Berkas harus PDF, JPG, atau PNG.", "data_tidak_valid");
    if (berkas.size > 10 * 1024 * 1024) throw new GalatApi(422, "Ukuran berkas maksimal 10 MB.", "data_tidak_valid");
    path = `dokumen/${randomUUID()}.${ext}`;
    const { error } = await ctx.admin.storage.from("fieldops-media").upload(path, Buffer.from(await berkas.arrayBuffer()), { contentType: berkas.type });
    if (error) throw new GalatApi(500, "Berkas gagal diunggah.", "simpan_gagal");
  }

  if (id) {
    if (!path) throw new GalatApi(422, "Pilih berkas yang akan diunggah.", "isian_tidak_lengkap");
    const { error } = await ctx.admin.from("company_documents").update({ file_url: path, ...(berlaku ? { berlaku_sampai: berlaku } : {}) }).eq("id", id);
    if (error) galatDb(error, "Dokumen gagal diperbarui.");
    return NextResponse.json({ ok: true, id });
  }
  const { data, error } = await ctx.admin
    .from("company_documents")
    .insert({ kategori, nama, nomor, berlaku_sampai: berlaku || null, file_url: path })
    .select("id")
    .single();
  if (error || !data) galatDb(error, "Dokumen gagal disimpan.");
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "DOKUMEN_UNGGAH", tabel: "company_documents", data_baru: { id: data.id, nama } });
  return NextResponse.json({ ok: true, id: data.id });
});
