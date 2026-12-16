/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBahasa } from "./BahasaContext";
import { APK_DOWNLOAD_URL, WA_NUMBER } from "./data";

const NAV_ITEMS = [
  { href: "/layanan", id: "Layanan", en: "Services" },
  { href: "/tc", id: "Pengujian T&C", en: "T&C Hub" },
  { href: "/proyek", id: "Proyek", en: "Projects" },
  { href: "/kalkulator", id: "Kalkulator PLTS", en: "PV Calculator" },
  { href: "/tentang", id: "Tentang", en: "About" },
  { href: "/karier", id: "Karier", en: "Careers" },
];

export interface AntoraBtnProps {
  href: string;
  children: React.ReactNode;
  variant?: "ghost-light" | "solid-light" | "outline-ink" | "solid-ink";
  direction?: "right" | "down";
  external?: boolean;
  className?: string;
}

/** Tombol Split-Cell 0px Hairline khas Antora Energy ("Explore | ↓", "Get in Touch | →"). */
export function AntoraBtn({
  href,
  children,
  variant = "outline-ink",
  direction = "right",
  external = false,
  className = "",
}: AntoraBtnProps) {
  const cls = `ant-btn ant-btn-${variant} ${className}`.trim();
  const arrow =
    direction === "down" ? (
      <svg
        width="15"
        height="15"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        aria-hidden
      >
        <path d="M8 2.5v10.5M3.75 9L8 13.25 12.25 9" />
      </svg>
    ) : (
      <svg
        width="15"
        height="15"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        aria-hidden
      >
        <path d="M2.5 8h10.5M9 3.75L13.25 8 9 12.25" />
      </svg>
    );

  const inner = (
    <>
      <span className="ant-btn-label">{children}</span>
      <span
        className={`ant-btn-icon ${
          direction === "down" ? "ant-btn-icon-down" : "ant-btn-icon-right"
        }`}
      >
        {arrow}
      </span>
    </>
  );

  if (external || href.startsWith("http") || href.startsWith("#") || href.endsWith(".pdf") || href.endsWith(".apk")) {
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

/** Header Sub-Halaman Arsitektural Gaya Antora (Asymmetric Editorial Banner) */
export function AntoraPageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="ant-carbon-surface border-b border-white/12 pt-14 pb-14 lg:pt-20 lg:pb-18">
      <div className="ant-shell">
        <p className="ant-mono text-white/60">{eyebrow}</p>
        <div className="mt-4 grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="ant-display text-[34px] text-white sm:text-[46px] lg:text-[56px]">
              {title}
            </h1>
          </div>
          <div className="lg:col-span-5">
            <p className="max-w-md text-[15px] leading-[1.6] text-white/75">{description}</p>
          </div>
        </div>
        {children && <div className="mt-10 border-t border-white/12 pt-8">{children}</div>}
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
  const { lang, isEn, toggleLang } = useBahasa();
  const [menuOpen, setMenuOpen] = useState(false);
  const [tergulir, setTergulir] = useState(false);
  const [lewatHero, setLewatHero] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const cek = () => {
      setTergulir(window.scrollY > 72);
      setLewatHero(window.scrollY > 520);
    };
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

  const kelasHeader = heroPenuh
    ? tergulir
      ? "fixed inset-x-0 top-0 z-50 border-b border-white/14 bg-[#1F2122]/95 text-white backdrop-blur-md transition-colors duration-300"
      : "fixed inset-x-0 top-0 z-50 border-b border-white/22 bg-[#364F5C]/72 text-white backdrop-blur-md transition-colors duration-300"
    : "sticky top-0 z-50 border-b border-white/14 bg-[#1F2122] text-white";

  return (
    <div className="flex min-h-dvh flex-col bg-white text-[#111111]">
      {/* 1:1 Antora Energy 58px Architectural Top Bar */}
      <header className={kelasHeader}>
        <div className="flex h-[58px] w-full items-stretch justify-between">
          {/* Brand Lockup Kiri */}
          <Link
            href="/"
            className="flex min-w-0 items-center gap-3 px-4 transition-opacity hover:opacity-90 sm:px-6 lg:px-8"
          >
            <img
              src="/assets/logo.png"
              alt="PT. Magflow Elektrindo Persada"
              className="h-6 w-auto shrink-0 brightness-0 invert"
            />
            <span className="flex items-baseline gap-2 truncate">
              <span
                className="text-[16px] font-semibold tracking-[0.14em] text-white uppercase"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                MAGFLOW
              </span>
              <span className="ant-mono hidden text-[10px] text-white/55 xl:inline">
                ELEKTRINDO PERSADA
              </span>
            </span>
          </Link>

          {/* Navigasi Tengah Desktop */}
          <nav
            className="hidden items-stretch gap-1 lg:flex"
            aria-label={isEn ? "Primary navigation" : "Navigasi utama"}
          >
            {NAV_ITEMS.map((item) => {
              const aktif = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative inline-flex items-center px-3.5 text-[13px] font-normal tracking-[-0.005em] transition-colors ${
                    aktif ? "text-white" : "text-white/78 hover:text-white"
                  }`}
                >
                  {isEn ? item.en : item.id}
                  {aktif && (
                    <span
                      aria-hidden
                      className="absolute inset-x-3.5 bottom-0 h-[2px] bg-white"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Kluster Kanan: Bahasa + Portal + Flush White Split-Cell "Konsultasi | →" */}
          <div className="flex shrink-0 items-stretch">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={isEn ? "Switch language to Indonesian" : "Ganti bahasa ke Inggris"}
              className="ant-mono inline-flex items-center border-l border-white/18 px-3.5 text-[11px] text-white/85 transition-colors hover:bg-white/10 hover:text-white"
            >
              {lang === "id" ? "ID / EN" : "EN / ID"}
            </button>

            <Link
              href="/portal-masuk"
              className="hidden items-center border-l border-white/18 px-4 text-[12.5px] font-normal text-white/85 transition-colors hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              {isEn ? "Portal" : "Portal"}
            </Link>

            {/* Flush Top-Right Solid White Split-Cell Block (1:1 Antora "Get in Touch | →") */}
            <Link
              href="/kontak"
              className="group hidden items-stretch bg-white text-[#111111] transition-colors hover:bg-[#F4F2ED] sm:inline-flex"
            >
              <span className="inline-flex items-center px-5 text-[13px] font-medium">
                {isEn ? "Get in Touch" : "Konsultasi"}
              </span>
              <span className="inline-flex w-[56px] items-center justify-center border-l border-[#111111]/16 transition-transform duration-200 group-hover:translate-x-0.5">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  aria-hidden
                >
                  <path d="M2.5 8h10.5M9 3.75L13.25 8 9 12.25" />
                </svg>
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={isEn ? "Open menu" : "Buka menu"}
              className="inline-flex w-[58px] items-center justify-center border-l border-white/18 text-white transition-colors hover:bg-white/10 lg:hidden"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Drawer Navigasi Seluler Bergaya Arsitektural Antora */}
      {menuOpen && (
        <div className="ant-carbon-surface fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto">
          <div className="flex h-[58px] items-stretch justify-between border-b border-white/14">
            <Link href="/" className="flex items-center gap-3 px-4">
              <img
                src="/assets/logo.png"
                alt="PT. Magflow Elektrindo Persada"
                className="h-6 w-auto brightness-0 invert"
              />
              <span
                className="text-[15px] font-semibold tracking-[0.14em] text-white uppercase"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                MAGFLOW
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label={isEn ? "Close menu" : "Tutup menu"}
              className="inline-flex w-[58px] items-center justify-center border-l border-white/14 text-xl text-white"
            >
              ×
            </button>
          </div>

          <div className="divide-y divide-white/12 border-b border-white/12">
            <Link
              href="/"
              className="ant-display flex items-center justify-between px-6 py-4 text-xl text-white hover:bg-white/5"
            >
              <span>{isEn ? "Home" : "Beranda"}</span>
              <span className="ant-mono text-white/40">00</span>
            </Link>
            {NAV_ITEMS.map((item, idx) => {
              const aktif = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`ant-display flex items-center justify-between px-6 py-4 text-xl transition-colors ${
                    aktif ? "bg-white/10 text-white" : "text-white/85 hover:bg-white/5"
                  }`}
                >
                  <span>{isEn ? item.en : item.id}</span>
                  <span className="ant-mono text-white/40">0{idx + 1}</span>
                </Link>
              );
            })}
            <Link
              href="/kontak"
              className="ant-display flex items-center justify-between px-6 py-4 text-xl text-white/85 hover:bg-white/5"
            >
              <span>{isEn ? "Contact" : "Kontak"}</span>
              <span className="ant-mono text-white/40">07</span>
            </Link>
          </div>

          <div className="space-y-3 p-6">
            <AntoraBtn href={waUrl} variant="solid-light" external className="w-full justify-between">
              {isEn ? "Consult via WhatsApp" : "Konsultasi via WhatsApp"}
            </AntoraBtn>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/portal-masuk"
                className="flex h-12 items-center justify-center border border-white/25 text-[13px] font-medium text-white hover:bg-white/10"
              >
                {isEn ? "FieldOps Portal" : "Portal FieldOps"}
              </Link>
              <a
                href={APK_DOWNLOAD_URL}
                className="flex h-12 items-center justify-center border border-white/25 text-[13px] font-medium text-white hover:bg-white/10"
              >
                APK Android
              </a>
            </div>
            <button
              type="button"
              onClick={toggleLang}
              className="ant-mono w-full border border-white/15 py-3 text-center text-white/70 hover:text-white"
            >
              {lang === "id" ? "BAHASA: INDONESIA → ENGLISH" : "LANGUAGE: ENGLISH → INDONESIA"}
            </button>
          </div>
        </div>
      )}

      <div className="flex-1">{children}</div>

      {/* Bilah Kontak Cepat Ponsel (0px Architectural Strip) */}
      <div
        aria-hidden={!bilahKontak}
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#111111]/15 bg-white/95 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)] backdrop-blur-md transition-transform duration-300 sm:hidden ${
          bilahKontak ? "translate-y-0" : "pointer-events-none translate-y-full"
        }`}
      >
        <div className="grid grid-cols-[1.35fr_1fr] gap-2.5">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={bilahKontak ? 0 : -1}
            className="flex h-11 items-center justify-between bg-[#111111] px-4 text-[13px] font-medium text-white"
          >
            <span>{isEn ? "WhatsApp Engineer" : "Chat WhatsApp"}</span>
            <span aria-hidden>→</span>
          </a>
          <Link
            href="/kontak"
            tabIndex={bilahKontak ? 0 : -1}
            className="flex h-11 items-center justify-center border border-[#111111] text-[13px] font-medium text-[#111111]"
          >
            {isEn ? "Project Brief" : "Kirim Rincian"}
          </Link>
        </div>
      </div>

      {/* 1:1 Antora Matte Carbon-Block Charcoal Textured Footer */}
      <footer className="ant-carbon-surface border-t border-white/12 pb-24 sm:pb-0">
        <div className="ant-shell py-16 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-12">
            {/* Kolom Brand & Sertifikasi Kiri */}
            <div className="space-y-6 lg:col-span-5">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/logo.png"
                  alt=""
                  className="h-7 w-auto brightness-0 invert"
                />
                <span
                  className="text-[18px] font-semibold tracking-[0.14em] text-white uppercase"
                  style={{ fontFamily: "var(--font-display), sans-serif" }}
                >
                  MAGFLOW ELEKTRINDO
                </span>
              </div>
              <p className="max-w-sm text-[14px] leading-[1.6] text-white/65">
                {isEn
                  ? "High-voltage 70–500 kV substation engineering, IEC/SPLN testing & commissioning, and industrial solar PV across Indonesia."
                  : "Rekayasa gardu induk 70–500 kV, Testing & Commissioning berstandar IEC/SPLN, dan instalasi PLTS industri di seluruh Indonesia."}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {["ISO 9001:2015", "ISO 14001:2015", "ISO 45001:2018", "SBU EL004", "IUJK"].map(
                  (cert) => (
                    <span
                      key={cert}
                      className="ant-mono border border-white/18 bg-white/[0.03] px-2.5 py-1 text-[10px] text-white/75"
                    >
                      {cert}
                    </span>
                  ),
                )}
              </div>
            </div>

            {/* 3 Kolom Navigasi Arsitektural Kanan */}
            <div className="grid gap-8 sm:grid-cols-3 lg:col-span-7">
              <div>
                <p className="ant-mono border-b border-white/12 pb-3 text-white/45">
                  {isEn ? "Capabilities" : "Kapabilitas"}
                </p>
                <ul className="mt-4 space-y-2.5 text-[13.5px] text-white/75">
                  <li>
                    <Link href="/layanan" className="hover:text-white">
                      {isEn ? "70–500 kV Substations" : "Gardu Induk 70–500 kV"}
                    </Link>
                  </li>
                  <li>
                    <Link href="/tc" className="hover:text-white">
                      Testing &amp; Commissioning
                    </Link>
                  </li>
                  <li>
                    <Link href="/kalkulator" className="hover:text-white">
                      {isEn ? "3D Solar PV Calculator" : "Kalkulator PLTS 3D"}
                    </Link>
                  </li>
                  <li>
                    <Link href="/proyek" className="hover:text-white">
                      {isEn ? "65+ Project Portfolio" : "Portofolio 65+ Proyek"}
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="ant-mono border-b border-white/12 pb-3 text-white/45">
                  {isEn ? "Verification & Portal" : "Sistem & Dokumen"}
                </p>
                <ul className="mt-4 space-y-2.5 text-[13.5px] text-white/75">
                  <li>
                    <Link href="/#verifikasi" className="hover:text-white">
                      {isEn ? "Verify QR Test Report" : "Cek Sertifikat Uji QR"}
                    </Link>
                  </li>
                  <li>
                    <Link href="/portal-masuk" className="hover:text-white">
                      {isEn ? "Client & Office Portal" : "Portal Klien & Kantor"}
                    </Link>
                  </li>
                  <li>
                    <a
                      href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                      download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                      className="hover:text-white"
                    >
                      {isEn ? "Company Profile (PDF)" : "Profil Perusahaan (PDF)"}
                    </a>
                  </li>
                  <li>
                    <a href={APK_DOWNLOAD_URL} className="hover:text-white">
                      FieldOps Android (APK)
                    </a>
                  </li>
                  <li>
                    <Link href="/karier" className="hover:text-white">
                      {isEn ? "Engineering Careers" : "Karier Engineer"}
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="ant-mono border-b border-white/12 pb-3 text-white/45">
                  {isEn ? "Headquarters" : "Kantor Pusat"}
                </p>
                <div className="mt-4 space-y-2.5 text-[13.5px] leading-[1.55] text-white/75">
                  <p>Jl. Cangkuang Cikalong, Kab. Bandung, Jawa Barat 40375</p>
                  <p>
                    <a href={`https://wa.me/${WA_NUMBER}`} className="text-white hover:underline">
                      +62 812-1061-6143
                    </a>
                  </p>
                  <p>
                    <a
                      href="mailto:magflow.e.persada@gmail.com"
                      className="break-all hover:text-white"
                    >
                      magflow.e.persada@gmail.com
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Hairline Bottom Bar (Antora Monochrome Flag + Coordinates) */}
        <div className="border-t border-white/12">
          <div className="ant-shell flex flex-wrap items-center justify-between gap-4 py-5">
            <p className="ant-mono text-[10.5px] text-white/45">
              © 2020–2026 PT. MAGFLOW ELEKTRINDO PERSADA · ALL RIGHTS RESERVED
            </p>
            <div className="flex items-center gap-5">
              <span className="ant-mono inline-flex items-center gap-2 text-[10.5px] text-white/55">
                <span
                  aria-hidden
                  className="inline-block h-2.5 w-4 border border-white/35"
                  style={{
                    background: "linear-gradient(to bottom, rgba(255,255,255,0.85) 50%, transparent 50%)",
                  }}
                />
                BANDUNG · INDONESIA (7.0476° S, 107.5578° E)
              </span>
              <button
                type="button"
                onClick={toggleLang}
                className="ant-mono border border-white/20 px-2.5 py-1 text-[10px] text-white/75 transition hover:border-white hover:text-white"
              >
                {lang === "id" ? "SWITCH TO EN" : "GANTI KE ID"}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
