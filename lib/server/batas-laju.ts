import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Pembatas laju hibrida:
 * - `cekBatasLaju`: cepat di memori isolate (sinkron, juga dipakai pengujian lokal).
 * - `cekBatasLajuPersisten`: tersimpan terpusat di SQLite Durable Object (`MagflowSqliteDO` `/ratelimit`)
 *   sehingga batas percobaan login & form publik konsisten lintas seluruh isolate Cloudflare global.
 * - `verifikasiAntiSpamPublik`: menolak bot pengisi kolom jebakan (`website` / `_hp_trap`) dan memverifikasi
 *   token Cloudflare Turnstile bila `TURNSTILE_SECRET_KEY` diaktifkan.
 */
const catatan = new Map<string, { n: number; sampai: number }>();

export function cekBatasLaju(kunci: string, maks = 8, jendelaMs = 10 * 60_000): boolean {
  const kini = Date.now();
  if (maks <= 0) return catatan.delete(kunci) || true;
  if (catatan.size > 2048) {
    for (const [k, v] of catatan) {
      if (v.sampai < kini) catatan.delete(k);
    }
  }
  const c = catatan.get(kunci);
  if (!c || c.sampai < kini) {
    catatan.set(kunci, { n: 1, sampai: kini + jendelaMs });
    return true;
  }
  c.n += 1;
  return c.n <= maks;
}

export async function cekBatasLajuPersisten(
  kunci: string,
  maks = 8,
  jendelaMs = 10 * 60_000,
): Promise<boolean> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = (ctx.env ?? {}) as Partial<CloudflareEnv>;
    if (env.SQLITE_DO) {
      const id = env.SQLITE_DO.idFromName("magflow-apac-v1");
      const stub = (() => {
        try {
          return env.SQLITE_DO!.get(id, { locationHint: "apac" });
        } catch {
          return env.SQLITE_DO!.get(id);
        }
      })();
      const res = await stub.fetch("http://sqlite-do/ratelimit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Magflow-Target": "apac-v1",
        },
        body: JSON.stringify({ kunci, maks, jendelaMs }),
      });
      if (res.ok) {
        const json = (await res.json()) as { ok?: boolean; diizinkan?: boolean };
        if (typeof json.diizinkan === "boolean") return json.diizinkan;
      }
    }
  } catch {
    // Fallback ke pembatas laju lokal bila di luar konteks Cloudflare Workers
  }
  return cekBatasLaju(kunci, maks, jendelaMs);
}

export async function verifikasiAntiSpamPublik(
  req: Request,
  payload: Record<string, unknown> | null,
): Promise<{ lolos: boolean; pesan?: string }> {
  if (!payload || typeof payload !== "object") {
    return { lolos: true };
  }

  // 1. Kolom jebakan bot (honeypot): manusia tidak pernah melihat atau mengisinya.
  const jebakan = payload._hp_trap ?? payload.website_url;
  if (typeof jebakan === "string" && jebakan.trim().length > 0) {
    return { lolos: false, pesan: "Permintaan ditolak oleh sistem proteksi otomatis." };
  }

  // 2. Verifikasi Cloudflare Turnstile bila TURNSTILE_SECRET_KEY dikonfigurasi di environment.
  let secretTurnstile = process.env.TURNSTILE_SECRET_KEY;
  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = (ctx.env ?? {}) as Partial<CloudflareEnv>;
    secretTurnstile = env.TURNSTILE_SECRET_KEY ?? secretTurnstile;
  } catch {
    // Abaikan di luar workerd
  }

  if (secretTurnstile && secretTurnstile.trim()) {
    const token =
      (typeof payload.turnstileToken === "string" && payload.turnstileToken) ||
      (typeof payload["cf-turnstile-response"] === "string" && payload["cf-turnstile-response"]) ||
      "";
    if (!token) {
      return { lolos: false, pesan: "Verifikasi keamanan belum selesai. Muat ulang halaman lalu coba lagi." };
    }
    try {
      const form = new URLSearchParams();
      form.set("secret", secretTurnstile.trim());
      form.set("response", token);
      const ip = ipDari(req);
      if (ip !== "lokal") form.set("remoteip", ip);
      const verif = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
        signal: AbortSignal.timeout(4000),
      });
      const hasil = (await verif.json()) as { success?: boolean };
      if (!hasil.success) {
        return { lolos: false, pesan: "Verifikasi keamanan gagal. Silakan coba lagi." };
      }
    } catch {
      // Fail-open bila endpoint Turnstile Cloudflare sedang gangguan jaringan agar prospek sah tidak hilang
    }
  }

  return { lolos: true };
}

export function ipDari(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip")?.trim() ||
    (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() ||
    "lokal"
  );
}

/** Membaca JSON dengan batas ukuran sungguhan (bukan hanya content-length); terlalu besar atau rusak menjadi null. */
export async function bacaJson(req: Request, maksByte = 64 * 1024): Promise<unknown> {
  if (Number(req.headers.get("content-length") ?? 0) > maksByte || !req.body) return null;
  const pembaca = req.body.getReader();
  const bagian: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await pembaca.read();
    if (done) break;
    n += value.byteLength;
    if (n > maksByte) {
      await pembaca.cancel().catch(() => undefined);
      return null;
    }
    bagian.push(value);
  }
  const semua = new Uint8Array(n);
  let o = 0;
  for (const b of bagian) {
    semua.set(b, o);
    o += b.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(semua));
  } catch {
    return null;
  }
}
