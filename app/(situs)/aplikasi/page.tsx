import type { Metadata } from "next";
import Link from "next/link";
import { APK_DOWNLOAD_URL } from "@/components/situs/data";
import { AntoraBtn, AntoraPageHeader, ShellSitus } from "@/components/situs/ShellSitus";

export const metadata: Metadata = {
  title: "Aplikasi Lapangan Magflow FieldOps",
  description: "Aplikasi Android untuk teknisi, site lead, dan petugas K3 PT. Magflow Elektrindo Persada.",
  robots: { index: false },
};

const LANGKAH = [
  "Unduh berkas APK dari tombol di halaman ini menggunakan ponsel Android 8 atau lebih baru.",
  "Apabila perangkat masih memasang versi 2.0.0, hapus aplikasi lama tersebut satu kali sebelum memasang versi terbaru.",
  "Buka berkas APK yang terunduh, lalu izinkan pemasangan dari peramban saat diminta.",
  "Masuk menggunakan nomor HP atau email dan kata sandi dari HR, kemudian buat PIN 6 angka.",
  "Setujui akses lokasi proyek serta kamera, lalu daftarkan wajah dari tiga sudut pencahayaan.",
];

export default function HalamanAplikasi() {
  return (
    <ShellSitus>
      <AntoraPageHeader
        title="Operasi Lapangan lewat Aplikasi Android"
        description="Absensi geofence, laporan harian berfoto, K3, lembar hasil uji, dan serah terima alat berjalan di aplikasi Magflow FieldOps serta tetap tersimpan luring di gardu tanpa sinyal."
      >
        <div className="flex flex-wrap items-center gap-5">
          <AntoraBtn href={APK_DOWNLOAD_URL} variant="solid-light">
            Unduh APK Android
          </AntoraBtn>
          <span className="text-[13px] text-white/75 tabular-nums">
            Versi 3.3.0 · Android 8+ · Tersimpan luring
          </span>
          <Link
            href="/portal-masuk"
            className="inline-flex min-h-[44px] items-center text-[14px] text-white/90 underline underline-offset-4 hover:text-white"
          >
            Staf kantor atau klien? Masuk Portal →
          </Link>
        </div>
      </AntoraPageHeader>

      <section className="bg-white py-16 lg:py-24">
        <div className="ant-shell max-w-4xl">
          <h2 className="u-h3 text-[#0B192F]">Panduan Pemasangan Perangkat</h2>
          <ol className="mt-8 divide-y divide-[#15499A]/14 border border-[#15499A]/16 bg-[#F8FAFD] rounded-[14px] overflow-hidden">
            {LANGKAH.map((l, i) => (
              <li
                key={l}
                className="flex items-start gap-5 px-6 py-4 text-[15px] leading-[1.55] text-[#243247]"
              >
                <span className="mt-0.5 shrink-0 font-semibold text-[#15499A] tabular-nums">
                  {i + 1}.
                </span>
                <span>{l}</span>
              </li>
            ))}
          </ol>
          <p className="mt-8 border border-[#15499A]/18 bg-[#F6F5F0] px-6 py-4 text-[14px] leading-[1.55] text-[#243247] rounded-[14px] overflow-hidden">
            Belum menerima akun, berganti ponsel, atau lupa kata sandi? Hubungi HR. Satu akun hanya
            aktif pada satu perangkat terdaftar, dan perpindahan perangkat disetujui HR melalui Panel
            Kantor.
          </p>
        </div>
      </section>
    </ShellSitus>
  );
}
