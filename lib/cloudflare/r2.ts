import type { R2Bucket } from "@cloudflare/workers-types";
import { bersihkanFoto } from "./bersih-foto.ts";
import { tandaTanganiMedia } from "./jwt.ts";

export interface OpsiUnggahR2 {
  contentType?: string;
  upsert?: boolean;
}

function tebakMime(path: string): string {
  const bawah = path.toLowerCase();
  if (bawah.endsWith(".pdf")) return "application/pdf";
  if (bawah.endsWith(".png")) return "image/png";
  if (bawah.endsWith(".jpg") || bawah.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

class R2BucketAdapter {
  private readonly media: R2Bucket;
  private readonly rahasia: string;
  private readonly baseUrl: string;

  constructor(media: R2Bucket, rahasia: string, baseUrl: string) {
    this.media = media;
    this.rahasia = rahasia;
    this.baseUrl = baseUrl;
  }

  async upload(
    path: string,
    isi: Uint8Array | ArrayBuffer | Blob,
    opsi?: OpsiUnggahR2,
  ): Promise<{ data: { path: string } | null; error: { message: string } | null }> {
    try {
      const bersih = path.replace(/^\/+/, "");
      if (opsi?.upsert === false) {
        const sudahAda = await this.media.head(bersih);
        if (sudahAda) {
          return { data: null, error: { message: "Berkas dengan path tersebut sudah ada." } };
        }
      }
      const mentah = bersihkanFoto(isi instanceof Uint8Array ? isi : new Uint8Array(isi instanceof Blob ? await isi.arrayBuffer() : isi));
      const bytes = mentah.buffer.slice(mentah.byteOffset, mentah.byteOffset + mentah.byteLength) as ArrayBuffer;
      await this.media.put(bersih, bytes, {
        httpMetadata: { contentType: opsi?.contentType ?? tebakMime(bersih) },
      });
      return { data: { path: bersih }, error: null };
    } catch (e) {
      return { data: null, error: { message: e instanceof Error ? e.message : "Gagal menyimpan ke R2." } };
    }
  }

  async download(path: string): Promise<{ data: Blob | null; error: { message: string } | null }> {
    try {
      const obj = await this.media.get(path.replace(/^\/+/, ""));
      if (!obj) return { data: null, error: { message: "Berkas tidak ditemukan." } };
      const buf = await obj.arrayBuffer();
      const mime = obj.httpMetadata?.contentType ?? tebakMime(path);
      return { data: new Blob([buf], { type: mime }), error: null };
    } catch (e) {
      return { data: null, error: { message: e instanceof Error ? e.message : "Gagal mengunduh dari R2." } };
    }
  }

  async remove(paths: string[]): Promise<{ data: string[] | null; error: { message: string } | null }> {
    try {
      const bersih = paths.map((p) => p.replace(/^\/+/, "")).filter(Boolean);
      if (bersih.length > 0) await this.media.delete(bersih);
      return { data: bersih, error: null };
    } catch (e) {
      return { data: null, error: { message: e instanceof Error ? e.message : "Gagal menghapus dari R2." } };
    }
  }

  async createSignedUrl(
    path: string,
    expiresIn: number,
  ): Promise<{ data: { signedUrl: string } | null; error: { message: string } | null }> {
    try {
      const bersih = path.replace(/^\/+/, "");
      // Cadangan database hanya keluar lewat /api/kantor/backup, tidak pernah lewat tautan berkas.
      if (bersih.startsWith("backup/")) return { data: null, error: { message: "Berkas tidak ditemukan." } };
      const ada = await this.media.head(bersih);
      if (!ada) {
        return { data: null, error: { message: "Berkas tidak ditemukan." } };
      }
      const exp = Math.floor(Date.now() / 1000) + Math.max(10, Math.floor(expiresIn));
      const sig = await tandaTanganiMedia(bersih, exp, this.rahasia);
      const qs = `path=${encodeURIComponent(bersih)}&exp=${exp}&sig=${encodeURIComponent(sig)}`;
      const awalan = this.baseUrl ? this.baseUrl.replace(/\/+$/, "") : "";
      return { data: { signedUrl: `${awalan}/api/media?${qs}` }, error: null };
    } catch (e) {
      return { data: null, error: { message: e instanceof Error ? e.message : "Gagal membuat tautan berkas." } };
    }
  }

  async createSignedUrls(
    paths: string[],
    expiresIn: number,
  ): Promise<{
    data: { path: string; signedUrl: string }[] | null;
    error: { message: string } | null;
  }> {
    try {
      const hasil: { path: string; signedUrl: string }[] = [];
      for (const p of paths) {
        const satu = await this.createSignedUrl(p, expiresIn);
        if (satu.data?.signedUrl) {
          hasil.push({ path: p, signedUrl: satu.data.signedUrl });
        }
      }
      return { data: hasil, error: null };
    } catch (e) {
      return { data: null, error: { message: e instanceof Error ? e.message : "Gagal membuat tautan berkas." } };
    }
  }
}

export class R2StorageClient {
  private readonly media: R2Bucket;
  private readonly rahasia: string;
  private readonly baseUrl: string;

  constructor(media: R2Bucket, rahasia: string, baseUrl = "") {
    this.media = media;
    this.rahasia = rahasia;
    this.baseUrl = baseUrl;
  }

  from(bucket: string) {
    void bucket;
    return new R2BucketAdapter(this.media, this.rahasia, this.baseUrl);
  }
}
