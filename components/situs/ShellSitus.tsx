/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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

/** Exact 58px Antora Split Button (.Button-text + .Button-icon). */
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
      <svg width="11" height="12" viewBox="0 0 11 12" fill="none" aria-hidden>
        <path
          d="M5.5 0.75V10.5M5.5 10.5L1.25 6.25M5.5 10.5L9.75 6.25"
          stroke="currentColor"
          strokeWidth="1.25"
        />
      </svg>
    ) : (
      <svg width="12" height="10" viewBox="0 0 12 10" fill="none" aria-hidden>
        <path
          d="M0.75 5H10.5M10.5 5L6.5 1M10.5 5L6.5 9"
          stroke="currentColor"
          strokeWidth="1.25"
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
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}

/** Clean Subpage Header (Zero numbered eyebrows, clean architectural 12-col split). */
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
    <section className="border-b border-black/10 bg-white pt-16 pb-14 lg:pt-24 lg:pb-20">
      <div className="ant-section">
        <div className="grid items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="u-h3 text-black">{title}</h1>
          </div>
          <div className="lg:col-span-5 lg:justify-self-end lg:text-right">
            <p className="max-w-[508px] text-[18px] leading-[1.35] text-black">{description}</p>
          </div>
        </div>
        {children && <div className="mt-12 border-t border-black/10 pt-8">{children}</div>}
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
      setTergulir(window.scrollY > 80);
    };
    cek();
    window.addEventListener("scroll", cek, { passive: true });
    return () => window.removeEventListener("scroll", cek);
  }, []);

  function cekQrFooter(e: React.FormEvent) {
    e.preventDefault();
    const bersih = kodeFooter.trim().toUpperCase();
    if (!bersih) return;
    router.push(`/verifikasi/${encodeURIComponent(bersih)}`);
  }

  const transparanDiHero = heroPenuh && !tergulir;

  return (
    <div className="flex min-h-dvh flex-col bg-white text-black">
      {/* =================================================================
          1:1 Antora Header:
          - Over Hero: transparent background, 1px rgba(255,255,255,0.12) bottom border on left bar,
            centered 14px white nav, flush white right split CTA ("Hubungi Kami | →", hover #F2DC6D).
          - Scrolled / Subpage: crisp #FFFFFF bar, black logo, centered 14px black nav,
            flush black right split CTA ("Hubungi Kami | →" with 1px white gap).
          ================================================================= */}
      <header
        className={
          transparanDiHero
            ? "absolute inset-x-0 top-0 z-50 flex h-[58px] w-full items-stretch text-white"
            : `${heroPenuh ? "fixed" : "sticky"} inset-x-0 top-0 z-50 flex h-[58px] w-full items-stretch bg-white text-black`
        }
      >
        <div
          className={`relative flex flex-1 items-center justify-between ${
            transparanDiHero ? "border-b border-white/12" : "border-b border-black/10"
          }`}
        >
          {/* Logo Kiri (32px margin persis .Header-logo Antora) */}
          <Link
            href="/"
            className="ml-4 flex items-center gap-2.5 sm:ml-6 lg:ml-8"
          >
            <img
              src="/assets/logo.png"
              alt="PT. Magflow Elektrindo Persada"
              className={`h-[22px] w-auto shrink-0 ${
                transparanDiHero ? "brightness-0 invert" : "brightness-0"
              }`}
            />
            <span className="u-pilat text-[18px] tracking-[0.06em]">MAGFLOW</span>
          </Link>

          {/* Navigasi Tengah Absolut (14px regular, gap 32px persis .HeaderNav Antora) */}
          <nav
            aria-label={isEn ? "Header Navigation" : "Navigasi Utama"}
            className="hidden xl:block"
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
            }}
          >
            <ul className="flex items-center gap-8">
              {NAV_ITEMS.map((item) => {
                const aktif = pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`whitespace-nowrap text-[14px] leading-[1.35] font-normal transition-opacity ${
                        aktif ? "opacity-100" : "opacity-85 hover:opacity-55"
                      }`}
                    >
                      {isEn ? item.en : item.id}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Hamburger Mobile / Tablet */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={isEn ? "Open menu" : "Buka menu"}
            className="mr-4 inline-flex h-10 w-10 items-center justify-center xl:hidden"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M3 7h18M3 12h18M3 17h18" />
            </svg>
          </button>
        </div>

        {/* Flush Top-Right Split CTA (.Header-cta) */}
        <Link
          href="/kontak"
          className={`ant-button hidden sm:inline-flex ${
            transparanDiHero ? "ant-button--header-top" : "ant-button--header-scrolled"
          }`}
        >
          <span className="ant-button-text">{isEn ? "Get in Touch" : "Hubungi Kami"}</span>
          <span className="ant-button-icon">
            <svg width="11" height="9" viewBox="0 0 11 9" fill="none" aria-hidden>
              <path
                d="M0.5 4.5H10M10 4.5L6.25 0.75M10 4.5L6.25 8.25"
                stroke="currentColor"
                strokeWidth="1.25"
              />
            </svg>
          </span>
        </Link>
      </header>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="ant-carbon-surface fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <img
                src="/assets/logo.png"
                alt="PT. Magflow Elektrindo Persada"
                className="h-[22px] w-auto brightness-0 invert"
              />
              <span className="u-pilat text-[18px] tracking-[0.06em] text-white">MAGFLOW</span>
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Tutup menu"
              className="flex h-11 w-11 items-center justify-center border border-white/30 text-xl text-white"
            >
              ×
            </button>
          </div>

          <ul className="my-10 space-y-5">
            <li>
              <Link href="/" className="u-h4 block text-white hover:opacity-60">
                {isEn ? "Home" : "Beranda"}
              </Link>
            </li>
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="u-h4 block text-white hover:opacity-60">
                  {isEn ? item.en : item.id}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/kontak" className="u-h4 block text-white hover:opacity-60">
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
              className="text-[14px] text-white/75 underline underline-offset-4 hover:text-white"
            >
              {lang === "id" ? "English" : "Bahasa Indonesia"}
            </button>
          </div>
        </div>
      )}

      <div className="flex-1">{children}</div>

      {/* =================================================================
          1:1 Antora Grainy Charcoal Footer (final_step_29.png exact grid)
          ================================================================= */}
      <footer className="ant-carbon-surface overflow-hidden py-[96px] lg:py-[148px]">
        <div className="ant-section grid gap-y-16 lg:grid-cols-12 lg:gap-x-[8px] lg:gap-y-0">
          {/* 1. Logo (col 2 / span 6, mb 104px) */}
          <div className="lg:col-span-6 lg:col-start-2 lg:mb-[104px]">
            <Link href="/" className="inline-flex items-center gap-3.5">
              <img
                src="/assets/logo.png"
                alt=""
                className="h-[34px] w-auto brightness-0 invert"
              />
              <span className="u-pilat text-[26px] tracking-[0.06em] text-white">MAGFLOW</span>
            </Link>
          </div>

          {/* 2. White-Underline Input Form (col 8 / span 4, mb 104px) */}
          <div className="lg:col-span-4 lg:col-start-8 lg:mb-[104px]">
            <h2 className="u-pilat-15 mb-8 text-white lg:mb-12">
              {isEn ? "Verify QR Test Report" : "Cek Sertifikat Uji QR"}
            </h2>
            <form onSubmit={cekQrFooter} className="relative">
              <input
                type="text"
                value={kodeFooter}
                onChange={(e) => setKodeFooter(e.target.value)}
                placeholder={
                  isEn ? "Report code (e.g. UJI-2026-081)" : "Nomor laporan (mis. UJI-2026-081)"
                }
                aria-label={isEn ? "Report code" : "Nomor laporan"}
                className="w-full rounded-none border-0 border-b border-white bg-transparent py-3 pr-9 text-[16px] text-white placeholder:text-white/50 outline-none"
              />
              <button
                type="submit"
                aria-label={isEn ? "Verify report" : "Periksa laporan"}
                className="absolute top-3 right-0 inline-flex h-6 w-7 items-center justify-end text-white/55 transition-opacity hover:text-white"
              >
                <svg width="14" height="12" viewBox="0 0 14 12" fill="none" aria-hidden>
                  <path
                    d="M0.75 6H12.5M12.5 6L7.75 1.25M12.5 6L7.75 10.75"
                    stroke="currentColor"
                    strokeWidth="1.25"
                  />
                </svg>
              </button>
            </form>
          </div>

          {/* 3. Social Square Buttons + Copyright (col 2 / span 5, self-end) */}
          <div className="lg:col-span-5 lg:col-start-2 lg:self-end">
            <div className="flex items-center gap-3">
              <a
                href={`https://wa.me/${WA_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="inline-flex h-[42px] w-[42px] items-center justify-center border border-white/50 text-white transition-colors hover:border-white hover:bg-white hover:text-black"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .3-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.2-1.6-1.2-3s.8-2.2 1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l2 .9c.3.1.5.2.5.3.1.2.1.8-.1 1.4Z" />
                </svg>
              </a>
              <a
                href="mailto:magflow.e.persada@gmail.com"
                aria-label="Email"
                className="inline-flex h-[42px] w-[42px] items-center justify-center border border-white/50 text-white transition-colors hover:border-white hover:bg-white hover:text-black"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden
                >
                  <rect x="3" y="5" width="18" height="14" />
                  <path d="M3 6l9 7 9-7" />
                </svg>
              </a>
            </div>
            <p className="mt-12 text-[14px] leading-[1.35] text-white">
              ©2026 PT. Magflow Elektrindo Persada
            </p>
          </div>

          {/* 4. 3-Column Compact Navigation (col 8 / span 3, self-end) */}
          <div className="lg:col-span-3 lg:col-start-8 lg:self-end">
            <ul className="grid grid-cols-2 gap-x-8 gap-y-3 text-[14px] leading-[1.35] text-white sm:grid-flow-col sm:grid-cols-none sm:grid-rows-4">
              <li>
                <Link href="/layanan" className="transition-opacity hover:opacity-50">
                  {isEn ? "Services" : "Layanan"}
                </Link>
              </li>
              <li>
                <Link href="/tc" className="transition-opacity hover:opacity-50">
                  {isEn ? "Testing" : "Pengujian"}
                </Link>
              </li>
              <li>
                <Link href="/proyek" className="transition-opacity hover:opacity-50">
                  {isEn ? "Projects" : "Proyek"}
                </Link>
              </li>
              <li>
                <Link href="/kalkulator" className="transition-opacity hover:opacity-50">
                  {isEn ? "Solar PV" : "Kalkulator PLTS"}
                </Link>
              </li>
              <li>
                <Link href="/tentang" className="transition-opacity hover:opacity-50">
                  {isEn ? "Company" : "Tentang"}
                </Link>
              </li>
              <li>
                <Link href="/karier" className="transition-opacity hover:opacity-50">
                  {isEn ? "Careers" : "Karier"}
                </Link>
              </li>
              <li>
                <Link href="/kontak" className="transition-opacity hover:opacity-50">
                  {isEn ? "Contact" : "Kontak"}
                </Link>
              </li>
              <li>
                <Link href="/portal-masuk" className="transition-opacity hover:opacity-50">
                  Portal
                </Link>
              </li>
              <li>
                <a
                  href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                  download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                  className="transition-opacity hover:opacity-50"
                >
                  {isEn ? "Profile PDF" : "Profil PDF"}
                </a>
              </li>
              <li>
                <a href={APK_DOWNLOAD_URL} className="transition-opacity hover:opacity-50">
                  Android APK
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={toggleLang}
                  className="text-left transition-opacity hover:opacity-50"
                >
                  {lang === "id" ? "English" : "Indonesia"}
                </button>
              </li>
            </ul>
          </div>

          {/* 5. Monochrome B&W National Flag (col 11 / span 1, self-end) */}
          <div className="lg:col-span-1 lg:col-start-11 lg:flex lg:justify-end lg:self-end">
            <svg
              width="92"
              height="56"
              viewBox="0 0 92 56"
              role="img"
              aria-label="Indonesia"
              className="w-[80px] lg:w-[92px]"
            >
              <rect x="0.5" y="0.5" width="91" height="27.5" fill="#767676" />
              <rect x="0.5" y="28" width="91" height="27.5" fill="#EBEBEB" />
              <rect x="0.5" y="0.5" width="91" height="55" fill="none" stroke="rgba(255,255,255,0.45)" />
            </svg>
          </div>
        </div>
      </footer>
    </div>
  );
}
