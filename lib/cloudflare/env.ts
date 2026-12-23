import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database, R2Bucket } from "@cloudflare/workers-types";
import { buatD1DariDurableObject, buatR2DariKv } from "./bindings.ts";
import { kunciDariDatabase, kunciLayak } from "./rahasia.ts";

const DEFAULT_SITE_URL = "https://magflow.ridwanalamsyah122.workers.dev";

interface BindingOverride {
  db: D1Database;
  media: R2Bucket;
  authSecret?: string;
  siteUrl?: string;
}

let overrideUji: BindingOverride | null = null;

/** Mengatur binding D1 & R2 tiruan saat menjalankan uji unit/integrasi (`node --test`). */
export function aturBindingUji(nilai: BindingOverride | null) {
  overrideUji = nilai;
}

export function ekstrakBindingDariEnv(env: CloudflareEnv): {
  db: D1Database;
  media: R2Bucket;
  siteUrl: string;
} {
  const db = env.DB ?? (env.SQLITE_DO ? buatD1DariDurableObject(env.SQLITE_DO) : null);
  const media = env.MEDIA ?? (env.MEDIA_KV ? buatR2DariKv(env.MEDIA_KV) : null);
  if (!db || !media) {
    throw new Error("Binding database Cloudflare (DB / SQLITE_DO) atau media (MEDIA / MEDIA_KV) belum tersedia.");
  }
  return {
    db,
    media,
    siteUrl:
      env.NEXT_PUBLIC_SITE_URL ??
      process.env.NEXT_PUBLIC_SITE_URL ??
      DEFAULT_SITE_URL,
  };
}

export async function ambilBinding(): Promise<{
  db: D1Database;
  media: R2Bucket;
  authSecret: string;
  siteUrl: string;
}> {
  if (overrideUji) {
    return {
      db: overrideUji.db,
      media: overrideUji.media,
      authSecret:
        overrideUji.authSecret ?? "kunci-khusus-uji-otomatis-minimal-32-karakter",
      siteUrl:
        overrideUji.siteUrl ??
        process.env.NEXT_PUBLIC_SITE_URL ??
        DEFAULT_SITE_URL,
    };
  }

  const ctx = await getCloudflareContext({ async: true });
  const env = ctx.env as CloudflareEnv;
  const dasar = ekstrakBindingDariEnv(env);
  const authSecret = kunciLayak(env.AUTH_SECRET) ?? kunciLayak(process.env.AUTH_SECRET) ?? (await kunciDariDatabase(dasar.db));
  return { ...dasar, authSecret };
}

/** Menghasilkan URL dasar aplikasi (tanpa garis miring akhir) dari Request atau variabel lingkungan. */
export function urlDasarSitus(req?: Request): string {
  if (req) {
    try {
      return new URL(req.url).origin;
    } catch {
      // Lanjut ke env
    }
  }
  return (process.env.NEXT_PUBLIC_SITE_URL ?? DEFAULT_SITE_URL).replace(/\/+$/, "");
}
