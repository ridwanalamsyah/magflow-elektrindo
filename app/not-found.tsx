/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Halaman tidak ditemukan", robots: { index: false } };

const TUJUAN = [
  ["/layanan", "Layanan"],
  ["/proyek", "Proyek"],
  ["/kontak", "Kontak"],
];

export default function TidakDitemukan() {
  return (
    <main className="grid min-h-[100svh] bg-white text-[#0B192F] lg:grid-cols-2">
      <div className="flex flex-col justify-between gap-16 px-6 py-8 sm:px-12 sm:py-12">
        <Link href="/" className="w-fit">
          <img src="/assets/logo.png" alt="PT. Magflow Elektrindo Persada" className="h-10 w-auto" />
        </Link>
        <div>
          <h1 className="max-w-[14ch] text-[40px] leading-[1.04] font-semibold tracking-[-0.03em] sm:text-[56px]">Halaman ini tidak ada.</h1>
          <p className="mt-5 max-w-[42ch] text-[17px] leading-[1.55] text-[#243247]">Mungkin alamatnya salah ketik atau halamannya sudah dipindah. Coba mulai dari salah satu di bawah.</p>
          <ul className="mt-8 max-w-[420px] border-t border-[#0B192F]/12">
            {[["/", "Beranda"], ...TUJUAN].map(([href, label]) => (
              <li key={href} className="border-b border-[#0B192F]/12">
                <Link href={href} className="flex min-h-[56px] items-center justify-between text-[17px] font-medium hover:text-[#15499A]">
                  {label}
                  <svg width="16" height="12" viewBox="0 0 12 10" fill="none" aria-hidden className="text-[#15499A]">
                    <path d="M0.75 5H10.5M10.5 5L6.5 1M10.5 5L6.5 9" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-[14px] text-[#4A5568]">Kode 404</p>
      </div>
      <img src="/assets/generated/img-13f06096ee3641a2.jpg" alt="" className="hidden h-full w-full object-cover lg:block" />
    </main>
  );
}
