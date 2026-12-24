import { NextResponse } from "next/server";
import { z } from "zod";
import { bacaKonteks, galatDb, GalatApi, jagaAkunDirektur, peranWajibDuaLangkah, punyaPeranGlobal, tangani, wajibInternal, type Konteks } from "@/lib/server/konteks";
import { masihSandiBawaan } from "@/lib/server/sandi-bawaan";
import { buatKlienServer } from "@/lib/cloudflare/client";
import { cekBatasLajuPersisten } from "@/lib/server/batas-laju";
import { buatKodeCadangan, buatRahasia, cocokkanKode, hashKodeCadangan, uriOtpauth } from "@/lib/server/totp";

export const dynamic = "force-dynamic";

const kode = z.string().trim().regex(/^\d{6}$/, "Kode berisi 6 angka dari aplikasi autentikator.");
const AKSI = z.discriminatedUnion("aksi", [
  z.object({ aksi: z.literal("mulai") }),
  z.object({ aksi: z.literal("aktifkan"), kode }),
  z.object({ aksi: z.literal("matikan"), kode }),
  z.object({ aksi: z.literal("cadangan"), kode }),
  z.object({ aksi: z.literal("reset"), employeeId: z.guid() }),
]);

async function audit(ctx: Konteks, aksi: string, data: unknown) {
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi, tabel: "employee_totp", data_baru: data });
}

/**
 * POST /api/kantor/2fa — verifikasi dua langkah akun kantor sendiri.
 * mulai → rahasia baru (belum aktif) + URI otpauth untuk dipindai; aktifkan/matikan butuh kode yang benar.
 * reset (HR/direktur) mematikan 2FA karyawan lain yang kehilangan HP.
 */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req, { tanpaDuaLangkah: true });
  wajibInternal(ctx);
  const p = AKSI.safeParse(await req.json().catch(() => null));
  if (!p.success) throw new GalatApi(422, p.error.issues[0]?.message ?? "Isian belum lengkap.", "data_tidak_valid");
  const d = p.data;
  const me = ctx.pegawai.id;

  if (d.aksi === "reset") {
    await bacaKonteks(req); // mereset milik orang lain butuh sesi yang sudah lolos dua langkah
    if (!punyaPeranGlobal(ctx, ["hr", "direktur"])) throw new GalatApi(403, "Hanya HR atau direktur yang bisa mereset verifikasi dua langkah.", "tanpa_hak");
    if (d.employeeId === me) throw new GalatApi(403, "Matikan verifikasi dua langkah Anda sendiri lewat kode aplikasi.", "tanpa_hak");
    await jagaAkunDirektur(ctx, d.employeeId);
    const { error } = await ctx.admin.from("employee_totp").delete().eq("employee_id", d.employeeId);
    if (error) galatDb(error, "Reset gagal.");
    await audit(ctx, "TOTP_RESET", { employee_id: d.employeeId });
    return NextResponse.json({ ok: true });
  }

  const { data: ada } = await ctx.admin.from("employee_totp").select("rahasia, aktif, dipakai_terakhir").eq("employee_id", me).maybeSingle();

  if (d.aksi === "mulai") {
    if (ada?.aktif) throw new GalatApi(409, "Verifikasi dua langkah sudah aktif.", "konflik");
    if (await masihSandiBawaan(ctx)) throw new GalatApi(422, "Ganti kata sandi bawaan dulu, lalu masuk lagi.", "sandi_bawaan");
    const rahasia = buatRahasia();
    const { error } = await ctx.admin.from("employee_totp").upsert({ employee_id: me, rahasia, aktif: false, dipakai_terakhir: null }, { onConflict: "employee_id" });
    if (error) galatDb(error, "Gagal menyiapkan verifikasi dua langkah.");
    const akun = ctx.pegawai.email || ctx.pegawai.nama;
    return NextResponse.json({ ok: true, rahasia, uri: uriOtpauth(rahasia, String(akun)) });
  }

  if (!(await cekBatasLajuPersisten(`totp:${me}`, 8))) throw new GalatApi(429, "Terlalu banyak percobaan. Tunggu 10 menit.", "batas_laju");
  if (!ada) throw new GalatApi(404, "Mulai pengaturan dulu.", "tidak_ada");
  const langkah = await cocokkanKode(ada.rahasia as string, d.kode);
  if (langkah === null || (ada.dipakai_terakhir != null && langkah <= Number(ada.dipakai_terakhir))) {
    throw new GalatApi(422, "Kode salah atau sudah kedaluwarsa. Coba kode terbaru di aplikasi.", "data_tidak_valid");
  }

  if (d.aksi === "aktifkan") {
    if (ada.aktif) return NextResponse.json({ ok: true });
    const cadangan = buatKodeCadangan();
    const { error } = await ctx.admin
      .from("employee_totp")
      .update({ aktif: true, dipakai_terakhir: langkah, kode_cadangan: await Promise.all(cadangan.map(hashKodeCadangan)) })
      .eq("employee_id", me);
    if (error) galatDb(error, "Gagal mengaktifkan.");
    await (await buatKlienServer()).auth.tandaiDuaLangkah();
    await audit(ctx, "TOTP_AKTIF", {});
    return NextResponse.json({ ok: true, cadangan });
  }

  if (!ada.aktif) throw new GalatApi(409, "Verifikasi dua langkah belum aktif.", "konflik");
  if (d.aksi === "cadangan") {
    const baru = buatKodeCadangan();
    const { error } = await ctx.admin.from("employee_totp").update({ dipakai_terakhir: langkah, kode_cadangan: await Promise.all(baru.map(hashKodeCadangan)) }).eq("employee_id", me);
    if (error) galatDb(error, "Kode cadangan gagal dibuat.");
    await audit(ctx, "TOTP_CADANGAN_BARU", {});
    return NextResponse.json({ ok: true, cadangan: baru });
  }

  if (peranWajibDuaLangkah(ctx.peran)) throw new GalatApi(403, "Peran Anda wajib memakai kode masuk dua langkah. Ganti HP? Minta HR atau direktur mereset.", "tanpa_hak");
  const { error } = await ctx.admin.from("employee_totp").delete().eq("employee_id", me);
  if (error) galatDb(error, "Gagal mematikan.");
  await audit(ctx, "TOTP_MATI", {});
  return NextResponse.json({ ok: true });
});
