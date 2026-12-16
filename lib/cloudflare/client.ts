import type { D1Database, R2Bucket } from "@cloudflare/workers-types";
import type { KonteksAktor } from "./akses.ts";
import { D1AuthClient, NAMA_COOKIE_SESI, type AdapterCookieAuth, type PenggunaAuth } from "./auth.ts";
import { D1QueryBuilder, D1RpcBuilder, type BarisDefault } from "./d1.ts";
import { ambilBinding } from "./env.ts";
import { R2StorageClient } from "./r2.ts";

export type { PenggunaAuth };

/**
 * Client terpadu Cloudflare (D1 + R2 + Auth D1) yang menggantikan `SupabaseClient`
 * di seluruh Server Component dan Route Handler tanpa ketergantungan pada Supabase.
 */
export class KlienCloudflare {
  public readonly db: D1Database;
  public readonly storage: R2StorageClient;
  public readonly auth: D1AuthClient;
  private readonly aktor: KonteksAktor | null;
  private readonly modeAdmin: boolean;

  constructor(
    db: D1Database,
    media: R2Bucket,
    rahasiaAuth: string,
    aktor: KonteksAktor | null,
    modeAdmin: boolean,
    opsi?: { baseUrl?: string; token?: string; cookie?: AdapterCookieAuth },
  ) {
    this.db = db;
    this.aktor = aktor;
    this.modeAdmin = modeAdmin;
    this.storage = new R2StorageClient(media, rahasiaAuth, opsi?.baseUrl ?? "");
    this.auth = new D1AuthClient(db, rahasiaAuth, opsi?.token, opsi?.cookie);
  }

  from<Row = BarisDefault>(tabel: string): D1QueryBuilder<Row, Row[]> {
    return new D1QueryBuilder<Row, Row[]>(this.db, tabel, this.aktor, this.modeAdmin);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rpc<T = any>(nama: string, args: Record<string, unknown> = {}): D1RpcBuilder<T> {
    return new D1RpcBuilder<T>(this.db, nama, args, this.aktor, this.modeAdmin);
  }
}

async function buatAdapterCookieNext(): Promise<AdapterCookieAuth> {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  return {
    ambil() {
      return store.get(NAMA_COOKIE_SESI)?.value;
    },
    simpan(token: string, maksDetik: number) {
      try {
        store.set(NAMA_COOKIE_SESI, token, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: maksDetik,
        });
      } catch {
        // Dipanggil dari Server Component read-only: abaikan.
      }
    },
    hapus() {
      try {
        store.set(NAMA_COOKIE_SESI, "", { path: "/", maxAge: 0 });
      } catch {
        // Abaikan bila di Server Component read-only.
      }
    },
  };
}

/** Client hak penuh server (setara `service_role` lama, dipakai hanya sesudah otorisasi server). */
export async function buatKlienAdmin(opsi?: { baseUrl?: string }): Promise<KlienCloudflare> {
  const { db, media, authSecret } = await ambilBinding();
  return new KlienCloudflare(db, media, authSecret, null, true, { baseUrl: opsi?.baseUrl });
}

/** Client anonim tanpa hak istimewa (untuk login/refresh sesi & RPC publik). */
export async function buatKlienAnon(opsi?: { baseUrl?: string }): Promise<KlienCloudflare> {
  const { db, media, authSecret } = await ambilBinding();
  return new KlienCloudflare(db, media, authSecret, null, false, { baseUrl: opsi?.baseUrl });
}

/** Client berlingkup pengguna yang menerapkan seluruh aturan kontrol akses baris (`akses.ts`). */
export async function buatKlienPengguna(
  aktor: KonteksAktor,
  opsi?: { baseUrl?: string; token?: string; cookie?: AdapterCookieAuth },
): Promise<KlienCloudflare> {
  const { db, media, authSecret } = await ambilBinding();
  return new KlienCloudflare(db, media, authSecret, aktor, false, opsi);
}

/** Client server berbasis cookie Next.js (`magflow_sesi`) untuk halaman web & endpoint portal. */
export async function buatKlienServer(): Promise<KlienCloudflare> {
  const [{ db, media, authSecret }, cookie] = await Promise.all([ambilBinding(), buatAdapterCookieNext()]);
  return new KlienCloudflare(db, media, authSecret, null, false, { cookie });
}
