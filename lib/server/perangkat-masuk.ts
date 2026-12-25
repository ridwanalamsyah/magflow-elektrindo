import { cookies } from "next/headers";
import { namaPerangkat } from "@/lib/barang";
import type { KlienCloudflare } from "@/lib/cloudflare/client";
import { sha256Hex } from "@/lib/cloudflare/jwt";

/** Pengenal peramban ini, dipakai hanya untuk membedakan perangkat baru dan lama. */
const COOKIE_PERANGKAT = "magflow_perangkat";

/**
 * Menandai sesi baru dengan perangkatnya. Bila akun ini sudah pernah masuk dari perangkat lain dan perangkat ini belum
 * pernah, pemiliknya diberi tahu. Tidak boleh menggagalkan proses masuk.
 */
export async function catatPerangkat(
  req: Request,
  admin: KlienCloudflare,
  s: { employeeId: string; userId: string; refreshToken: string; tautan: string; perangkatId?: string; nama?: string | null },
) {
  try {
    let pengenal = s.perangkatId;
    if (!pengenal) {
      const toples = await cookies();
      pengenal = toples.get(COOKIE_PERANGKAT)?.value;
      if (!pengenal || !/^[0-9a-f-]{36}$/.test(pengenal)) pengenal = crypto.randomUUID();
      toples.set(COOKIE_PERANGKAT, pengenal, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 400 });
    }
    const id = await sha256Hex(`perangkat:${pengenal}`);
    const nama = (s.nama?.trim() || namaPerangkat(req.headers.get("user-agent"))).slice(0, 120);
    const sid = s.refreshToken.split(".")[0];
    const { results } = await admin.db.prepare("SELECT DISTINCT perangkat_id FROM auth_sessions WHERE user_id = ? AND perangkat_id IS NOT NULL AND id <> ?").bind(s.userId, sid).all<{ perangkat_id: string }>();
    await admin.db.prepare("UPDATE auth_sessions SET perangkat_id = ?, perangkat = ?, dilihat_at = ? WHERE id = ?").bind(id, nama, new Date().toISOString(), sid).run();
    const lama = results ?? [];
    if (!lama.length || lama.some((r) => r.perangkat_id === id)) return;
    const waktu = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date());
    await admin.from("notifications").insert({
      employee_id: s.employeeId, kategori: "sistem", judul: "Akun Anda masuk dari perangkat baru",
      isi: `${nama}, ${waktu} WIB. Bila bukan Anda, keluarkan perangkat itu lalu ganti kata sandi.`, tautan: s.tautan,
    });
  } catch (e) {
    console.error("[perangkat]", e);
  }
}

export interface PerangkatMasuk {
  id: string;
  nama: string;
  masuk: string;
  dilihat: string;
  ini: boolean;
}

/** Sesi yang masih berlaku untuk satu akun, sesi ini di atas. */
export async function daftarPerangkat(admin: KlienCloudflare, userId: string, sidIni: string | undefined): Promise<PerangkatMasuk[]> {
  const { results } = await admin.db
    .prepare("SELECT id, perangkat, created_at, dilihat_at FROM auth_sessions WHERE user_id = ? AND revoked = 0 AND expires_at > ? ORDER BY COALESCE(dilihat_at, created_at) DESC LIMIT 50")
    .bind(userId, Math.floor(Date.now() / 1000))
    .all<{ id: string; perangkat: string | null; created_at: string; dilihat_at: string | null }>();
  return (results ?? [])
    .map((s) => ({ id: s.id, nama: s.perangkat ?? "Perangkat lama", masuk: s.created_at, dilihat: s.dilihat_at ?? s.created_at, ini: s.id === sidIni }))
    .sort((a, b) => Number(b.ini) - Number(a.ini));
}
