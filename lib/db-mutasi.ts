"use client";

export interface HasilMutasiDb<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data?: T;
  galat?: string;
}

/**
 * Helper terpadu untuk mengirim mutasi relasional nyata ke PostgreSQL Supabase
 * melalui endpoint terautentikasi POST /api/db/mutasi.
 */
export async function kirimMutasiDb<T = Record<string, unknown>>(
  aksi: string,
  payload: Record<string, unknown> = {},
): Promise<HasilMutasiDb<T>> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { ok: false, status: 0, galat: "Perangkat sedang offline." };
  }
  try {
    const res = await fetch("/api/db/mutasi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aksi, payload }),
    });
    const json = (await res.json().catch(() => ({}))) as T & { ok?: boolean; galat?: string };
    return {
      ok: res.ok && json.ok !== false,
      status: res.status,
      data: json,
      galat: json.galat,
    };
  } catch {
    return { ok: false, status: 0, galat: "Gagal menghubungi server database." };
  }
}
