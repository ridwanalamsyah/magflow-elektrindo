import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DuaLangkah } from "@/components/kantor/dua-langkah";
import { Logo } from "@/components/logo";
import { GantiSandi } from "@/components/web/ganti-sandi";
import { TombolKeluar } from "@/components/web/tombol-keluar";
import { bacaKonteks, GalatApi, peranWajibDuaLangkah, type Konteks } from "@/lib/server/konteks";
import { masihSandiBawaan } from "@/lib/server/sandi-bawaan";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Amankan akun", robots: { index: false } };

/** Satu-satunya halaman yang terbuka selama kata sandi awal belum diganti, atau (direktur, finance, HR) kode dua langkah belum aktif. */
export default async function Pengaman() {
  let ctx: Konteks;
  try {
    ctx = await bacaKonteks(new Request("http://kantor.lokal/"), { tanpaDuaLangkah: true });
  } catch (e) {
    if (e instanceof GalatApi) redirect("/portal-masuk?tab=karyawan");
    throw e;
  }
  const bawaan = await masihSandiBawaan(ctx);
  if (!bawaan && ctx.pegawai.jenis !== "internal") redirect("/portal");
  if (!bawaan && !peranWajibDuaLangkah(ctx.peran)) redirect("/kantor");
  const { data: t } = await ctx.admin.from("employee_totp").select("aktif").eq("employee_id", ctx.pegawai.id).maybeSingle();
  if (!bawaan && t?.aktif) redirect("/kantor");

  return (
    <main className="min-h-dvh bg-latar px-5 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <Logo className="h-9 w-auto" />
          <TombolKeluar />
        </div>
        <div className="kartu mt-8 p-6 sm:p-9">
          <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.02em] text-balance text-teks sm:text-[28px]">
            {bawaan ? "Ganti kata sandi bawaan dulu" : "Amankan akun Anda"}
          </h1>
          <p className="mt-2.5 max-w-xl text-isi text-teks-2">
            {bawaan
              ? "Akun ini masih memakai kata sandi awal. Buat kata sandi sendiri, lalu masuk lagi."
              : "Akun direktur, keuangan, dan HR membuka data gaji serta tagihan. Karena itu masuk ke Panel Kantor memerlukan kode 6 angka dari HP Anda. Cukup diatur sekali, sekitar dua menit."}
          </p>
          <div className="mt-7">{bawaan ? <GantiSandi langsung /> : <DuaLangkah aktif={false} wajib />}</div>
        </div>
      </div>
    </main>
  );
}
