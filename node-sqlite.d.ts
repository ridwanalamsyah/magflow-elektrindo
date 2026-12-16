declare module "node:sqlite" {
  export class DatabaseSync {
    constructor(location: string);
    exec(sql: string): void;
    prepare(sql: string): {
      all(...params: (string | number | null | Uint8Array)[]): Record<string, unknown>[];
      get(...params: (string | number | null | Uint8Array)[]): Record<string, unknown> | undefined;
      run(...params: (string | number | null | Uint8Array)[]): { changes: number; lastInsertRowid: number | bigint };
    };
  }
}

declare module "cloudflare:workers" {
  export class DurableObject<Env = unknown> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    protected ctx: any;
    protected env: Env;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    constructor(ctx: any, env: Env);
  }
}
