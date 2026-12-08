import type { Metadata } from "next";
import Link from "next/link";
import { APK_DOWNLOAD_URL } from "@/components/situs/data";
import { ShellSitus } from "@/components/situs/ShellSitus";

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
      <section className="bg-[#0E1A33] px-6 py-14 text-white lg:px-8">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-3xl leading-[1.15] font-semibold tracking-[-0.02em] sm:text-4xl">
            Pekerjaan lapangan dikerjakan dari aplikasi Android
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/75">
            Absen, laporan harian, K3, form uji, dan serah terima alat berjalan di aplikasi Magflow FieldOps. Data
            tetap tersimpan di HP saat tidak ada sinyal dan terkirim otomatis begitu jaringan kembali.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={APK}
              className="inline-flex h-12 items-center rounded-[10px] bg-white px-5 text-[15px] font-medium text-[#0E1A33] transition hover:-translate-y-0.5"
            >
              Unduh APK
            </a>
            <span className="text-[13px] text-white/60">Versi 3.2.1 · 18 MB · Android 8 ke atas · tidak perlu Google Play services</span>
            <Link href="/portal-masuk" className="text-[14px] text-white/80 underline-offset-4 hover:underline">
              Staf kantor atau klien? Masuk di sini
            </Link>
          </div>
        </div>
      </section>
      <section className="bg-white px-6 py-14 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-xl font-semibold tracking-[-0.01em] text-zinc-900">Cara memasang</h2>
          <ol className="mt-6 space-y-4">
            {LANGKAH.map((l, i) => (
              <li key={l} className="flex gap-4 text-[15px] leading-relaxed text-zinc-600">
                <span className="mt-0.5 w-5 shrink-0 text-[13px] font-medium text-[#15499A] tabular-nums">{i + 1}</span>
                {l}
              </li>
            ))}
          </ol>
          <p className="mt-8 border-t border-zinc-200 pt-6 text-[14px] leading-relaxed text-zinc-500">
            Belum punya kata sandi, ganti HP, atau lupa kata sandi? Hubungi HR. Satu akun hanya aktif di satu HP;
            pindah HP disetujui HR dari Panel Kantor.
          </p>
        </div>
      </section>
    </ShellSitus>
  );
}
