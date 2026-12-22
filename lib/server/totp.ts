/**
 * TOTP (RFC 6238, HMAC-SHA1, 6 digit, langkah 30 detik) untuk verifikasi dua langkah Panel Kantor.
 * Cocok dengan Google Authenticator, Microsoft Authenticator, Authy, dan 1Password.
 */

const ABJAD = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const LANGKAH_DETIK = 30;

export function base32Enkode(bytes: Uint8Array): string {
  let bit = 0;
  let nilai = 0;
  let hasil = "";
  for (const b of bytes) {
    nilai = (nilai << 8) | b;
    bit += 8;
    while (bit >= 5) {
      hasil += ABJAD[(nilai >>> (bit - 5)) & 31];
      bit -= 5;
    }
  }
  if (bit > 0) hasil += ABJAD[(nilai << (5 - bit)) & 31];
  return hasil;
}

export function base32Dekode(teks: string): Uint8Array<ArrayBuffer> {
  const bersih = teks.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bit = 0;
  let nilai = 0;
  const keluar: number[] = [];
  for (const c of bersih) {
    nilai = (nilai << 5) | ABJAD.indexOf(c);
    bit += 5;
    if (bit >= 8) {
      keluar.push((nilai >>> (bit - 8)) & 255);
      bit -= 8;
    }
  }
  return new Uint8Array(keluar);
}

/** Rahasia acak 160 bit (panjang yang dianjurkan RFC 4226). */
export function buatRahasia(): string {
  return base32Enkode(crypto.getRandomValues(new Uint8Array(20)));
}

export async function kodePada(rahasia: string, langkah: number): Promise<string> {
  const kunci = await crypto.subtle.importKey("raw", base32Dekode(rahasia), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const pesan = new ArrayBuffer(8);
  const v = new DataView(pesan);
  v.setUint32(0, Math.floor(langkah / 2 ** 32));
  v.setUint32(4, langkah >>> 0);
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", kunci, pesan));
  const o = h[h.length - 1] & 0x0f;
  const angka = (((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1_000_000;
  return angka.toString().padStart(6, "0");
}

/**
 * Periksa kode dengan toleransi ±1 langkah (jam HP yang sedikit meleset).
 * Mengembalikan nomor langkah yang cocok agar pemanggil bisa menolak kode yang sama dipakai dua kali.
 */
export async function cocokkanKode(rahasia: string, kode: string, sekarangMs = Date.now()): Promise<number | null> {
  const bersih = kode.replace(/\s/g, "");
  if (!/^\d{6}$/.test(bersih)) return null;
  const kini = Math.floor(sekarangMs / 1000 / LANGKAH_DETIK);
  for (const geser of [0, -1, 1]) {
    const k = await kodePada(rahasia, kini + geser);
    let beda = 0;
    for (let i = 0; i < 6; i++) beda |= k.charCodeAt(i) ^ bersih.charCodeAt(i);
    if (beda === 0) return kini + geser;
  }
  return null;
}

export function uriOtpauth(rahasia: string, akun: string): string {
  const label = encodeURIComponent(`Magflow:${akun}`);
  return `otpauth://totp/${label}?secret=${rahasia}&issuer=Magflow&algorithm=SHA1&digits=6&period=${LANGKAH_DETIK}`;
}

/** Delapan kode cadangan sekali pakai (8 angka) untuk masuk saat HP autentikator hilang. */
export function buatKodeCadangan(): string[] {
  const b = crypto.getRandomValues(new Uint32Array(8));
  return Array.from(b, (n) => (n % 100_000_000).toString().padStart(8, "0"));
}

export async function hashKodeCadangan(kode: string): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`magflow-cadangan:${kode}`)));
  return Array.from(h, (x) => x.toString(16).padStart(2, "0")).join("");
}
