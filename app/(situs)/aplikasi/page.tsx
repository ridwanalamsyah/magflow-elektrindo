import type { Metadata } from "next";
import Link from "next/link";
import { APK_DOWNLOAD_URL } from "@/components/situs/data";
import { GambarAplikasi } from "@/components/situs/GambarUnduhan";
import { VERSI_APLIKASI } from "@/lib/versi-aplikasi";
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
        eyebrow="Aplikasi tim lapangan"
        title="Magflow FieldOps"
        description="Absen, laporan harian, dan K3 dari ponsel, tetap jalan walau tanpa sinyal."
        foto="/assets/judul/aplikasi.jpg"
      >
        <div className="flex flex-wrap items-center gap-5">
          <AntoraBtn href={APK_DOWNLOAD_URL} variant="solid-light">
            Unduh APK Android
          </AntoraBtn>
          <span className="text-[13px] text-white/75 tabular-nums">
            Versi {VERSI_APLIKASI.nama} · Android 8 ke atas
          </span>
          <Link
            href="/portal-masuk"
            className="inline-flex min-h-[44px] items-center text-[14px] text-white/90 underline underline-offset-4 hover:text-white"
          >
            Staf kantor atau klien? Masuk Portal →
          </Link>
        </div>
      </AntoraPageHeader>

      <section className="bg-white py-12 lg:py-20">
        <div className="ant-shell grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <h2 className="u-h3 text-[#0B192F]">Cara memasang</h2>
            <div className="mt-6 overflow-hidden rounded-[14px]">
              <GambarAplikasi alt="Layar Absen, Beranda, dan Laporan aplikasi FieldOps" />
            </div>
          </div>
          <div className="lg:col-span-8">
          <ol className="divide-y divide-[#15499A]/14 border border-[#15499A]/16 bg-[#F8FAFD] rounded-[14px] overflow-hidden">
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
          <p className="mt-6 border border-[#15499A]/18 bg-[#F4F7FC] px-6 py-4 text-[14px] leading-[1.55] text-[#243247] rounded-[14px] overflow-hidden">
            Belum menerima akun, berganti ponsel, atau lupa kata sandi? Hubungi HR. Satu akun hanya
            aktif pada satu perangkat terdaftar, dan perpindahan perangkat disetujui HR melalui Panel
            Kantor.
          </p>
          </div>
        </div>
      </section>
    </ShellSitus>
  );
}
