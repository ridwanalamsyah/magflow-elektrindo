import { NextResponse } from "next/server";
import { KELOMPOK_AWAL } from "@/lib/drive";
import { siapkanGoogle } from "@/lib/server/drive-arsip";
import { bacaSambungan, Drive, IZIN_DRIVE, sandikan, simpanSambungan, tukarKode } from "@/lib/server/google-drive";
import { bacaKonteks, GalatApi, punyaPeranGlobal, tangani, wajibInternal } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/** Google mengembalikan direktur ke sini setelah izin diberikan atau ditolak. */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  if (!punyaPeranGlobal(ctx, ["direktur"])) throw new GalatApi(403, "Hanya direktur yang bisa menyambungkan Google Drive.", "tanpa_hak");
  const u = new URL(req.url);
  const pulang = (hasil: string) => {
    const r = NextResponse.redirect(new URL(`/kantor/akses?tab=cadangan&drive=${hasil}#drive`, u.origin), 302);
    r.cookies.set("drive_keadaan", "", { path: "/api/kantor/drive", maxAge: 0 });
    return r;
  };
  const kode = u.searchParams.get("code");
  const keadaan = u.searchParams.get("state");
  const simpan = /(?:^|;\s*)drive_keadaan=([^;]+)/.exec(req.headers.get("cookie") ?? "")?.[1];
  if (!keadaan || !simpan || keadaan !== simpan) return pulang("ulang");
  if (!kode) return pulang("batal");
  const { g, rahasia } = await siapkanGoogle();
  if (!g) return pulang("ulang");
  try {
    const t = await tukarKode(g, kode, `${u.origin}/api/kantor/drive/kembali`);
    // Kotak izin Drive bisa saja tidak dicentang di halaman Google.
    if (!t.refresh_token || !(t.scope ?? "").split(" ").includes(IZIN_DRIVE)) return pulang("izin");
    const d = new Drive(g.api, t.access_token!);
    const email = await d.email();
    const db = ctx.admin.db;
    const lama = await bacaSambungan(db);
    const sama = lama?.email === email && (await d.ada(lama.akar).catch(() => false));
    const akar = sama ? lama!.akar : await d.buatFolder("Magflow Panel");
    // Akun atau folder baru: arsip dimulai dari awal di tempat yang baru.
    if (!sama) await Promise.all([db.prepare("DELETE FROM drive_folder").run(), db.prepare("DELETE FROM drive_arsip").run()]);
    await simpanSambungan(db, { email, akar, tokenRahasia: await sandikan(t.refresh_token, rahasia), kelompok: lama?.kelompok ?? KELOMPOK_AWAL, sejak: new Date().toISOString(), oleh: ctx.pegawai.nama });
    await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "DRIVE_HUBUNG", tabel: "drive_arsip", data_baru: { email } });
    return pulang("sambung");
  } catch (e) {
    console.error("[drive] sambung", e);
    return pulang("gagal");
  }
});
