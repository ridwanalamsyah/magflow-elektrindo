"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MagflowBrandLockup } from "@/components/logo";
import { useBahasa } from "./BahasaContext";
import { WA_NUMBER } from "./data";

type ItemNav = { href: string; idn: string; en: string; ket?: string; ketEn?: string };
type GrupNav = ItemNav & { id: string; anak?: ItemNav[] };

const NAV_GRUP: GrupNav[] = [
  {
    id: "layanan",
    href: "/layanan",
    idn: "Layanan",
    en: "Services",
    anak: [
      { href: "/layanan/gardu-induk", idn: "Gardu induk", en: "Substations" },
      { href: "/tc", idn: "Pengujian & komisioning", en: "Testing & commissioning" },
      { href: "/layanan/instalasi-listrik", idn: "Instalasi listrik", en: "Electrical installation" },
      { href: "/layanan/plts", idn: "Tenaga surya (PLTS)", en: "Solar power" },
      { href: "/layanan/pemeliharaan", idn: "Pemeliharaan", en: "Maintenance" },
      { href: "/layanan/otomasi-gardu", idn: "Otomasi gardu", en: "Substation automation" },
      { href: "/kalkulator", idn: "Kalkulator PLTS", en: "Solar calculator" },
      { href: "/layanan", idn: "Semua layanan", en: "All services" },
    ],
  },
  {
    id: "jelajahi",
    href: "/panduan",
    idn: "Jelajahi",
    en: "Explore",
    anak: [
      { href: "/perjalanan-listrik", idn: "Perjalanan listrik", en: "How power reaches you", ket: "Dari pembangkit sampai lini produksi", ketEn: "From the plant to your machines" },
      { href: "/di-dalam-trafo", idn: "Di dalam trafo", en: "Inside a transformer", ket: "Bagian dan cara kerjanya dalam 3D", ketEn: "Open one up in 3D" },
      { href: "/panduan", idn: "Panduan", en: "Guides", ket: "Merawat, menghemat, dan bersiap", ketEn: "Care, savings and preparation" },
      { href: "/tanya-jawab", idn: "Tanya jawab", en: "Questions", ket: "Penawaran, jadwal, dan garansi", ketEn: "What new clients ask" },
    ],
  },
  {
    id: "perusahaan",
    href: "/karier",
    idn: "Perusahaan",
    en: "Company",
    anak: [
      { href: "/sektor", idn: "Sektor yang kami layani", en: "Sectors we serve", ket: "Pabrik, PLN, energi surya, dan migas", ketEn: "Factories, PLN, solar, oil and gas" },
      { href: "/karier", idn: "Karier", en: "Careers", ket: "Lowongan engineer & teknisi", ketEn: "Engineer & technician openings" },
      { href: "/unduhan", idn: "Unduhan", en: "Downloads", ket: "Company profile & aplikasi", ketEn: "Company profile & apps" },
    ],
  },
  { id: "proyek", href: "/proyek", idn: "Proyek", en: "Projects" },
  { id: "tentang", href: "/tentang", idn: "Tentang", en: "About" },
];

const KONTAK_AWAL = { wa: WA_NUMBER, telepon: "+62 812-1061-6143", email: "magflow.e.persada@gmail.com", alamat: "Jl. Cangkuang Cikalong, Kab. Bandung, Jawa Barat" };

/** Kontak footer dari Panel Kantor (Situs web › Kontak); bawaan dipakai sampai data termuat. */
export function useKontakSitus() {
  const [k, setK] = useState(KONTAK_AWAL);
  useEffect(() => {
    let batal = false;
    fetch("/api/publik/situs")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { kontak?: Partial<typeof KONTAK_AWAL> } | null) => {
        if (!batal && d?.kontak) setK((x) => ({ ...x, ...Object.fromEntries(Object.entries(d.kontak!).filter(([, v]) => typeof v === "string" && v.trim())) }));
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, []);
  return k;
}

/** Profil perusahaan (PDF) — berkasnya bisa diganti dari panel. */
export const URL_COMPRO = "/api/publik/compro";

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

/** Foto judul bawaan punya versi ringan 900 dan 1800 piksel; foto lain dipakai apa adanya. */
export function ukuranFotoJudul(foto: string): string | undefined {
  const m = /^(\/assets\/judul\/[a-z-]+)\.jpg$/.exec(foto);
  return m ? `${m[1]}-900.webp 900w, ${m[1]}-1800.webp 1800w` : undefined;
}

/** Subpage Architectural Header on Deep Magflow Electrical Navy with Line-Masked Entrance. */
/** Judul halaman: foto latar bergradasi, label kecil, judul besar, satu kalimat ringkas. */
export function AntoraPageHeader({
  eyebrow,
  title,
  description,
  foto = "/assets/judul/layanan.jpg",
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  foto?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="mf-judul relative isolate overflow-hidden bg-[#0B1A33] text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={foto} srcSet={ukuranFotoJudul(foto)} sizes="100vw" fetchPriority="high" alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(11,26,51,0.94)_0%,rgba(11,26,51,0.78)_40%,rgba(11,26,51,0.15)_100%)]" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-[#0B1A33]/50 to-transparent" />
      <div className="ant-section pt-12 pb-12 sm:pt-16 sm:pb-14 lg:pt-24 lg:pb-20">
        {eyebrow && (
          <p className="ant-hero-follow mb-5 flex items-center gap-3 text-[13px] font-medium tracking-[0.08em] text-[#8AB8FF] uppercase">
            <span aria-hidden="true" className="h-px w-8 bg-[#8AB8FF]" />
            {eyebrow}
          </p>
        )}
        <h1 className="max-w-[18ch] text-[40px] leading-[1.02] font-semibold tracking-[-0.035em] sm:text-[52px] lg:text-[60px]">
          <span className="ant-line-mask">
            <span className="ant-line-inner">{title}</span>
          </span>
        </h1>
        <p className="ant-hero-follow mt-6 max-w-[560px] text-[16px] leading-[1.5] text-white/80 sm:text-[19px]">{description}</p>
        {children && <div className="ant-hero-follow mt-10 sm:mt-12">{children}</div>}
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
  const kontak = useKontakSitus();
  const { lang, isEn, toggleLang } = useBahasa();
  const [menuMounted, setMenuMounted] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [turun, setTurun] = useState<string | null>(null);
  const [tergulir, setTergulir] = useState(false);
  const [sorot, setSorot] = useState<{ x: number; w: number } | null>(null);
  const daftarRef = useRef<HTMLUListElement>(null);
  // Putih transparan hanya saat di puncak hero; selain itu kaca terang dengan logo warna asli.
  const terang = tergulir || !heroPenuh;

  function arahkan(el: HTMLElement) {
    const induk = daftarRef.current?.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (induk) setSorot({ x: r.left - induk.left, w: r.width });
  }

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

  return (
    <div className="flex min-h-dvh flex-col bg-white text-[#0B192F]">
      <a href="#konten-utama" className="ant-skip-link">
        {isEn ? "Skip to main content" : "Loncat ke isi utama"}
      </a>

      {/* Navigasi kaca: transparan + logo putih di puncak hero, kaca terang + logo warna asli setelah digulir. */}
      <header
        className={`mf-nav fixed inset-x-0 top-0 z-50 transition-[background-color,backdrop-filter,border-color] duration-300 ${
          terang ? "mf-nav--terang" : "border-b border-transparent"
        }`}
        onMouseLeave={() => {
          setSorot(null);
          setTurun(null);
        }}
      >
        <div className="mx-auto flex h-[60px] max-w-[1264px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-[64px] lg:px-8">
          <Link href="/" aria-label={`PT. Magflow Elektrindo Persada, ${isEn ? "home" : "beranda"}`} className="relative z-10 flex min-h-[44px] shrink-0 items-center">
            <MagflowBrandLockup mode={terang ? "original" : "hero-top"} size="header" />
          </Link>

          {/* Desktop: semua menu bersama di tengah (dropdown di kiri, non-dropdown di kanan) */}
          <nav aria-label={isEn ? "Header Navigation" : "Navigasi Utama"} className="absolute inset-x-0 hidden justify-center xl:flex">
            <ul ref={daftarRef} className="relative flex items-center gap-1">
              <span
                aria-hidden
                className="mf-sorot pointer-events-none absolute inset-y-0 rounded-[10px]"
                style={sorot ? { left: sorot.x, width: sorot.w, opacity: 1 } : { opacity: 0 }}
              />
              {NAV_GRUP.map((g) => {
                const aktif = g.anak ? g.anak.some((a) => pathname === a.href || pathname.startsWith(`${a.href}/`)) : pathname.startsWith(g.href);
                const terbuka = turun === g.id;
                const masuk = (e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>) => {
                  arahkan(e.currentTarget);
                  setTurun(g.anak ? g.id : null);
                };
                return (
                  <li key={g.id} className="relative">
                    {g.anak ? (
                      <button type="button" aria-expanded={terbuka} onMouseEnter={masuk} onFocus={masuk} onClick={() => setTurun(terbuka ? null : g.id)} className={`mf-nav-tautan ${aktif ? "mf-nav-tautan--aktif" : ""}`}>
                        {isEn ? g.en : g.idn}
                        <Chevron buka={terbuka} />
                      </button>
                    ) : (
                      <Link href={g.href} aria-current={aktif ? "page" : undefined} onMouseEnter={masuk} onFocus={masuk} className={`mf-nav-tautan ${aktif ? "mf-nav-tautan--aktif" : ""}`}>
                        {isEn ? g.en : g.idn}
                      </Link>
                    )}
                    {g.anak && (
                      <div data-buka={terbuka} className="mf-turun absolute top-full left-1/2 w-[300px] pt-3">
                        <div className="mf-kaca-panel rounded-xl p-1.5">
                          {g.anak.map((a) => (
                            <Link key={a.href} href={a.href} tabIndex={terbuka ? 0 : -1} className="group/anak flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-white transition-colors hover:bg-white/15">
                              <span>
                                <span className="block text-[14px] font-medium">{isEn ? a.en : a.idn}</span>
                                {a.ket && <span className="mt-0.5 block text-[12.5px] leading-snug text-white/75">{isEn ? a.ketEn : a.ket}</span>}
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

          <div className="relative z-10 flex items-center gap-1.5 self-stretch">
            <Link href="/portal-masuk" className="mf-nav-tautan hidden xl:inline-flex">
              {isEn ? "Log in" : "Masuk"}
            </Link>
            <button type="button" onClick={toggleLang} className="mf-nav-tautan hidden xl:inline-flex" aria-label={isEn ? "ID, ganti ke Bahasa Indonesia" : "EN, switch to English"}>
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
              className={`ant-button ant-header-cta hidden self-stretch sm:-mr-6 sm:ml-2 sm:inline-flex lg:-mr-8 min-[79rem]:mr-0 ${terang ? "ant-button--header-scrolled" : "ant-button--header-top"}`}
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

          <div className="mf-menu-baris mt-6 flex flex-col gap-1 text-[16px] text-[#0b192f]/70" style={{ animationDelay: "320ms" }}>
            <Link href="/portal-masuk" className="flex min-h-[44px] items-center">
              {isEn ? "Client & staff login" : "Masuk portal klien & kantor"}
            </Link>
          </div>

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

      <footer className="mf-kaki">
        <div className="ant-section">
          <div className="grid gap-y-10 pt-12 pb-10 sm:pt-14 lg:grid-cols-12 lg:gap-x-8 lg:pt-16 lg:pb-12">
            {/* Identitas & kontak */}
            <div className="lg:col-span-5">
              <MagflowBrandLockup mode="original" size="footer" />
              <p className="mt-5 max-w-[38ch] text-[15px] leading-[1.6] text-[#4A5568]">
                {isEn
                  ? "Substations, testing and industrial solar across Indonesia since 2020."
                  : "Gardu induk, pengujian, dan PLTS industri di seluruh Indonesia sejak 2020."}
              </p>
              <dl className="mt-6 grid gap-x-8 gap-y-4 text-[14px] sm:grid-cols-2">
                <div>
                  <dt className="mf-kaki-label">WhatsApp</dt>
                  <dd className="mt-1.5">
                    <a href={`https://wa.me/${kontak.wa}`} target="_blank" rel="noopener noreferrer" className="mf-kaki-tautan">
                      {kontak.telepon}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="mf-kaki-label">Email</dt>
                  <dd className="mt-1.5">
                    <a href={`mailto:${kontak.email}`} className="mf-kaki-tautan [overflow-wrap:anywhere]">
                      {kontak.email}
                    </a>
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="mf-kaki-label">{isEn ? "Office" : "Kantor"}</dt>
                  <dd className="mt-1.5 text-[#243247]">{kontak.alamat}</dd>
                </div>
              </dl>
            </div>

            {/* Kolom tautan */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:col-span-6 lg:col-start-7">
              {[
                {
                  judul: isEn ? "Services" : "Layanan",
                  isi: [
                    { href: "/layanan/gardu-induk", label: isEn ? "Substations" : "Gardu induk" },
                    { href: "/tc", label: isEn ? "Testing & commissioning" : "Pengujian & komisioning" },
                    { href: "/layanan/instalasi-listrik", label: isEn ? "Electrical installation" : "Instalasi listrik" },
                    { href: "/layanan/plts", label: isEn ? "Solar power" : "Tenaga surya" },
                    { href: "/layanan/pemeliharaan", label: isEn ? "Maintenance" : "Pemeliharaan" },
                    { href: "/layanan/otomasi-gardu", label: isEn ? "Automation" : "Otomasi gardu" },
                  ],
                },
                {
                  judul: isEn ? "Company" : "Perusahaan",
                  isi: [
                    { href: "/tentang", label: isEn ? "About" : "Tentang kami" },
                    { href: "/proyek", label: isEn ? "Projects" : "Proyek" },
                    { href: "/sektor", label: isEn ? "Sectors" : "Sektor" },
                    { href: "/karier", label: isEn ? "Careers" : "Karier" },
                    { href: "/kontak", label: isEn ? "Contact" : "Kontak" },
                  ],
                },
                {
                  judul: isEn ? "Resources" : "Sumber",
                  isi: [
                    { href: "/panduan", label: isEn ? "Guides" : "Panduan" },
                    { href: "/tanya-jawab", label: isEn ? "Questions" : "Tanya jawab" },
                    { href: "/kalkulator", label: isEn ? "Solar calculator" : "Kalkulator PLTS" },
                    { href: "/unduhan", label: isEn ? "Downloads" : "Unduhan" },
                    { href: URL_COMPRO, label: isEn ? "Company profile (PDF)" : "Company profile (PDF)", unduh: true },
                    { href: "/portal-masuk", label: isEn ? "Client & staff portal" : "Portal klien & staf" },
                    { href: "/privasi", label: isEn ? "Privacy" : "Kebijakan privasi" },
                  ],
                },
              ].map((k) => (
                <nav key={k.judul} aria-label={k.judul}>
                  <p className="mf-kaki-label">{k.judul}</p>
                  <ul className="mt-4 space-y-2.5">
                    {k.isi.map((t) => (
                      <li key={t.href}>
                        {"unduh" in t ? (
                          <a href={t.href} target="_blank" rel="noopener" className="mf-kaki-tautan">
                            {t.label}
                          </a>
                        ) : (
                          <Link href={t.href} className="mf-kaki-tautan">
                            {t.label}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
          </div>

          {/* Baris bawah */}
          <div className="flex flex-col gap-3 border-t border-[#15499A]/12 py-5 text-[13px] text-[#5B6678] sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 PT. Magflow Elektrindo Persada</p>
            <div className="flex items-center gap-6">
              <button type="button" onClick={toggleLang} className="transition-colors hover:text-[#15499A]">
                {lang === "id" ? "English" : "Bahasa Indonesia"}
              </button>
              <a href="#konten-utama" className="transition-colors hover:text-[#15499A]">
                {isEn ? "Back to top ↑" : "Kembali ke atas ↑"}
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
