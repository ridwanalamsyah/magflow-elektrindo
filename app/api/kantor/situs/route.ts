import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { bacaKonteks, galatDb, GalatApi, tangani, wajibInternal, wajibPeran, type Konteks } from "@/lib/server/konteks";
import { PROYEK_LIST } from "@/components/situs/data";
import { WILAYAH } from "@/components/situs/wilayah";
import { KONTEN_BAWAAN, type KontenSitus } from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";

/** Peran yang boleh mengedit situs publik. */
const PERAN_SITUS = ["direktur", "hr"] as const;

const JENIS = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["video/mp4", "mp4"],
  ["application/pdf", "pdf"],
]);
function cocokIsi(b: Uint8Array, mime: string) {
  if (mime === "image/png") return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (mime === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8;
  if (mime === "application/pdf") return String.fromCharCode(...b.slice(0, 5)) === "%PDF-";
  if (mime === "image/webp") return String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP";
  return String.fromCharCode(...b.slice(4, 8)) === "ftyp";
}

const teks = (n: number) => z.string().trim().max(n);
const KONTEN = z.discriminatedUnion("kunci", [
  z.object({ kunci: z.literal("hero"), nilai: z.object(Object.fromEntries(Object.keys(KONTEN_BAWAAN.hero).map((k) => [k, teks(400).optional()]))) }),
  z.object({ kunci: z.literal("pernyataan"), nilai: z.object({ id: teks(600).optional(), en: teks(600).optional() }) }),
  z.object({ kunci: z.literal("kontak"), nilai: z.object({ wa: z.string().trim().regex(/^\d{9,15}$/, "Nomor WA hanya angka, mis. 6281210616143").optional().or(z.literal("")), telepon: teks(40).optional(), email: teks(120).optional(), alamat: teks(300).optional() }) }),
]);
const PROYEK = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  kategori: z.enum(["hv", "solar", "maint", "install", "ongoing"]),
  judulId: z.string().trim().min(3).max(200),
  judulEn: teks(200).optional().nullable(),
  deskId: teks(1500).optional().nullable(),
  deskEn: teks(1500).optional().nullable(),
  klien: teks(160).optional().nullable(),
  tahun: teks(20).optional().nullable(),
  label: teks(40).optional().nullable(),
  tagsTeks: teks(300).optional().nullable(),
  urutan: z.coerce.number().int().min(0).max(999).optional(),
  sorotan: z.boolean().optional(),
  tampil: z.boolean().optional(),
  wilayah: z.enum(["", ...WILAYAH.map((w) => w.id)] as [string, ...string[]]).optional(),
  kebutuhan: teks(1500).optional().nullable(),
  hasil: teks(1500).optional().nullable(),
  bawaanId: z.enum(["", ...PROYEK_LIST.map((x) => x.id)] as [string, ...string[]]).optional(),
});
const ISI = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  jenis: z.enum(["kabar", "tim", "kutipan"]),
  judul: z.string().trim().min(2, "Isi minimal 2 huruf.").max(160),
  isi: teks(600).optional(),
  keterangan: teks(160).optional(),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal belum benar.").optional().or(z.literal("")),
  urutan: z.coerce.number().int().min(0).max(999).optional(),
});
const AKSI = z.discriminatedUnion("aksi", [
  z.object({ aksi: z.literal("konten"), data: KONTEN }),
  z.object({ aksi: z.literal("proyek_simpan"), data: PROYEK }),
  z.object({ aksi: z.literal("proyek_hapus"), data: z.object({ id: z.string().uuid() }) }),
  z.object({ aksi: z.literal("proyek_tampil"), data: z.object({ id: z.string().uuid(), tampil: z.boolean() }) }),
  z.object({ aksi: z.literal("isi_simpan"), data: ISI }),
  z.object({ aksi: z.literal("isi_hapus"), data: z.object({ id: z.string().uuid() }) }),
  z.object({ aksi: z.literal("isi_tampil"), data: z.object({ id: z.string().uuid(), tampil: z.boolean() }) }),
  z.object({ aksi: z.literal("konten_reset"), data: z.object({ kunci: z.enum(["hero", "pernyataan", "kontak", "dokumen"]) }) }),
]);

async function audit(ctx: Konteks, aksi: string, data: unknown) {
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi, tabel: "situs", data_baru: data });
}

async function simpanKonten(ctx: Konteks, kunci: keyof KontenSitus, tambahan: Record<string, string>) {
  const { data: ada } = await ctx.admin.from("site_content").select("nilai").eq("kunci", kunci).maybeSingle();
  const nilai = { ...((ada?.nilai as Record<string, string>) ?? {}), ...tambahan };
  const { error } = await ctx.admin.from("site_content").upsert({ kunci, nilai, diubah_oleh: ctx.pegawai.id, updated_at: new Date().toISOString() }, { onConflict: "kunci" });
  if (error) galatDb(error, "Konten gagal disimpan.");
}

/**
 * POST /api/kantor/situs
 * - JSON {aksi, data}: simpan konten (hero/pernyataan/kontak) dan kelola proyek portofolio.
 * - multipart (berkas + tujuan=hero_video|hero_poster|proyek|proyek_sebelum|isi|compro + id): unggah foto/video situs.
 */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  wajibPeran(ctx, [...PERAN_SITUS]);

  if ((req.headers.get("content-type") ?? "").startsWith("multipart/")) {
    const f = await req.formData();
    const tujuan = String(f.get("tujuan") ?? "");
    const berkas = f.get("berkas");
    if (!(berkas instanceof File) || !berkas.size) throw new GalatApi(422, "Pilih berkas.", "isian_tidak_lengkap");
    const ext = JENIS.get(berkas.type);
    if (!ext) throw new GalatApi(422, "Berkas harus JPG, PNG, WEBP, video MP4, atau PDF.", "data_tidak_valid");
    const video = ext === "mp4";
    const pdf = ext === "pdf";
    if (pdf !== (tujuan === "compro")) throw new GalatApi(422, tujuan === "compro" ? "Company profile harus berupa PDF." : "Pilih foto (JPG/PNG/WEBP).", "data_tidak_valid");
    if (!pdf && video !== (tujuan === "hero_video")) throw new GalatApi(422, tujuan === "hero_video" ? "Video latar harus MP4." : "Pilih foto (JPG/PNG/WEBP).", "data_tidak_valid");
    const batas = video || pdf ? 20 : 8;
    if (berkas.size > batas * 1024 * 1024) throw new GalatApi(422, `Ukuran maksimal ${batas} MB.`, "data_tidak_valid");
    const isi = new Uint8Array(await berkas.arrayBuffer());
    if (!cocokIsi(isi, berkas.type)) throw new GalatApi(422, "Isi berkas tidak sesuai jenisnya.", "data_tidak_valid");
    const path = `situs/${randomUUID()}.${ext}`;
    const { error: eUp } = await ctx.admin.storage.from("fieldops-media").upload(path, isi, { contentType: berkas.type });
    if (eUp) throw new GalatApi(500, "Berkas gagal diunggah.", "simpan_gagal");

    if (tujuan === "hero_video") {
      // Gambar awal ikut diganti dengan bingkai pertama video baru; bila tidak ada, dikosongkan agar tidak menampilkan gambar video lama.
      const bingkai = f.get("bingkai");
      let poster = "";
      if (bingkai instanceof File && bingkai.size && bingkai.size <= 8 * 1024 * 1024) {
        const b = new Uint8Array(await bingkai.arrayBuffer());
        const p = `situs/${randomUUID()}.jpg`;
        if (cocokIsi(b, "image/jpeg") && !(await ctx.admin.storage.from("fieldops-media").upload(p, b, { contentType: "image/jpeg" })).error) poster = p;
      }
      await simpanKonten(ctx, "hero", { video: path, poster });
    }
    else if (tujuan === "hero_poster") await simpanKonten(ctx, "hero", { poster: path });
    else if (tujuan === "compro") await simpanKonten(ctx, "dokumen", { compro: path });
    else if (tujuan === "proyek" || tujuan === "proyek_sebelum" || tujuan === "isi") {
      const id = String(f.get("id") ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(id)) throw new GalatApi(400, "Data tidak valid.", "data_tidak_valid");
      const { data: kena, error } = await ctx.admin
        .from(tujuan === "isi" ? "site_isi" : "site_projects")
        .update(tujuan === "proyek_sebelum" ? { foto_sebelum: path } : { foto_url: path })
        .eq("id", id)
        .select("id")
        .maybeSingle();
      if (error) galatDb(error, "Foto gagal disimpan.");
      if (!kena) throw new GalatApi(404, "Data sudah tidak ada.", "tidak_ditemukan");
    } else throw new GalatApi(400, "Tujuan unggah tidak dikenal.", "data_tidak_valid");
    await audit(ctx, "SITUS_UNGGAH", { tujuan, path });
    return NextResponse.json({ ok: true, path });
  }

  const p = AKSI.safeParse(await req.json().catch(() => null));
  if (!p.success) throw new GalatApi(422, p.error.issues[0]?.message ?? "Isian belum lengkap.", "data_tidak_valid");
  const { aksi, data } = p.data;

  if (aksi === "konten") {
    const bersih = Object.fromEntries(Object.entries(data.nilai).filter(([, v]) => typeof v === "string")) as Record<string, string>;
    await simpanKonten(ctx, data.kunci, bersih);
    await audit(ctx, "SITUS_KONTEN", data);
    return NextResponse.json({ ok: true });
  }
  if (aksi === "konten_reset") {
    await ctx.admin.from("site_content").delete().eq("kunci", data.kunci);
    await audit(ctx, "SITUS_RESET", data);
    return NextResponse.json({ ok: true });
  }
  if (aksi === "proyek_simpan") {
    const baris = {
      kategori: data.kategori,
      judul_id: data.judulId,
      judul_en: data.judulEn || null,
      desk_id: data.deskId ?? "",
      desk_en: data.deskEn || null,
      klien: data.klien ?? "",
      tahun: data.tahun ?? "",
      label: data.label ?? "",
      tags: (data.tagsTeks ?? "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 8),
      urutan: data.urutan ?? 0,
      sorotan: data.sorotan ?? false,
      wilayah: data.wilayah ?? "",
      kebutuhan: data.kebutuhan ?? "",
      hasil: data.hasil ?? "",
      bawaan_id: data.bawaanId || null,
      ...(data.tampil === undefined ? {} : { tampil: data.tampil }),
    };
    const q = data.id ? ctx.admin.from("site_projects").update(baris).eq("id", data.id).select("id").single() : ctx.admin.from("site_projects").insert(baris).select("id").single();
    const { data: r, error } = await q;
    if (error || !r) galatDb(error, "Proyek gagal disimpan.");
    await audit(ctx, data.id ? "SITUS_PROYEK_UBAH" : "SITUS_PROYEK_TAMBAH", { id: r!.id, judul: data.judulId });
    return NextResponse.json({ ok: true, id: r!.id });
  }
  if (aksi === "isi_simpan") {
    if (data.jenis !== "tim" && !data.isi) throw new GalatApi(422, "Isi teksnya dulu.", "isian_tidak_lengkap");
    const baris = { jenis: data.jenis, judul: data.judul, isi: data.isi ?? "", keterangan: data.keterangan ?? "", urutan: data.urutan ?? 0, ...(data.tanggal ? { tanggal: data.tanggal } : {}) };
    const q = data.id ? ctx.admin.from("site_isi").update(baris).eq("id", data.id).select("id").single() : ctx.admin.from("site_isi").insert(baris).select("id").single();
    const { data: r, error } = await q;
    if (error || !r) galatDb(error, "Gagal disimpan.");
    await audit(ctx, data.id ? "SITUS_ISI_UBAH" : "SITUS_ISI_TAMBAH", { id: r!.id, jenis: data.jenis, judul: data.judul });
    return NextResponse.json({ ok: true, id: r!.id });
  }
  if (aksi === "isi_tampil") {
    const { error } = await ctx.admin.from("site_isi").update({ tampil: data.tampil }).eq("id", data.id);
    if (error) galatDb(error, "Gagal mengubah.");
    return NextResponse.json({ ok: true });
  }
  if (aksi === "isi_hapus") {
    const { error } = await ctx.admin.from("site_isi").delete().eq("id", data.id);
    if (error) galatDb(error, "Gagal dihapus.");
    await audit(ctx, "SITUS_ISI_HAPUS", data);
    return NextResponse.json({ ok: true });
  }
  if (aksi === "proyek_tampil") {
    const { error } = await ctx.admin.from("site_projects").update({ tampil: data.tampil }).eq("id", data.id);
    if (error) galatDb(error, "Gagal mengubah.");
    return NextResponse.json({ ok: true });
  }
  const { error } = await ctx.admin.from("site_projects").delete().eq("id", data.id);
  if (error) galatDb(error, "Proyek gagal dihapus.");
  await audit(ctx, "SITUS_PROYEK_HAPUS", data);
  return NextResponse.json({ ok: true });
});
