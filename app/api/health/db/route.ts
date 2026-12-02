import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

/**
 * Endpoint pemeriksa kesehatan koneksi Supabase PostgreSQL produksi.
 * Tidak membocorkan kunci rahasia apa pun; hanya mengembalikan status koneksi
 * dan ringkasan jumlah baris tabel utama.
 */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ ok: false, mode: "demo_lokal" }, { status: 200 });
  }

  try {
    const admin = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const [p, s, e, r] = await Promise.all([
      admin.from("projects").select("id", { count: "exact", head: true }),
      admin.from("sites").select("id", { count: "exact", head: true }),
      admin.from("employees").select("id", { count: "exact", head: true }),
      admin.from("user_roles").select("id", { count: "exact", head: true }),
    ]);

    if (p.error || s.error || e.error || r.error) {
      return NextResponse.json(
        { ok: false, galat: p.error?.message ?? s.error?.message ?? e.error?.message ?? r.error?.message },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      database: "supabase",
      region: "ap-southeast-1",
      ringkasan: {
        projects: p.count ?? 0,
        sites: s.count ?? 0,
        employees: e.count ?? 0,
        user_roles: r.count ?? 0,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, galat: err instanceof Error ? err.message : "Gagal menghubungi database" },
      { status: 500 },
    );
  }
}
