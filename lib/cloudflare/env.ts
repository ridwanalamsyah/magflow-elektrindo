import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database, R2Bucket } from "@cloudflare/workers-types";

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
        overrideUji.authSecret ??
        process.env.AUTH_SECRET ??
        "magflow-dev-secret-cloudflare-lokal-minimal-32-byte",
      siteUrl:
        overrideUji.siteUrl ??
        process.env.NEXT_PUBLIC_SITE_URL ??
        "https://magflow-elektrindo.workers.dev",
    };
  }

  const ctx = await getCloudflareContext({ async: true });
  const env = ctx.env as CloudflareEnv;
  if (!env?.DB || !env?.MEDIA) {
    throw new Error("Binding Cloudflare D1 (DB) atau R2 (MEDIA) belum tersedia.");
  }
  return {
    db: env.DB,
    media: env.MEDIA,
    authSecret:
      env.AUTH_SECRET ??
      process.env.AUTH_SECRET ??
      "magflow-dev-secret-cloudflare-lokal-minimal-32-byte",
    siteUrl:
      env.NEXT_PUBLIC_SITE_URL ??
      process.env.NEXT_PUBLIC_SITE_URL ??
      "https://magflow-elektrindo.workers.dev",
  };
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
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://magflow-elektrindo.workers.dev").replace(/\/+$/, "");
}
