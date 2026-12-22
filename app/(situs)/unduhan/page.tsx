"use client";

import Link from "next/link";
import { AntoraPageHeader, ShellSitus, URL_COMPRO } from "@/components/situs/ShellSitus";
import { GambarAplikasi, GambarCompro } from "@/components/situs/GambarUnduhan";
import { useBahasa } from "@/components/situs/BahasaContext";
import { APK_DOWNLOAD_URL } from "@/components/situs/data";

function IkonUnduh() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 1v8.5M7 9.5 3.5 6M7 9.5 10.5 6M1.5 12.5h11" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/** Halaman unduhan: company profile (bisa diganti dari panel) dan aplikasi tim lapangan. */
export default function HalamanUnduhan() {
  const { isEn } = useBahasa();
  const item = [
    {
      gambar: <GambarCompro alt={isEn ? "Cover and pages of the Magflow company profile" : "Sampul dan isi company profile Magflow"} />,
      label: "PDF",
      judul: "Company profile",
      isi: isEn ? "Our services, track record and certifications in one document." : "Layanan, rekam jejak, dan sertifikasi kami dalam satu dokumen.",
      utama: { href: URL_COMPRO, teks: isEn ? "Download PDF" : "Unduh PDF" },
      kedua: { href: URL_COMPRO, teks: isEn ? "View" : "Lihat dulu" },
    },
    {
      gambar: <GambarAplikasi alt={isEn ? "Attendance, home and report screens of the FieldOps app" : "Layar Absen, Beranda, dan Laporan aplikasi FieldOps"} />,
      label: "Android",
      judul: "Magflow FieldOps",
      isi: isEn ? "App for Magflow field teams: attendance, daily reports and safety." : "Aplikasi untuk tim lapangan Magflow: absen, laporan harian, dan K3.",
      utama: { href: APK_DOWNLOAD_URL, teks: isEn ? "Download APK" : "Unduh APK" },
      kedua: { href: "/aplikasi", teks: isEn ? "Install guide" : "Panduan pasang" },
    },
  ];

  return (
    <ShellSitus>
      <AntoraPageHeader
        eyebrow={isEn ? "Downloads" : "Unduhan"}
        title={isEn ? "Everything in one place." : "Semua berkas di satu tempat."}
        description={isEn ? "Company profile and apps from PT. Magflow Elektrindo Persada." : "Company profile dan aplikasi resmi PT. Magflow Elektrindo Persada."}
        foto="/assets/judul/unduhan.jpg"
      />

      <section className="bg-[#F4F6F9] py-14 sm:py-20">
        <div className="ant-shell grid gap-6 md:grid-cols-2">
          {item.map((x) => (
            <article key={x.judul} className="overflow-hidden rounded-[18px] bg-white shadow-[0_1px_0_rgba(11,25,47,0.04),0_20px_50px_-30px_rgba(11,25,47,0.3)]">
              <div className="relative">
                {x.gambar}
                <span className="absolute top-4 left-4 rounded-[6px] bg-white/92 px-2.5 py-1 text-[12px] font-semibold text-[#0B192F]">{x.label}</span>
              </div>
              <div className="p-6 sm:p-8">
                <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[#0B192F]">{x.judul}</h2>
                <p className="mt-2 text-[16px] leading-[1.5] text-[#243247]">{x.isi}</p>
                <div className="mt-7 flex flex-wrap items-center gap-5">
                  <a href={x.utama.href} target="_blank" rel="noopener" className="inline-flex h-12 items-center gap-2.5 rounded-[10px] bg-[#15499A] px-5 text-[15px] font-medium text-white transition-colors hover:bg-[#0D3677]">
                    <IkonUnduh />
                    {x.utama.teks}
                  </a>
                  {x.kedua.href.startsWith("/api") ? (
                    <a href={x.kedua.href} target="_blank" rel="noopener" className="text-[15px] font-medium text-[#15499A] hover:underline">
                      {x.kedua.teks} →
                    </a>
                  ) : (
                    <Link href={x.kedua.href} className="text-[15px] font-medium text-[#15499A] hover:underline">
                      {x.kedua.teks} →
                    </Link>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </ShellSitus>
  );
}
