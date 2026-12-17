"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LOGO_BIRU, LOGO_MERAH, LOGO_VIEWBOX, LOGO_WARNA } from "@/components/logo";
import { useBahasa } from "./BahasaContext";
import { APK_DOWNLOAD_URL, WA_NUMBER } from "./data";

const NAV_ITEMS = [
  { href: "/layanan", id: "Layanan", en: "Services" },
  { href: "/tc", id: "Pengujian", en: "Testing" },
  { href: "/proyek", id: "Proyek", en: "Projects" },
  { href: "/kalkulator", id: "Kalkulator PLTS", en: "Solar PV" },
  { href: "/tentang", id: "Tentang", en: "Company" },
  { href: "/karier", id: "Karier", en: "Careers" },
  { href: "/portal-masuk", id: "Portal", en: "Portal" },
];

export interface AntoraBtnProps {
  href: string;
  children: React.ReactNode;
  variant?:
    | "ghost-light"
    | "solid-light"
    | "outline-ink"
    | "solid-ink"
    | "white-outline"
    | "white-solid"
    | "black-outline"
    | "black-solid";
  direction?: "right" | "down";
  external?: boolean;
  className?: string;
}

const VARIANT_MAP: Record<NonNullable<AntoraBtnProps["variant"]>, string> = {
  "ghost-light": "ant-button--white-outline",
  "white-outline": "ant-button--white-outline",
  "solid-light": "ant-button--white-solid",
  "white-solid": "ant-button--white-solid",
  "outline-ink": "ant-button--black-outline",
  "black-outline": "ant-button--black-outline",
  "solid-ink": "ant-button--black-solid",
  "black-solid": "ant-button--black-solid",
};

export function AntoraBtn({
  href,
  children,
  variant = "black-outline",
  direction = "right",
  external = false,
  className = "",
}: AntoraBtnProps) {
  const cls = `ant-button ${VARIANT_MAP[variant]} ${className}`.trim();
  const arrow =
    direction === "down" ? (
      <svg width="11" height="12" viewBox="0 0 11 12" fill="none" aria-hidden="true">
        <path
          d="M5.5 0.75V10.5M5.5 10.5L1.25 6.25M5.5 10.5L9.75 6.25"
          stroke="currentColor"
          strokeWidth="1.35"
        />
      </svg>
    ) : (
      <svg width="12" height="10" viewBox="0 0 12 10" fill="none" aria-hidden="true">
        <path
          d="M0.75 5H10.5M10.5 5L6.5 1M10.5 5L6.5 9"
          stroke="currentColor"
          strokeWidth="1.35"
        />
      </svg>
    );

  const inner = (
    <>
      <span className="ant-button-text">{children}</span>
      <span className="ant-button-icon">{arrow}</span>
    </>
  );

  if (
    external ||
    href.startsWith("http") ||
    href.startsWith("#") ||
    href.endsWith(".pdf") ||
    href.endsWith(".apk")
  ) {
    return (
      <a
        href={href}
        data-dir={direction}
        {...(external || href.startsWith("http")
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {})}
        className={cls}
      >
        {inner}
      </a>
    );
  }

  return (
    <Link href={href} data-dir={direction} className={cls}>
      {inner}
    </Link>
  );
}

/**
 * Identitas Resmi PT. Magflow Elektrindo Persada:
 * - "hero-top": putih semua semi-transparan (opacity-75) di puncak video hero.
 * - "original": kembali ke warna asli (#0549A4 biru + #B6302A merah) saat digulir ke bawah.
 * - "navy-surface": warna biru & merah kontras tajam di atas latar navy gelap.
 */
function MagflowBrandLockup({
  mode,
  size = "header",
}: {
  mode: "hero-top" | "original" | "navy-surface";
  size?: "header" | "footer";
}) {
  const iconCls =
    size === "footer" ? "h-[36px] w-auto shrink-0" : "h-[24px] w-auto shrink-0";
  const titleCls =
    size === "footer"
      ? "u-pilat block text-[23px] leading-[0.95] tracking-[0.06em]"
      : "u-pilat block text-[15.5px] leading-[0.95] tracking-[0.06em]";
  const subCls =
    size === "footer"
      ? "u-pilat mt-[4px] block text-[10.5px] leading-none tracking-[0.15em]"
      : "u-pilat mt-[2.5px] block text-[8.5px] leading-none tracking-[0.14em]";

  const fillBiru =
    mode === "hero-top"
      ? "#FFFFFF"
      : mode === "navy-surface"
        ? "#2E78E6"
        : LOGO_WARNA.biru;
  const fillMerah =
    mode === "hero-top"
      ? "#FFFFFF"
      : mode === "navy-surface"
        ? "#E03B34"
        : LOGO_WARNA.merah;

  const warnaUtama =
    mode === "hero-top"
      ? "text-white"
      : mode === "navy-surface"
        ? "text-white"
        : "text-[#0549A4]";
  const warnaSub =
    mode === "hero-top"
      ? "text-white/90"
      : mode === "navy-surface"
        ? "text-[#8AB8FF]"
        : "text-[#0B1A33]";

  return (
    <span
      translate="no"
      className={`inline-flex items-center gap-2.5 transition-opacity duration-300 ${
        mode === "hero-top" ? "opacity-75 hover:opacity-100" : "opacity-100"
      }`}
    >
      <svg
        viewBox={LOGO_VIEWBOX}
        role="img"
        aria-label="PT. Magflow Elektrindo Persada"
        className={iconCls}
      >
        <g fill={fillBiru} className="transition-colors duration-300">
          {LOGO_BIRU.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        <g fill={fillMerah} className="transition-colors duration-300">
          {LOGO_MERAH.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </svg>
      <span className="flex flex-col">
        <span className={`${titleCls} transition-colors duration-300 ${warnaUtama}`}>
          MAGFLOW
        </span>
        <span className={`${subCls} transition-colors duration-300 ${warnaSub}`}>
          ELEKTRINDO PERSADA
        </span>
      </span>
    </span>
  );
}

/** Subpage Architectural Header on Deep Magflow Electrical Navy (Zero decorative eyebrows). */
export function AntoraPageHeader({
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="ant-carbon-surface border-b border-white/12 pt-16 pb-14 lg:pt-24 lg:pb-20">
      <div className="ant-section">
        <div className="grid items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="u-h3 text-white">{title}</h1>
          </div>
          <div className="lg:col-span-5 lg:justify-self-end lg:text-right">
            <p className="max-w-[508px] text-[18px] leading-[1.4] text-white/85">{description}</p>
          </div>
        </div>
        {children && <div className="mt-12 border-t border-white/15 pt-8">{children}</div>}
      </div>
    </section>
  );
}

export function ShellSitus({
  children,
  heroPenuh = false,
}: {
  children: React.ReactNode;
  heroPenuh?: boolean;
  heroGelap?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, isEn, toggleLang } = useBahasa();
  const [menuOpen, setMenuOpen] = useState(false);
  const [tergulir, setTergulir] = useState(false);
  const [kodeFooter, setKodeFooter] = useState("");

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const cek = () => {
      setTergulir(window.scrollY > 48);
    };
    cek();
    window.addEventListener("scroll", cek, { passive: true });
    return () => window.removeEventListener("scroll", cek);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  function cekQrFooter(e: React.FormEvent) {
    e.preventDefault();
    const bersih = kodeFooter.trim().toUpperCase();
    if (!bersih) return;
    router.push(`/verifikasi/${encodeURIComponent(bersih)}`);
  }

  const transparanDiHero = heroPenuh && !tergulir;

  return (
    <div className="flex min-h-dvh flex-col bg-white text-[#0B192F]">
      <a href="#konten-utama" className="ant-skip-link">
        {isEn ? "Skip to main content" : "Loncat ke isi utama"}
      </a>

      <header
        className={`${
          heroPenuh ? "fixed" : "sticky"
        } inset-x-0 top-0 z-50 flex h-[58px] w-full items-stretch transition-colors duration-300 ${
          transparanDiHero
            ? "bg-[#07152B]/15 text-white"
            : "bg-white/98 text-[#0B192F] shadow-[0_1px_0_rgba(21,73,154,0.12)] backdrop-blur-md"
        }`}
      >
        <div
          className={`relative flex flex-1 items-center justify-between transition-colors duration-300 ${
            transparanDiHero ? "border-b border-white/15" : "border-b border-[#15499A]/12"
          }`}
        >
          <Link href="/" className="ml-4 flex min-h-[44px] items-center sm:ml-6 lg:ml-8">
            <MagflowBrandLockup
              mode={transparanDiHero ? "hero-top" : "original"}
              size="header"
            />
          </Link>

          <nav
            aria-label={isEn ? "Header Navigation" : "Navigasi Utama"}
            className="mx-6 hidden xl:block"
          >
            <ul className="flex items-center gap-6 2xl:gap-8">
              {NAV_ITEMS.map((item) => {
                const aktif = pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={aktif ? "page" : undefined}
                      className={`inline-flex min-h-[44px] items-center whitespace-nowrap text-[14px] leading-[1.35] transition-colors ${
                        transparanDiHero
                          ? aktif
                            ? "font-medium text-white"
                            : "text-white/80 hover:text-white"
                          : aktif
                            ? "font-semibold text-[#15499A]"
                            : "text-[#0B192F]/85 hover:text-[#15499A]"
                      }`}
                    >
                      {isEn ? item.en : item.id}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="hidden w-4 xl:block" aria-hidden="true" />

          {/* Discoverable 44x44+ Mobile Menu Control (antislop-layoutmobile + design-taste-frontend) */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-controls="menu-navigasi-mobile"
            aria-label={isEn ? "Open navigation menu" : "Buka menu navigasi"}
            className="mr-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 px-2.5 text-[13px] font-medium xl:hidden"
          >
            <span className="hidden xs:inline">Menu</span>
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M3 7h18M3 12h18M3 17h18" />
            </svg>
          </button>
        </div>

        <Link
          href="/kontak"
          className={`ant-button hidden sm:inline-flex ${
            transparanDiHero ? "ant-button--header-top" : "ant-button--header-scrolled"
          }`}
        >
          <span className="ant-button-text">{isEn ? "Get in Touch" : "Hubungi Kami"}</span>
          <span className="ant-button-icon">
            <svg width="11" height="9" viewBox="0 0 11 9" fill="none" aria-hidden="true">
              <path
                d="M0.5 4.5H10M10 4.5L6.25 0.75M10 4.5L6.25 8.25"
                stroke="currentColor"
                strokeWidth="1.35"
              />
            </svg>
          </span>
        </Link>
      </header>

      {menuOpen && (
        <div
          id="menu-navigasi-mobile"
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? "Site navigation" : "Menu navigasi situs"}
          className="ant-carbon-surface fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto overscroll-contain p-6 sm:p-8"
        >
          <div className="flex items-center justify-between">
            <Link href="/" className="flex min-h-[44px] items-center">
              <MagflowBrandLockup mode="navy-surface" size="header" />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label={isEn ? "Close navigation menu" : "Tutup menu navigasi"}
              className="flex h-11 w-11 items-center justify-center border border-white/30 text-xl text-white"
            >
              ×
            </button>
          </div>

          <ul className="my-10 space-y-4">
            <li>
              <Link href="/" className="u-h4 block py-1 text-white hover:text-[#8AB8FF]">
                {isEn ? "Home" : "Beranda"}
              </Link>
            </li>
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="u-h4 block py-1 text-white hover:text-[#8AB8FF]">
                  {isEn ? item.en : item.id}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/kontak" className="u-h4 block py-1 text-white hover:text-[#8AB8FF]">
                {isEn ? "Contact" : "Kontak"}
              </Link>
            </li>
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6">
            <AntoraBtn href="/kontak" variant="white-solid">
              {isEn ? "Get in Touch" : "Hubungi Kami"}
            </AntoraBtn>
            <button
              type="button"
              onClick={toggleLang}
              className="min-h-[44px] px-2 text-[14px] text-white/80 underline underline-offset-4 hover:text-white"
            >
              {lang === "id" ? "English" : "Bahasa Indonesia"}
            </button>
          </div>
        </div>
      )}

      <main id="konten-utama" className="flex-1">
        {children}
      </main>

      <footer className="ant-carbon-surface overflow-hidden py-[96px] lg:py-[148px]">
        <div className="ant-section grid gap-y-16 lg:grid-cols-12 lg:gap-x-[8px] lg:gap-y-0">
          <div className="lg:col-span-6 lg:col-start-2 lg:mb-[104px]">
            <Link href="/" className="inline-flex min-h-[44px] items-center">
              <MagflowBrandLockup mode="navy-surface" size="footer" />
            </Link>
          </div>

          <div className="lg:col-span-4 lg:col-start-8 lg:mb-[104px]">
            <label
              htmlFor="input-cek-qr-footer"
              className="u-pilat-15 mb-8 block text-[#8AB8FF] lg:mb-12"
            >
              {isEn ? "Verify QR Test Report" : "Cek Sertifikat Uji QR"}
            </label>
            <form onSubmit={cekQrFooter} className="relative">
              <input
                id="input-cek-qr-footer"
                name="kode_laporan_qr"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={kodeFooter}
                onChange={(e) => setKodeFooter(e.target.value)}
                placeholder="UJI-2026-081…"
                className="w-full rounded-none border-0 border-b border-white/70 bg-transparent py-3 pr-11 text-[16px] text-white placeholder:text-white/45 focus:border-[#8AB8FF] focus:outline-none"
              />
              <button
                type="submit"
                aria-label={isEn ? "Verify test report code" : "Periksa nomor laporan uji"}
                className="absolute top-1 right-0 inline-flex h-11 w-11 items-center justify-end text-white/70 transition-colors hover:text-[#8AB8FF]"
              >
                <svg width="14" height="12" viewBox="0 0 14 12" fill="none" aria-hidden="true">
                  <path
                    d="M0.75 6H12.5M12.5 6L7.75 1.25M12.5 6L7.75 10.75"
                    stroke="currentColor"
                    strokeWidth="1.35"
                  />
                </svg>
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 lg:col-start-2 lg:self-end">
            <div className="flex items-center gap-3">
              <a
                href={`https://wa.me/${WA_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={isEn ? "Chat on WhatsApp" : "Hubungi lewat WhatsApp"}
                className="inline-flex h-[44px] w-[44px] items-center justify-center border border-white/40 text-white transition-colors hover:border-[#15499A] hover:bg-[#15499A] hover:text-white"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .3-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.2-1.6-1.2-3s.8-2.2 1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l2 .9c.3.1.5.2.5.3.1.2.1.8-.1 1.4Z" />
                </svg>
              </a>
              <a
                href="mailto:magflow.e.persada@gmail.com"
                aria-label={isEn ? "Send email to Magflow" : "Kirim email ke Magflow"}
                className="inline-flex h-[44px] w-[44px] items-center justify-center border border-white/40 text-white transition-colors hover:border-[#15499A] hover:bg-[#15499A] hover:text-white"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="14" />
                  <path d="M3 6l9 7 9-7" />
                </svg>
              </a>
            </div>
            <p className="mt-12 text-[14px] leading-[1.35] text-white/85">
              ©2026 PT. Magflow Elektrindo Persada
            </p>
          </div>

          <div className="lg:col-span-3 lg:col-start-8 lg:self-end">
            <ul className="grid grid-cols-2 gap-x-8 gap-y-3 text-[14px] leading-[1.35] text-white sm:grid-flow-col sm:grid-cols-none sm:grid-rows-4">
              <li>
                <Link href="/layanan" className="inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Services" : "Layanan"}
                </Link>
              </li>
              <li>
                <Link href="/tc" className="inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Testing" : "Pengujian"}
                </Link>
              </li>
              <li>
                <Link href="/proyek" className="inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Projects" : "Proyek"}
                </Link>
              </li>
              <li>
                <Link href="/kalkulator" className="inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Solar PV" : "Kalkulator PLTS"}
                </Link>
              </li>
              <li>
                <Link href="/tentang" className="inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Company" : "Tentang"}
                </Link>
              </li>
              <li>
                <Link href="/karier" className="inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Careers" : "Karier"}
                </Link>
              </li>
              <li>
                <Link href="/kontak" className="inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Contact" : "Kontak"}
                </Link>
              </li>
              <li>
                <Link href="/portal-masuk" className="inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  Portal
                </Link>
              </li>
              <li>
                <a
                  href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                  download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                  className="inline-block py-1 transition-colors hover:text-[#8AB8FF]"
                >
                  {isEn ? "Profile PDF" : "Profil PDF"}
                </a>
              </li>
              <li>
                <a href={APK_DOWNLOAD_URL} className="inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  Android APK
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={toggleLang}
                  className="py-1 text-left transition-colors hover:text-[#8AB8FF]"
                >
                  {lang === "id" ? "English" : "Indonesia"}
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-1 lg:col-start-11 lg:flex lg:justify-end lg:self-end">
            <svg
              width="92"
              height="56"
              viewBox="0 0 92 56"
              role="img"
              aria-label="Indonesia"
              className="w-[80px] lg:w-[92px]"
            >
              <rect x="0.5" y="0.5" width="91" height="27.5" fill="#C9362F" opacity="0.88" />
              <rect x="0.5" y="28" width="91" height="27.5" fill="#F1F5F9" />
              <rect x="0.5" y="0.5" width="91" height="55" fill="none" stroke="rgba(255,255,255,0.45)" />
            </svg>
          </div>
        </div>
      </footer>
    </div>
  );
}
