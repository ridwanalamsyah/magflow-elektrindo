import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";
import { buatDanSimpanBackup, bacaPaketCadangan, pulihkanDatabase } from "@/lib/server/backup-db";
import { cekBatasLajuPersisten } from "@/lib/server/batas-laju";
import { bacaKonteks, GalatApi, punyaPeranGlobal, tangani, wajibInternal } from "@/lib/server/konteks";
import { cocokkanKode } from "@/lib/server/totp";

export const dynamic = "force-dynamic";

/**
 * POST multipart {berkas, kode, konfirmasi: "PULIHKAN"} — mengganti seluruh isi database dengan cadangan.
 * Butuh direktur, kode dua langkah terbaru, dan kata konfirmasi. Keadaan sekarang disimpan dulu.
 */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  if (!punyaPeranGlobal(ctx, ["direktur"])) throw new GalatApi(403, "Khusus direktur.", "tanpa_hak");
  if (!(await cekBatasLajuPersisten(`pulihkan:${ctx.pegawai.id}`, 5))) throw new GalatApi(429, "Terlalu banyak percobaan. Tunggu 10 menit.", "batas_laju");
  const f = await req.formData().catch(() => null);
  const berkas = f?.get("berkas");
  if (!(berkas instanceof File) || !berkas.size) throw new GalatApi(422, "Pilih berkas cadangan.", "isian_tidak_lengkap");
  if (f?.get("konfirmasi") !== "PULIHKAN") throw new GalatApi(422, "Ketik PULIHKAN untuk melanjutkan.", "isian_tidak_lengkap");
  const { data: t } = await ctx.admin.from("employee_totp").select("rahasia, aktif, dipakai_terakhir").eq("employee_id", ctx.pegawai.id).maybeSingle();
  const langkah = t?.aktif ? await cocokkanKode(t.rahasia as string, String(f?.get("kode") ?? "")) : null;
  if (langkah === null || (t?.dipakai_terakhir != null && langkah <= Number(t.dipakai_terakhir))) throw new GalatApi(422, "Kode dua langkah salah atau sudah dipakai. Tunggu kode berikutnya.", "data_tidak_valid");
  await ctx.admin.from("employee_totp").update({ dipakai_terakhir: langkah }).eq("employee_id", ctx.pegawai.id);

  const paket = await bacaPaketCadangan(new Uint8Array(await berkas.arrayBuffer())).catch(() => null);
  if (!paket) throw new GalatApi(422, "Berkas ini bukan cadangan Panel Kantor atau isinya rusak.", "data_tidak_valid");
  const env = (await getCloudflareContext({ async: true })).env as CloudflareEnv;
  const aman = await buatDanSimpanBackup(env, "sebelum-pulih").catch(() => null);
  if (!aman) throw new GalatApi(503, "Keadaan sekarang gagal dicadangkan, jadi pemulihan dibatalkan.", "backup_gagal");
  const hasil = await pulihkanDatabase(env, paket.tables);
  if (!hasil.ok) throw new GalatApi(500, "Pemulihan gagal dan dibatalkan. Data sekarang tidak berubah.", "pulih_gagal");
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "PULIHKAN_DATABASE", tabel: "semua_tabel", data_baru: { dari: paket.dibuatPada, baris: hasil.baris, cadangan_sebelum: aman.ringkasan.key } });
  return NextResponse.json({ ok: true, baris: hasil.baris, dilewati: hasil.dilewati, dibuatPada: paket.dibuatPada });
});
