import { NextResponse } from "next/server";
import { z } from "zod";
import { cekBatasLajuPersisten } from "@/lib/server/batas-laju";
import { bacaKonteks, buatAnon, GalatApi, tangani } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

const Isian = z.object({
  lama: z.string().min(1, "Kata sandi sekarang belum diisi.").max(200),
  baru: z
    .string()
    .min(10, "Kata sandi baru minimal 10 karakter.")
    .max(72, "Kata sandi baru maksimal 72 karakter.")
    .regex(/[A-Za-z]/, "Kata sandi baru harus memuat huruf.")
    .regex(/\d/, "Kata sandi baru harus memuat angka."),
});

/** POST /api/auth/sandi — karyawan atau klien mengganti kata sandinya sendiri. Semua sesi lama dicabut. */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req, { tanpaDuaLangkah: true });
  if (!(await cekBatasLajuPersisten(`ganti-sandi:${ctx.pegawai.id}`, 5))) {
    throw new GalatApi(429, "Terlalu banyak percobaan. Coba lagi 10 menit lagi.", "terlalu_sering");
  }
  const p = Isian.safeParse(await req.json().catch(() => null));
  if (!p.success) throw new GalatApi(422, p.error.issues[0]?.message ?? "Isian belum lengkap.", "data_tidak_valid");
  const { lama, baru } = p.data;
  if (lama === baru) throw new GalatApi(422, "Kata sandi baru harus berbeda dari yang sekarang.", "data_tidak_valid");

  const { data: e } = await ctx.admin.from("employees").select("auth_user_id").eq("id", ctx.pegawai.id).single();
  const userId = String(e?.auth_user_id ?? "");
  const { data: akun } = await ctx.admin.auth.admin.getUserById(userId);
  if (!akun.user?.email) throw new GalatApi(404, "Akun tidak ditemukan.", "tidak_ada");

  const anon = await buatAnon(req);
  const { error: salah } = await anon.auth.signInWithPassword({ email: akun.user.email, password: lama });
  if (salah) throw new GalatApi(422, "Kata sandi sekarang tidak cocok.", "sandi_salah");

  const { error } = await ctx.admin.auth.admin.updateUserById(userId, { password: baru });
  if (error) throw new GalatApi(500, "Kata sandi gagal diperbarui.", "galat_server");
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "GANTI_SANDI_SENDIRI", tabel: "employees", data_baru: { employee_id: ctx.pegawai.id } });
  return NextResponse.json({ ok: true });
});
