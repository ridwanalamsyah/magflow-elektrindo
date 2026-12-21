"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
        <div className="mx-auto flex h-[60px] max-w-[1680px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-[64px] lg:px-8">
          <Link href="/" aria-label={isEn ? "Home" : "Beranda"} className="relative z-10 flex min-h-[44px] shrink-0 items-center">
            <MagflowBrandLockup mode={terang ? "original" : "hero-top"} size="header" />
          </Link>

          {/* Desktop: menu teks di tengah */}
          <nav aria-label={isEn ? "Header Navigation" : "Navigasi Utama"} className="absolute inset-x-0 hidden justify-center xl:flex">
            <ul ref={daftarRef} className="relative flex items-center gap-1">
              <span
                aria-hidden
                className="mf-sorot pointer-events-none absolute inset-y-0 rounded-[10px]"
                style={sorot ? { left: sorot.x, width: sorot.w, opacity: 1 } : { opacity: 0 }}
              />
              {NAV_GRUP.map((g) => {
                const aktif = g.anak ? g.anak.some((a) => pathname.startsWith(a.href)) : pathname.startsWith(g.href);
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

          <div className="relative z-10 flex items-center gap-1.5 self-stretch">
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

      <footer className="mf-kaki">
        <div className="ant-section">
          {/* CTA besar */}
          <div className="grid gap-8 border-b border-white/12 pt-16 pb-12 sm:pt-24 sm:pb-16 lg:grid-cols-12 lg:gap-x-2 lg:pt-28">
            <h2 className="text-[34px] leading-[1.05] font-light tracking-[-0.02em] text-white sm:text-[48px] lg:col-span-7 lg:text-[64px]">
              {isEn ? "Ready to energize your next project?" : "Siap energize proyek Anda berikutnya?"}
            </h2>
            <div className="flex flex-wrap items-end gap-3 lg:col-span-5 lg:justify-end">
              <Link href="/kontak" className="mf-kaki-tombol mf-kaki-tombol--utama">
                {isEn ? "Request a proposal" : "Minta penawaran"}
                <span aria-hidden>→</span>
              </Link>
              <a href={`https://wa.me/${WA_NUMBER}`} target="_blank" rel="noopener noreferrer" className="mf-kaki-tombol">
                WhatsApp
              </a>
            </div>
          </div>

          {/* Kolom tautan: semua mulai di garis grid yang sama */}
          <div className="grid grid-cols-2 gap-x-2 gap-y-10 py-12 sm:grid-cols-4 sm:py-16 lg:grid-cols-12">
            {[
              {
                judul: isEn ? "Services" : "Layanan",
                isi: [
                  { href: "/layanan", label: isEn ? "Substation & installation" : "Gardu induk & instalasi" },
                  { href: "/tc", label: isEn ? "Testing & commissioning" : "Pengujian & komisioning" },
                  { href: "/kalkulator", label: isEn ? "Solar PV calculator" : "Kalkulator PLTS" },
                  { href: "/proyek", label: isEn ? "Projects" : "Proyek" },
                ],
              },
              {
                judul: isEn ? "Company" : "Perusahaan",
                isi: [
                  { href: "/tentang", label: isEn ? "About" : "Tentang kami" },
                  { href: "/karier", label: isEn ? "Careers" : "Karier" },
                  { href: "/kontak", label: isEn ? "Contact" : "Kontak" },
                ],
              },
              {
                judul: isEn ? "Resources" : "Sumber",
                isi: [
                  { href: "/assets/docs/company-profile-magflow-elektrindo-persada.pdf", label: isEn ? "Company profile (PDF)" : "Profil perusahaan (PDF)", unduh: true },
                  { href: "/aplikasi", label: isEn ? "Android app" : "Aplikasi Android" },
                  { href: "/portal-masuk", label: isEn ? "Client & staff portal" : "Portal klien & staf" },
                ],
              },
            ].map((k) => (
              <nav key={k.judul} aria-label={k.judul} className="lg:col-span-2">
                <p className="mf-kaki-label">{k.judul}</p>
                <ul className="mt-4 space-y-2.5">
                  {k.isi.map((t) => (
                    <li key={t.href}>
                      {"unduh" in t ? (
                        <a href={t.href} download className="mf-kaki-tautan">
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

            <div className="lg:col-span-2">
              <p className="mf-kaki-label">{isEn ? "Office" : "Kantor"}</p>
              <address className="mt-4 space-y-2.5 text-[14px] leading-[1.5] text-white/70 not-italic">
                <span className="block">Jl. Cangkuang Cikalong, Kab. Bandung, Jawa Barat</span>
                <a href="mailto:magflow.e.persada@gmail.com" className="mf-kaki-tautan block">
                  magflow.e.persada@gmail.com
                </a>
              </address>
            </div>

            <div className="col-span-2 sm:col-span-4 lg:col-span-4">
              <label htmlFor="input-cek-qr-footer" className="mf-kaki-label">
                {isEn ? "Verify a QR test report" : "Cek sertifikat uji QR"}
              </label>
              <form onSubmit={cekQrFooter} className="mt-4 flex items-center gap-2 rounded-[10px] border border-white/18 bg-white/[0.04] p-1.5 pl-4 focus-within:border-[#8AB8FF]">
                <input
                  id="input-cek-qr-footer"
                  name="kode_laporan_qr"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={kodeFooter}
                  onChange={(e) => setKodeFooter(e.target.value)}
                  placeholder="UJI-2026-081"
                  className="min-w-0 flex-1 bg-transparent text-[15px] text-white placeholder:text-white/40 focus:outline-none"
                />
                <button type="submit" className="h-10 shrink-0 rounded-[8px] bg-white px-4 text-[14px] font-medium text-[#0B192F] transition-colors hover:bg-[#8AB8FF]">
                  {isEn ? "Verify" : "Periksa"}
                </button>
              </form>
              <p className="mt-3 text-[13px] leading-[1.5] text-white/50">
                {isEn ? "Every Magflow test report carries a QR code you can verify here." : "Setiap laporan uji Magflow memiliki kode QR yang bisa diperiksa di sini."}
              </p>
            </div>
          </div>
        </div>

        {/* Tulisan merek raksasa */}
        <div aria-hidden className="mf-kaki-merek ant-section select-none">
          <span>MAGFLOW</span>
        </div>

        {/* Baris bawah */}
        <div className="ant-section">
          <div className="flex flex-col gap-3 border-t border-white/12 py-6 text-[13px] text-white/55 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 PT. Magflow Elektrindo Persada</p>
            <div className="flex items-center gap-5">
              <button type="button" onClick={toggleLang} className="transition-colors hover:text-white">
                {lang === "id" ? "English" : "Bahasa Indonesia"}
              </button>
              <a href="#konten-utama" className="transition-colors hover:text-white">
                {isEn ? "Back to top ↑" : "Kembali ke atas ↑"}
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
