// @ts-expect-error `.open-next/worker.js` dibuat otomatis saat `opennextjs-cloudflare build`
import handler from "../.open-next/worker.js";
import type { ExecutionContext, ScheduledController } from "@cloudflare/workers-types";

/**
 * Custom Cloudflare Worker entrypoint:
 * - Meneruskan seluruh permintaan HTTP Next.js ke handler hasil build `@opennextjs/cloudflare`.
 * - Menjalankan Cron Trigger harian (`15 3 * * *` / 10:15 WIB) untuk retensi 90 hari foto absen
 *   sesuai UU Pelindungan Data Pribadi (menghapus objek R2 `absen/*` > 90 hari dan membersihkan `foto_url` di D1).
 */
async function hapusMediaAbsenLama(env: CloudflareEnv): Promise<number> {
  const batasIso = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
  const { results } = await env.DB.prepare(
    "SELECT id, foto_url FROM attendance WHERE foto_url IS NOT NULL AND created_at < ? LIMIT 500",
  )
    .bind(batasIso)
    .all<{ id: string; foto_url: string }>();

  const daftar = results ?? [];
  const kunciR2 = daftar.map((r) => r.foto_url).filter((k) => Boolean(k) && k.startsWith("absen/"));
  if (kunciR2.length > 0) {
    await env.MEDIA.delete(kunciR2);
  }

  // Bersihkan juga objek yatim `absen/` di R2 yang usianya lebih dari 90 hari.
  const batasMs = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const listR2 = await env.MEDIA.list({ prefix: "absen/", limit: 500 });
  const yatim = listR2.objects.filter((o) => o.uploaded.getTime() < batasMs).map((o) => o.key);
  if (yatim.length > 0) {
    await env.MEDIA.delete(yatim);
  }

  if (daftar.length > 0) {
    await env.DB.prepare("UPDATE attendance SET foto_url = NULL WHERE foto_url IS NOT NULL AND created_at < ?")
      .bind(batasIso)
      .run();
  }
  return kunciR2.length + yatim.length;
}

const worker = {
  fetch(request: Request, env: CloudflareEnv, ctx: ExecutionContext) {
    return handler.fetch(request, env, ctx);
  },
  async scheduled(_controller: ScheduledController, env: CloudflareEnv, ctx: ExecutionContext) {
    ctx.waitUntil(hapusMediaAbsenLama(env));
  },
};

export default worker;
