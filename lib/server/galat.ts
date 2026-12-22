import type { D1Database } from "@cloudflare/workers-types";

/**
 * Catatan galat untuk panel (Akun dan akses → Gangguan). Satu baris per jenis galat dengan jumlah kejadian.
 * Data pribadi tidak disimpan: email, nomor panjang, id, dan isi alamat (`?…`) disamarkan, alamat IP tidak dicatat.
 */
export const SUMBER_GALAT = ["situs", "panel", "portal", "server", "aplikasi"] as const;
export type SumberGalat = (typeof SUMBER_GALAT)[number];

/** Paling banyak jenis galat yang disimpan; yang paling lama tidak muncul dibuang lebih dulu. */
const MAKS_BARIS = 300;

export function samarkan(teks: string, maks: number): string {
  return teks
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "[id]")
    .replace(/\?[^\s)"']*/g, "")
    .replace(/\+?\d[\d\s-]{7,}\d/g, "[nomor]")
    .replace(/[A-Za-z0-9_-]{40,}/g, "[kode]")
    .slice(0, maks)
    .trim();
}

export interface Galat {
  sumber: SumberGalat;
  pesan: string;
  lokasi?: string;
  rincian?: string;
  versi?: string;
}

export async function catatGalat(db: D1Database, g: Galat): Promise<void> {
  const pesan = samarkan(g.pesan, 300) || "Galat tanpa keterangan";
  const lokasi = samarkan(g.lokasi ?? "", 160);
  const bahan = new TextEncoder().encode(`${g.sumber}|${pesan}|${lokasi}`);
  const kunci = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bahan))].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
  const kini = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO galat_log (kunci, sumber, pesan, lokasi, rincian, versi, jumlah, pertama, terakhir, selesai) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, 0)
       ON CONFLICT (kunci) DO UPDATE SET jumlah = jumlah + 1, terakhir = excluded.terakhir, rincian = excluded.rincian, versi = excluded.versi, selesai = 0`,
    )
    .bind(kunci, g.sumber, pesan, lokasi, samarkan(g.rincian ?? "", 1500), samarkan(g.versi ?? "", 40), kini, kini)
    .run();
  await db.prepare("DELETE FROM galat_log WHERE kunci IN (SELECT kunci FROM galat_log ORDER BY terakhir DESC LIMIT -1 OFFSET ?)").bind(MAKS_BARIS).run();
}

/** Mencatat tanpa pernah menggagalkan permintaan yang sedang dilayani. */
export async function catatGalatServer(e: unknown, lokasi: string): Promise<void> {
  try {
    const { ambilBinding } = await import("../cloudflare/env.ts");
    const { db } = await ambilBinding();
    const g = e instanceof Error ? e : new Error(String(e));
    await catatGalat(db, { sumber: "server", pesan: `${g.name}: ${g.message}`, lokasi, rincian: g.stack ?? "" });
  } catch {
    // Pencatatan gagal: galat aslinya sudah ada di log Worker.
  }
}
