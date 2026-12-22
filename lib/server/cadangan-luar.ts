import type { D1Database, R2Bucket } from "@cloudflare/workers-types";

/**
 * Salinan cadangan ke penyimpanan lain di luar akun Cloudflare (S3 dan yang sejenis: Backblaze B2,
 * AWS S3, Wasabi). Aktif hanya bila CADANGAN_S3_* diisi. Foto disalin sedikit demi sedikit tiap jam.
 */
export interface KonfigLuar {
  endpoint: string;
  bucket: string;
  region: string;
  kunci: string;
  rahasia: string;
}

/** Jumlah foto per giliran: batas permintaan keluar per proses di Workers. */
const FOTO_PER_GILIRAN = 18;

export function konfigLuar(env: Record<string, unknown>): KonfigLuar | null {
  const b = (k: string) => (typeof env[k] === "string" ? (env[k] as string).trim() : "");
  const [endpoint, bucket, kunci, rahasia] = [b("CADANGAN_S3_ENDPOINT").replace(/\/+$/, ""), b("CADANGAN_S3_BUCKET"), b("CADANGAN_S3_KUNCI"), b("CADANGAN_S3_RAHASIA")];
  if (!endpoint || !bucket || !kunci || !rahasia) return null;
  return { endpoint, bucket, kunci, rahasia, region: b("CADANGAN_S3_REGION") || "us-east-1" };
}

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
const sha256 = async (d: Uint8Array | string) => hex(await crypto.subtle.digest("SHA-256", (typeof d === "string" ? enc.encode(d) : d) as BufferSource));

async function hmac(k: ArrayBuffer | Uint8Array, d: string): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey("raw", k as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", key, enc.encode(d));
}

/** Kepala permintaan PUT bertanda tangan AWS Signature V4. */
export async function tandaTanganiPut(k: KonfigLuar, path: string, isi: Uint8Array, kini = new Date()): Promise<{ url: string; headers: Record<string, string> }> {
  const dasar = new URL(k.endpoint);
  const jalur = `/${[k.bucket, ...path.split("/")].map((s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)).join("/")}`;
  const waktu = kini.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const hari = waktu.slice(0, 8);
  const badan = await sha256(isi);
  const kepala = `host:${dasar.host}\nx-amz-content-sha256:${badan}\nx-amz-date:${waktu}\n`;
  const nama = "host;x-amz-content-sha256;x-amz-date";
  const kanonik = await sha256(`PUT\n${jalur}\n\n${kepala}\n${nama}\n${badan}`);
  const lingkup = `${hari}/${k.region}/s3/aws4_request`;
  let s: ArrayBuffer | Uint8Array = enc.encode(`AWS4${k.rahasia}`);
  for (const x of [hari, k.region, "s3", "aws4_request"]) s = await hmac(s, x);
  const tanda = hex(await hmac(s, `AWS4-HMAC-SHA256\n${waktu}\n${lingkup}\n${kanonik}`));
  return {
    url: `${dasar.origin}${jalur}`,
    headers: { "x-amz-content-sha256": badan, "x-amz-date": waktu, Authorization: `AWS4-HMAC-SHA256 Credential=${k.kunci}/${lingkup}, SignedHeaders=${nama}, Signature=${tanda}` },
  };
}

async function kirim(k: KonfigLuar, path: string, isi: Uint8Array) {
  const { url, headers } = await tandaTanganiPut(k, path, isi);
  const r = await fetch(url, { method: "PUT", headers, body: isi as BodyInit, signal: AbortSignal.timeout(25_000) });
  if (!r.ok) throw new Error(`Penyimpanan luar menolak berkas (${r.status}).`);
}

/** Semua kunci media selain berkas cadangan itu sendiri. */
export async function semuaKunciMedia(media: R2Bucket): Promise<{ key: string; size: number }[]> {
  const hasil: { key: string; size: number }[] = [];
  let cursor: string | undefined;
  do {
    const r = await media.list({ limit: 1000, cursor });
    for (const o of r.objects) if (!o.key.startsWith("backup/")) hasil.push({ key: o.key, size: o.size });
    cursor = r.truncated ? r.cursor : undefined;
  } while (cursor);
  return hasil;
}

export interface StatusLuar {
  waktu: string;
  ok: boolean;
  tersisa: number;
  tersalin: number;
  pesan?: string;
}

export async function salinKeLuar(k: KonfigLuar | null, db: D1Database, media: R2Bucket, database?: { nama: string; isi: Uint8Array }): Promise<StatusLuar | null> {
  if (!k) return null;
  const status: StatusLuar = { waktu: new Date().toISOString(), ok: true, tersisa: 0, tersalin: 0 };
  try {
    if (database) await kirim(k, database.nama, database.isi);
    const { results } = await db.prepare("SELECT kunci FROM cadangan_luar").all<{ kunci: string }>();
    const sudah = new Set((results ?? []).map((r) => r.kunci));
    const belum = (await semuaKunciMedia(media)).filter((o) => !sudah.has(o.key));
    status.tersisa = belum.length;
    for (const o of belum.slice(0, FOTO_PER_GILIRAN)) {
      const b = await media.get(o.key);
      if (b) {
        const isi = new Uint8Array(await b.arrayBuffer());
        await kirim(k, `media/${o.key}`, isi);
        await db.prepare("INSERT OR REPLACE INTO cadangan_luar (kunci, ukuran) VALUES (?, ?)").bind(o.key, isi.byteLength).run();
      }
      status.tersisa--;
    }
  } catch (e) {
    status.ok = false;
    status.pesan = e instanceof Error ? e.message : "Gagal menyalin.";
    console.error("[cadangan-luar]", status.pesan);
  }
  const n = await db.prepare("SELECT COUNT(*) AS n FROM cadangan_luar").first<{ n: number }>();
  status.tersalin = Number(n?.n ?? 0);
  await media.put("backup/luar.json", enc.encode(JSON.stringify(status)), { httpMetadata: { contentType: "application/json" } });
  return status;
}
