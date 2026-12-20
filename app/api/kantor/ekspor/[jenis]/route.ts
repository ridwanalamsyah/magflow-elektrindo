import { EKSPOR } from "@/lib/server/ekspor";
import { bacaKonteks, GalatApi, punyaPeranGlobal, tangani, wajibInternal, wajibPeran } from "@/lib/server/konteks";
import { buatXlsx, responsXlsx } from "@/lib/server/xlsx";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** GET /api/kantor/ekspor/[jenis]?… — unduh data halaman Panel Kantor sebagai berkas Excel (.xlsx). */
export const GET = tangani(async (req: Request, context: { params: Promise<{ jenis: string }> }) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  const { jenis } = await context.params;
  const def = Object.hasOwn(EKSPOR, jenis) ? EKSPOR[jenis] : undefined;
  if (!def) throw new GalatApi(404, "Jenis ekspor tidak dikenal.", "tidak_ada");
  if (def.global ? !punyaPeranGlobal(ctx, def.peran) : false) throw new GalatApi(403, "Anda tidak punya hak untuk tindakan ini.", "tanpa_hak");
  wajibPeran(ctx, def.peran);
  const hasil = await def.muat(ctx, new URL(req.url).searchParams);
  const { data: profil } = await ctx.admin.from("profil_perusahaan").select("nama").maybeSingle();
  const isi = await buatXlsx({
    perusahaan: (profil?.nama as string) || "PT. Magflow Elektrindo Persada",
    judul: hasil.judul,
    keterangan: hasil.keterangan,
    lembar: hasil.lembar,
  });
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "EKSPOR_EXCEL", tabel: jenis, data_baru: { berkas: hasil.berkas } });
  return responsXlsx(isi, hasil.berkas);
});
