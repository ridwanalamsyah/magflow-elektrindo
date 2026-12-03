/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBahasa } from "./BahasaContext";
import { APK_DOWNLOAD_URL, WA_NUMBER } from "./data";

const NAV_ITEMS = [
  { href: "/", id: "Beranda", en: "Home" },
  { href: "/tentang", id: "Tentang", en: "About" },
  { href: "/tc", id: "T&C Hub", en: "T&C Hub" },
  { href: "/layanan", id: "Layanan", en: "Services" },
  { href: "/kalkulator", id: "Kalkulator PLTS", en: "PV Calculator" },
  { href: "/proyek", id: "Proyek", en: "Projects" },
  { href: "/kontak", id: "Kontak", en: "Contact" },
];

export function ShellSitus({
  children,
  heroGelap = false,
}: {
  children: React.ReactNode;
  heroGelap?: boolean;
}) {
  const pathname = usePathname();
  const { lang, isEn, toggleLang } = useBahasa();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const transparanGelap = heroGelap && !scrolled;

  return (
    <div className="flex min-h-dvh flex-col bg-white text-zinc-900">
      {/* Navbar Utama Multipage */}
      <header
        className={`fixed top-0 right-0 left-0 z-50 transition-all duration-300 ${
          transparanGelap
            ? "bg-transparent"
            : "border-b border-zinc-200/80 bg-white/88 backdrop-blur-xl"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/assets/logo.png" alt="PT. Magflow Elektrindo Persada" className="h-8 w-auto" />
            <div className="leading-tight">
              <span
                className={`block text-sm font-semibold tracking-tight transition ${
                  transparanGelap ? "text-white" : "text-zinc-950"
                }`}
              >
                Magflow Elektrindo
              </span>
              <span
                className={`hidden text-[11px] sm:block ${
                  transparanGelap ? "text-white/60" : "text-zinc-500"
                }`}
              >
                PT. Magflow Elektrindo Persada
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-0.5 md:flex" aria-label="Navigasi utama">
            {NAV_ITEMS.map((item) => {
              const aktif = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition ${
                    aktif
                      ? transparanGelap
                        ? "bg-white/14 text-white"
                        : "bg-zinc-100 text-[#0B2D6B]"
                      : transparanGelap
                        ? "text-white/75 hover:bg-white/8 hover:text-white"
                        : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"
                  }`}
                >
                  {isEn ? item.en : item.id}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Ganti bahasa"
              className={`hidden h-9 items-center rounded-lg border px-2.5 text-xs font-medium transition sm:inline-flex ${
                transparanGelap
                  ? "border-white/20 text-white/85 hover:bg-white/10"
                  : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              {lang === "id" ? "ID · EN" : "EN · ID"}
            </button>

            <Link
              href="/portal-masuk"
              className={`inline-flex h-9 items-center rounded-lg border px-3.5 text-xs font-medium transition ${
                transparanGelap
                  ? "border-white/25 text-white hover:bg-white/10"
                  : "border-zinc-200 text-zinc-900 hover:bg-zinc-50"
              }`}
            >
              {isEn ? "Sign In" : "Masuk"}
            </Link>

            <Link
              href="/kontak"
              className="hidden h-9 items-center rounded-lg bg-[#0B2D6B] px-3.5 text-xs font-medium text-white transition hover:bg-[#15499A] sm:inline-flex"
            >
              {isEn ? "Consult" : "Konsultasi"}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg md:hidden ${
                transparanGelap ? "text-white" : "text-zinc-900"
              }`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-between bg-white p-6">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <img src="/assets/logo.png" alt="Magflow" className="h-8 w-auto" />
              <span className="text-sm font-semibold text-zinc-950">PT. Magflow Elektrindo Persada</span>
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Tutup menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 text-lg text-zinc-700"
            >
              ×
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const aktif = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-xl px-4 py-3 text-base font-medium transition ${
                    aktif ? "bg-zinc-100 text-[#0B2D6B]" : "text-zinc-800 hover:bg-zinc-50"
                  }`}
                >
                  {isEn ? item.en : item.id}
                </Link>
              );
            })}
            <Link
              href="/karier"
              className="rounded-xl px-4 py-3 text-base font-medium text-zinc-800 hover:bg-zinc-50"
            >
              {isEn ? "Careers & Field Crew" : "Karier & Tenaga Harian"}
            </Link>
          </div>

          <div className="space-y-3 border-t border-zinc-200 pt-4">
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/portal-masuk"
                className="flex h-11 items-center justify-center rounded-xl bg-[#0B2D6B] text-xs font-medium text-white"
              >
                {isEn ? "Portal Sign In" : "Masuk Portal"}
              </Link>
              <a
                href={APK_DOWNLOAD_URL}
                className="flex h-11 items-center justify-center rounded-xl border border-zinc-200 text-xs font-medium text-zinc-900"
              >
                Unduh APK Android
              </a>
            </div>
            <button
              type="button"
              onClick={toggleLang}
              className="w-full text-center text-xs font-medium text-zinc-500"
            >
              Bahasa: {lang === "id" ? "Indonesia (ganti ke English)" : "English (switch to Indonesia)"}
            </button>
          </div>
        </div>
      )}

      {/* Konten Halaman */}
      <div className="flex-1">{children}</div>

      {/* Footer Terpadu */}
      <footer className="bg-[#090F1E] px-6 pt-12 pb-8 text-white/60 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 border-b border-white/10 pb-9 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <img src="/assets/logo.png" alt="Logo Magflow" className="h-7 w-auto" />
                <span className="text-sm font-semibold text-white">PT. Magflow Elektrindo Persada</span>
              </div>
              <p className="text-xs leading-[1.45] text-white/50">
                {isEn
                  ? "High-voltage substations (70–500 kV), Testing & Commissioning, solar PV, and preventive maintenance across Indonesia."
                  : "Rekayasa gardu induk tegangan tinggi (70–500 kV), Testing & Commissioning, PLTS, dan pemeliharaan kelistrikan di seluruh Indonesia."}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-white">{isEn ? "Navigation" : "Halaman"}</h4>
              <ul className="mt-3 space-y-2 text-xs">
                <li><Link href="/tc" className="hover:text-white">Testing &amp; Commissioning Hub</Link></li>
                <li><Link href="/tentang" className="hover:text-white">{isEn ? "About Us" : "Tentang Kami"}</Link></li>
                <li><Link href="/layanan" className="hover:text-white">{isEn ? "Services & Equipment" : "Layanan & Alat Uji"}</Link></li>
                <li><Link href="/kalkulator" className="hover:text-white">{isEn ? "3D Solar PV Calculator" : "Kalkulator PLTS 3D"}</Link></li>
                <li><Link href="/proyek" className="hover:text-white">{isEn ? "Project Track Record" : "Rekam Jejak Proyek"}</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-white">Magflow FieldOps</h4>
              <ul className="mt-3 space-y-2 text-xs">
                <li><Link href="/portal-masuk" className="hover:text-white">Panel Kantor &amp; Portal Klien</Link></li>
                <li><Link href="/karier" className="hover:text-white">Karier &amp; Tenaga Harian</Link></li>
                <li><a href={APK_DOWNLOAD_URL} className="text-white/85 hover:text-white">Aplikasi Android Teknisi (APK v1.0)</a></li>
                <li>
                  <a
                    href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                    download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                    className="hover:text-white"
                  >
                    Company Profile 2026 (PDF)
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-white">{isEn ? "Contact" : "Kontak"}</h4>
              <ul className="mt-3 space-y-2 text-xs">
                <li><a href={`https://wa.me/${WA_NUMBER}`} className="hover:text-white">+62 812-1061-6143</a></li>
                <li><a href="mailto:magflow.e.persada@gmail.com" className="hover:text-white">magflow.e.persada@gmail.com</a></li>
                <li><Link href="/kontak" className="hover:text-white">Cangkuang, Kab. Bandung 40375</Link></li>
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-6 text-xs text-white/40">
            <span>© 2026 PT. Magflow Elektrindo Persada</span>
            <span>ISO 9001:2015 · ISO 14001 · ISO 45001 · SBU EL004</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
