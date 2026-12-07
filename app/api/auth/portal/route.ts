import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { buatClientServer } from "@/lib/supabase/server";

function buatAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** GET: kembalikan profil pengguna yang sedang masuk (Panel Kantor / Portal Klien). */
export async function GET() {
  const admin = buatAdmin();
  if (!admin) {
    return NextResponse.json({ masuk: false });
  }

  try {
    const serverClient = await buatClientServer();
    const {
      data: { user },
    } = await serverClient.auth.getUser();
    if (!user) return NextResponse.json({ masuk: false });

    const { data: emp } = await admin
      .from("employees")
      .select("id, nama, email, no_hp, jabatan, jenis, user_roles(role)")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (!emp) {
      return NextResponse.json({
        masuk: true,
        profil: {
          nama: user.user_metadata?.nama ?? user.email ?? "Pengguna",
          email: user.email ?? "",
          jabatan: "Staf Kantor",
          jenis: "internal",
          roles: [] as string[],
        },
      });
    }

    const roles = Array.isArray(emp.user_roles)
      ? emp.user_roles.map((r: { role: string }) => r.role)
      : [];

    return NextResponse.json({
      masuk: true,
      profil: {
        id: emp.id,
        nama: emp.nama,
        email: emp.email ?? user.email ?? "",
        noHp: emp.no_hp,
        jabatan: emp.jabatan ?? (emp.jenis === "klien" ? "Klien" : "Staf Kantor"),
        jenis: emp.jenis as "internal" | "klien",
        roles,
      },
    });
  } catch {
    return NextResponse.json({ masuk: false });
  }
}

/**
 * POST: Login langsung menggunakan Email + Kata Sandi resmi untuk Panel Kantor & Portal Klien.
 * Otomatis mengarahkan akun internal ke /kantor dan akun klien ke /portal.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      sandi?: string;
    };

    const email = (body.email ?? "").trim().toLowerCase();
    const sandi = body.sandi ?? "";

    if (!email || !email.includes("@")) {
      return NextResponse.json({ ok: false, galat: "Masukkan alamat email yang valid." }, { status: 400 });
    }
    if (!sandi || sandi.length < 6) {
      return NextResponse.json({ ok: false, galat: "Masukkan kata sandi akun Anda." }, { status: 400 });
    }

    const admin = buatAdmin();
    if (!admin) {
      return NextResponse.json(
        { ok: false, galat: "Layanan masuk sedang tidak tersedia. Coba beberapa saat lagi." },
        { status: 500 },
      );
    }

    const { data: emp, error: empErr } = await admin
      .from("employees")
      .select("id, nama, email, no_hp, jabatan, jenis, aktif, auth_user_id, user_roles(role)")
      .ilike("email", email)
      .eq("aktif", true)
      .maybeSingle();

    if (empErr || !emp) {
      return NextResponse.json(
        { ok: false, galat: "Email belum terdaftar aktif. Hubungi HR untuk aktivasi akun." },
        { status: 404 },
      );
    }

    const serverClient = await buatClientServer();
    const { data: authData, error: signErr } = await serverClient.auth.signInWithPassword({
      email: emp.email ?? email,
      password: sandi,
    });

    if (signErr || !authData.user) {
      return NextResponse.json(
        { ok: false, galat: "Email atau kata sandi tidak sesuai. Silakan periksa kembali." },
        { status: 401 },
      );
    }

    if (!emp.auth_user_id || emp.auth_user_id !== authData.user.id) {
      await admin.from("employees").update({ auth_user_id: authData.user.id }).eq("id", emp.id);
    }

    const roles = Array.isArray(emp.user_roles)
      ? emp.user_roles.map((r: { role: string }) => r.role)
      : [];

    const tujuan = emp.jenis === "klien" ? "/portal" : "/kantor";
    const res = NextResponse.json({
      ok: true,
      tujuan,
      profil: {
        id: emp.id,
        nama: emp.nama,
        email: emp.email,
        jabatan: emp.jabatan,
        jenis: emp.jenis,
        roles,
      },
    });

    res.cookies.set("magflow_portal_jenis", emp.jenis, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, galat: "Permintaan masuk tidak valid." }, { status: 400 });
  }
}

/** DELETE: keluar bersih dari sesi Web Kantor / Portal Klien. */
export async function DELETE() {
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      const serverClient = await buatClientServer();
      await serverClient.auth.signOut();
    }
  } catch {
    // Abaikan galat signOut saat offline
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set("magflow_portal_jenis", "", { path: "/", maxAge: 0 });
  res.cookies.set("magflow_demo_session", "", { path: "/", maxAge: 0 });
  return res;
}
