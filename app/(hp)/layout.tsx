import Link from "next/link";
import { LogoNama } from "@/components/logo";
import { APK_DOWNLOAD_URL } from "@/components/situs/data";

/**
 * Tidak ada mode PWA di browser: seluruh modul lapangan teknisi & site lead
 * hanya dijalankan melalui Aplikasi Android Native resmi (Kotlin + Jetpack Compose).
 */
export default function LayoutHp() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#F4F4F5] px-6 py-12 text-[#18181B]">
      <div className="w-full max-w-md space-y-6 rounded-[14px] border border-[#E4E4E7] bg-white p-7">
        <LogoNama />

        <div className="space-y-2">
          <h1 className="text-[22px] leading-7 font-semibold text-[#18181B]">
            Khusus Aplikasi Android FieldOps
          </h1>
          <p className="text-[14px] leading-relaxed text-[#52525B]">
            Modul absensi GPS anti-mock, kamera berwatermark, verifikasi wajah ML Kit, K3, dan form
            uji lapangan tidak berjalan di browser/PWA. Gunakan aplikasi Android native resmi PT.
            Magflow Elektrindo Persada.
          </p>
        </div>

        <div className="space-y-2.5">
          <a
            href={APK_DOWNLOAD_URL}
            className="flex h-12 w-full items-center justify-center rounded-[10px] bg-[#15499A] px-5 text-[15px] font-medium text-white transition-colors hover:bg-[#0F3A7D]"
          >
            Unduh APK Android Native (v2.0 · 40 MB)
          </a>
          <Link
            href="/portal-masuk"
            className="flex h-12 w-full items-center justify-center rounded-[10px] border border-[#E4E4E7] bg-white px-5 text-[15px] font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
          >
            Masuk Panel Kantor / Portal Klien
          </Link>
        </div>

        <div className="border-t border-[#E4E4E7] pt-4 text-center">
          <Link href="/" className="text-[13px] font-medium text-[#15499A] hover:underline">
            ← Kembali ke website perusahaan
          </Link>
        </div>
      </div>
    </main>
  );
}
