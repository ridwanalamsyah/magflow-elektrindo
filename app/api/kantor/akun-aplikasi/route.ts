import { NextResponse } from "next/server";
import { z } from "zod";
import { jagaAkunInvestor } from "@/lib/server/aksi-investor";
import { bacaKonteks, GalatApi, jagaAkunDirektur, tangani, wajibPeran } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/** GET — karyawan internal, status akun aplikasi, dan permintaan pindah HP (HR/Direktur). */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibPeran(ctx, ["hr", "direktur"]);
  const [{ data: emp }, { data: dev }] = await Promise.all([
    ctx.sb.from("employees").select("id, nik, nama, jabatan, no_hp, email, auth_user_id, aktif").eq("jenis", "internal").order("nama"),
    ctx.sb.from("devices").select("id, employee_id, nama_perangkat, alasan_pindah, status, aktif, didaftarkan").order("didaftarkan", { ascending: false }),
  ]);
  return NextResponse.json({
    ok: true,
    karyawan: (emp ?? []).map((e) => ({
      id: e.id, nik: e.nik, nama: e.nama, jabatan: e.jabatan, noHp: e.no_hp, email: e.email,
      akunAktif: Boolean(e.auth_user_id), aktif: e.aktif,
      hpAktif: (dev ?? []).find((d) => d.employee_id === e.id && d.aktif)?.nama_perangkat ?? null,
    })),
    pindahHp: (dev ?? [])
      .filter((d) => d.status === "menunggu")
      .map((d) => ({
        id: d.id,
        employeeId: d.employee_id,
        nama: (emp ?? []).find((e) => e.id === d.employee_id)?.nama ?? "-",
        perangkat: d.nama_perangkat,
        alasan: d.alasan_pindah,
        waktu: d.didaftarkan,
      })),
  });
});

const Terbit = z.object({
  employeeId: z.guid(),
  sandi: z
    .string()
    .min(10, "Kata sandi minimal 10 karakter")
    .max(72)
    .regex(/[A-Za-z]/, "Kata sandi harus memuat huruf")
    .regex(/\d/, "Kata sandi harus memuat angka"),
});

/** POST — terbitkan / atur ulang kata sandi karyawan (aplikasi & Panel Kantor) atau klien (portal). HR/Direktur. */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibPeran(ctx, ["hr", "direktur"]);
  const parsed = Terbit.safeParse(await req.json().catch(() => null));
  if (!parsed.success) throw new GalatApi(422, parsed.error.issues[0].message, "data_tidak_valid");
  const { employeeId, sandi } = parsed.data;

  const { data: e } = await ctx.admin
    .from("employees")
    .select("id, nama, email, no_hp, auth_user_id, jenis, aktif")
    .eq("id", employeeId)
    .maybeSingle();
  if (!e || !e.aktif) throw new GalatApi(404, "Akun aktif tidak ditemukan.", "tidak_ada");
  await jagaAkunInvestor(ctx, e.id as string);
  await jagaAkunDirektur(ctx, e.id as string);
  if (e.jenis === "klien" && !e.email) throw new GalatApi(422, "Akun klien perlu email untuk masuk portal.", "isian_tidak_lengkap");

  if (e.auth_user_id) {
    const { error } = await ctx.admin.auth.admin.updateUserById(e.auth_user_id, { password: sandi });
    if (error) throw new GalatApi(500, "Kata sandi gagal diperbarui.", "galat_server");
  } else {
    const email = e.email ?? `${String(e.no_hp).replace(/\D/g, "")}@pegawai.magflow.co.id`;
    const { data, error } = await ctx.admin.auth.admin.createUser({
      email,
      password: sandi,
      email_confirm: true,
      user_metadata: { nama: e.nama, employee_id: e.id },
    });
    if (error || !data.user) throw new GalatApi(409, "Akun gagal dibuat: email sudah dipakai akun lain.", "duplikat");
    await ctx.admin.from("employees").update({ auth_user_id: data.user.id }).eq("id", e.id);
  }
  await ctx.admin.from("audit_log").insert({
    aktor_id: ctx.pegawai.id,
    aksi: "TERBIT_SANDI_APLIKASI",
    tabel: "employees",
    data_baru: { employee_id: e.id },
  });
  return NextResponse.json({ ok: true });
});
