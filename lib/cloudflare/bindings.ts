import type { D1Database, DurableObjectNamespace, KVNamespace, R2Bucket } from "@cloudflare/workers-types";

interface MetaObjekKv {
  contentType?: string;
  size?: number;
  uploaded?: number;
}

/**
 * Membungkus Cloudflare SQLite Durable Object (`SQLITE_DO`) ke antarmuka `D1Database`
 * sehingga seluruh engine query D1 berjalan identik baik memakai D1 maupun Durable Object SQLite.
 */
export function buatD1DariDurableObject(ns: DurableObjectNamespace): D1Database {
  const ambilStub = () => ns.get(ns.idFromName("magflow-utama"));

  function buatStmt(sql: string, params: unknown[] = []) {
    return {
      bind(...args: unknown[]) {
        return buatStmt(sql, args);
      },
      async all<T = Record<string, unknown>>() {
        const res = await ambilStub().fetch("http://sqlite-do/query", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sql, params, mode: "all" }),
        });
        const json = (await res.json()) as { ok: boolean; results?: T[]; error?: string };
        if (!json.ok) throw new Error(json.error ?? "D1_ERROR: Eksekusi SQL gagal.");
        return { results: json.results ?? [], success: true, meta: {} };
      },
      async first<T = Record<string, unknown>>(col?: string) {
        const res = await ambilStub().fetch("http://sqlite-do/query", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sql, params, mode: "first" }),
        });
        const json = (await res.json()) as { ok: boolean; row?: Record<string, unknown> | null; error?: string };
        if (!json.ok) throw new Error(json.error ?? "D1_ERROR: Eksekusi SQL gagal.");
        if (!json.row) return null;
        if (col) return (json.row[col] as T) ?? null;
        return json.row as T;
      },
      async run() {
        const res = await ambilStub().fetch("http://sqlite-do/query", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sql, params, mode: "run" }),
        });
        const json = (await res.json()) as { ok: boolean; changes?: number; error?: string };
        if (!json.ok) throw new Error(json.error ?? "D1_ERROR: Eksekusi SQL gagal.");
        return { results: [], success: true, meta: { changes: json.changes ?? 0 } };
      },
    };
  }

  return {
    prepare(sql: string) {
      return buatStmt(sql);
    },
    async exec(sql: string) {
      const res = await ambilStub().fetch("http://sqlite-do/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql, params: [], mode: "run" }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "D1_ERROR: Eksekusi SQL gagal.");
      return { count: 1, duration: 0 };
    },
  } as unknown as D1Database;
}

/**
 * Membungkus Cloudflare Workers KV (`MEDIA_KV`, mendukung hingga 25 MiB per berkas pada paket Free)
 * ke antarmuka `R2Bucket` ketika R2 belum diaktifkan pada akun Cloudflare.
 */
export function buatR2DariKv(kv: KVNamespace): R2Bucket {
  return {
    async head(key: string) {
      const list = await kv.list<MetaObjekKv>({ prefix: key, limit: 10 });
      const cocok = list.keys.find((k) => k.name === key);
      if (!cocok) return null;
      return {
        key,
        size: cocok.metadata?.size ?? 0,
        uploaded: new Date(cocok.metadata?.uploaded ?? Date.now()),
        httpMetadata: { contentType: cocok.metadata?.contentType ?? "application/octet-stream" },
      };
    },
    async get(key: string) {
      const { value, metadata } = await kv.getWithMetadata<MetaObjekKv>(key, "arrayBuffer");
      if (!value) return null;
      return {
        key,
        size: value.byteLength,
        uploaded: new Date(metadata?.uploaded ?? Date.now()),
        httpMetadata: { contentType: metadata?.contentType ?? "application/octet-stream" },
        async arrayBuffer() {
          return value;
        },
      };
    },
    async put(
      key: string,
      value: ArrayBuffer | Uint8Array,
      opts?: { httpMetadata?: { contentType?: string } },
    ) {
      const buf =
        value instanceof Uint8Array
          ? (value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength) as ArrayBuffer)
          : value;
      const uploaded = Date.now();
      await kv.put(key, buf, {
        metadata: {
          contentType: opts?.httpMetadata?.contentType ?? "application/octet-stream",
          size: buf.byteLength,
          uploaded,
        } satisfies MetaObjekKv,
      });
      return { key, size: buf.byteLength, uploaded: new Date(uploaded) };
    },
    async delete(keys: string | string[]) {
      const daftar = Array.isArray(keys) ? keys : [keys];
      await Promise.all(daftar.map((k) => kv.delete(k)));
    },
    async list(opts?: { prefix?: string; limit?: number }) {
      const res = await kv.list<MetaObjekKv>({ prefix: opts?.prefix, limit: opts?.limit });
      return {
        objects: res.keys.map((k) => ({
          key: k.name,
          size: k.metadata?.size ?? 0,
          uploaded: new Date(k.metadata?.uploaded ?? Date.now()),
        })),
        truncated: !res.list_complete,
        delimitedPrefixes: [],
      };
    },
  } as unknown as R2Bucket;
}
