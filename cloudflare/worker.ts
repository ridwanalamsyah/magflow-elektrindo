// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore `.open-next/worker.js` dibuat otomatis saat `opennextjs-cloudflare build`
import handler from "../.open-next/worker.js";
import type { ExecutionContext, ScheduledController } from "@cloudflare/workers-types";
import { ekstrakBindingDariEnv } from "../lib/cloudflare/env.ts";
import { buatDanSimpanBackup } from "../lib/server/backup-db.ts";
import { jalankanTugasJam } from "../lib/server/tugas-terjadwal.ts";
import { catatGalat } from "../lib/server/galat.ts";
import { hapusFotoAbsenLama } from "../lib/server/retensi.ts";
import { konfigWa } from "../lib/server/wa.ts";
import { konfigLuar, salinKeLuar } from "../lib/server/cadangan-luar.ts";
import { bacaSambungan, konfigGoogle } from "../lib/server/google-drive.ts";
import { kunciDariDatabase, kunciLayak } from "../lib/cloudflare/rahasia.ts";
import { AWALAN_SKRIP, sajikanSkrip } from "../lib/cloudflare/aset.ts";
import { NAMA_COOKIE_SESI, tandaTanganiMedia } from "../lib/cloudflare/jwt.ts";
import { bolehTembolok, buangSalinan, sajikanHalaman } from "../lib/cloudflare/tembolok-html.ts";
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
/** Salinan ke penyimpanan luar (bila diatur): database tiap hari, foto baru sedikit demi sedikit tiap jam. */
async function salinLuar(env: CloudflareEnv, database?: { nama: string; isi: Uint8Array }): Promise<void> {
  const { db, media } = ekstrakBindingDariEnv(env);
  await salinKeLuar(konfigLuar(env as unknown as Record<string, unknown>), db, media, database);
}

const GILIRAN_DRIVE = 8;
/**
 * Arsip Google Drive tiap jam. Membuat PDF butuh seluruh aplikasi, jadi worker memanggil dirinya sendiri;
 * tiap giliran mengurus beberapa berkas dan berhenti bila tidak ada yang tersisa.
 */
async function arsipDrive(env: CloudflareEnv): Promise<void> {
  if (!konfigGoogle(env as unknown as Record<string, unknown>)) return;
  const { db, siteUrl } = ekstrakBindingDariEnv(env);
  const s = await bacaSambungan(db);
  const diri = (env as unknown as { WORKER_SELF_REFERENCE?: Aset }).WORKER_SELF_REFERENCE;
  if (!s || s.putus || !diri) return;
  const kunci = kunciLayak(env.AUTH_SECRET) ?? (await kunciDariDatabase(db));
  for (let i = 0; i < GILIRAN_DRIVE; i++) {
    const exp = Math.floor(Date.now() / 1000) + 120;
    const r = await diri.fetch(new Request(`${siteUrl}/api/kantor/drive/jalan`, { method: "POST", headers: { "x-tugas": `${exp}.${await tandaTanganiMedia("tugas:drive", exp, kunci)}` } }));
    if (!r.ok) throw new Error(`Giliran arsip Drive gagal (${r.status}).`);
    if (!((await r.json()) as { lagi?: boolean }).lagi) return;
  }
}

async function jalankanTugasHarian(env: CloudflareEnv): Promise<void> {
  const { db, media } = ekstrakBindingDariEnv(env);
  // Kegagalan satu tugas tidak menghentikan yang lain, tetapi selalu tercatat di tab Gangguan.
  await Promise.all([
    hapusFotoAbsenLama(db, media).then(() => undefined).catch(catatTugasGagal(db, "hapus foto absen lama")),
    buatDanSimpanBackup(env, "cron-harian").then((h) => salinLuar(env, { nama: h.ringkasan.key.replace("backup/", "database/"), isi: h.gzipBytes })).catch(catatTugasGagal(db, "cadangan database harian")),
  ]);
}

/** Tugas terjadwal yang gagal ikut muncul di panel, tab Gangguan. */
const catatTugasGagal = (db: Parameters<typeof catatGalat>[0], tugas = "tugas terjadwal") => async (e: unknown) => {
  console.error("[tugas]", e);
  const g = e instanceof Error ? e : new Error(String(e));
  await catatGalat(db, { sumber: "server", pesan: `${g.name}: ${g.message}`, lokasi: tugas, rincian: g.stack ?? "" }).catch(() => undefined);
};

type Aset = { fetch: (r: Request) => Promise<Response> };
const asetDari = (env: CloudflareEnv) => (env as unknown as { ASSETS: Aset }).ASSETS;

/** Tanda rilis ini. Salinan halaman dari rilis lama menunjuk ke berkas yang sudah tidak ada, jadi tidak boleh terpakai. */
let versiRilis: Promise<string | null> | null = null;
function bacaVersi(env: CloudflareEnv): Promise<string | null> {
  versiRilis ??= asetDari(env)
    .fetch(new Request("https://aset.local/BUILD_ID"))
    .then(async (r) => (r.ok ? (await r.text()).trim() || null : null))
    .catch(() => null)
    .then((v) => {
      if (!v) versiRilis = null;
      return v;
    });
  return versiRilis;
}

async function halamanPublik(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
  const versi = await bacaVersi(env);
  if (!versi || !env.MEDIA_KV) return handler.fetch(request, env, ctx);
  return sajikanHalaman(request, { kv: env.MEDIA_KV, versi, ctx, sajikan: (r) => handler.fetch(r, env, ctx) });
}

const worker = {
  async fetch(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
    const alamat = new URL(request.url);
    const { pathname } = alamat;
    // Satu alamat resmi: www diarahkan ke domain utama supaya sesi masuk dan hasil pencarian tidak terbelah.
    if (alamat.hostname === "www.magflow.co.id") {
      alamat.hostname = "magflow.co.id";
      alamat.protocol = "https:";
      return new Response(null, { status: 308, headers: { location: alamat.href } });
    }
    if (pathname.startsWith(AWALAN_SKRIP)) return sajikanSkrip(request, (r) => asetDari(env).fetch(r));
    if (bolehTembolok(request, NAMA_COOKIE_SESI)) return halamanPublik(request, env, ctx);
    const res: Response = await handler.fetch(request, env, ctx);
    if (request.method !== "GET" && res.ok && pathname.startsWith("/api/kantor/situs") && env.MEDIA_KV) ctx.waitUntil(buangSalinan(env.MEDIA_KV).catch(() => undefined));
    return res;
  },
  async scheduled(controller: ScheduledController, env: CloudflareEnv, ctx: ExecutionContext) {
    if (controller.cron === "15 3 * * *") {
      ctx.waitUntil(jalankanTugasHarian(env));
      return;
    }
    ctx.waitUntil(salinLuar(env).catch(catatTugasGagal(ekstrakBindingDariEnv(env).db, "salinan cadangan luar")));
    ctx.waitUntil(arsipDrive(env).catch(catatTugasGagal(ekstrakBindingDariEnv(env).db, "arsip Google Drive")));
    // Cron tiap jam: pengingat 17.00, ringkasan 18.00, eskalasi tiket, tugas pagi, laporan mingguan.
    const { db, siteUrl } = ekstrakBindingDariEnv(env);
    ctx.waitUntil(jalankanTugasJam(db, { siteUrl, wa: konfigWa(env as unknown as Record<string, unknown>) }).then(() => undefined).catch(catatTugasGagal(db)));
  },
};

export default worker;
