import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { bacaKonteks, galatDb, GalatApi, tangani, wajibInternal, wajibPeran } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

const JENIS_BERKAS = new Map([
  ["application/pdf", "pdf"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
]);
const JENIS_ARSIP = z.enum(["po_klien", "faktur_pajak", "bapp", "progres", "bukti_transfer", "kontrak", "surat", "lainnya", "ttd"]);
const uuidOpsional = z.union([z.string().uuid(), z.literal("")]).transform((v) => v || null);

/** Cek isi berkas sesuai jenisnya (tidak percaya Content-Type dari peramban). */
function cocokIsi(b: Uint8Array, mime: string) {
  if (mime === "application/pdf") return b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;
  if (mime === "image/png") return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  return b[0] === 0xff && b[1] === 0xd8;
}

/**
 * POST multipart /api/kantor/arsip — unggah dokumen penagihan (PO klien, faktur pajak,
 * BAPP diteken, bukti transfer, dll) atau gambar cap + tanda tangan direktur (jenis=ttd).
 */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  wajibPeran(ctx, ["finance", "direktur"]);
  const f = await req.formData().catch(() => null);
  if (!f) throw new GalatApi(400, "Data tidak terbaca.", "data_tidak_valid");
  const isian = z
    .object({
      jenis: JENIS_ARSIP,
      judul: z.string().trim().max(200).default(""),
      nomor: z.string().trim().max(80).default(""),
      tanggal: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal("")]).default(""),
      kontrakId: uuidOpsional.default(""),
      invoiceId: uuidOpsional.default(""),
    })
    .safeParse(Object.fromEntries([...f.entries()].filter(([, v]) => typeof v === "string")));
  if (!isian.success) throw new GalatApi(422, "Isian dokumen tidak valid.", "data_tidak_valid");
  const d = isian.data;
  const berkas = f.get("berkas");
  if (!(berkas instanceof File) || berkas.size === 0) throw new GalatApi(422, "Pilih berkas yang akan diunggah.", "isian_tidak_lengkap");
  const ext = JENIS_BERKAS.get(berkas.type);
  if (!ext || (d.jenis === "ttd" && ext === "pdf")) throw new GalatApi(422, d.jenis === "ttd" ? "Cap dan tanda tangan harus gambar PNG atau JPG." : "Berkas harus PDF, JPG, atau PNG.", "data_tidak_valid");
  if (berkas.size > 15 * 1024 * 1024) throw new GalatApi(422, "Ukuran berkas maksimal 15 MB.", "data_tidak_valid");
  const isi = new Uint8Array(await berkas.arrayBuffer());
  if (!cocokIsi(isi, berkas.type)) throw new GalatApi(422, "Isi berkas tidak sesuai jenisnya.", "data_tidak_valid");

  const path = `${d.jenis === "ttd" ? "profil" : "arsip"}/${randomUUID()}.${ext}`;
  const { error: eUp } = await ctx.admin.storage.from("fieldops-media").upload(path, isi, { contentType: berkas.type });
  if (eUp) throw new GalatApi(500, "Berkas gagal diunggah.", "simpan_gagal");

  if (d.jenis === "ttd") {
    const { error } = await ctx.admin.from("profil_perusahaan").update({ ttd_url: path, updated_at: new Date().toISOString() }).eq("id", true);
    if (error) galatDb(error, "Tanda tangan gagal disimpan.");
    await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "PROFIL_TTD", tabel: "profil_perusahaan", data_baru: { path } });
    return NextResponse.json({ ok: true });
  }

  // Termin menentukan kontrak; kontrak menentukan proyek.
  let kontrakId = d.kontrakId;
  if (d.invoiceId) {
    const { data: inv } = await ctx.admin.from("invoices").select("kontrak_id").eq("id", d.invoiceId).maybeSingle();
    if (!inv?.kontrak_id) throw new GalatApi(404, "Tagihan tidak ditemukan.", "tidak_ada");
    kontrakId = inv.kontrak_id as string;
  }
  let projectId: string | null = null;
  if (kontrakId) {
    const { data: k } = await ctx.admin.from("kontrak_klien").select("project_id").eq("id", kontrakId).maybeSingle();
    if (!k) throw new GalatApi(404, "Kontrak tidak ditemukan.", "tidak_ada");
    projectId = (k.project_id as string | null) ?? null;
  }
  const judulBawaan: Record<string, string> = {
    po_klien: "PO klien bertanda tangan",
    faktur_pajak: "Faktur Pajak",
    bapp: "BAPP bertanda tangan",
    progres: "Lembar progres bertanda tangan",
    bukti_transfer: "Bukti transfer",
    kontrak: "Kontrak",
    surat: "Surat",
    lainnya: "Dokumen",
  };
  const { data: row, error } = await ctx.admin
    .from("arsip_dokumen")
    .insert({
      kontrak_id: kontrakId,
      invoice_id: d.invoiceId,
      project_id: projectId,
      jenis: d.jenis,
      judul: d.judul || berkas.name.replace(/\.[^.]+$/, "").slice(0, 200) || judulBawaan[d.jenis],
      nomor: d.nomor || null,
      tanggal: d.tanggal || null,
      file_url: path,
      mime: berkas.type,
      ukuran: berkas.size,
      dibuat_oleh: ctx.pegawai.id,
    })
    .select("id")
    .single();
  if (error || !row) galatDb(error, "Dokumen gagal disimpan.");
  if (d.jenis === "faktur_pajak" && d.invoiceId && d.nomor) await ctx.admin.from("invoices").update({ nomor_faktur: d.nomor }).eq("id", d.invoiceId);
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "ARSIP_UNGGAH", tabel: "arsip_dokumen", data_baru: { id: row.id, jenis: d.jenis } });
  return NextResponse.json({ ok: true, id: row.id });
});

/** GET /api/kantor/arsip?id=… — buka berkas arsip lewat tautan bertanda tangan 5 menit. */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  wajibPeran(ctx, ["pm", "finance", "direktur"]);
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!z.string().uuid().safeParse(id).success) throw new GalatApi(400, "Dokumen tidak valid.", "data_tidak_valid");
  const { data: a } = await ctx.admin.from("arsip_dokumen").select("file_url, project_id").eq("id", id).maybeSingle();
  if (!a) throw new GalatApi(404, "Dokumen tidak ditemukan.", "tidak_ada");
  // PM hanya membuka arsip proyek yang dipegangnya.
  const global = ctx.peran.some((p) => p.project_id === null && (p.role === "finance" || p.role === "direktur"));
  if (!global && !ctx.peran.some((p) => p.role === "pm" && (p.project_id === null || p.project_id === a.project_id))) throw new GalatApi(403, "Anda tidak punya akses ke dokumen ini.", "tanpa_hak");
  const { data, error } = await ctx.admin.storage.from("fieldops-media").createSignedUrl(a.file_url as string, 300);
  if (error || !data?.signedUrl) throw new GalatApi(404, "Berkas tidak ditemukan.", "tidak_ada");
  return NextResponse.redirect(new URL(data.signedUrl, req.url), 302);
});
