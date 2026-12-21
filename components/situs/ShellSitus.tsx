"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MagflowBrandLockup } from "@/components/logo";
import { useBahasa } from "./BahasaContext";
import { APK_DOWNLOAD_URL, WA_NUMBER } from "./data";

type ItemNav = { href: string; idn: string; en: string; ket?: string; ketEn?: string };
type GrupNav = ItemNav & { id: string; anak?: ItemNav[] };

const NAV_GRUP: GrupNav[] = [
  {
    id: "layanan",
    href: "/layanan",
    idn: "Layanan",
    en: "Services",
    anak: [
      { href: "/layanan", idn: "Gardu induk & instalasi", en: "Substations & installation", ket: "GI 70–500 kV, panel MV/LV, PLTS industri", ketEn: "70–500 kV substations, MV/LV panels, industrial PV" },
      { href: "/tc", idn: "Pengujian & komisioning", en: "Testing & commissioning", ket: "Omicron & Kocos, laporan ber-QR", ketEn: "Omicron & Kocos, QR-verified reports" },
      { href: "/kalkulator", idn: "Kalkulator PLTS", en: "Solar PV calculator", ket: "Estimasi kapasitas & balik modal", ketEn: "Capacity & payback estimate" },
    ],
  },
  { id: "proyek", href: "/proyek", idn: "Proyek", en: "Projects" },
  {
    id: "perusahaan",
    href: "/tentang",
    idn: "Perusahaan",
    en: "Company",
    anak: [
      { href: "/tentang", idn: "Tentang kami", en: "About us", ket: "Sejarah, ISO, dan sertifikasi", ketEn: "History, ISO, and certifications" },
      { href: "/karier", idn: "Karier", en: "Careers", ket: "Lowongan engineer & teknisi", ketEn: "Engineer & technician openings" },
      { href: "/aplikasi", idn: "Aplikasi FieldOps", en: "FieldOps app", ket: "Aplikasi Android tim lapangan", ketEn: "Android app for field teams" },
    ],
  },
  { id: "portal", href: "/portal-masuk", idn: "Masuk portal", en: "Portal login" },
];

/** Panah turun bergaris tipis. */
function Chevron({ buka, besar = false }: { buka: boolean; besar?: boolean }) {
  return (
    <svg width={besar ? 16 : 10} height={besar ? 10 : 6} viewBox="0 0 10 6" fill="none" aria-hidden="true" className={`shrink-0 transition-transform duration-300 ${buka ? "rotate-180" : ""}`}>
      <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Ikon menu standar: dua garis lurus. */
function IkonMenu() {
  return (
    <svg width="22" height="14" viewBox="0 0 22 14" fill="none" aria-hidden="true">
      <path d="M1 3h20M1 11h20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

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
  const [turun, setTurun] = useState<string | null>(null);
  const [tergulir, setTergulir] = useState(false);
  const [sorot, setSorot] = useState<{ x: number; w: number } | null>(null);
  const daftarRef = useRef<HTMLUListElement>(null);
  // Putih transparan hanya saat di puncak hero; selain itu kaca terang dengan logo warna asli.
  const terang = tergulir || !heroPenuh;
  const kaca = !terang && turun !== null;

  function arahkan(el: HTMLElement) {
    const induk = daftarRef.current?.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (induk) setSorot({ x: r.left - induk.left, w: r.width });
  }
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
    setTurun(null);
    const cek = () => setTergulir(window.scrollY > 24);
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

  return (
    <div className="flex min-h-dvh flex-col bg-white text-[#0B192F]">
      <a href="#konten-utama" className="ant-skip-link">
        {isEn ? "Skip to main content" : "Loncat ke isi utama"}
      </a>

      {/* Navigasi kaca: transparan + logo putih di puncak hero, kaca terang + logo warna asli setelah digulir. */}
      <header
        className={`mf-nav fixed inset-x-0 top-0 z-50 transition-[background-color,backdrop-filter,border-color] duration-300 ${
          terang ? "mf-nav--terang" : kaca ? "mf-nav--kaca" : "border-b border-transparent"
        }`}
        onMouseLeave={() => {
          setSorot(null);
          setTurun(null);
        }}
      >
        <div className="mx-auto flex h-[60px] max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-[64px] lg:px-8">
          <Link href="/" aria-label={isEn ? "Home" : "Beranda"} className="relative z-10 flex min-h-[44px] shrink-0 items-center">
            <MagflowBrandLockup mode={terang ? "original" : "hero-top"} size="header" />
          </Link>

          {/* Desktop: khusus menu dropdown di tengah */}
          <nav aria-label={isEn ? "Header Navigation" : "Navigasi Utama"} className="absolute inset-x-0 hidden justify-center xl:flex">
            <ul ref={daftarRef} className="relative flex items-center gap-1">
              <span
                aria-hidden
                className="mf-sorot pointer-events-none absolute inset-y-0 rounded-[10px]"
                style={sorot ? { left: sorot.x, width: sorot.w, opacity: 1 } : { opacity: 0 }}
              />
              {NAV_GRUP.filter((g) => Boolean(g.anak)).map((g) => {
                const aktif = g.anak ? g.anak.some((a) => pathname.startsWith(a.href)) : pathname.startsWith(g.href);
                const terbuka = turun === g.id;
                const masuk = (e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>) => {
                  arahkan(e.currentTarget);
                  setTurun(g.anak ? g.id : null);
                };
                return (
                  <li key={g.id} className="relative">
                    <button type="button" aria-expanded={terbuka} onMouseEnter={masuk} onFocus={masuk} onClick={() => setTurun(terbuka ? null : g.id)} className={`mf-nav-tautan ${aktif ? "mf-nav-tautan--aktif" : ""}`}>
                      {isEn ? g.en : g.idn}
                      <Chevron buka={terbuka} />
                    </button>
                    {g.anak && (
                      <div data-buka={terbuka} className="mf-turun absolute top-full left-1/2 w-[300px] -translate-x-1/2 pt-3">
                        <div className="mf-kaca-panel rounded-2xl p-2">
                          {g.anak.map((a) => (
                            <Link key={a.href} href={a.href} tabIndex={terbuka ? 0 : -1} className="group/anak flex items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-white transition-colors hover:bg-white/10">
                              <span>
                                <span className="block text-[14px] font-medium">{isEn ? a.en : a.idn}</span>
                                {a.ket && <span className="mt-0.5 block text-[12.5px] leading-snug text-white/55">{isEn ? a.ketEn : a.ket}</span>}
                              </span>
                              <svg width="14" height="12" viewBox="0 0 14 12" fill="none" aria-hidden className="shrink-0 -translate-x-1 text-white/40 opacity-0 transition-all duration-200 group-hover/anak:translate-x-0 group-hover/anak:opacity-100">
                                <path d="M0.75 6H12.5M12.5 6L7.75 1.25M12.5 6L7.75 10.75" stroke="currentColor" strokeWidth="1.4" />
                              </svg>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Desktop kanan: semua item non-dropdown (Proyek, Masuk portal, EN) + Hubungi Kami */}
          <div className="relative z-10 flex items-center gap-1 self-stretch">
            {NAV_GRUP.filter((g) => !g.anak).map((g) => {
              const aktif = pathname.startsWith(g.href);
              return (
                <Link
                  key={g.id}
                  href={g.href}
                  aria-current={aktif ? "page" : undefined}
                  onMouseEnter={() => {
                    setSorot(null);
                    setTurun(null);
                  }}
                  className={`mf-nav-tautan hidden xl:inline-flex ${aktif ? "mf-nav-tautan--aktif" : ""}`}
                >
                  {isEn ? g.en : g.idn}
                </Link>
              );
            })}
            <span aria-hidden="true" className={`mx-1 hidden h-4 w-px xl:block ${terang ? "bg-[#0b192f]/14" : "bg-white/20"}`} />
            <button type="button" onClick={toggleLang} className="mf-nav-tautan hidden xl:inline-flex" aria-label={isEn ? "Ganti ke Bahasa Indonesia" : "Switch to English"}>
              {lang === "id" ? "EN" : "ID"}
            </button>
            <button
              type="button"
              onClick={bukaMenu}
              aria-expanded={menuVisible}
              aria-controls="menu-navigasi-mobile"
              aria-label={isEn ? "Open navigation menu" : "Buka menu navigasi"}
              className="mf-tombol-menu self-center xl:hidden"
            >
              <IkonMenu />
            </button>
            {/* "Hubungi Kami" menempel di pojok kanan atas, setinggi navigasi */}
            <Link
              href="/kontak"
              className={`ant-button ant-header-cta hidden self-stretch sm:-mr-6 sm:ml-2 sm:inline-flex lg:-mr-8 ${terang ? "ant-button--header-scrolled" : "ant-button--header-top"}`}
            >
              <span className="ant-button-text">{isEn ? "Get in Touch" : "Hubungi Kami"}</span>
              <span className="ant-button-icon">
                <svg width="11" height="9" viewBox="0 0 11 9" fill="none" aria-hidden="true">
                  <path d="M0.5 4.5H10M10 4.5L6.25 0.75M10 4.5L6.25 8.25" stroke="currentColor" strokeWidth="1.35" />
                </svg>
              </span>
            </Link>
          </div>
        </div>
      </header>

      {menuMounted && (
        <div
          id="menu-navigasi-mobile"
          role="dialog"
          aria-modal="true"
          data-state={menuVisible ? "open" : "closed"}
          aria-label={isEn ? "Site navigation" : "Menu navigasi situs"}
          className="mf-menu fixed inset-0 z-[60] flex flex-col overflow-y-auto overscroll-contain px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] text-[#0b192f] sm:px-8"
        >
          <div className="flex h-[54px] items-center justify-between">
            <Link href="/" className="flex min-h-[44px] items-center">
              <MagflowBrandLockup mode="original" size="header" />
            </Link>
            <button type="button" onClick={tutupMenu} aria-label={isEn ? "Close navigation menu" : "Tutup menu navigasi"} className="mf-tombol-menu">
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <ul className="mt-4">
            {NAV_GRUP.map((g, i) => (
              <li key={g.id} className="mf-menu-baris border-b border-[#0b192f]/[0.08]" style={{ animationDelay: `${60 + i * 50}ms` }}>
                {g.anak ? (
                  <details className="group">
                    <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between text-[19px] font-medium tracking-[-0.01em] [&::-webkit-details-marker]:hidden">
                      {isEn ? g.en : g.idn}
                      <span className="text-[#0b192f]/45 transition-transform duration-300 group-open:rotate-180">
                        <Chevron buka={false} besar />
                      </span>
                    </summary>
                    <div className="space-y-0.5 pb-3">
                      {g.anak.map((a) => (
                        <Link key={a.href} href={a.href} className="flex min-h-[44px] items-center rounded-xl px-3 text-[16px] text-[#0b192f]/70 active:bg-[#0b192f]/5">
                          {isEn ? a.en : a.idn}
                        </Link>
                      ))}
                    </div>
                  </details>
                ) : (
                  <Link href={g.href} className="flex min-h-[60px] items-center justify-between text-[19px] font-medium tracking-[-0.01em]">
                    {isEn ? g.en : g.idn}
                  </Link>
                )}
              </li>
            ))}
          </ul>

          <div className="mf-menu-baris mt-auto pt-8" style={{ animationDelay: "380ms" }}>
            <Link href="/kontak" className="flex min-h-[52px] items-center justify-center rounded-xl bg-[#15499a] text-[16px] font-medium text-white active:bg-[#0f3a7d]">
              {isEn ? "Get in Touch" : "Hubungi Kami"}
            </Link>
            <button type="button" onClick={toggleLang} className="mt-3 flex min-h-[48px] w-full items-center justify-center rounded-xl border border-[#0b192f]/12 text-[15px] font-medium text-[#0b192f]/80 active:bg-[#0b192f]/5">
              {lang === "id" ? "English" : "Bahasa Indonesia"}
            </button>
          </div>
        </div>
      )}

      {!heroPenuh && <div aria-hidden className="ant-carbon-surface h-[60px] lg:h-[64px]" />}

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
