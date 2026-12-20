import { bacaKonteks, GalatApi, tangani } from "@/lib/server/konteks";
import { DOKUMEN, muatProfil } from "@/lib/server/dokumen-resmi";
import { buatDokumenResmi, namaPdf, responsPdf } from "@/lib/server/pdf-dokumen";
import { buatDokumen } from "@/lib/server/pdf-tagihan";
import { muatTagihan } from "@/lib/server/tagihan-data";

export const dynamic = "force-dynamic";

/**
 * GET /api/dokumen/{jenis}/{id}[?unduh=1][&bulan=YYYY-MM]
 * Dokumen resmi berkop dalam PDF: penawaran, po, bast, surat_jalan, insiden, proyek, plts, invoice.
 * Dipakai Panel Kantor dan Portal Klien; hak akses diperiksa per jenis dan per proyek.
 */
export const GET = tangani(async (req: Request, context: { params: Promise<{ jenis: string; id: string }> }) => {
  const ctx = await bacaKonteks(req);
  const { jenis, id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new GalatApi(400, "Dokumen tidak valid.", "data_tidak_valid");
  const u = new URL(req.url);
  const unduh = !!u.searchParams.get("unduh");

  // Invoice termin untuk klien di portal (kantor memakai /api/kantor/tagihan/{id}/pdf).
  if (jenis === "invoice") {
    const { data: inv } = await ctx.admin.from("invoices").select("id, nomor, project_id, status").eq("id", id).maybeSingle();
    if (!inv || inv.status === "draf") throw new GalatApi(404, "Invoice tidak ditemukan.", "tidak_ada");
    const boleh =
      ctx.peran.some((p) => p.role === "klien" && p.project_id === inv.project_id) ||
      (ctx.pegawai.jenis === "internal" && ctx.peran.some((p) => ["finance", "direktur"].includes(p.role) && p.project_id === null));
    if (!boleh) throw new GalatApi(403, "Anda tidak punya akses ke invoice ini.", "tanpa_hak");
    const { data } = await muatTagihan(ctx.admin, id);
    return responsPdf(await buatDokumen(data, "invoice"), namaPdf("Invoice", inv.nomor as string), unduh);
  }

  const def = Object.hasOwn(DOKUMEN, jenis) ? DOKUMEN[jenis] : undefined;
  if (!def) throw new GalatApi(404, "Jenis dokumen tidak dikenal.", "tidak_ada");
  if (ctx.pegawai.jenis === "klien" && !def.klien) throw new GalatApi(403, "Dokumen ini hanya untuk internal.", "tanpa_hak");
  const { profil, ttd } = await muatProfil(ctx);
  const hasil = await def.muat(ctx, id, u.searchParams, { klien: ctx.pegawai.jenis === "klien", profil, ttd });
  const isi = await buatDokumenResmi(hasil.dok);
  if (ctx.pegawai.jenis === "internal") {
    await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "CETAK_PDF", tabel: jenis, data_baru: { id, berkas: hasil.berkas } });
  }
  return responsPdf(isi, namaPdf(hasil.berkas), unduh);
});
