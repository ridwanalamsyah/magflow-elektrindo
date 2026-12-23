// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore `.open-next/worker.js` dibuat otomatis saat `opennextjs-cloudflare build`
import handler from "../.open-next/worker.js";
import type { ExecutionContext, ScheduledController } from "@cloudflare/workers-types";
import { ekstrakBindingDariEnv } from "../lib/cloudflare/env.ts";
import { buatDanSimpanBackup } from "../lib/server/backup-db.ts";
import { jalankanTugasJam } from "../lib/server/tugas-terjadwal.ts";
import { catatGalat } from "../lib/server/galat.ts";
import { konfigWa } from "../lib/server/wa.ts";
import { konfigLuar, salinKeLuar } from "../lib/server/cadangan-luar.ts";
import { AWALAN_SKRIP, sajikanSkrip } from "../lib/cloudflare/aset.ts";
import { MagflowSqliteDO } from "./sqlite-do.ts";

export { MagflowSqliteDO };

/**
 * Custom Cloudflare Worker entrypoint:
 * - Meneruskan seluruh permintaan HTTP Next.js ke handler hasil build `@opennextjs/cloudflare`.
 * - Mengekspor `MagflowSqliteDO` (SQLite Durable Object 69 tabel di Asia-Pacific).
 * - Cron tiap jam (`0 * * * *`): tugas terjadwal di lib/server/tugas-terjadwal.ts.
 * - Menjalankan Cron Trigger harian (`15 3 * * *` / 10:15 WIB) untuk:
 *   1. Retensi 90 hari foto absen sesuai UU Pelindungan Data Pribadi.
 *   2. Pencadangan otomatis seluruh tabel database terkompresi Gzip (`backup/db-YYYY-MM-DD.json.gz`, retensi 14 hari).
 */
async function hapusMediaAbsenLama(env: CloudflareEnv): Promise<number> {
  const { db, media } = ekstrakBindingDariEnv(env);
  const batasIso = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
  const { results } = await db
    .prepare("SELECT id, foto_url FROM attendance WHERE foto_url IS NOT NULL AND created_at < ? LIMIT 500")
    .bind(batasIso)
    .all<{ id: string; foto_url: string }>();

  const daftar = results ?? [];
  const kunciMedia = daftar.map((r) => r.foto_url).filter((k) => Boolean(k) && k.startsWith("absen/"));
  if (kunciMedia.length > 0) {
    await media.delete(kunciMedia);
  }

  const batasMs = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const listMedia = await media.list({ prefix: "absen/", limit: 500 });
  const yatim = listMedia.objects.filter((o) => o.uploaded.getTime() < batasMs).map((o) => o.key);
  if (yatim.length > 0) {
    await media.delete(yatim);
  }

  if (daftar.length > 0) {
    await db
      .prepare("UPDATE attendance SET foto_url = NULL WHERE foto_url IS NOT NULL AND created_at < ?")
      .bind(batasIso)
      .run();
  }
  return kunciMedia.length + yatim.length;
}

/** Salinan ke penyimpanan luar (bila diatur): database tiap hari, foto baru sedikit demi sedikit tiap jam. */
async function salinLuar(env: CloudflareEnv, database?: { nama: string; isi: Uint8Array }): Promise<void> {
  const { db, media } = ekstrakBindingDariEnv(env);
  await salinKeLuar(konfigLuar(env as unknown as Record<string, unknown>), db, media, database);
}

async function jalankanTugasHarian(env: CloudflareEnv): Promise<void> {
  await Promise.allSettled([
    hapusMediaAbsenLama(env),
    buatDanSimpanBackup(env, "cron-harian").then((h) => salinLuar(env, { nama: h.ringkasan.key.replace("backup/", "database/"), isi: h.gzipBytes })),
  ]);
}

/** Tugas terjadwal yang gagal ikut muncul di panel, tab Gangguan. */
const catatTugasGagal = (db: Parameters<typeof catatGalat>[0]) => async (e: unknown) => {
  console.error("[tugas]", e);
  const g = e instanceof Error ? e : new Error(String(e));
  await catatGalat(db, { sumber: "server", pesan: `${g.name}: ${g.message}`, lokasi: "tugas terjadwal", rincian: g.stack ?? "" }).catch(() => undefined);
};

const worker = {
  fetch(request: Request, env: CloudflareEnv, ctx: ExecutionContext) {
    if (new URL(request.url).pathname.startsWith(AWALAN_SKRIP)) {
      const aset = (env as unknown as { ASSETS: { fetch: (r: Request) => Promise<Response> } }).ASSETS;
      return sajikanSkrip(request, (r) => aset.fetch(r));
    }
    return handler.fetch(request, env, ctx);
  },
  async scheduled(controller: ScheduledController, env: CloudflareEnv, ctx: ExecutionContext) {
    if (controller.cron === "15 3 * * *") {
      ctx.waitUntil(jalankanTugasHarian(env));
      return;
    }
    ctx.waitUntil(salinLuar(env));
    // Cron tiap jam: pengingat 17.00, ringkasan 18.00, eskalasi tiket, tugas pagi, laporan mingguan.
    const { db, siteUrl } = ekstrakBindingDariEnv(env);
    ctx.waitUntil(jalankanTugasJam(db, { siteUrl, wa: konfigWa(env as unknown as Record<string, unknown>) }).then(() => undefined).catch(catatTugasGagal(db)));
  },
};

export default worker;
