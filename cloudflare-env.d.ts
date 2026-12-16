import type { D1Database, R2Bucket, ScheduledController, ExecutionContext } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    MEDIA: R2Bucket;
    AUTH_SECRET?: string;
    NEXT_PUBLIC_SITE_URL?: string;
    WHATSAPP_API_URL?: string;
    WHATSAPP_API_TOKEN?: string;
  }
}

export type { ScheduledController, ExecutionContext };
