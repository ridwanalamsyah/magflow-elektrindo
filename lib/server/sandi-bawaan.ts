import type { Konteks } from "@/lib/server/konteks";

/** Hash kata sandi bawaan dari cloudflare/seed.sql. Akun yang masih memakainya diminta menggantinya. */
const HASH_BAWAAN = "pbkdf2_sha256$100000$d9d05d58b44fe04e26ce0518dfa26549$7971bb8be4ee0ee1a89e724133f5a77b8c3e32adcdb3a663ebf71cd2f0ea0bc9";

export async function masihSandiBawaan(ctx: Konteks): Promise<boolean> {
  return ctx.admin.auth.admin.memakaiHash(ctx.user.id, HASH_BAWAAN);
}
