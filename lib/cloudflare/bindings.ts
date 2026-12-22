import type { D1Database, DurableObjectNamespace, KVNamespace, R2Bucket } from "@cloudflare/workers-types";

interface MetaObjekKv {
  contentType?: string;
  size?: number;
  uploaded?: number;
}

/**
 * Counter versi mutasi per-isolate untuk membatalkan cache baca singkat (`konteks` & `jumlahAntrean`)
 * seketika saat ada perubahan data (`INSERT` / `UPDATE` / `DELETE`).
 */
let versiMutasiLokal = 1;

export function ambilVersiMutasi(): number {
  return versiMutasiLokal;
}

export function naikkanVersiMutasi(): void {
  versiMutasiLokal += 1;
}

interface HasilItemBatch {
  ok: boolean;
  results?: Record<string, unknown>[];
  row?: Record<string, unknown> | null;
  changes?: number;
  error?: string;
}

interface TugasBatch {
  sql: string;
  params: unknown[];
  mode: "all" | "first" | "run";
  selesai: (nilai: HasilItemBatch) => void;
  gagal: (err: unknown) => void;
}

const UKURAN_POTONGAN_BATCH = 64;

/**
 * Membungkus Cloudflare SQLite Durable Object (`SQLITE_DO`) ke antarmuka `D1Database`:
 * - Menempatkan instans aktif (`magflow-apac-v1`) di Asia-Pacific (`locationHint: "apac"`) dekat Indonesia.
 * - Menggabungkan seluruh query yang berjalan bersamaan dalam satu giliran microtask (`Promise.all`)
 *   menjadi satu panggilan HTTP `/batch` ke Durable Object.
 */
const cacheD1PerNs = new WeakMap<DurableObjectNamespace, D1Database>();

export function buatD1DariDurableObject(ns: DurableObjectNamespace): D1Database {
  const sudahAda = cacheD1PerNs.get(ns);
  if (sudahAda) return sudahAda;

  const ambilStub = () => {
    const id = ns.idFromName("magflow-apac-v1");
    try {
      return ns.get(id, { locationHint: "apac" });
    } catch {
      return ns.get(id);
    }
  };

  let antrean: TugasBatch[] = [];
  let terjadwal = false;

  const kirimPotongan = async (potongan: TugasBatch[]) => {
    try {
      const res = await ambilStub().fetch("http://sqlite-do/batch", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Magflow-Target": "apac-v1",
        },
        body: JSON.stringify({
          queries: potongan.map((t) => ({ sql: t.sql, params: t.params, mode: t.mode })),
        }),
      });
      const json = (await res.json()) as { ok: boolean; items?: HasilItemBatch[]; error?: string };
      if (!json.ok || !Array.isArray(json.items) || json.items.length !== potongan.length) {
        const err = new Error(json.error ?? "D1_ERROR: Eksekusi batch SQL gagal.");
        for (const t of potongan) t.gagal(err);
        return;
      }
      for (let i = 0; i < potongan.length; i++) {
        potongan[i].selesai(json.items[i]);
      }
    } catch (e) {
      for (const t of potongan) t.gagal(e);
    }
  };

  const kurasAntrean = () => {
    terjadwal = false;
    const semua = antrean;
    antrean = [];
    for (let i = 0; i < semua.length; i += UKURAN_POTONGAN_BATCH) {
      void kirimPotongan(semua.slice(i, i + UKURAN_POTONGAN_BATCH));
    }
  };

  const jadwalkanQuery = (sql: string, params: unknown[], mode: "all" | "first" | "run"): Promise<HasilItemBatch> =>
    new Promise((selesai, gagal) => {
      if (mode === "run") naikkanVersiMutasi();
      antrean.push({ sql, params, mode, selesai, gagal });
      if (!terjadwal) {
        terjadwal = true;
        queueMicrotask(kurasAntrean);
      }
    });

  function buatStmt(sql: string, params: unknown[] = []) {
    return {
      bind(...args: unknown[]) {
        return buatStmt(sql, args);
      },
      async all<T = Record<string, unknown>>() {
        const hasil = await jadwalkanQuery(sql, params, "all");
        if (!hasil.ok) throw new Error(hasil.error ?? "D1_ERROR: Eksekusi SQL gagal.");
        return { results: (hasil.results ?? []) as T[], success: true, meta: {} };
      },
      async first<T = Record<string, unknown>>(col?: string) {
        const hasil = await jadwalkanQuery(sql, params, "first");
        if (!hasil.ok) throw new Error(hasil.error ?? "D1_ERROR: Eksekusi SQL gagal.");
        if (!hasil.row) return null;
        if (col) return (hasil.row[col] as T) ?? null;
        return hasil.row as T;
      },
      async run() {
        const hasil = await jadwalkanQuery(sql, params, "run");
        if (!hasil.ok) throw new Error(hasil.error ?? "D1_ERROR: Eksekusi SQL gagal.");
        return { results: [], success: true, meta: { changes: hasil.changes ?? 0 } };
      },
    };
  }

  const instans = {
    prepare(sql: string) {
      return buatStmt(sql);
    },
    async exec(sql: string) {
      const hasil = await jadwalkanQuery(sql, [], "run");
      if (!hasil.ok) throw new Error(hasil.error ?? "D1_ERROR: Eksekusi SQL gagal.");
      return { count: 1, duration: 0 };
    },
  } as unknown as D1Database;
  cacheD1PerNs.set(ns, instans);
  return instans;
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
    async list(opts?: { prefix?: string; limit?: number; cursor?: string }) {
      const res = await kv.list<MetaObjekKv>({ prefix: opts?.prefix, limit: opts?.limit, cursor: opts?.cursor });
      return {
        objects: res.keys.map((k) => ({
          key: k.name,
          size: k.metadata?.size ?? 0,
          uploaded: new Date(k.metadata?.uploaded ?? Date.now()),
        })),
        truncated: !res.list_complete,
        cursor: res.list_complete ? undefined : res.cursor,
        delimitedPrefixes: [],
      };
    },
  } as unknown as R2Bucket;
}
