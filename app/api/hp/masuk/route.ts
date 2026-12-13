import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { z } from "zod";
import { normalisasiHp, validasiHpIndonesia } from "@/lib/keamanan";
import { cekBatasLaju, ipDari } from "@/lib/server/batas-laju";
import { buatAdmin, buatAnon, GalatApi, tangani } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

const Masuk = z.object({
  /** Nomor HP (08xx / +628xx) atau email kantor. */
  akun: z.string().trim().min(5).max(120),
  sandi: z.string().min(8).max(128),
  perangkatId: z.string().trim().min(8).max(128),
  namaPerangkat: z.string().trim().max(120).optional(),
});

/**
 * POST /api/hp/masuk — masuk Aplikasi Android dengan nomor HP (atau email) + kata sandi
 * yang diterbitkan HR dari Panel Kantor. Mengembalikan token sesi dan status perangkat
 * (satu HP aktif per akun; HP baru menunggu persetujuan HR).
 */
export const POST = tangani(async (req: Request) => {
  const parsed = Masuk.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    throw new GalatApi(400, "Isi nomor HP dan kata sandi (minimal 8 karakter).", "isian_tidak_lengkap");
  }
  const { akun, sandi, perangkatId, namaPerangkat } = parsed.data;

  if (!cekBatasLaju(`masuk:${ipDari(req)}:${akun.toLowerCase()}`)) {
    throw new GalatApi(429, "Terlalu banyak percobaan. Tunggu 10 menit lalu coba lagi.", "terlalu_sering");
  }

  const admin = buatAdmin();
  const pakaiEmail = akun.includes("@");
  let query = admin.from("employees").select("id, nama, email, jenis, aktif, auth_user_id");
  if (pakaiEmail) {
    query = query.ilike("email", akun);
  } else {
    if (!validasiHpIndonesia(normalisasiHp(akun))) throw new GalatApi(400, "Format nomor HP tidak valid.", "hp_tidak_valid");
    query = query.eq("no_hp", normalisasiHp(akun));
  }
  const { data: emp } = await query.maybeSingle();

  const gagal = () => new GalatApi(401, "Nomor HP atau kata sandi tidak sesuai.", "kredensial_salah");
  if (!emp || !emp.aktif) throw gagal();
  if (emp.jenis !== "internal") {
    throw new GalatApi(403, "Aplikasi lapangan khusus karyawan. Klien masuk lewat Portal Klien di website.", "bukan_karyawan");
  }
  if (!emp.auth_user_id) {
    throw new GalatApi(403, "Akun aplikasi belum diaktifkan. Minta HR menerbitkan kata sandi.", "belum_aktif");
  }

  const { data: authUser } = await admin.auth.admin.getUserById(emp.auth_user_id);
  const email = authUser.user?.email;
  if (!email) throw gagal();

  const anon = buatAnon();
  const { data: sesi, error } = await anon.auth.signInWithPassword({ email, password: sandi });
  if (error || !sesi.session) throw gagal();

  const sbPengguna = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${sesi.session.access_token}` } },
  });
  const { data: dev, error: devErr } = await sbPengguna.rpc("daftarkan_perangkat", {
    p_device_id: perangkatId,
    p_nama_perangkat: namaPerangkat ?? null,
    p_alasan: null,
  });
  if (devErr) throw new GalatApi(500, "Perangkat gagal didaftarkan. Coba lagi.", "perangkat_gagal");

  return NextResponse.json({
    ok: true,
    sesi: {
      accessToken: sesi.session.access_token,
      refreshToken: sesi.session.refresh_token,
      kedaluwarsa: sesi.session.expires_at ?? Math.floor(Date.now() / 1000) + 3600,
    },
    perangkat: (dev as { status: string }).status === "aktif" ? "aktif" : "menunggu_hr",
    nama: emp.nama,
  });
});
