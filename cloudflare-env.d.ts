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
