import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import { kabari, penerimaProyek } from "@/lib/server/aksi-hp";
import { cekBatasLajuPersisten } from "@/lib/server/batas-laju";
import { bacaKonteks, galatDb, GalatApi, punyaPeran, tangani } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

const MAKS_BYTE = 10 * 1024 * 1024;
const MAKS_FOTO_TIKET = 4;
const SKEMA = z.discriminatedUnion("tujuan", [
  z.object({ tujuan: z.literal("bukti"), invoiceId: z.string().uuid(), tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
  z.object({ tujuan: z.literal("tiket"), tiketId: z.string().uuid() }),
]);

function jenisBerkas(b: Uint8Array): { ext: "jpg" | "png" | "pdf"; mime: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { ext: "png", mime: "image/png" };
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return { ext: "pdf", mime: "application/pdf" };
  return null;
}

/**
 * POST multipart /api/portal/unggah — berkas dari klien:
 * - tujuan=bukti: bukti transfer untuk satu tagihan, masuk arsip dan dikabarkan ke bagian keuangan;
 * - tujuan=tiket: foto gangguan (maksimal 4) pada tiket milik proyeknya.
 */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  if (!(await cekBatasLajuPersisten(`portal-unggah:${ctx.pegawai.id}`, 30))) throw new GalatApi(429, "Terlalu banyak unggahan. Tunggu 10 menit.", "terlalu_sering");
  const f = await req.formData().catch(() => null);
  if (!f) throw new GalatApi(400, "Data tidak terbaca.", "data_tidak_valid");
  const p = SKEMA.safeParse(Object.fromEntries([...f.entries()].filter(([, v]) => typeof v === "string")));
  if (!p.success) throw new GalatApi(422, "Isian belum lengkap.", "data_tidak_valid");
  const d = p.data;
  const daftar = f.getAll("berkas").filter((b): b is File => b instanceof File && b.size > 0);
  if (!daftar.length) throw new GalatApi(422, "Pilih berkasnya dulu.", "isian_tidak_lengkap");

  const siap: { isi: Uint8Array; ext: string; mime: string }[] = [];
  for (const b of daftar.slice(0, MAKS_FOTO_TIKET)) {
    if (b.size > MAKS_BYTE) throw new GalatApi(413, "Ukuran berkas maksimal 10 MB.", "data_tidak_valid");
    const isi = new Uint8Array(await b.arrayBuffer());
    const j = jenisBerkas(isi);
    if (!j || (d.tujuan === "tiket" && j.ext === "pdf")) throw new GalatApi(415, d.tujuan === "tiket" ? "Foto harus JPG atau PNG." : "Berkas harus PDF, JPG, atau PNG.", "data_tidak_valid");
    siap.push({ isi, ...j });
  }
  const simpan = async (folder: string, x: (typeof siap)[number]) => {
    const path = `${folder}/${ctx.pegawai.id}/${randomUUID()}.${x.ext}`;
    const { error } = await ctx.admin.storage.from("fieldops-media").upload(path, x.isi, { contentType: x.mime });
    if (error) throw new GalatApi(500, "Berkas gagal diunggah. Coba lagi.", "simpan_gagal");
    return path;
  };

  if (d.tujuan === "bukti") {
    const { data: inv } = await ctx.admin.from("invoices").select("id, nomor, nominal, status, project_id, kontrak_id").eq("id", d.invoiceId).maybeSingle();
    if (!inv?.project_id || inv.status === "draf" || !punyaPeran(ctx, ["klien", "finance", "direktur"], inv.project_id as string)) throw new GalatApi(404, "Tagihan tidak ditemukan.", "tidak_ada");
    if (inv.status === "lunas") throw new GalatApi(409, "Tagihan ini sudah lunas.", "konflik");
    const x = siap[0];
    const path = await simpan("bukti", x);
    const { data: row, error } = await ctx.admin
      .from("arsip_dokumen")
      .insert({
        kontrak_id: inv.kontrak_id ?? null,
        invoice_id: inv.id,
        project_id: inv.project_id,
        jenis: "bukti_transfer",
        judul: `Bukti transfer ${inv.nomor}`,
        tanggal: d.tanggal,
        file_url: path,
        mime: x.mime,
        ukuran: x.isi.byteLength,
        dibuat_oleh: ctx.pegawai.id,
      })
      .select("id")
      .single();
    if (error || !row) galatDb(error, "Bukti transfer gagal disimpan.");
    const ke = await penerimaProyek(ctx.admin, inv.project_id as string, ["finance", "direktur"]);
    await kabari(ctx, ke, "tugas", "Bukti transfer dari klien", `${ctx.pegawai.nama} mengirim bukti untuk ${inv.nomor} (${formatRupiah(Number(inv.nominal))}), transfer ${formatTanggalPendek(d.tanggal)}. Cocokkan dengan mutasi, lalu tandai lunas.`, "/kantor/keuangan");
    return NextResponse.json({ ok: true, id: row!.id });
  }

  const { data: t } = await ctx.admin.from("service_tickets").select("id, project_id, foto, status").eq("id", d.tiketId).maybeSingle();
  if (!t?.project_id || !punyaPeran(ctx, ["klien", "pm", "direktur"], t.project_id as string)) throw new GalatApi(404, "Tiket tidak ditemukan.", "tidak_ada");
  if (t.status === "selesai") throw new GalatApi(409, "Tiket sudah selesai.", "konflik");
  const lama = (t.foto as string[] | null) ?? [];
  if (lama.length + siap.length > MAKS_FOTO_TIKET) throw new GalatApi(422, `Satu tiket memuat paling banyak ${MAKS_FOTO_TIKET} foto.`, "data_tidak_valid");
  const baru: string[] = [];
  for (const x of siap) baru.push(await simpan("tiket", x));
  const { error } = await ctx.admin.from("service_tickets").update({ foto: [...lama, ...baru] }).eq("id", t.id);
  if (error) galatDb(error, "Foto gagal ditempelkan ke tiket.");
  return NextResponse.json({ ok: true, jumlah: lama.length + baru.length });
});
