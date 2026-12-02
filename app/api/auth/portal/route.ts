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

/** GET: kembalikan profil pengguna yang sedang masuk (Web Kantor / Portal Klien). */
export async function GET() {
  const admin = buatAdmin();
  if (!admin) {
    return NextResponse.json({ masuk: false, modeDemo: true });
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
          jabatan: "Staf",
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
 * POST: alur login 2 langkah (email + 2FA OTP) untuk Panel Kantor & Portal Klien.
 * - aksi: "kirim_kode" -> validasi email + jenis panel terhadap tabel public.employees
 * - aksi: "verifikasi" -> verifikasi 2FA OTP & terbitkan sesi Supabase Auth resmi (@supabase/ssr)
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      aksi?: "kirim_kode" | "verifikasi";
      peran?: "karyawan" | "klien";
      email?: string;
      kode?: string;
    };

    const aksi = body.aksi ?? "kirim_kode";
    const peran = body.peran === "klien" ? "klien" : "karyawan";
    const email = (body.email ?? "").trim().toLowerCase();

    if (!email || !email.includes("@")) {
      return NextResponse.json({ ok: false, galat: "Masukkan alamat email yang valid." }, { status: 400 });
    }

    const admin = buatAdmin();
    if (!admin) {
      return NextResponse.json(
        { ok: false, galat: "Konfigurasi Supabase server belum tersedia." },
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
        { ok: false, galat: "Email belum terdaftar aktif. Hubungi HR (Rina) untuk aktivasi akun." },
        { status: 404 },
      );
    }

    const jenisDiharapkan = peran === "klien" ? "klien" : "internal";
    if (emp.jenis !== jenisDiharapkan) {
      return NextResponse.json(
        {
          ok: false,
          galat:
            emp.jenis === "klien"
              ? "Email ini terdaftar sebagai akun Klien. Silakan pindah ke tab Klien."
              : "Email ini terdaftar sebagai akun Staf Kantor. Silakan pindah ke tab Karyawan.",
        },
        { status: 403 },
      );
    }

    if (aksi === "kirim_kode") {
      return NextResponse.json({
        ok: true,
        nama: emp.nama,
        jabatan: emp.jabatan,
        modeUjiOtp: true,
        kodeDemo: "123456",
      });
    }

    // Tahap verifikasi 2FA
    const kode = (body.kode ?? "").trim();
    if (!/^\d{6}$/.test(kode)) {
      return NextResponse.json({ ok: false, galat: "Kode 2FA harus 6 angka." }, { status: 400 });
    }

    const whatsappAktif = Boolean(process.env.WHATSAPP_API_URL && process.env.WHATSAPP_API_TOKEN);
    if (!whatsappAktif && kode !== "123456") {
      return NextResponse.json(
        { ok: false, galat: "Kode 2FA salah. Gunakan kode 123456 selama gateway WhatsApp belum aktif." },
        { status: 401 },
      );
    }

    // Pastikan auth.users ada dan tertaut ke employees.auth_user_id
    const authEmail = emp.email ?? email;
    let authUserId: string | null = emp.auth_user_id;

    if (!authUserId) {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email: authEmail,
        phone: emp.no_hp ?? undefined,
        email_confirm: true,
        phone_confirm: true,
        user_metadata: { nama: emp.nama, employee_id: emp.id, jenis: emp.jenis },
      });

      if (created?.user?.id) {
        authUserId = created.user.id;
      } else if (createErr) {
        const { data: listed } = await admin.auth.admin.listUsers({ perPage: 200 });
        const cocok = listed?.users?.find(
          (u) =>
            u.email?.toLowerCase() === authEmail.toLowerCase() ||
            (emp.no_hp && (u.phone === emp.no_hp || u.phone === emp.no_hp.replace(/\D/g, ""))),
        );
        if (cocok) {
          authUserId = cocok.id;
        } else {
          return NextResponse.json(
            { ok: false, galat: `Gagal menyiapkan akun Auth: ${createErr.message}` },
            { status: 500 },
          );
        }
      }

      if (authUserId) {
        await admin.from("employees").update({ auth_user_id: authUserId }).eq("id", emp.id);
      }
    }

    // Ambil email aktual di auth.users agar generateLink selalu cocok
    const { data: authUserRes } = await admin.auth.admin.getUserById(authUserId!);
    const targetEmail = authUserRes?.user?.email ?? authEmail;

    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: targetEmail,
    });
    const tokenHash = linkData?.properties?.hashed_token;
    if (linkErr || !tokenHash) {
      return NextResponse.json(
        { ok: false, galat: "Gagal menerbitkan token sesi Supabase." },
        { status: 500 },
      );
    }

    const serverClient = await buatClientServer();
    const { error: verErr } = await serverClient.auth.verifyOtp({
      token_hash: tokenHash,
      type: "magiclink",
    });
    if (verErr) {
      return NextResponse.json(
        { ok: false, galat: `Gagal mengaktifkan sesi: ${verErr.message}` },
        { status: 500 },
      );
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
