/**
 * Utilitas keamanan di perangkat: hash PIN 6 angka (PBKDF2-SHA256),
 * identitas perangkat (satu HP per akun), dan normalisasi nomor HP E.164.
 */


export async function hashPin(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(pin),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: enc.encode(`magflow-pin:${salt}`),
      iterations: 100_000,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Ubah input pengguna ("0812 3456 7890" / "81234567890") menjadi "+6281234567890". */
export function normalisasiHp(input: string): string {
  const angka = input.replace(/\D/g, "");
  if (!angka) return "";
  if (angka.startsWith("62")) return `+${angka}`;
  if (angka.startsWith("0")) return `+62${angka.slice(1)}`;
  return `+62${angka}`;
}

export function validasiHpIndonesia(e164: string): boolean {
  return /^\+628\d{8,12}$/.test(e164);
}

export function samarkanRekening(rekening: string | null): string {
  if (!rekening) return "Belum terdaftar";
  const bagian = rekening.trim().split(/\s+/);
  const nomor = bagian[bagian.length - 1] ?? rekening;
  const bank = bagian.length > 1 ? bagian.slice(0, -1).join(" ") : "Bank";
  const akhiran = nomor.slice(-4);
  return `${bank}, akhiran ${akhiran}`;
}
