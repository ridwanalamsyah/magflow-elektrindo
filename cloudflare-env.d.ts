import type {
  D1Database,
  DurableObjectNamespace,
  DurableObjectState,
  ExecutionContext,
  KVNamespace,
  R2Bucket,
  ScheduledController,
} from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB?: D1Database;
    SQLITE_DO?: DurableObjectNamespace;
    MEDIA?: R2Bucket;
    MEDIA_KV?: KVNamespace;
    AUTH_SECRET?: string;
    NEXT_PUBLIC_SITE_URL?: string;
    WHATSAPP_API_URL?: string;
    WHATSAPP_API_TOKEN?: string;
    FONNTE_TOKEN?: string;
    WA_GATEWAY_URL?: string;
    WA_GATEWAY_TOKEN?: string;
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_CLIENT_SECRET?: string;
    CADANGAN_S3_ENDPOINT?: string;
    CADANGAN_S3_BUCKET?: string;
    CADANGAN_S3_REGION?: string;
    CADANGAN_S3_KUNCI?: string;
    CADANGAN_S3_RAHASIA?: string;
    NOTIF_WA_TUJUAN?: string;
    TELEGRAM_BOT_TOKEN?: string;
    TELEGRAM_CHAT_ID?: string;
    RESEND_API_KEY?: string;
    NOTIF_EMAIL_TUJUAN?: string;
    RESEND_FROM_EMAIL?: string;
    WEBHOOK_NOTIFIKASI_URL?: string;
    TURNSTILE_SECRET_KEY?: string;
    NEXT_PUBLIC_TURNSTILE_SITE_KEY?: string;
  }
}

declare module "cloudflare:workers" {
  export class DurableObject<Env = CloudflareEnv> {
    protected ctx: DurableObjectState;
    protected env: Env;
    constructor(ctx: DurableObjectState, env: Env);
    fetch?(request: Request): Response | Promise<Response>;
  }
}

export type { ScheduledController, ExecutionContext };
