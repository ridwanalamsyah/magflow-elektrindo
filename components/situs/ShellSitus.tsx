"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MagflowBrandLockup } from "@/components/logo";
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

/** Subpage Architectural Header on Deep Magflow Electrical Navy with Line-Masked Entrance. */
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
    <section className="ant-carbon-surface border-b border-white/12 pt-10 pb-10 sm:pt-14 sm:pb-14 lg:pt-24 lg:pb-20">
      <div className="ant-section">
        <div className="grid items-start gap-5 sm:gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="u-h3 text-white">
              <span className="ant-line-mask">
                <span className="ant-line-inner">{title}</span>
              </span>
            </h1>
          </div>
          <div className="ant-hero-follow lg:col-span-5 lg:justify-self-end lg:text-right">
            <p className="max-w-[508px] text-[15.5px] leading-[1.45] text-white/85 sm:text-[18px] sm:leading-[1.4]">
              {description}
            </p>
          </div>
        </div>
        {children && (
          <div className="ant-hero-follow mt-8 border-t border-white/15 pt-6 sm:mt-12 sm:pt-8">
            {children}
          </div>
        )}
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
  const [menuMounted, setMenuMounted] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [tergulir, setTergulir] = useState(false);
  const [kodeFooter, setKodeFooter] = useState("");

  function bukaMenu() {
    setMenuMounted(true);
    requestAnimationFrame(() => setMenuVisible(true));
  }

  function tutupMenu() {
    setMenuVisible(false);
    window.setTimeout(() => setMenuMounted(false), 120);
  }

  useEffect(() => {
    setMenuVisible(false);
    setMenuMounted(false);
  }, [pathname]);

  useEffect(() => {
    const cek = () => {
      setTergulir(window.scrollY > 32);
    };
    cek();
    window.addEventListener("scroll", cek, { passive: true });
    return () => window.removeEventListener("scroll", cek);
  }, [pathname]);

  useEffect(() => {
    if (!menuMounted) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") tutupMenu();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuMounted]);

  function cekQrFooter(e: React.FormEvent) {
    e.preventDefault();
    const bersih = kodeFooter.trim().toUpperCase();
    if (!bersih) return;
    router.push(`/verifikasi/${encodeURIComponent(bersih)}`);
  }

  const diPuncak = !tergulir;

  return (
    <div className="flex min-h-dvh flex-col bg-white text-[#0B192F]">
      <a href="#konten-utama" className="ant-skip-link">
        {isEn ? "Skip to main content" : "Loncat ke isi utama"}
      </a>

      <header
        className={`${
          heroPenuh ? "fixed" : "sticky"
        } inset-x-0 top-0 z-50 flex h-[58px] w-full items-stretch transition-[background-color,color,box-shadow] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          diPuncak
            ? heroPenuh
              ? "bg-transparent text-white"
              : "bg-[#0B1A33] text-white"
            : "bg-white/98 text-[#0B192F] shadow-[0_1px_0_rgba(21,73,154,0.12)] backdrop-blur-md"
        }`}
      >
        <div
          className={`relative flex min-w-0 flex-1 items-center justify-between transition-colors duration-150 ${
            diPuncak ? "border-b border-white/16" : "border-b border-[#15499A]/12"
          }`}
        >
          <Link href="/" className="ml-4 flex min-h-[44px] shrink-0 items-center sm:ml-6 lg:ml-8">
            <MagflowBrandLockup
              mode={diPuncak ? "hero-top" : "original"}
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
                      className={`ant-nav-link inline-flex min-h-[44px] items-center whitespace-nowrap text-[14px] leading-[1.35] transition-colors duration-150 ${
                        diPuncak
                          ? aktif
                            ? "font-medium text-white"
                            : "text-white/85 hover:text-white"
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

          {/* Discoverable 44x44+ Mobile Menu Control */}
          <button
            type="button"
            onClick={bukaMenu}
            aria-expanded={menuVisible}
            aria-controls="menu-navigasi-mobile"
            aria-label={isEn ? "Open navigation menu" : "Buka menu navigasi"}
            className="mr-2 inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 px-2.5 text-[13px] font-medium transition-transform duration-150 active:scale-[0.96] sm:mr-3 xl:hidden"
          >
            <span className="hidden min-[380px]:inline">Menu</span>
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
          className={`ant-button ant-header-cta hidden sm:inline-flex ${
            diPuncak ? "ant-button--header-top" : "ant-button--header-scrolled"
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

      {menuMounted && (
        <div
          id="menu-navigasi-mobile"
          role="dialog"
          aria-modal="true"
          data-state={menuVisible ? "open" : "closed"}
          aria-label={isEn ? "Site navigation" : "Menu navigasi situs"}
          className="ant-carbon-surface ant-drawer-panel fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto overscroll-contain p-5 sm:p-8"
        >
          <div className="flex items-center justify-between">
            <Link href="/" className="flex min-h-[44px] items-center">
              <MagflowBrandLockup mode="navy-surface" size="header" />
            </Link>
            <button
              type="button"
              onClick={tutupMenu}
              aria-label={isEn ? "Close navigation menu" : "Tutup menu navigasi"}
              className="flex h-11 w-11 items-center justify-center border border-white/30 text-xl text-white transition-[background-color,border-color,transform] duration-150 hover:border-white hover:bg-white/10 active:scale-[0.96]"
            >
              ×
            </button>
          </div>

          <ul className="my-6 space-y-2.5 sm:my-10 sm:space-y-4">
            <li>
              <Link
                href="/"
                className="u-h4 block py-1 text-white transition-colors duration-150 hover:text-[#8AB8FF]"
              >
                {isEn ? "Home" : "Beranda"}
              </Link>
            </li>
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="u-h4 block py-1 text-white transition-colors duration-150 hover:text-[#8AB8FF]"
                >
                  {isEn ? item.en : item.id}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/kontak"
                className="u-h4 block py-1 text-white transition-colors duration-150 hover:text-[#8AB8FF]"
              >
                {isEn ? "Contact" : "Kontak"}
              </Link>
            </li>
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
            <AntoraBtn href="/kontak" variant="white-solid">
              {isEn ? "Get in Touch" : "Hubungi Kami"}
            </AntoraBtn>
            <button
              type="button"
              onClick={toggleLang}
              className="ant-nav-link ant-nav-link--tight min-h-[44px] px-2 text-[14px] text-white/80 transition-colors hover:text-white"
            >
              {lang === "id" ? "English" : "Bahasa Indonesia"}
            </button>
          </div>
        </div>
      )}

      <main id="konten-utama" className="flex-1">
        {children}
      </main>

      <footer className="ant-carbon-surface overflow-hidden py-14 sm:py-20 lg:py-[148px]">
        <div className="ant-section grid gap-y-10 sm:gap-y-14 lg:grid-cols-12 lg:gap-x-[8px] lg:gap-y-0">
          <div className="lg:col-span-6 lg:col-start-2 lg:mb-[104px]">
            <Link href="/" className="inline-flex min-h-[44px] items-center">
              <MagflowBrandLockup mode="navy-surface" size="footer" />
            </Link>
          </div>

          <div className="lg:col-span-4 lg:col-start-8 lg:mb-[104px]">
            <label
              htmlFor="input-cek-qr-footer"
              className="u-pilat-15 mb-5 block text-[#8AB8FF] sm:mb-8 lg:mb-12"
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
                className="w-full rounded-none border-0 border-b border-white/70 bg-transparent py-3 pr-11 text-[16px] text-white transition-colors duration-150 placeholder:text-white/45 focus:border-[#8AB8FF] focus:outline-none"
              />
              <button
                type="submit"
                aria-label={isEn ? "Verify test report code" : "Periksa nomor laporan uji"}
                className="group absolute top-1 right-0 inline-flex h-11 w-11 items-center justify-end text-white/70 transition-colors hover:text-[#8AB8FF]"
              >
                <svg
                  width="14"
                  height="12"
                  viewBox="0 0 14 12"
                  fill="none"
                  aria-hidden="true"
                  className="ant-arrow-step"
                >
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
                className="inline-flex h-[44px] w-[44px] items-center justify-center border border-white/40 text-white transition-[background-color,border-color,transform] duration-150 hover:border-[#15499A] hover:bg-[#15499A] hover:text-white active:scale-[0.96]"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .3-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.2-1.6-1.2-3s.8-2.2 1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l2 .9c.3.1.5.2.5.3.1.2.1.8-.1 1.4Z" />
                </svg>
              </a>
              <a
                href="mailto:magflow.e.persada@gmail.com"
                aria-label={isEn ? "Send email to Magflow" : "Kirim email ke Magflow"}
                className="inline-flex h-[44px] w-[44px] items-center justify-center border border-white/40 text-white transition-[background-color,border-color,transform] duration-150 hover:border-[#15499A] hover:bg-[#15499A] hover:text-white active:scale-[0.96]"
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
            <p className="mt-8 text-[14px] leading-[1.35] text-white/85 lg:mt-12">
              ©2026 PT. Magflow Elektrindo Persada
            </p>
          </div>

          <div className="lg:col-span-3 lg:col-start-8 lg:self-end">
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[14px] leading-[1.35] text-white sm:grid-cols-3 sm:gap-x-8 sm:gap-y-3 lg:grid-flow-col lg:grid-cols-none lg:grid-rows-4">
              <li>
                <Link href="/layanan" className="ant-nav-link ant-nav-link--tight inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Services" : "Layanan"}
                </Link>
              </li>
              <li>
                <Link href="/tc" className="ant-nav-link ant-nav-link--tight inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Testing" : "Pengujian"}
                </Link>
              </li>
              <li>
                <Link href="/proyek" className="ant-nav-link ant-nav-link--tight inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Projects" : "Proyek"}
                </Link>
              </li>
              <li>
                <Link href="/kalkulator" className="ant-nav-link ant-nav-link--tight inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Solar PV" : "Kalkulator PLTS"}
                </Link>
              </li>
              <li>
                <Link href="/tentang" className="ant-nav-link ant-nav-link--tight inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Company" : "Tentang"}
                </Link>
              </li>
              <li>
                <Link href="/karier" className="ant-nav-link ant-nav-link--tight inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Careers" : "Karier"}
                </Link>
              </li>
              <li>
                <Link href="/kontak" className="ant-nav-link ant-nav-link--tight inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  {isEn ? "Contact" : "Kontak"}
                </Link>
              </li>
              <li>
                <Link href="/portal-masuk" className="ant-nav-link ant-nav-link--tight inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  Portal
                </Link>
              </li>
              <li>
                <a
                  href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                  download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                  className="ant-nav-link ant-nav-link--tight inline-block py-1 transition-colors hover:text-[#8AB8FF]"
                >
                  {isEn ? "Profile PDF" : "Profil PDF"}
                </a>
              </li>
              <li>
                <a href={APK_DOWNLOAD_URL} className="ant-nav-link ant-nav-link--tight inline-block py-1 transition-colors hover:text-[#8AB8FF]">
                  Android APK
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={toggleLang}
                  className="ant-nav-link ant-nav-link--tight py-1 text-left transition-colors hover:text-[#8AB8FF]"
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
