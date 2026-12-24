"use client";

export interface HasilMutasiDb<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data?: T;
  galat?: string;
}

/**
 * Mengirim tindakan Panel Kantor & Portal Klien ke POST /api/db/mutasi dan
 * mengembalikan hasil nyata dari server (bukan optimistis).
 */
export async function kirimMutasiDb<T = Record<string, unknown>>(
  aksi: string,
  payload: Record<string, unknown> = {},
  lewat?: "asisten",
): Promise<HasilMutasiDb<T>> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { ok: false, status: 0, galat: "Tidak ada koneksi internet. Coba lagi setelah tersambung." };
  }
  try {
    const res = await fetch("/api/db/mutasi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aksi, payload, lewat }),
    });
    const json = (await res.json().catch(() => ({}))) as T & { ok?: boolean; galat?: string };
    return {
      ok: res.ok && json.ok !== false,
      status: res.status,
      data: json,
      galat: json.galat,
    };
  } catch {
    return { ok: false, status: 0, galat: "Server tidak dapat dihubungi. Coba lagi sebentar." };
  }
}
