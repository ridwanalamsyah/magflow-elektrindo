import { NextResponse } from "next/server";
import { buatKlienAdmin, buatKlienServer } from "@/lib/cloudflare/client";
import { NAMA_COOKIE_SESI } from "@/lib/cloudflare/jwt";
import { bacaJson, cekBatasLajuPersisten, ipDari } from "@/lib/server/batas-laju";
import { catatPerangkat } from "@/lib/server/perangkat-masuk";
import { cocokkanKode, hashKodeCadangan } from "@/lib/server/totp";

/** GET: kembalikan profil pengguna yang sedang masuk (Panel Kantor / Portal Klien). */
export async function GET() {
  try {
    const [admin, serverClient] = await Promise.all([buatKlienAdmin(), buatKlienServer()]);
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
          nama: (user.user_metadata?.nama as string | undefined) ?? user.email ?? "Pengguna",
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
        email: (emp.email as string | null) ?? user.email ?? "",
        noHp: emp.no_hp,
        jabatan: (emp.jabatan as string | null) ?? (emp.jenis === "klien" ? "Klien" : "Staf Kantor"),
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
    const body = (await bacaJson(request)) as {
      email?: string;
      sandi?: string;
      kode?: string;
    };

    const email = (body.email ?? "").trim().toLowerCase();
    const sandi = body.sandi ?? "";
    const gagal = () =>
      NextResponse.json(
        { ok: false, galat: "Email atau kata sandi tidak sesuai. Silakan periksa kembali." },
        { status: 401 },
      );

    const [lolosIp, lolosEmail] = await Promise.all([
      cekBatasLajuPersisten(`portal:${ipDari(request)}`, 20),
      cekBatasLajuPersisten(`portal:${email}`, 8),
    ]);
    if (!lolosIp || !lolosEmail) {
      return NextResponse.json(
        { ok: false, galat: "Terlalu banyak percobaan masuk. Tunggu 10 menit lalu coba lagi." },
        { status: 429 },
      );
    }

    if (!email || !email.includes("@")) {
      return NextResponse.json({ ok: false, galat: "Masukkan alamat email yang valid." }, { status: 400 });
    }
    if (!sandi || sandi.length < 6) {
      return NextResponse.json({ ok: false, galat: "Masukkan kata sandi akun Anda." }, { status: 400 });
    }

    let admin;
    try {
      admin = await buatKlienAdmin();
    } catch {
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

    if (empErr || !emp || !emp.auth_user_id) return gagal();

    const serverClient = await buatKlienServer();
    const { data: authData, error: signErr } = await serverClient.auth.signInWithPassword({
      email: (emp.email as string | null) ?? email,
      password: sandi,
    });

    if (signErr || !authData.user || !authData.session) return gagal();
    if (emp.auth_user_id !== authData.user.id) {
      await serverClient.auth.signOut();
      return gagal();
    }

    // Verifikasi dua langkah: bila aktif, sesi baru diberikan hanya setelah kode autentikator benar.
    if (emp.jenis === "internal") {
      const { data: totp } = await admin.from("employee_totp").select("rahasia, aktif, dipakai_terakhir, kode_cadangan").eq("employee_id", emp.id).maybeSingle();
      if (totp?.aktif) {
        const kode = (body.kode ?? "").replace(/\s/g, "");
        // signInWithPassword sudah menulis cookie sesi: cabut sesinya dan hapus cookie sebelum meminta kode.
        const mintaKode = async (galat?: string) => {
          await admin.auth.admin.signOut(authData.session!.access_token);
          // Cookie sesi ditulis signInWithPassword ke penyimpanan cookies(); hapus di sana juga
          // supaya tidak tertimpa saat respons digabung.
          const { cookies } = await import("next/headers");
          (await cookies()).set(NAMA_COOKIE_SESI, "", { path: "/", maxAge: 0 });
          const r = NextResponse.json({ ok: false, perluKode: true, ...(galat ? { galat } : {}) }, { status: 401 });
          r.cookies.set(NAMA_COOKIE_SESI, "", { path: "/", maxAge: 0 });
          return r;
        };
        if (!kode) return mintaKode();
        if (/^\d{8}$/.test(kode)) {
          // Kode cadangan: sekali pakai, langsung dihapus dari daftar.
          const h = await hashKodeCadangan(kode);
          const sisa = (totp.kode_cadangan as string[] | null) ?? [];
          if (!sisa.includes(h)) return mintaKode("Kode cadangan salah atau sudah pernah dipakai.");
          await admin.from("employee_totp").update({ kode_cadangan: sisa.filter((x) => x !== h) }).eq("employee_id", emp.id);
          await admin.from("audit_log").insert({ aktor_id: emp.id, aksi: "TOTP_CADANGAN", tabel: "employee_totp", data_baru: { sisa: sisa.length - 1 } });
        } else {
          const langkah = await cocokkanKode(totp.rahasia as string, kode);
          if (langkah === null || (totp.dipakai_terakhir != null && langkah <= Number(totp.dipakai_terakhir))) {
            return mintaKode("Kode verifikasi salah atau sudah kedaluwarsa.");
          }
          await admin.from("employee_totp").update({ dipakai_terakhir: langkah }).eq("employee_id", emp.id);
        }
        await serverClient.auth.tandaiDuaLangkah(authData.session.access_token);
      }
    }

    const roles = Array.isArray(emp.user_roles)
      ? emp.user_roles.map((r: { role: string }) => r.role)
      : [];

    const { data: investor } = emp.jenis === "klien" ? await admin.from("investors").select("id").eq("employee_id", emp.id).maybeSingle() : { data: null };
    await catatPerangkat(request, admin, {
      employeeId: emp.id as string, userId: authData.user.id, refreshToken: authData.session.refresh_token,
      tautan: investor ? "/investor#perangkat" : emp.jenis === "klien" ? "/portal#akun" : "/kantor/akun#perangkat",
    });
    const tujuan = investor ? "/investor" : emp.jenis === "klien" ? "/portal" : "/kantor";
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

    const maksDetik = 60 * 60 * 24 * 7;
    res.cookies.set(NAMA_COOKIE_SESI, authData.session.access_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: maksDetik,
    });
    res.cookies.set("magflow_portal_jenis", String(emp.jenis), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: maksDetik,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, galat: "Permintaan masuk tidak valid." }, { status: 400 });
  }
}

/** DELETE: keluar bersih dari sesi Web Kantor / Portal Klien. */
export async function DELETE() {
  try {
    const serverClient = await buatKlienServer();
    await serverClient.auth.signOut();
  } catch {
    // Abaikan galat signOut saat offline
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(NAMA_COOKIE_SESI, "", { path: "/", maxAge: 0 });
  res.cookies.set("magflow_portal_jenis", "", { path: "/", maxAge: 0 });
  res.cookies.set("magflow_demo_session", "", { path: "/", maxAge: 0 });
  return res;
}
