import { NextResponse } from "next/server";
import { ekstrakBindingDariEnv } from "@/lib/cloudflare/env";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { bacaKonteks, GalatApi, punyaPeranGlobal, tangani, wajibInternal } from "@/lib/server/konteks";
import { jalankanTugasJam } from "@/lib/server/tugas-terjadwal";
import { konfigWa } from "@/lib/server/wa";

export const dynamic = "force-dynamic";

/**
 * POST /api/kantor/tugas?jenis=pengingat|ringkasan|pagi|mingguan|ringkasan-mingguan — jalankan tugas terjadwal sekarang
 * (direktur). Tugasnya idempoten, jadi aman dijalankan ulang.
 */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  if (!punyaPeranGlobal(ctx, ["direktur"])) throw new GalatApi(403, "Khusus direktur.", "tanpa_hak");
  const jenis = new URL(req.url).searchParams.get("jenis") ?? "";
  if (!["pengingat", "ringkasan", "pagi", "mingguan", "ringkasan-mingguan"].includes(jenis)) throw new GalatApi(400, "Jenis tugas tidak dikenal.", "data_tidak_valid");
  const { env } = await getCloudflareContext({ async: true });
  const { db, siteUrl } = ekstrakBindingDariEnv(env as CloudflareEnv);
  const hasil = await jalankanTugasJam(db, { siteUrl, wa: konfigWa(env as unknown as Record<string, unknown>) }, jenis);
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "TUGAS_MANUAL", tabel: "tugas", data_baru: { jenis } });
  return NextResponse.json({ ok: true, hasil });
});
