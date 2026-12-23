import type { KlienCloudflare } from "@/lib/cloudflare/client";

/** Hash kata sandi awal dari cloudflare/seed.sql. Isinya terbuka di kode sumber, jadi akun yang masih memakainya wajib menggantinya. */
const HASH_BAWAAN = "pbkdf2_sha256$100000$d9d05d58b44fe04e26ce0518dfa26549$7971bb8be4ee0ee1a89e724133f5a77b8c3e32adcdb3a663ebf71cd2f0ea0bc9";

export async function masihSandiBawaan(ctx: { admin: KlienCloudflare; user: { id: string } }): Promise<boolean> {
  return ctx.admin.auth.admin.memakaiHash(ctx.user.id, HASH_BAWAAN);
}
