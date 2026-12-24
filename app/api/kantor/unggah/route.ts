import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ambilBinding } from "@/lib/cloudflare/env";
import { bacaKonteks, galatDb, GalatApi, punyaPeranGlobal, tangani, wajibInternal, wajibPeran } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

const JENIS = new Map([
  ["application/pdf", "pdf"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
]);

const MAKS_FOTO = 12;

const INVESTOR = {
  "investor-perjanjian": ["investors", "perjanjian_url"],
  "investor-setoran": ["investor_deposits", "bukti_url"],
  "investor-bagi": ["investor_payouts", "bukti_url"],
} as const;

function cocokIsi(b: Uint8Array, mime: string) {
  if (mime === "application/pdf") return b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;
  if (mime === "image/png") return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  return b[0] === 0xff && b[1] === 0xd8;
}

const SKEMA = z.discriminatedUnion("tujuan", [
  z.object({
    tujuan: z.literal("dokproyek"),
    projectId: z.guid(),
    jenis: z.enum(["as_built", "gambar", "manual", "sertifikat", "lainnya"]),
    judul: z.string().trim().min(2).max(200),
    tampilKlien: z.enum(["ya", ""]).optional(),
  }),
  z.object({ tujuan: z.literal("jaminan"), id: z.guid() }),
  z.object({ tujuan: z.literal("foto-proyek"), id: z.guid() }),
  z.object({ tujuan: z.literal("investor-perjanjian"), id: z.guid() }),
  z.object({ tujuan: z.literal("investor-setoran"), id: z.guid() }),
  z.object({ tujuan: z.literal("investor-bagi"), id: z.guid() }),
]);

/**
 * POST multipart /api/kantor/unggah — unggah berkas PDF/JPG/PNG (maks 15 MB) untuk:
 * - tujuan=dokproyek: dokumen proyek (as-built, gambar, manual) yang bisa tampil di Portal Klien;
 * - tujuan=foto-proyek: foto proyek di Panel Kantor (JPG/PNG, paling banyak 12);
 * - tujuan=jaminan: salinan bank garansi / polis asuransi;
 * - tujuan=investor-…: perjanjian, bukti setoran, dan bukti transfer bagi hasil (hanya finance dan direktur global).
 */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  const f = await req.formData().catch(() => null);
  if (!f) throw new GalatApi(400, "Data tidak terbaca.", "data_tidak_valid");
  const p = SKEMA.safeParse(Object.fromEntries([...f.entries()].filter(([, v]) => typeof v === "string")));
  if (!p.success) throw new GalatApi(422, "Isian belum lengkap.", "data_tidak_valid");
  const d = p.data;
  if (d.tujuan === "dokproyek") wajibPeran(ctx, ["pm", "site_lead", "direktur"], d.projectId);
  else if (d.tujuan === "foto-proyek") {
    wajibPeran(ctx, ["pm", "site_lead", "direktur"], d.id);
    const { data: ada } = await ctx.admin.from("projects").select("id, foto").eq("id", d.id).maybeSingle();
    if (!ada) throw new GalatApi(404, "Proyek tidak ditemukan.", "tidak_ada");
    if (((ada.foto as string[] | null) ?? []).length >= MAKS_FOTO) throw new GalatApi(422, `Paling banyak ${MAKS_FOTO} foto per proyek. Hapus salah satu dulu.`, "data_tidak_valid");
  } else if (d.tujuan === "jaminan") wajibPeran(ctx, ["finance", "direktur"]);
  else {
    if (!punyaPeranGlobal(ctx, ["finance", "direktur"])) throw new GalatApi(403, "Anda tidak punya hak untuk tindakan ini.", "tanpa_hak");
    const [tabel, kolom] = INVESTOR[d.tujuan];
    const { data: ada } = await ctx.admin.from(tabel).select("*").eq("id", d.id).maybeSingle();
    if (!ada) throw new GalatApi(404, "Data tidak ditemukan.", "tidak_ada");
    // Berkas yang sudah ada adalah bukti; menggantinya keputusan direktur.
    if (ada[kolom] && !punyaPeranGlobal(ctx, ["direktur"])) throw new GalatApi(403, "Berkas yang sudah ada hanya bisa diganti direktur.", "tanpa_hak");
  }

  const berkas = f.get("berkas");
  if (!(berkas instanceof File) || berkas.size === 0) throw new GalatApi(422, "Pilih berkas yang akan diunggah.", "isian_tidak_lengkap");
  const ext = JENIS.get(berkas.type);
  if (!ext) throw new GalatApi(422, "Berkas harus PDF, JPG, atau PNG.", "data_tidak_valid");
  if (d.tujuan === "foto-proyek" && ext === "pdf") throw new GalatApi(422, "Foto harus JPG atau PNG.", "data_tidak_valid");
  if (berkas.size > 15 * 1024 * 1024) throw new GalatApi(422, "Ukuran berkas maksimal 15 MB.", "data_tidak_valid");
  const isi = new Uint8Array(await berkas.arrayBuffer());
  if (!cocokIsi(isi, berkas.type)) throw new GalatApi(422, "Isi berkas tidak sesuai jenisnya.", "data_tidak_valid");

  const path = `${d.tujuan}/${randomUUID()}.${ext}`;
  const { error: eUp } = await ctx.admin.storage.from("fieldops-media").upload(path, isi, { contentType: berkas.type });
  if (eUp) throw new GalatApi(500, "Berkas gagal diunggah.", "simpan_gagal");

  if (d.tujuan === "dokproyek") {
    const { data, error } = await ctx.admin
      .from("project_documents")
      .insert({ project_id: d.projectId, jenis: d.jenis, judul: d.judul, file_url: path, tampil_klien: d.tampilKlien === "ya", dibuat_oleh: ctx.pegawai.id })
      .select("id")
      .single();
    if (error || !data) galatDb(error, "Dokumen gagal disimpan.");
    return NextResponse.json({ ok: true, id: data!.id });
  }
  if (d.tujuan === "foto-proyek") {
    // Ditambahkan langsung di database supaya beberapa foto yang diunggah bersamaan tidak saling menimpa.
    const { db } = await ambilBinding();
    const r = await db.prepare("UPDATE projects SET foto = json_insert(foto, '$[#]', ?2) WHERE id = ?1 AND json_array_length(foto) < ?3").bind(d.id, path, MAKS_FOTO).run();
    if (!r.meta?.changes) {
      await ctx.admin.storage.from("fieldops-media").remove([path]);
      throw new GalatApi(422, `Paling banyak ${MAKS_FOTO} foto per proyek.`, "data_tidak_valid");
    }
    return NextResponse.json({ ok: true, id: d.id });
  }
  if (d.tujuan !== "jaminan") {
    const [tabel, kolom] = INVESTOR[d.tujuan];
    const { error } = await ctx.admin.from(tabel).update({ [kolom]: path }).eq("id", d.id);
    if (error) galatDb(error, "Berkas gagal disimpan.");
    await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "INVESTOR_BERKAS", tabel, data_baru: { id: d.id, path } });
    return NextResponse.json({ ok: true, id: d.id });
  }
  const { error } = await ctx.admin.from("guarantees").update({ file_url: path }).eq("id", d.id);
  if (error) galatDb(error, "Berkas jaminan gagal disimpan.");
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "JAMINAN_BERKAS", tabel: "guarantees", data_baru: { id: d.id, path } });
  return NextResponse.json({ ok: true, id: d.id });
});
