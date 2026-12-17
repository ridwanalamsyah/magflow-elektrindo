import type { Metadata } from "next";
import Link from "next/link";
import { APK_DOWNLOAD_URL } from "@/components/situs/data";
import { AntoraBtn, AntoraPageHeader, ShellSitus } from "@/components/situs/ShellSitus";

export const metadata: Metadata = {
  title: "Aplikasi lapangan Magflow FieldOps — PT. Magflow Elektrindo Persada",
  description: "Aplikasi Android untuk teknisi, site lead, dan HSE PT. Magflow Elektrindo Persada.",
  robots: { index: false },
};

const APK = APK_DOWNLOAD_URL;

const LANGKAH = [
  "Unduh berkas APK dari tombol di halaman ini menggunakan HP Android 8 atau lebih baru.",
  "Masih memakai versi 2.0.0? Copot dulu aplikasi lama itu, cukup sekali. Versi berikutnya terpasang langsung di atasnya.",
  "Buka berkas yang terunduh. Bila diminta, izinkan pemasangan dari peramban yang Anda pakai.",
  "Masuk dengan nomor HP atau email dan kata sandi yang diberikan HR, lalu buat PIN 6 angka.",
  "Setujui pemakaian data lokasi dan wajah, lalu daftarkan wajah dari tiga sudut.",
];

export default function HalamanAplikasi() {
  return (
    <ShellSitus>
      <AntoraPageHeader
        eyebrow="FIELDOPS MOBILE · ANDROID APK"
        title="OPERASI LAPANGAN LEWAT APLIKASI ANDROID"
        description="Absen geofence, laporan harian berfoto, K3, lembar uji, dan serah terima alat berjalan di aplikasi Magflow FieldOps—tetap tersimpan offline di site tanpa sinyal."
      >
        <div className="flex flex-wrap items-center gap-5">
          <AntoraBtn href={APK} variant="solid-light">
            Unduh APK Android
          </AntoraBtn>
          <span className="ant-mono text-[10.5px] text-white/65">
            VERSI 3.2.4 · ANDROID 8+ · OFFLINE-FIRST
          </span>
          <Link
            href="/portal-masuk"
            className="text-[13.5px] text-white/85 underline underline-offset-4 hover:text-white"
          >
            Staf kantor atau klien? Masuk Portal →
          </Link>
        </div>
      </AntoraPageHeader>

      <section className="bg-white py-16 lg:py-24">
        <div className="ant-shell max-w-4xl">
          <p className="ant-mono text-[#15499A]/80">INSTALLATION GUIDE</p>
          <h2 className="ant-display mt-2 text-[28px] text-[#0B192F] sm:text-[36px]">
            PANDUAN PEMASANGAN PERANGKAT
          </h2>
          <ol className="mt-8 divide-y divide-[#15499A]/12 border border-[#15499A]/16 bg-[#FAFAFA]">
            {LANGKAH.map((l, i) => (
              <li
                key={l}
                className="flex items-start gap-5 px-6 py-4 text-[14.5px] leading-[1.6] text-[#243247]"
              >
                <span className="ant-mono mt-1 shrink-0 text-[#0B192F]">0{i + 1}</span>
                <span>{l}</span>
              </li>
            ))}
          </ol>
          <p className="mt-8 border-l-2 border-[#15499A] bg-[#F4F2ED] px-5 py-4 text-[13.5px] leading-[1.6] text-[#243247]">
            Belum punya kata sandi, ganti HP, atau lupa kata sandi? Hubungi HR. Satu akun hanya
            aktif di satu perangkat terdaftar; perpindahan perangkat disetujui HR dari Panel Kantor.
          </p>
        </div>
      </section>
    </ShellSitus>
  );
}
