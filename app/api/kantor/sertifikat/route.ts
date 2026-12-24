import { tanggalSah } from "@/lib/tanggal-sah";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { bacaKonteks, galatDb, GalatApi, tangani, wajibPeran } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

const JENIS_BERKAS = new Map([
  ["application/pdf", "pdf"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
]);
const UUID = /^[0-9a-f-]{36}$/i;

/**
 * POST multipart — tambah sertifikat karyawan (tanpa `id`) atau ubah yang ada (`id`).
 * Isian: employeeId, jenis, nomor, berlakuSampai, berkas (PDF/JPG/PNG ≤ 10 MB, opsional). HR/HSE/Direktur.
 */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibPeran(ctx, ["hr", "hse", "direktur"]);
  const f = await req.formData().catch(() => null);
  if (!f) throw new GalatApi(400, "Data tidak terbaca.", "data_tidak_valid");
  const ambilTeks = (k: string, maks: number) => String(f.get(k) ?? "").trim().slice(0, maks);
  const id = ambilTeks("id", 36);
  const employeeId = ambilTeks("employeeId", 36);
  const jenis = ambilTeks("jenis", 120);
  const nomor = ambilTeks("nomor", 120);
  const berlaku = ambilTeks("berlakuSampai", 10);
  const berkas = f.get("berkas");

  if (id && !UUID.test(id)) throw new GalatApi(422, "Sertifikat tidak dikenal.", "data_tidak_valid");
  if (!UUID.test(employeeId)) throw new GalatApi(422, "Karyawan tidak dikenal.", "data_tidak_valid");
  if (!jenis) throw new GalatApi(422, "Jenis sertifikat wajib diisi.", "isian_tidak_lengkap");
  if (!tanggalSah(berlaku)) throw new GalatApi(422, "Isi tanggal berlaku sampai.", "isian_tidak_lengkap");

  const { data: emp } = await ctx.admin.from("employees").select("id, nama").eq("id", employeeId).eq("jenis", "internal").maybeSingle();
  if (!emp) throw new GalatApi(404, "Karyawan tidak ditemukan.", "tidak_ada");
  let lama: { file_url: string | null } | null = null;
  if (id) {
    const { data } = await ctx.admin.from("certificates").select("id, file_url").eq("id", id).eq("employee_id", employeeId).maybeSingle();
    if (!data) throw new GalatApi(404, "Sertifikat tidak ditemukan.", "tidak_ada");
    lama = data as { file_url: string | null };
  }

  let path: string | null = null;
  if (berkas instanceof File && berkas.size > 0) {
    const ext = JENIS_BERKAS.get(berkas.type);
    if (!ext) throw new GalatApi(422, "Berkas harus PDF, JPG, atau PNG.", "data_tidak_valid");
    if (berkas.size > 10 * 1024 * 1024) throw new GalatApi(422, "Ukuran berkas maksimal 10 MB.", "data_tidak_valid");
    path = `sertifikat/${employeeId}/${randomUUID()}.${ext}`;
    const { error } = await ctx.admin.storage.from("fieldops-media").upload(path, Buffer.from(await berkas.arrayBuffer()), { contentType: berkas.type });
    if (error) throw new GalatApi(500, "Berkas gagal diunggah.", "simpan_gagal");
  }

  const nilai = { jenis, nomor: nomor || null, berlaku_sampai: berlaku, ...(path ? { file_url: path } : {}) };
  if (id) {
    const { error } = await ctx.admin.from("certificates").update(nilai).eq("id", id);
    if (error) galatDb(error, "Sertifikat gagal diperbarui.");
    if (path && lama?.file_url) await ctx.admin.storage.from("fieldops-media").remove([lama.file_url]);
  } else {
    const { error } = await ctx.admin.from("certificates").insert({ employee_id: employeeId, ...nilai });
    if (error) galatDb(error, "Sertifikat gagal disimpan.");
  }
  await ctx.admin.from("audit_log").insert({
    aktor_id: ctx.pegawai.id,
    aksi: id ? "SERTIFIKAT_UBAH" : "SERTIFIKAT_TAMBAH",
    tabel: "certificates",
    data_baru: { employee_id: employeeId, jenis, berlaku_sampai: berlaku },
  });
  return NextResponse.json({ ok: true });
});
