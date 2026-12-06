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
 { href: "/tc", id: "Pengujian", en: "Testing & T&C" },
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
 const onScroll = () => setScrolled(window.scrollY > 24);
 onScroll();
 window.addEventListener("scroll", onScroll, { passive: true });
 return () => window.removeEventListener("scroll", onScroll);
 }, []);

 useEffect(() => {
 setMenuOpen(false);
 }, [pathname]);

 const transparanGelap = heroGelap && !scrolled;

 return (
 <div className="flex min-h-dvh flex-col bg-white text-[#18181B]">
 <header
 className={`fixed top-0 right-0 left-0 z-50 transition-colors duration-200 ${
 transparanGelap
 ? "bg-[#0E1A33]/90 border-b border-white/10"
 : "bg-white border-b border-[#E4E4E7]"
 }`}
 >
 <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6 lg:px-8">
 <Link href="/" className="flex items-center gap-2.5 shrink-0">
 <img src="/assets/logo.png" alt="PT. Magflow Elektrindo Persada" className="h-7 w-auto" />
 <span
 className={`text-sm font-semibold tracking-tight transition-colors ${
 transparanGelap ? "text-white" : "text-[#18181B]"
 }`}
 >
 PT. Magflow Elektrindo Persada
 </span>
 </Link>

 <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
 {NAV_ITEMS.map((item) => {
 const aktif = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
 return (
 <Link
 key={item.href}
 href={item.href}
 className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
 aktif
 ? transparanGelap
 ? "bg-white/15 text-white"
 : "bg-[#F4F4F5] text-[#15499A]"
 : transparanGelap
 ? "text-white/75 hover:bg-white/10 hover:text-white"
 : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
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
 className={`hidden h-9 items-center rounded-lg border px-2.5 text-xs font-medium transition-colors sm:inline-flex ${
 transparanGelap
 ? "border-white/20 text-white/85 hover:bg-white/10"
 : "border-[#E4E4E7] text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
 }`}
 >
 {lang === "id" ? "ID / EN" : "EN / ID"}
 </button>

 <Link
 href="/portal-masuk"
 className={`inline-flex h-9 items-center rounded-lg border px-3 text-xs font-medium transition-colors ${
 transparanGelap
 ? "border-white/25 text-white hover:bg-white/10"
 : "border-[#E4E4E7] text-[#18181B] hover:bg-[#F4F4F5]"
 }`}
 >
 {isEn ? "Sign In" : "Masuk"}
 </Link>

 <Link
 href="/kontak"
 className="hidden h-9 items-center rounded-lg bg-[#15499A] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#0F3A7D] sm:inline-flex"
 >
 {isEn ? "Consult" : "Konsultasi"}
 </Link>

 <button
 type="button"
 onClick={() => setMenuOpen(true)}
 aria-label="Buka menu"
 className={`inline-flex h-10 w-10 items-center justify-center rounded-lg lg:hidden ${
 transparanGelap ? "text-white" : "text-[#18181B]"
 }`}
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
 {NAV_ITEMS.map((item) => {
 const aktif = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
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
 <Link
 href="/karier"
 className="rounded-lg px-4 py-3 text-base font-medium text-[#18181B] hover:bg-[#F4F4F5]"
 >
 {isEn ? "Careers & Field Crew" : "Karier & Tenaga Harian"}
 </Link>
 </div>

 <div className="space-y-3 border-t border-[#E4E4E7] pt-4">
 <div className="grid grid-cols-2 gap-2.5">
 <Link
 href="/portal-masuk"
 className="flex h-12 items-center justify-center rounded-[10px] bg-[#15499A] text-sm font-medium text-white"
 >
 {isEn ? "Sign In" : "Masuk Portal"}
 </Link>
 <a
 href={APK_DOWNLOAD_URL}
 className="flex h-12 items-center justify-center rounded-[10px] border border-[#E4E4E7] text-sm font-medium text-[#18181B]"
 >
 Unduh APK Android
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

 <footer className="bg-[#0E1A33] px-6 pt-12 pb-8 text-white/65 lg:px-8">
 <div className="mx-auto max-w-6xl">
 <div className="grid gap-8 border-b border-white/10 pb-9 sm:grid-cols-2 lg:grid-cols-4">
 <div className="space-y-3">
 <div className="flex items-center gap-2.5">
 <img src="/assets/logo.png" alt="PT. Magflow Elektrindo Persada" className="h-7 w-auto" />
 <span className="text-sm font-semibold text-white">PT. Magflow Elektrindo Persada</span>
 </div>
 <p className="text-[13px] leading-normal text-white/60">
 {isEn
 ? "High-voltage substations (70–500 kV), Testing & Commissioning, solar PV, and preventive electrical maintenance across Indonesia."
 : "Rekayasa gardu induk 70 sampai 500 kV, Testing & Commissioning, PLTS, dan pemeliharaan kelistrikan industri di seluruh Indonesia."}
 </p>
 </div>

 <div>
 <h4 className="text-[13px] font-semibold text-white">{isEn ? "Pages" : "Halaman"}</h4>
 <ul className="mt-3 space-y-2 text-[13px]">
 <li><Link href="/tc" className="hover:text-white">Testing &amp; Commissioning</Link></li>
 <li><Link href="/tentang" className="hover:text-white">{isEn ? "About Company" : "Tentang Perusahaan"}</Link></li>
 <li><Link href="/layanan" className="hover:text-white">{isEn ? "Services & Equipment" : "Layanan & Alat Uji"}</Link></li>
 <li><Link href="/kalkulator" className="hover:text-white">{isEn ? "Solar PV Calculator" : "Kalkulator PLTS"}</Link></li>
 <li><Link href="/proyek" className="hover:text-white">{isEn ? "Track Record" : "Rekam Jejak Proyek"}</Link></li>
 </ul>
 </div>

 <div>
 <h4 className="text-[13px] font-semibold text-white">Magflow FieldOps</h4>
 <ul className="mt-3 space-y-2 text-[13px]">
 <li><Link href="/portal-masuk" className="hover:text-white">Panel Kantor &amp; Portal Klien</Link></li>
 <li><Link href="/karier" className="hover:text-white">Karier &amp; Tenaga Harian</Link></li>
 <li><a href={APK_DOWNLOAD_URL} className="text-white/90 hover:text-white">Aplikasi Android Native (v2.0)</a></li>
 <li>
 <a
 href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
 download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
 className="hover:text-white"
 >
 Profil Perusahaan 2026 (PDF)
 </a>
 </li>
 </ul>
 </div>

 <div>
 <h4 className="text-[13px] font-semibold text-white">{isEn ? "Contact" : "Kontak"}</h4>
 <ul className="mt-3 space-y-2 text-[13px]">
 <li><a href={`https://wa.me/${WA_NUMBER}`} className="hover:text-white">+62 812-1061-6143</a></li>
 <li><a href="mailto:magflow.e.persada@gmail.com" className="hover:text-white">magflow.e.persada@gmail.com</a></li>
 <li><Link href="/kontak" className="hover:text-white">Cangkuang, Kab. Bandung, Jawa Barat</Link></li>
 </ul>
 </div>
 </div>

 <div className="flex flex-wrap items-center justify-between gap-3 pt-6 text-xs text-white/45">
 <span>© 2026 PT. Magflow Elektrindo Persada</span>
 <span>ISO 9001:2015 · ISO 14001 · ISO 45001 · SBU Transmisi Tenaga Listrik</span>
 </div>
 </div>
 </footer>
 </div>
 );
}
