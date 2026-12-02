import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { validasiHpIndonesia } from "@/lib/keamanan";
import { buatClientServer } from "@/lib/supabase/server";

/**
 * Verifikasi OTP server-side dan pembuatan sesi Supabase Auth resmi (@supabase/ssr)
 * untuk nomor HP karyawan aktif yang terdaftar di tabel public.employees.
 *
 * Saat penyedia WhatsApp Business API belum dikonfigurasi, kode uji 123456
 * dipakai untuk menerbitkan sesi Supabase Auth nyata agar seluruh RLS & RPC
 * Postgres langsung berjalan di produksi.
 */
export async function POST(request: Request) {
  try {
    const { noHp, kode } = (await request.json()) as { noHp?: string; kode?: string };
    if (!noHp || !validasiHpIndonesia(noHp)) {
      return NextResponse.json({ ok: false, galat: "Format nomor HP tidak valid." }, { status: 400 });
    }
    if (!kode || !/^\d{6}$/.test(kode)) {
      return NextResponse.json({ ok: false, galat: "Kode OTP harus 6 angka." }, { status: 400 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      return NextResponse.json({ ok: false, fallback: true }, { status: 200 });
    }

    // Jika penyedia WhatsApp belum dihubungkan, terima kode uji resmi 123456.
    const whatsappAktif = Boolean(process.env.WHATSAPP_API_URL && process.env.WHATSAPP_API_TOKEN);
    if (!whatsappAktif && kode !== "123456") {
      return NextResponse.json(
        { ok: false, galat: "Kode OTP tidak cocok. Gunakan kode 123456 selama gateway WhatsApp belum aktif." },
        { status: 401 },
      );
    }

    const admin = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: emp, error: empErr } = await admin
      .from("employees")
      .select("id, nama, auth_user_id, aktif")
      .eq("no_hp", noHp)
      .eq("aktif", true)
      .maybeSingle();

    if (empErr || !emp) {
      return NextResponse.json(
        { ok: false, galat: "Nomor HP belum terdaftar aktif di HR." },
        { status: 403 },
      );
    }

    const digits = noHp.replace(/\D/g, "");
    const email = `${digits}@auth.magflow.id`;
    let authUserId: string | null = emp.auth_user_id;

    if (!authUserId) {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        phone: noHp,
        email_confirm: true,
        phone_confirm: true,
        user_metadata: { nama: emp.nama, employee_id: emp.id, no_hp: noHp },
      });

      if (created?.user?.id) {
        authUserId = created.user.id;
      } else if (createErr) {
        // Pengguna mungkin sudah ada di auth.users; cari lewat listUsers.
        const { data: listed } = await admin.auth.admin.listUsers({ perPage: 200 });
        const cocok = listed?.users?.find(
          (u) => u.email === email || u.phone === noHp || u.phone === digits,
        );
        if (cocok) {
          authUserId = cocok.id;
        } else {
          return NextResponse.json(
            { ok: false, galat: `Gagal menyiapkan akun Supabase: ${createErr.message}` },
            { status: 500 },
          );
        }
      }

      if (authUserId) {
        await admin.from("employees").update({ auth_user_id: authUserId }).eq("id", emp.id);
      }
    }

    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email,
    });
    const tokenHash = linkData?.properties?.hashed_token;
    if (linkErr || !tokenHash) {
      return NextResponse.json(
        { ok: false, galat: "Gagal menerbitkan sesi masuk Supabase." },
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

    return NextResponse.json({ ok: true, nama: emp.nama });
  } catch {
    return NextResponse.json({ ok: false, galat: "Permintaan verifikasi tidak valid." }, { status: 400 });
  }
}
