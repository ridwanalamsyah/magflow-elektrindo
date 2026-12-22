/**
 * Kriptografi murni berbasis Web Crypto API (`crypto.subtle`) sehingga berjalan identik
 * di Cloudflare Workers (`workerd`), Next.js Middleware, dan Node.js 22 tanpa dependensi native.
 */

const enc = new TextEncoder();
const dec = new TextDecoder();
const ITERASI_PBKDF2 = 100_000; // Batas maksimum resmi Cloudflare Workers workerd

export const NAMA_COOKIE_SESI = "magflow_sesi";

export interface KlaimJwt {
  sub: string;
  email: string;
  sid?: string;
  ver?: number;
  iat: number;
  exp: number;
  /** Bukan isi token: dibaca dari auth_sessions, true bila sesi ini sudah lolos kode dua langkah. */
  duaLangkah?: boolean;
}

function keHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function dariHex(hex: string): Uint8Array {
  const bersih = hex.trim();
  const out = new Uint8Array(bersih.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(bersih.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function keBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function dariBase64Url(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  const bin = atob(b64 + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function samaWaktuKonstan(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** Hash SHA-256 hex untuk menyimpan refresh token secara aman di D1. */
export async function sha256Hex(teks: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(teks));
  return keHex(new Uint8Array(digest));
}

/** Buat token acak kriptografis 32 byte dalam format base64url. */
export function buatTokenAcak(panjangByte = 32): string {
  const b = new Uint8Array(panjangByte);
  crypto.getRandomValues(b);
  return keBase64Url(b);
}

/** Hash kata sandi menggunakan PBKDF2-SHA256 (100.000 iterasi + salt acak 16 byte). */
export async function hashSandi(sandi: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const key = await crypto.subtle.importKey("raw", enc.encode(sandi), { name: "PBKDF2" }, false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: ITERASI_PBKDF2, hash: "SHA-256" },
    key,
    256,
  );
  return `pbkdf2_sha256$${ITERASI_PBKDF2}$${keHex(salt)}$${keHex(new Uint8Array(bits))}`;
}

/** Verifikasi kata sandi terhadap hash PBKDF2-SHA256 dengan perbandingan waktu konstan. */
export async function verifikasiSandi(sandi: string, tersimpan: string): Promise<boolean> {
  const bagian = tersimpan.split("$");
  if (bagian.length !== 4 || bagian[0] !== "pbkdf2_sha256") return false;
  const iterasi = Number(bagian[1]);
  if (!Number.isFinite(iterasi) || iterasi < 10_000 || iterasi > 100_000) return false;
  const salt = dariHex(bagian[2]);
  const target = dariHex(bagian[3]);

  const key = await crypto.subtle.importKey("raw", enc.encode(sandi), { name: "PBKDF2" }, false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt.buffer.slice(salt.byteOffset, salt.byteOffset + salt.byteLength) as ArrayBuffer, iterations: iterasi, hash: "SHA-256" },
    key,
    target.length * 8,
  );
  return samaWaktuKonstan(new Uint8Array(bits), target);
}

async function kunciHmac(rahasia: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    enc.encode(rahasia),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

/** Menandatangani JWT HS256 untuk cookie web maupun Bearer token Aplikasi Android. */
export async function buatJwt(klaim: KlaimJwt, rahasia: string): Promise<string> {
  const header = keBase64Url(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payload = keBase64Url(enc.encode(JSON.stringify(klaim)));
  const pesan = `${header}.${payload}`;
  const key = await kunciHmac(rahasia);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(pesan));
  return `${pesan}.${keBase64Url(new Uint8Array(sig))}`;
}

/** Memverifikasi tanda tangan dan masa berlaku JWT HS256 secara lokal. */
export async function verifikasiJwt(token: string, rahasia: string): Promise<KlaimJwt | null> {
  const bagian = token.split(".");
  if (bagian.length !== 3) return null;
  try {
    const key = await kunciHmac(rahasia);
    const pesan = `${bagian[0]}.${bagian[1]}`;
    const sig = dariBase64Url(bagian[2]);
    const sah = await crypto.subtle.verify(
      "HMAC",
      key,
      sig.buffer.slice(sig.byteOffset, sig.byteOffset + sig.byteLength) as ArrayBuffer,
      enc.encode(pesan),
    );
    if (!sah) return null;
    const klaim = JSON.parse(dec.decode(dariBase64Url(bagian[1]))) as KlaimJwt;
    if (!klaim?.sub || typeof klaim.exp !== "number") return null;
    if (klaim.exp <= Math.floor(Date.now() / 1000)) return null;
    return klaim;
  } catch {
    return null;
  }
}

/** Membuat tanda tangan HMAC-SHA256 untuk URL unduh berkas privat R2 (`/api/media`). */
export async function tandaTanganiMedia(path: string, expUnix: number, rahasia: string): Promise<string> {
  const key = await kunciHmac(rahasia);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`media:${path}:${expUnix}`));
  return keBase64Url(new Uint8Array(sig));
}

/** Memverifikasi tanda tangan dan kedaluwarsa URL unduh berkas privat R2. */
export async function verifikasiMedia(
  path: string,
  expUnix: number,
  sigB64: string,
  rahasia: string,
): Promise<boolean> {
  if (!Number.isFinite(expUnix) || expUnix < Math.floor(Date.now() / 1000)) return false;
  try {
    const key = await kunciHmac(rahasia);
    const sig = dariBase64Url(sigB64);
    return await crypto.subtle.verify(
      "HMAC",
      key,
      sig.buffer.slice(sig.byteOffset, sig.byteOffset + sig.byteLength) as ArrayBuffer,
      enc.encode(`media:${path}:${expUnix}`),
    );
  } catch {
    return false;
  }
}
