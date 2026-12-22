/**
 * Pengiriman WhatsApp lewat layanan gateway. Cukup satu yang diisi:
 * - FONNTE_TOKEN (paling mudah), atau
 * - WA_GATEWAY_URL + WA_GATEWAY_TOKEN untuk gateway lain dengan format yang sama (target, message).
 */
export interface KonfigWa {
  url: string;
  token: string;
}

type EnvWa = Record<string, unknown>;

export function konfigWa(env: EnvWa): KonfigWa | null {
  const baca = (k: string) => {
    const v = env[k] ?? (typeof process !== "undefined" ? process.env[k] : undefined);
    return typeof v === "string" && v.trim() ? v.trim() : "";
  };
  const token = baca("WA_GATEWAY_TOKEN") || baca("FONNTE_TOKEN");
  if (!token) return null;
  return { url: baca("WA_GATEWAY_URL") || "https://api.fonnte.com/send", token };
}

/** Nomor Indonesia ke bentuk 08xx yang diterima gateway; nomor yang tidak masuk akal dibuang. */
export function nomorWa(daftar: (string | null | undefined)[]): string[] {
  return [
    ...new Set(
      daftar
        .map((n) => String(n ?? "").replace(/\D/g, "").replace(/^62/, "0"))
        .filter((n) => /^08\d{7,12}$/.test(n)),
    ),
  ];
}

/** Mengembalikan jumlah nomor yang diterima gateway. Tidak pernah melempar galat. */
export async function kirimWa(k: KonfigWa | null, daftar: (string | null | undefined)[], pesan: string): Promise<number> {
  const target = nomorWa(daftar);
  if (!k || !target.length) return 0;
  try {
    const r = await fetch(k.url, {
      method: "POST",
      headers: { Authorization: k.token, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ target: target.join(","), message: pesan, countryCode: "62" }),
      signal: AbortSignal.timeout(8000),
    });
    const j = (await r.json().catch(() => ({}))) as { status?: boolean };
    // Fonnte membalas 200 dengan status=false bila token salah atau perangkat terputus.
    if (r.ok && j.status !== false) return target.length;
    console.error("[wa] pesan ditolak gateway", r.status);
  } catch {
    console.error("[wa] gateway tidak terjangkau");
  }
  return 0;
}
