/**
 * Utilitas keamanan di perangkat: hash PIN 6 angka (PBKDF2-SHA256),
 * identitas perangkat (satu HP per akun), dan normalisasi nomor HP E.164.
 */

const KUNCI_DEVICE_ID = "magflow_device_id";
const KUNCI_SESSION_DEMO = "magflow_demo_session";

export function buatSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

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

/** ID perangkat stabil per Aplikasi Android untuk aturan "satu HP aktif per akun". */
export function ambilDeviceId(): string {
  if (typeof window === "undefined") return "server";
  let id = localStorage.getItem(KUNCI_DEVICE_ID);
  if (!id) {
    id = `hp-${crypto.randomUUID()}`;
    localStorage.setItem(KUNCI_DEVICE_ID, id);
  }
  return id;
}

/** Label singkat perangkat untuk ditampilkan di M-Akun dan antrean HR. */
export function deteksiNamaPerangkat(): string {
  if (typeof navigator === "undefined") return "Perangkat tidak dikenal";
  const ua = navigator.userAgent;
  const androidMatch = ua.match(/Android [^;]+;\s*([^;)]+?)(?:\s+Build|\))/i);
  if (androidMatch?.[1]) return androidMatch[1].trim();
  if (/iPhone/i.test(ua)) return "iPhone";
  if (/iPad/i.test(ua)) return "iPad";
  if (/Windows/i.test(ua)) return "Browser Windows";
  if (/Macintosh/i.test(ua)) return "Browser Mac";
  if (/Linux/i.test(ua)) return "Browser Linux";
  return "HP ini";
}

/** Ubah input pengguna ("0812 3456 7890" / "81234567890") menjadi "+6281234567890". */
export function normalisasiHp(input: string): string {
  const angka = input.replace(/\D/g, "");
  if (!angka) return "";
  if (angka.startsWith("62")) return `+${angka}`;
  if (angka.startsWith("0")) return `+62${angka.slice(1)}`;
  return `+62${angka}`;
}

/** Format tampilan tanpa +62, mis. "812 3456 7890". */
export function formatTampilanHp(input: string): string {
  const bersih = input.replace(/\D/g, "").replace(/^(62|0)/, "").slice(0, 13);
  const bagian = [bersih.slice(0, 3), bersih.slice(3, 7), bersih.slice(7, 11), bersih.slice(11)].filter(
    Boolean,
  );
  return bagian.join(" ");
}

export function validasiHpIndonesia(e164: string): boolean {
  return /^\+628\d{8,12}$/.test(e164);
}

/** Cookie penanda sesi agar middleware bisa mengecek status masuk. */
export function setCookieSesiDemo(aktif: boolean): void {
  if (typeof document === "undefined") return;
  if (aktif) {
    document.cookie = `${KUNCI_SESSION_DEMO}=1; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
  } else {
    document.cookie = `${KUNCI_SESSION_DEMO}=; path=/; max-age=0; SameSite=Lax`;
  }
}

export function samarkanRekening(rekening: string | null): string {
  if (!rekening) return "Belum terdaftar";
  const bagian = rekening.trim().split(/\s+/);
  const nomor = bagian[bagian.length - 1] ?? rekening;
  const bank = bagian.length > 1 ? bagian.slice(0, -1).join(" ") : "Bank";
  const akhiran = nomor.slice(-4);
  return `${bank}, akhiran ${akhiran}`;
}
