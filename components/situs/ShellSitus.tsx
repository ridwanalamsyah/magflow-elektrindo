/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBahasa } from "./BahasaContext";
import { APK_DOWNLOAD_URL, WA_NUMBER } from "./data";

const NAV_ITEMS = [
  { href: "/layanan", id: "Layanan", en: "Services" },
  { href: "/tc", id: "Pengujian", en: "Testing" },
  { href: "/proyek", id: "Proyek", en: "Projects" },
  { href: "/kalkulator", id: "Kalkulator PLTS", en: "PV Calculator" },
  { href: "/tentang", id: "Tentang", en: "About" },
  { href: "/kontak", id: "Kontak", en: "Contact" },
];

export function ShellSitus({
  children,
}: {
  children: React.ReactNode;
  heroGelap?: boolean;
}) {
  const pathname = usePathname();
  const { lang, isEn, toggleLang } = useBahasa();
  const [menuOpen, setMenuOpen] = useState(false);

  const [lewatHero, setLewatHero] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Bilah kontak ponsel muncul setelah pengunjung melewati layar pertama.
  useEffect(() => {
    const cek = () => setLewatHero(window.scrollY > 480);
    cek();
    window.addEventListener("scroll", cek, { passive: true });
    return () => window.removeEventListener("scroll", cek);
  }, []);

  const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    isEn
      ? "Hello PT. Magflow Elektrindo Persada, I would like to consult on a substation, Testing & Commissioning, or solar PV project."
      : "Halo PT. Magflow Elektrindo Persada, saya ingin berkonsultasi mengenai proyek gardu induk, Testing & Commissioning, atau PLTS.",
  )}`;
  const adaForm = pathname.startsWith("/kontak") || pathname.startsWith("/karier");
  const bilahKontak = lewatHero && !menuOpen && !adaForm;

  return (
    <div className="flex min-h-dvh flex-col bg-white text-[#18181B]">
      {/* Header putih bersih & tenang selaras kanvas hal-42 (P-Beranda) */}
      <header className="sticky top-0 z-50 border-b border-[#E4E4E7] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <img src="/assets/logo.png" alt="" className="h-7 w-auto shrink-0" />
            <span className="truncate text-[14px] font-semibold tracking-tight text-[#18181B]">
              <span className="sm:hidden">Magflow Elektrindo</span>
              <span className="hidden sm:inline">PT. Magflow Elektrindo Persada</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
            {NAV_ITEMS.map((item) => {
              const aktif = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    aktif
                      ? "text-[#15499A]"
                      : "text-[#52525B] hover:text-[#18181B]"
                  }`}
                >
                  {isEn ? item.en : item.id}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <Link
              href="/masuk"
              className="inline-flex h-9 items-center px-2.5 text-[13px] font-medium text-[#18181B] transition-colors hover:text-[#15499A]"
            >
              {isEn ? "Sign In" : "Masuk"}
            </Link>

            <Link
              href="/kontak"
              className="hidden h-9 items-center rounded-[8px] bg-[#15499A] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#0F3A7D] sm:inline-flex"
            >
              {isEn ? "Consult" : "Konsultasi"}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#18181B] lg:hidden"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-between bg-white p-6">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <img src="/assets/logo.png" alt="PT. Magflow Elektrindo Persada" className="h-7 w-auto" />
              <span className="text-sm font-semibold text-[#18181B]">PT. Magflow Elektrindo Persada</span>
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Tutup menu"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#E4E4E7] text-lg text-[#52525B]"
            >
              ×
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <Link href="/" className="rounded-lg px-4 py-3 text-base font-medium text-[#18181B] hover:bg-[#F4F4F5]">
              {isEn ? "Home" : "Beranda"}
            </Link>
            {NAV_ITEMS.map((item) => {
              const aktif = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-4 py-3 text-base font-medium transition-colors ${
                    aktif ? "bg-[#F4F4F5] text-[#15499A]" : "text-[#18181B] hover:bg-[#F4F4F5]"
                  }`}
                >
                  {isEn ? item.en : item.id}
                </Link>
              );
            })}
            <Link href="/karier" className="rounded-lg px-4 py-3 text-base font-medium text-[#18181B] hover:bg-[#F4F4F5]">
              {isEn ? "Careers" : "Karier"}
            </Link>
          </div>

          <div className="space-y-3 border-t border-[#E4E4E7] pt-4">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-12 items-center justify-center gap-2 rounded-[10px] bg-[#15499A] text-sm font-medium text-white"
            >
              <IkonWa />
              {isEn ? "Consult via WhatsApp" : "Konsultasi via WhatsApp"}
            </a>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/masuk"
                className="flex h-11 items-center justify-center rounded-[10px] border border-[#E4E4E7] text-[13px] font-medium text-[#18181B]"
              >
                {isEn ? "Panel Sign In" : "Masuk Panel"}
              </Link>
              <a
                href={APK_DOWNLOAD_URL}
                className="flex h-11 items-center justify-center rounded-[10px] border border-[#E4E4E7] text-[13px] font-medium text-[#18181B]"
              >
                APK Android
              </a>
            </div>
            <button
              type="button"
              onClick={toggleLang}
              className="w-full py-2 text-center text-xs font-medium text-[#71717A]"
            >
              Bahasa: {lang === "id" ? "Indonesia (ganti ke English)" : "English (switch to Indonesia)"}
            </button>
          </div>
        </div>
      )}

      <div className="flex-1">{children}</div>

      {/* Bilah kontak ponsel: selalu satu ketukan ke WhatsApp atau formulir */}
      <div
        aria-hidden={!bilahKontak}
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#E4E4E7] bg-white/95 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)] backdrop-blur-sm transition-transform duration-300 sm:hidden ${
          bilahKontak ? "translate-y-0" : "pointer-events-none translate-y-full"
        }`}
      >
        <div className="grid grid-cols-[1.4fr_1fr] gap-2.5">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={bilahKontak ? 0 : -1}
            className="flex h-12 items-center justify-center gap-2 rounded-[10px] bg-[#15499A] text-[14px] font-medium text-white"
          >
            <IkonWa />
            {isEn ? "WhatsApp us" : "Chat WhatsApp"}
          </a>
          <Link
            href="/kontak"
            tabIndex={bilahKontak ? 0 : -1}
            className="flex h-12 items-center justify-center rounded-[10px] border border-[#E4E4E7] text-[14px] font-medium text-[#18181B]"
          >
            {isEn ? "Send brief" : "Kirim rincian"}
          </Link>
        </div>
      </div>

      {/* Footer ringkas & tenang persis kanvas hal-42 */}
      <footer className="border-t border-white/10 bg-[#0E1A33] px-6 pt-10 pb-28 text-white/65 sm:pb-10 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-6 text-[13px] sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <p className="font-semibold text-white">PT. Magflow Elektrindo Persada</p>
              <p className="text-white/55">Cangkuang, Kab. Bandung, Jawa Barat</p>
            </div>
            <div className="space-y-1">
              <p><a href="mailto:magflow.e.persada@gmail.com" className="hover:text-white">magflow.e.persada@gmail.com</a></p>
              <p><a href={`https://wa.me/${WA_NUMBER}`} className="hover:text-white">+62 812-1061-6143</a></p>
            </div>
            <div className="space-y-1">
              <p>ISO 9001:2015, ISO 14001, ISO 45001</p>
              <p className="text-white/55">SBU Transmisi Tenaga Listrik</p>
            </div>
            <div className="flex flex-col space-y-1 lg:items-end">
              <a
                href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                className="hover:text-white"
              >
                Profil perusahaan (PDF)
              </a>
              <div className="flex items-center gap-4">
                <Link href="/karier" className="hover:text-white">Karier</Link>
                <a href={APK_DOWNLOAD_URL} className="hover:text-white">APK Android</a>
                <button type="button" onClick={toggleLang} className="hover:text-white">
                  {lang === "id" ? "EN" : "ID"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function IkonWa() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-[18px] fill-current">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .3-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.2-1.6-1.2-3s.8-2.2 1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l2 .9c.3.1.5.2.5.3.1.2.1.8-.1 1.4Z" />
    </svg>
  );
}
