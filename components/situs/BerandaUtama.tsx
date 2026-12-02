/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  APK_DOWNLOAD_URL,
  ISO_CHIPS,
  LAYANAN_LIST,
  MITRA_LIST,
  PERALATAN_LIST,
  PROYEK_LIST,
  SEKTOR_LIST,
  TC_SCOPE,
  TC_STEPS,
  WA_NUMBER,
  type Lang,
  type ProyekItem,
} from "./data";
import { FloatingSolarCanvas, HeroArcCanvas, RelayTestingCanvas } from "./CanvasSimulasi";
import { KalkulatorPltsEnterprise } from "./KalkulatorPltsEnterprise";

function WaIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

const BADGE_CLASS: Record<ProyekItem["cat"], string> = {
  hv: "bg-[#C0152A]",
  solar: "bg-[#D97706]",
  maint: "bg-[#0E7490]",
  install: "bg-[#0B2D6B]",
  ongoing: "bg-[#16A34A]",
};

export function BerandaUtama() {
  const [lang, setLang] = useState<Lang>("id");
  const [scrolled, setScrolled] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [projFilter, setProjFilter] = useState<"all" | ProyekItem["cat"]>("all");
  const [selectedProject, setSelectedProject] = useState<ProyekItem | null>(null);
  const [activeTcStep, setActiveTcStep] = useState(0);

  // Contact form state
  const [fn, setFn] = useState("");
  const [fw, setFw] = useState("");
  const [fc, setFc] = useState("");
  const [fsel, setFsel] = useState("");
  const [fmsg, setFmsg] = useState("");
  const [formErr, setFormErr] = useState<string | null>(null);

  const isEn = lang === "en";

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 72);
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(total > 0 ? Math.min(100, (y / total) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedProject(null);
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filteredProjects =
    projFilter === "all" ? PROYEK_LIST : PROYEK_LIST.filter((p) => p.cat === projFilter);

  function handleSendWa(e: React.FormEvent) {
    e.preventDefault();
    const nama = fn.trim();
    const wa = fw.trim();
    if (!nama) {
      setFormErr(isEn ? "Full name is required." : "Nama lengkap wajib diisi.");
      return;
    }
    if (!/^(\+62|08)\d{8,13}$/.test(wa.replace(/[\s-]/g, ""))) {
      setFormErr(
        isEn
          ? "Enter a valid WhatsApp number (08xx or +62xx)."
          : "Masukkan nomor WhatsApp yang valid (08xx atau +62xx).",
      );
      return;
    }
    setFormErr(null);
    const text = isEn
      ? `Hello PT. Magflow Elektrindo Persada,\n\n*Name:* ${nama}\n*WhatsApp:* ${wa}\n*Company:* ${fc.trim() || "-"}\n*Service:* ${fsel || "-"}\n*Project Details:*\n${fmsg.trim() || "-"}`
      : `Halo PT. Magflow Elektrindo Persada,\n\n*Nama:* ${nama}\n*WhatsApp:* ${wa}\n*Perusahaan:* ${fc.trim() || "-"}\n*Layanan:* ${fsel || "-"}\n*Detail Proyek:*\n${fmsg.trim() || "-"}`;
    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    setFn("");
    setFw("");
    setFc("");
    setFsel("");
    setFmsg("");
  }

  const waDefaultUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    isEn
      ? "Hello, I would like to learn more about PT. Magflow Elektrindo Persada services."
      : "Halo, saya ingin mengetahui lebih lanjut tentang layanan PT. Magflow Elektrindo Persada.",
  )}`;

  return (
    <div className="min-h-dvh bg-white text-[#1A2235]">
      {/* Scroll progress bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9999] h-[3px] bg-[#C0152A] transition-[width] duration-75"
        style={{ width: `${scrollPct}%` }}
      />

      {/* Top corporate strip (desktop) */}
      <div
        className={`fixed top-0 right-0 left-0 z-[501] hidden items-center justify-between bg-[#0B2D6B] px-[5vw] py-2 text-xs text-white/75 transition-transform duration-300 md:flex ${
          scrolled ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        <span>
          PT. Magflow Elektrindo Persada —{" "}
          <strong className="font-semibold text-white">
            {isEn ? "Innovative & Cooperative Since 2020" : "Inovatif & Kooperatif Sejak 2020"}
          </strong>
        </span>
        <div className="flex items-center gap-6">
          <a
            href="mailto:magflow.e.persada@gmail.com"
            className="transition hover:text-white"
          >
            magflow.e.persada@gmail.com
          </a>
          <a
            href={`https://wa.me/${WA_NUMBER}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-white/90 transition hover:text-white"
          >
            +62 812-1061-6143
          </a>
          <Link href="/karier" className="text-white/80 transition hover:text-white">
            {isEn ? "Careers" : "Karier"}
          </Link>
        </div>
      </div>

      {/* Main Sticky Navbar */}
      <header
        className={`fixed right-0 left-0 z-[500] h-[72px] transition-all duration-300 ${
          scrolled
            ? "top-0 border-b border-[#E2E8F0] bg-white/96 shadow-sm backdrop-blur-md"
            : "top-0 border-b border-transparent bg-transparent md:top-[32px]"
        }`}
      >
        <div className="flex h-full items-center justify-between gap-4 px-[5vw]">
          <a href="#hero" className="flex items-center gap-3">
            <img
              src="/assets/logo.png"
              alt="Logo PT. Magflow Elektrindo Persada"
              className="h-10 w-auto shrink-0 object-contain"
            />
            <div className="leading-tight">
              <strong
                className={`font-display-mf block text-sm font-black tracking-wider whitespace-nowrap sm:text-base ${
                  scrolled ? "text-[#0B2D6B]" : "text-white"
                }`}
              >
                PT. MAGFLOW ELEKTRINDO PERSADA
              </strong>
              <small
                className={`block text-[10px] font-semibold tracking-[1.4px] uppercase ${
                  scrolled ? "text-[#6B7A93]" : "text-white/70"
                }`}
              >
                Electrical · Solar · Commissioning
              </small>
            </div>
          </a>

          <nav className="hidden items-center gap-1 lg:flex">
            {[
              { href: "#tentang", id: "Tentang", en: "About" },
              { href: "#layanan", id: "Layanan", en: "Services" },
              { href: "#tc-section", id: "T&C", en: "T&C" },
              { href: "#kalkulator-plts", id: "Kalkulator PLTS", en: "PV Calc" },
              { href: "#proyek", id: "Proyek", en: "Projects" },
              { href: "#peralatan", id: "Peralatan", en: "Equipment" },
              { href: "#contact-sec", id: "Kontak", en: "Contact" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`px-3 py-2 text-[13px] font-semibold transition ${
                  scrolled
                    ? "text-[#1A2235] hover:text-[#0B2D6B]"
                    : "text-white/90 hover:text-white"
                }`}
              >
                {isEn ? item.en : item.id}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            {/* ID / EN Switcher */}
            <div className="hidden overflow-hidden rounded-full border border-[#E2E8F0] bg-[#EEF2F8] p-0.5 sm:flex">
              <button
                type="button"
                onClick={() => setLang("id")}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  lang === "id" ? "bg-[#0B2D6B] text-white" : "text-[#6B7A93] hover:text-[#0B2D6B]"
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  lang === "en" ? "bg-[#0B2D6B] text-white" : "text-[#6B7A93] hover:text-[#0B2D6B]"
                }`}
              >
                EN
              </button>
            </div>

            {/* Tombol Masuk resmi -> Panel Kantor & Panel Klien (/portal-masuk sesuai PRD & desain hal-43) */}
            <Link
              href="/portal-masuk"
              className={`inline-flex items-center gap-1.5 rounded border px-3.5 py-2 text-xs font-bold whitespace-nowrap transition ${
                scrolled
                  ? "border-[#CBD5E1] bg-white text-[#0B2D6B] hover:border-[#0B2D6B] hover:bg-[#EEF2F8]"
                  : "border-white/35 bg-white/10 text-white backdrop-blur hover:border-white hover:bg-white/20"
              }`}
            >
              {isEn ? "Sign In" : "Masuk"}
            </Link>

            <a
              href={waDefaultUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden rounded bg-[#C0152A] px-4 py-2 text-xs font-bold whitespace-nowrap text-white transition hover:-translate-y-0.5 hover:bg-[#8F0D1E] sm:inline-flex"
            >
              {isEn ? "Free Consultation" : "Konsultasi Gratis"}
            </a>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={isEn ? "Open navigation menu" : "Buka menu navigasi"}
              className={`flex h-10 w-10 flex-col items-center justify-center gap-1.5 rounded lg:hidden ${
                scrolled ? "text-[#0B2D6B]" : "text-white"
              }`}
            >
              <span className="block h-0.5 w-6 bg-current" />
              <span className="block h-0.5 w-6 bg-current" />
              <span className="block h-0.5 w-6 bg-current" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fullscreen Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-[600] flex flex-col justify-between bg-white/98 p-6 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img src="/assets/logo.png" alt="Magflow" className="h-9 w-auto" />
              <span className="font-display-mf text-base font-black text-[#0B2D6B]">
                PT. MAGFLOW ELEKTRINDO PERSADA
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E2E8F0] text-xl font-bold text-[#1A2235]"
              aria-label="Tutup menu"
            >
              ×
            </button>
          </div>

          <div className="flex flex-col items-center gap-4 text-center">
            {[
              { href: "#tentang", id: "Tentang Kami", en: "About Us" },
              { href: "#layanan", id: "Layanan", en: "Services" },
              { href: "#tc-section", id: "Testing & Commissioning", en: "Testing & Commissioning" },
              { href: "#kalkulator-plts", id: "Kalkulator PLTS", en: "Solar PV Calculator" },
              { href: "#proyek", id: "Proyek (65+)", en: "Projects (65+)" },
              { href: "#peralatan", id: "Alat Uji", en: "Equipment" },
              { href: "#contact-sec", id: "Kontak", en: "Contact" },
            ].map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="font-display-mf text-3xl font-black tracking-wide text-[#0B2D6B] transition hover:text-[#C0152A]"
              >
                {isEn ? l.en : l.id}
              </a>
            ))}
          </div>

          <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setLang("id")}
                className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                  lang === "id" ? "bg-[#0B2D6B] text-white" : "bg-[#EEF2F8] text-[#6B7A93]"
                }`}
              >
                Bahasa Indonesia
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                  lang === "en" ? "bg-[#0B2D6B] text-white" : "bg-[#EEF2F8] text-[#6B7A93]"
                }`}
              >
                English
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center text-xs font-bold">
              <Link href="/portal-masuk?tab=karyawan" onClick={() => setMenuOpen(false)} className="rounded bg-[#0B2D6B] py-2.5 text-white">
                Panel Kantor
              </Link>
              <Link href="/portal-masuk?tab=klien" onClick={() => setMenuOpen(false)} className="rounded border border-[#0B2D6B] py-2.5 text-[#0B2D6B]">
                Panel Klien
              </Link>
              <Link href="/masuk" onClick={() => setMenuOpen(false)} className="rounded border border-[#CBD5E1] py-2.5 text-[#1A2235]">
                Aplikasi HP Teknisi
              </Link>
              <a href={APK_DOWNLOAD_URL} className="rounded bg-[#C0152A] py-2.5 text-white">
                Download APK
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 1. HERO FULL-BLEED + SUBSTATION PHOTO + LIVE ARC CANVAS */}
      <section
        id="hero"
        className="relative flex min-h-[100svh] items-center overflow-hidden bg-[#04091C] pt-28 pb-24"
      >
        <div className="absolute inset-0 z-0 overflow-hidden">
          <img
            src="/assets/generated/img-13f06096ee3641a2.jpg"
            alt="Gardu Induk Tegangan Tinggi PT. Magflow Elektrindo Persada"
            fetchPriority="high"
            className="mf-hero-zoom h-full w-full object-cover object-center"
          />
          <HeroArcCanvas />
          <div
            className="absolute inset-0 z-[2]"
            style={{
              background:
                "linear-gradient(112deg, rgba(4,9,28,0.94) 0%, rgba(8,18,46,0.74) 52%, rgba(8,18,46,0.22) 100%)",
            }}
          />
        </div>

        <div className="relative z-[3] w-full px-[5vw]">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/8 px-4 py-1.5 text-[11px] font-bold tracking-[2.5px] text-white/80 uppercase backdrop-blur">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#E8192F]" />
              {isEn
                ? "ISO 9001 · 14001 · 45001 Certified Contractor"
                : "Kontraktor Tersertifikasi ISO 9001 · 14001 · 45001"}
            </div>

            <h1 className="font-display-mf text-5xl leading-[0.94] font-black tracking-tight text-white uppercase sm:text-7xl lg:text-[84px]">
              <span className="block">{isEn ? "ELECTRICAL" : "SOLUSI TEKNIK"}</span>
              <span className="block text-[#E8192F]">{isEn ? "ENGINEERING" : "KELISTRIKAN"}</span>
              <span className="block">{isEn ? "& SOLAR ENERGY" : "& ENERGI SURYA"}</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
              {isEn
                ? "From 500 kV extra-high-voltage substations to 145 MWac floating solar — delivered directly on site by BNSP-certified engineers to international IEC & IEEE standards."
                : "Dari gardu induk 500 kV hingga PLTS terapung 145 MWac — dikerjakan langsung di lapangan dengan tim bersertifikat BNSP, presisi tinggi, dan standar internasional."}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href={waDefaultUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mf-cta-pulse inline-flex items-center gap-2.5 rounded bg-[#C0152A] px-6 py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#8F0D1E]"
              >
                <WaIcon className="h-4 w-4" />
                <span>{isEn ? "Free Consultation" : "Konsultasi Gratis"}</span>
              </a>
              <a
                href="#proyek"
                className="inline-flex items-center gap-2 rounded border border-white/30 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:-translate-y-0.5 hover:border-white hover:bg-white/15"
              >
                <span>{isEn ? "Explore Projects" : "Lihat Proyek"}</span>
                <span>→</span>
              </a>
              <a
                href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                className="inline-flex items-center gap-2 rounded border border-white/20 px-5 py-3.5 text-xs font-bold tracking-wider text-white/85 uppercase transition hover:border-white/60 hover:text-white"
              >
                <span>↓ {isEn ? "Company Profile 2026" : "Company Profile 2026 (PDF)"}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Hero bottom-right stats dock (desktop) */}
        <div className="absolute right-0 bottom-0 z-[3] hidden items-end lg:flex">
          {[
            { num: "65", em: "+", label: isEn ? "Completed Projects" : "Proyek Selesai" },
            { num: "5", em: "+", label: isEn ? "Years Experience" : "Tahun Pengalaman" },
            { num: "500", em: "kV", label: isEn ? "Highest Voltage" : "Tegangan Tertinggi" },
          ].map((st) => (
            <div
              key={st.label}
              className="border-t border-l border-white/10 bg-[#050C23]/90 px-8 py-5 text-center backdrop-blur-md transition hover:bg-[#0B2D6B]/95"
            >
              <div className="font-display-mf text-4xl leading-none font-black text-white">
                {st.num}
                <span className="text-[#E8192F]">{st.em}</span>
              </div>
              <div className="mt-1.5 text-[10px] font-bold tracking-[1.2px] text-white/50 uppercase">
                {st.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. INFINITE ISO & ACCREDITATION MARQUEE */}
      <div className="relative overflow-hidden border-b-2 border-[#C0152A] bg-[#0B2D6B]">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#0B2D6B] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#0B2D6B] to-transparent" />
        <div className="mf-marquee-track py-3">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center" aria-hidden={dup === 1}>
              {ISO_CHIPS.map((c) => (
                <div
                  key={`${dup}-${c.id}`}
                  className="flex items-center gap-2 border-r border-white/10 px-7 text-[11px] font-bold tracking-[1.5px] whitespace-nowrap text-white/80 uppercase"
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                  <span>{isEn ? c.en : c.id}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* 3. STATS STRIP */}
      <div className="grid grid-cols-2 border-b-[3px] border-[#C0152A] bg-[#0B2D6B] sm:grid-cols-4">
        {[
          { n: "65", em: "+", l: isEn ? "Projects Completed" : "Proyek Selesai" },
          { n: "5", em: "+", l: isEn ? "Years Field Experience" : "Tahun Pengalaman" },
          { n: "500", em: "kV", l: isEn ? "Highest Voltage Class" : "Tegangan Tertinggi" },
          { n: "3", em: " ISO", l: "9001 · 14001 · 45001" },
        ].map((s) => (
          <div
            key={s.l}
            className="border-r border-b border-white/10 px-4 py-6 text-center last:border-r-0 sm:border-b-0"
          >
            <div className="font-display-mf text-4xl leading-none font-black text-white">
              {s.n}
              <span className="text-[#E8192F]">{s.em}</span>
            </div>
            <div className="mt-1.5 text-[11px] font-semibold tracking-wider text-white/55 uppercase">
              {s.l}
            </div>
          </div>
        ))}
      </div>

      {/* 4. TENTANG PERUSAHAAN */}
      <section id="tentang" className="px-[5vw] py-20 lg:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
          <div className="relative overflow-hidden rounded-lg shadow-xl lg:col-span-6">
            <img
              src="/assets/generated/img-c5772c64764fdec8.jpg"
              alt="Ruang Panel Tegangan Menengah & Tinggi PT. Magflow Elektrindo Persada"
              loading="lazy"
              className="h-[340px] w-full object-cover transition duration-700 hover:scale-105 sm:h-[460px]"
            />
            <div className="absolute top-5 left-5 rounded bg-[#0B2D6B]/95 px-4 py-2 font-display-mf text-xs font-extrabold tracking-widest text-white uppercase shadow">
              Est. 2020 — Kab. Bandung, Jawa Barat
            </div>
            <div className="absolute right-0 bottom-0 left-0 h-1 bg-[#C0152A]" />
          </div>

          <div className="lg:col-span-6">
            <div className="mb-3 flex items-center gap-2.5 text-[11px] font-extrabold tracking-[3px] text-[#C0152A] uppercase">
              <span className="h-[2px] w-6 bg-[#C0152A]" />
              {isEn ? "About Company" : "Tentang Perusahaan"}
            </div>
            <h2 className="font-display-mf text-3xl leading-[1.03] font-black text-[#0B2D6B] uppercase sm:text-5xl">
              {isEn
                ? "PROVEN IN HIGH VOLTAGE & SOLAR ENERGY"
                : "BERPENGALAMAN DI TEGANGAN TINGGI & ENERGI SURYA"}
            </h2>
            <blockquote className="my-6 rounded-r-md border-l-4 border-[#C0152A] bg-[#EEF2F8] px-5 py-4 text-sm leading-relaxed text-[#1A2235] italic sm:text-base">
              {isEn
                ? '"Since 2020, we have delivered projects from 150 kV substations in Batam to the 145 MWac Cirata floating solar plant — executed directly on site by our own engineers."'
                : '"Sejak 2020, kami telah menangani proyek dari GI 150 kV di Batam sampai PLTS terapung 145 MWac di Cirata — seluruhnya dikerjakan langsung di lapangan oleh tim sendiri."'}
            </blockquote>
            <p className="text-sm leading-relaxed text-[#6B7A93] sm:text-base">
              {isEn
                ? "Specialist electrical, telecommunications, testing & commissioning, and solar PV contractor trusted by PLN, Siemens Energy, PowerChina, Pertamina, and national industrial leaders."
                : "Kontraktor spesialis kelistrikan tegangan tinggi, telekomunikasi, testing & commissioning, dan energi surya yang dipercaya PLN, Siemens Energy, PowerChina, Pertamina, dan berbagai industri nasional."}
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-[#1A2235]">
              {(isEn
                ? [
                    "ISO 9001, 14001 & 45001 certified — quality, environment & K3 standards",
                    "Trusted partner to Siemens Energy, PLN, PowerChina, Doosan & Bekaert",
                    "Proven track record from 70 kV substations up to 500 kV GITET",
                    "BNSP-certified engineers mobilizing nationwide across Indonesia",
                  ]
                : [
                    "Tersertifikasi ISO 9001, 14001 & 45001 — standar mutu, lingkungan, dan K3",
                    "Bermitra dengan Siemens Energy, PLN, PowerChina, Doosan, Huawei & Bekaert",
                    "Menangani proyek mulai GI 70 kV hingga GITET 500 kV di seluruh Indonesia",
                    "Teknisi bersertifikat BNSP, beroperasi aktif dari Sumatera hingga NTT",
                  ]
              ).map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#C0152A] text-[11px] font-bold text-white">
                    ✓
                  </span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 5. VISI & MISI + SERTIFIKASI & LEGALITAS */}
      <section id="visi" className="border-y border-[#E2E8F0] bg-[#F5F7FA] px-[5vw] py-20">
        <div className="mx-auto max-w-6xl space-y-16">
          <div>
            <div className="mb-10 text-center">
              <div className="mb-2 inline-flex items-center gap-2.5 text-[11px] font-extrabold tracking-[3px] text-[#C0152A] uppercase">
                <span className="h-[2px] w-6 bg-[#C0152A]" />
                {isEn ? "Corporate Direction" : "Arah Perusahaan"}
              </div>
              <h2 className="font-display-mf text-3xl font-black text-[#0B2D6B] uppercase sm:text-5xl">
                {isEn ? "VISION & MISSION" : "VISI & MISI"}
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
                <div className="absolute top-0 right-0 left-0 h-1 bg-[#0B2D6B]" />
                <span className="font-display-mf inline-block rounded bg-[#0B2D6B]/10 px-3 py-1 text-xs font-black tracking-widest text-[#0B2D6B] uppercase">
                  {isEn ? "Vision" : "Visi"}
                </span>
                <h3 className="font-display-mf mt-4 text-2xl font-black text-[#0B2D6B] uppercase">
                  {isEn ? "NATIONAL ENGINEERING LEADER" : "MITRA ENGINEERING TERDEPAN"}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#6B7A93]">
                  {isEn
                    ? "To become the leading service provider in high-voltage electrical systems, testing & commissioning, telecommunications integration, and solar engineering across Indonesia."
                    : "Menjadi penyedia jasa pengembangan terkemuka di bidang kelistrikan tegangan tinggi, testing & commissioning, integrasi telekomunikasi, dan energi surya yang dipercaya korporat dan BUMN."}
                </p>
              </div>

              <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
                <div className="absolute top-0 right-0 left-0 h-1 bg-[#C0152A]" />
                <span className="font-display-mf inline-block rounded bg-[#C0152A]/10 px-3 py-1 text-xs font-black tracking-widest text-[#C0152A] uppercase">
                  {isEn ? "Mission" : "Misi"}
                </span>
                <p className="mt-4 text-sm font-medium text-[#1A2235]">
                  {isEn
                    ? "Deliver full satisfaction and quality assurance on every entrusted project:"
                    : "Memberikan kepuasan penuh dan jaminan kualitas kerja untuk setiap proyek:"}
                </p>
                <ol className="mt-4 space-y-2.5 text-sm text-[#6B7A93]">
                  {(isEn
                    ? [
                        "Deliver high-precision services exceeding client expectations at every stage.",
                        "Continuously innovate processes, testing equipment, and team competence.",
                        "Guarantee zero-accident K3 safety and auditable technical documentation.",
                      ]
                    : [
                        "Memberikan layanan berkualitas tinggi yang melampaui ekspektasi klien di setiap tahap.",
                        "Terus berinovasi dalam proses, teknologi alat uji, dan kompetensi tim lapangan.",
                        "Memastikan keselamatan K3 zero accident dan dokumentasi teknis yang teraudit.",
                      ]
                  ).map((m, idx) => (
                    <li key={m} className="flex items-start gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C0152A]/10 text-[11px] font-black text-[#C0152A]">
                        {idx + 1}
                      </span>
                      <span>{m}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          {/* Sertifikasi & Legalitas */}
          <div>
            <div className="mb-10 text-center">
              <div className="mb-2 inline-flex items-center gap-2.5 text-[11px] font-extrabold tracking-[3px] text-[#C0152A] uppercase">
                <span className="h-[2px] w-6 bg-[#C0152A]" />
                {isEn ? "Certifications & Compliance" : "Sertifikasi & Legalitas"}
              </div>
              <h2 className="font-display-mf text-3xl font-black text-[#0B2D6B] uppercase sm:text-5xl">
                {isEn ? "INTERNATIONAL STANDARDS & ACCREDITATION" : "STANDAR & AKREDITASI INTERNASIONAL"}
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  code: "ISO 9001:2015",
                  color: "#0B2D6B",
                  title: "Quality Management System",
                  desc: isEn
                    ? "International quality management system ensuring consistent delivery and client satisfaction."
                    : "Sistem manajemen mutu terstandarisasi internasional untuk konsistensi kualitas proyek.",
                  badge: isEn ? "Certified" : "Tersertifikasi",
                },
                {
                  code: "ISO 14001",
                  color: "#16A34A",
                  title: "Environmental Management",
                  desc: isEn
                    ? "Responsible environmental stewardship across every construction and commissioning site."
                    : "Komitmen pengelolaan lingkungan bertanggung jawab di setiap tahap konstruksi & operasi.",
                  badge: isEn ? "Certified" : "Tersertifikasi",
                },
                {
                  code: "ISO 45001",
                  color: "#D97706",
                  title: "Occupational Health & Safety",
                  desc: isEn
                    ? "International HSE framework making zero-accident operations our primary discipline."
                    : "Standar K3 internasional yang menempatkan zero accident sebagai prioritas utama.",
                  badge: isEn ? "Certified" : "Tersertifikasi",
                },
                {
                  code: "SBU & IUJK",
                  color: "#C0152A",
                  title: isEn ? "Power Transmission License" : "Sertifikat Badan Usaha (EL004)",
                  desc: isEn
                    ? "Officially registered with LPJK for Power Transmission & Electrical Construction."
                    : "Terdaftar resmi di LPJK untuk SBU Transmisi Tenaga Listrik dan IUJK Konstruksi Elektrikal.",
                  badge: isEn ? "Officially Registered" : "Terdaftar Resmi",
                },
              ].map((cert) => (
                <div
                  key={cert.code}
                  className="group relative flex flex-col items-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-6 text-center transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div
                    className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-full"
                    style={{ background: `${cert.color}14`, border: `2px solid ${cert.color}28` }}
                  >
                    <div
                      className="mf-cert-ring absolute -inset-1.5 rounded-full border border-dashed"
                      style={{ borderColor: `${cert.color}38` }}
                    />
                    <span className="font-display-mf text-sm font-black" style={{ color: cert.color }}>
                      {cert.code.split(" ")[0]}
                    </span>
                  </div>
                  <div
                    className="font-display-mf text-xs font-black tracking-[2px] uppercase"
                    style={{ color: cert.color }}
                  >
                    {cert.code}
                  </div>
                  <h3 className="font-display-mf mt-1 text-lg font-black text-[#1A2235]">
                    {cert.title}
                  </h3>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-[#6B7A93]">{cert.desc}</p>
                  <span
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold tracking-wider uppercase"
                    style={{ background: `${cert.color}14`, color: cert.color }}
                  >
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                    {cert.badge}
                  </span>
                  <div
                    className="absolute right-0 bottom-0 left-0 h-[3px] origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100"
                    style={{ background: cert.color }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. LAYANAN KAMI (6 REAL-PHOTO REVEAL CARDS) */}
      <section id="layanan" className="px-[5vw] py-20 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="mb-2.5 flex items-center gap-2.5 text-[11px] font-extrabold tracking-[3px] text-[#C0152A] uppercase">
                <span className="h-[2px] w-6 bg-[#C0152A]" />
                {isEn ? "Our Services" : "Layanan Kami"}
              </div>
              <h2 className="font-display-mf text-3xl leading-[1.03] font-black text-[#0B2D6B] uppercase sm:text-5xl">
                {isEn ? "COMPLETE ENGINEERING SOLUTIONS" : "SOLUSI TEKNIK LENGKAP"}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#6B7A93]">
              {isEn
                ? "From erection and cabling to full substation commissioning — one accountable specialist team across the entire lifecycle."
                : "Dari perencanaan, instalasi, hingga komisioning penuh — satu tim spesialis menangani seluruh siklus proyek kelistrikan dan energi surya Anda."}
            </p>
          </div>

          <div className="grid overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#E2E8F0] gap-px sm:grid-cols-2 lg:grid-cols-3">
            {LAYANAN_LIST.map((lay) => {
              const t = isEn ? lay.en : lay.id;
              return (
                <article
                  key={lay.no}
                  className="group relative flex min-h-[280px] flex-col justify-between overflow-hidden bg-white p-7 transition-colors duration-300 hover:bg-[#0B2D6B]"
                >
                  <div className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-500 group-hover:opacity-22">
                    <img src={lay.img} alt={t.judul} loading="lazy" className="h-full w-full object-cover" />
                  </div>
                  <div className="absolute top-0 right-0 left-0 z-10 h-[3px] origin-left scale-x-0 bg-[#C0152A] transition-transform duration-300 group-hover:scale-x-100" />

                  <div className="relative z-10">
                    <div className="font-display-mf text-4xl leading-none font-black text-[#E2E8F0] transition-colors group-hover:text-white/25">
                      {lay.no}
                    </div>
                    <h3 className="font-display-mf mt-4 text-xl font-black tracking-wide text-[#0B2D6B] uppercase transition-colors group-hover:text-white">
                      {t.judul}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#6B7A93] transition-colors group-hover:text-white/80">
                      {t.deskripsi}
                    </p>
                  </div>

                  <a
                    href={lay.href}
                    className="relative z-10 mt-6 inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-[#C0152A] uppercase transition-colors group-hover:text-[#FBBF24]"
                  >
                    <span>→ {t.cta}</span>
                  </a>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. TESTING & COMMISSIONING DARK SHOWCASE + LIVE OMICRON RELAY CANVAS */}
      <section id="tc-section" className="bg-[#0B2D6B] px-[5vw] py-20 text-white lg:py-24">
        <div className="mx-auto grid max-w-6xl items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="mb-3 flex items-center gap-2.5 text-[11px] font-extrabold tracking-[3px] text-[#E8192F] uppercase">
              <span className="h-[2px] w-6 bg-[#E8192F]" />
              {isEn ? "Core Technical Expertise" : "Keahlian Teknis Utama"}
            </div>
            <h2 className="font-display-mf text-3xl leading-[1.02] font-black text-white uppercase sm:text-5xl">
              {isEn ? "ELECTRICAL TESTING & COMMISSIONING" : "TESTING & COMMISSIONING KELISTRIKAN"}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/65 sm:text-base">
              {isEn
                ? "Executed per IEC 60364, IEEE, SNI PUIL, and PLN technical protocols — ensuring every bay is safe, verified, and auditable prior to energization."
                : "Proses T&C mengacu standar IEC 60364, IEEE, SNI PUIL, dan prosedur teknis PLN — memastikan sistem aman, andal, dan terdokumentasi sebelum beroperasi."}
            </p>

            <div className="mt-8 divide-y divide-white/10">
              {TC_STEPS.map((st, i) => {
                const txt = isEn ? st.en : st.id;
                const active = activeTcStep === i;
                return (
                  <button
                    key={st.no}
                    type="button"
                    onClick={() => setActiveTcStep(i)}
                    className={`flex w-full items-start gap-4 py-5 text-left transition ${
                      active ? "opacity-100" : "opacity-75 hover:opacity-100"
                    }`}
                  >
                    <span
                      className={`font-display-mf flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-base font-black transition ${
                        active
                          ? "border-[#C0152A] bg-[#C0152A] text-white"
                          : "border-white/25 bg-white/8 text-white"
                      }`}
                    >
                      {st.no}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-white sm:text-base">{txt.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-white/60 sm:text-sm">{txt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <RelayTestingCanvas />

            <div className="rounded-xl border border-white/15 bg-white p-7 text-[#1A2235] shadow-xl">
              <h3 className="font-display-mf text-2xl font-black tracking-wide text-[#0B2D6B] uppercase">
                {isEn ? "TESTING SCOPE (LV – EHV 500 kV)" : "LINGKUP PENGUJIAN (LV – EHV 500 kV)"}
              </h3>
              <p className="mt-1 text-xs text-[#6B7A93]">
                {isEn
                  ? "Using world-class Omicron, Kocos, and Megger calibration-certified instrumentation."
                  : "Menggunakan peralatan kelas dunia Omicron, Kocos, dan Megger terkalibrasi."}
              </p>
              <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {TC_SCOPE.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-xs font-medium text-[#1A2235]">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#C0152A] text-[10px] font-bold text-white">
                      ✓
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 8. CIRATA 145 MWac FLOATING SOLAR SHOWCASE */}
      <section id="solar-sec" className="bg-[#0F172A] px-[5vw] py-20 text-white lg:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="mb-3 flex items-center gap-2.5 text-[11px] font-extrabold tracking-[3px] text-[#FBBF24] uppercase">
              <span className="h-[2px] w-6 bg-[#FBBF24]" />
              {isEn ? "Utility-Scale Solar Energy" : "Energi Surya Skala Utilitas"}
            </div>
            <h2 className="font-display-mf text-3xl leading-[1.02] font-black text-white uppercase sm:text-5xl">
              CIRATA 145 MWac
              <br />
              FLOATING SOLAR
              <br />
              POWER PLANT
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/70 sm:text-base">
              {isEn
                ? "Entrusted by PT. PowerChina International Indonesia for Onshore & Offshore Predictive Maintenance (PdM) at Cirata — Southeast Asia's largest floating solar power plant."
                : "Dipercaya oleh PT. PowerChina International Indonesia untuk melaksanakan PdM PLTS Cirata — proyek pembangkit surya terapung terbesar di Asia Tenggara (Onshore & Offshore 2025)."}
            </p>

            <div className="mt-7 space-y-3">
              {[
                {
                  accent: "#C0152A",
                  label: isEn ? "Installed Capacity" : "Kapasitas Terpasang",
                  value: isEn
                    ? "145 MWac — Largest in Southeast Asia"
                    : "145 MWac — Terbesar di Asia Tenggara",
                },
                {
                  accent: "#1140A0",
                  label: isEn ? "Strategic Partner" : "Mitra Utama",
                  value: "PT. PowerChina International Indonesia",
                },
                {
                  accent: "#0D9488",
                  label: isEn ? "Project Scope" : "Lingkup Pekerjaan",
                  value: "PdM Onshore & Offshore — Waduk Cirata, Jawa Barat (2025)",
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="flex items-center gap-3.5 rounded-lg border border-white/10 bg-white/5 px-4 py-3.5"
                >
                  <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ background: card.accent }} />
                  <div>
                    <div className="text-[11px] font-semibold text-white/45 uppercase">{card.label}</div>
                    <div className="text-sm font-bold text-white">{card.value}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <FloatingSolarCanvas />
          </div>
        </div>
      </section>

      {/* 9. KALKULATOR PLTS ENTERPRISE (TERHUBUNG KE WHATSAPP & PIPELINE KANTOR) */}
      <KalkulatorPltsEnterprise lang={lang} />

      {/* 10. REKAM JEJAK: 17 PROYEK FOTO ASLI + FILTER + LIGHTBOX */}
      <section id="proyek" className="bg-[#F5F7FA] px-[5vw] py-20 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="mb-2.5 flex items-center gap-2.5 text-[11px] font-extrabold tracking-[3px] text-[#C0152A] uppercase">
                <span className="h-[2px] w-6 bg-[#C0152A]" />
                {isEn ? "Track Record" : "Rekam Jejak"}
              </div>
              <h2 className="font-display-mf text-3xl leading-[1.03] font-black text-[#0B2D6B] uppercase sm:text-5xl">
                {isEn ? "65+ COMPLETED PROJECTS" : "65+ PROYEK SELESAI"}
              </h2>
              <p className="mt-2 max-w-lg text-sm text-[#6B7A93]">
                {isEn
                  ? "Click any project card to inspect full documentation details."
                  : "Klik kartu proyek mana pun untuk melihat detail lengkap dokumentasi lapangan."}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { k: "all", id: "Semua", en: "All" },
                  { k: "hv", id: "High Voltage", en: "High Voltage" },
                  { k: "solar", id: "Solar PV", en: "Solar PV" },
                  { k: "maint", id: "Maintenance", en: "Maintenance" },
                  { k: "install", id: "Instalasi", en: "Installation" },
                  { k: "ongoing", id: "Ongoing", en: "Ongoing" },
                ] as const
              ).map((f) => (
                <button
                  key={f.k}
                  type="button"
                  onClick={() => setProjFilter(f.k)}
                  className={`rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                    projFilter === f.k
                      ? "border-[#0B2D6B] bg-[#0B2D6B] text-white"
                      : "border-[#CBD5E1] bg-white text-[#6B7A93] hover:border-[#0B2D6B] hover:text-[#0B2D6B]"
                  }`}
                >
                  {isEn ? f.en : f.id}
                </button>
              ))}
            </div>
          </div>

          <div className="columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
            {filteredProjects.map((p) => {
              const txt = isEn ? p.enText : p.idText;
              const thumbH = p.ratio === "tall" ? "h-64" : p.ratio === "mid" ? "h-52" : "h-44";
              return (
                <article
                  key={p.id}
                  onClick={() => setSelectedProject(p)}
                  className="group mb-5 break-inside-avoid cursor-pointer overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xs transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className={`relative overflow-hidden bg-[#EEF2F8] ${thumbH}`}>
                    <img
                      src={p.img}
                      alt={txt.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span
                      className={`absolute top-3 left-3 rounded px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-white uppercase ${BADGE_CLASS[p.cat]}`}
                    >
                      {p.badge}
                    </span>
                    <span className="absolute top-3 right-3 rounded bg-black/65 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur">
                      {p.year}
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="text-[10px] font-extrabold tracking-[1.5px] text-[#0B2D6B] uppercase">
                      {p.client}
                    </div>
                    <h3 className="font-display-mf mt-1 text-lg leading-snug font-black text-[#1A2235]">
                      {txt.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#6B7A93]">{txt.desc}</p>
                    <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-[#E2E8F0] pt-3">
                      {p.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-[#E2E8F0] bg-[#EEF2F8] px-2.5 py-0.5 text-[10px] font-bold text-[#0B2D6B]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="mt-8 text-center text-xs text-[#6B7A93]">
            {isEn ? "Showing" : "Menampilkan"}{" "}
            <strong className="text-[#0B2D6B]">{filteredProjects.length}</strong>{" "}
            {isEn ? "of" : "dari"} <strong className="text-[#0B2D6B]">65+</strong>{" "}
            {isEn ? "completed projects" : "proyek selesai"}
          </p>
        </div>
      </section>

      {/* 11. PARTNER'S APPRECIATION (OFFICIAL SIGNED LETTERS) */}
      <section id="testimoni" className="relative border-t border-[#E2E8F0] bg-white px-[5vw] py-20">
        <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-[#0B2D6B] to-[#C0152A]" />
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 text-center">
            <div className="mb-2 inline-flex items-center gap-2.5 text-[11px] font-extrabold tracking-[3px] text-[#C0152A] uppercase">
              <span className="h-[2px] w-6 bg-[#C0152A]" />
              Partner&apos;s Appreciation
            </div>
            <h2 className="font-display-mf text-3xl font-black text-[#0B2D6B] uppercase sm:text-5xl">
              {isEn ? "RECOGNIZED BY " : "DIAKUI OLEH PARTNER "}
              <span className="text-[#C0152A]">{isEn ? "WORLD-CLASS PARTNERS" : "KELAS DUNIA"}</span>
            </h2>
            <p className="mx-auto mt-2.5 max-w-xl text-sm text-[#6B7A93]">
              {isEn
                ? "Official signed appreciation letters recognizing our on-time execution and engineering quality."
                : "Kepercayaan mitra yang diwujudkan dalam surat penghargaan resmi bertanda tangan atas keberhasilan penyelesaian proyek."}
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Siemens Letter */}
            <article className="flex flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm transition hover:shadow-xl">
              <div className="border-b border-[#E2E8F0] bg-gradient-to-r from-[#009999]/10 to-transparent p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xl font-black tracking-widest text-[#009999]">SIEMENS</span>
                  <span className="rounded-full border border-[#009999]/25 bg-[#009999]/10 px-3 py-1 text-[11px] font-bold text-[#007A7A]">
                    ✓ Official Letter
                  </span>
                </div>
                <div className="mt-2 flex justify-between text-xs text-[#6B7A93]">
                  <span>PT. Siemens Indonesia — Jakarta</span>
                  <span>20 September 2018</span>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <h3 className="text-sm font-bold text-[#1A2235]">
                    Appreciation Letter for Project Completion
                  </h3>
                  <div className="mt-2 inline-block rounded border border-[#009999]/20 bg-[#009999]/8 px-3 py-1 text-xs font-bold text-[#007A7A]">
                    Proyek KDL HSM#2
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#475569] italic">
                    &ldquo;Through this letter, we express our appreciation for the success in completing the KDL
                    HSM#2 project. We hereby give appreciation to PT. Magflow Elektrindo Persada, for achieving
                    the project on time and well received.&rdquo;
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-3 border-t border-[#E2E8F0] pt-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#009999] to-[#007A7A] text-xs font-black text-white">
                    GC
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#1A2235]">Gelar Caesar</div>
                    <div className="text-xs text-[#6B7A93]">Project Manager — PT. Siemens Indonesia</div>
                  </div>
                </div>
              </div>
              <div className="border-t border-[#009999]/15 bg-[#009999]/8 px-6 py-2.5 text-xs font-bold text-[#007A7A]">
                ✓ On Time Delivery · Well Received
              </div>
            </article>

            {/* Multifab Letter */}
            <article className="flex flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm transition hover:shadow-xl">
              <div className="border-b border-[#E2E8F0] bg-gradient-to-r from-[#E84B3A]/10 to-transparent p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-display-mf flex h-7 w-7 items-center justify-center rounded-full bg-[#E84B3A] text-sm font-black text-white">
                      m
                    </span>
                    <span className="font-display-mf text-xl font-extrabold text-[#1A2235]">ultifab</span>
                  </div>
                  <span className="rounded-full border border-[#E84B3A]/25 bg-[#E84B3A]/10 px-3 py-1 text-[11px] font-bold text-[#C23528]">
                    ✓ Official Letter
                  </span>
                </div>
                <div className="mt-2 flex justify-between text-xs text-[#6B7A93]">
                  <span>PT. Multi Fabrindo Gemilang — Jakarta</span>
                  <span>{isEn ? "22 January 2024" : "22 Januari 2024"}</span>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <h3 className="text-sm font-bold text-[#1A2235]">
                    Appreciation Letter for Project Completion
                  </h3>
                  <div className="mt-2 inline-block rounded border border-[#E84B3A]/20 bg-[#E84B3A]/8 px-3 py-1 text-xs font-bold text-[#C23528]">
                    GI 150 kV Kentungan II (Kalasan) — Sleman, Jawa Tengah
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#475569] italic">
                    &ldquo;Through this letter we express our appreciation for the successful completion of the
                    GI 150 kV Kentungan II (Kalasan) project. We hereby give our appreciation to PT. Magflow
                    Elektrindo Persada, for achieving the project on time and being well received.&rdquo;
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-3 border-t border-[#E2E8F0] pt-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#E84B3A] to-[#C23528] text-xs font-black text-white">
                    WP
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#1A2235]">Widyanto Puji Raharjo</div>
                    <div className="text-xs text-[#6B7A93]">
                      Project Manager — PT. Multi Fabrindo Gemilang
                    </div>
                  </div>
                </div>
              </div>
              <div className="border-t border-[#E84B3A]/15 bg-[#E84B3A]/8 px-6 py-2.5 text-xs font-bold text-[#C23528]">
                ✓ On Time Delivery · GI 150 kV Project
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 12. MITRA & KLIEN MARQUEE (11 REAL LOGOS) */}
      <section className="overflow-hidden border-y border-[#E2E8F0] bg-white py-14">
        <div className="mb-8 px-[5vw] text-center text-[11px] font-extrabold tracking-[3px] text-[#6B7A93] uppercase">
          {isEn ? "OUR CLIENTS & STRATEGIC PARTNERS" : "MITRA & KLIEN KAMI"}
        </div>
        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-white to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-white to-transparent" />
          <div className="mf-partner-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center" aria-hidden={dup === 1}>
                {MITRA_LIST.map((m) => (
                  <div
                    key={`${dup}-${m.name}`}
                    className="flex min-h-[86px] shrink-0 items-center justify-center border-r border-[#E2E8F0] bg-white px-8 py-4 transition hover:bg-[#F5F7FA]"
                  >
                    <img
                      src={m.img}
                      alt={m.name}
                      title={m.name}
                      loading="lazy"
                      className="max-h-10 max-w-[120px] object-contain opacity-65 grayscale mix-blend-multiply transition duration-300 hover:opacity-100 hover:grayscale-0"
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 13. SEKTOR YANG KAMI LAYANI */}
      <section id="pasar" className="px-[5vw] py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <div className="mb-2 inline-flex items-center gap-2.5 text-[11px] font-extrabold tracking-[3px] text-[#C0152A] uppercase">
              <span className="h-[2px] w-6 bg-[#C0152A]" />
              {isEn ? "Target Sectors" : "Target Pasar"}
            </div>
            <h2 className="font-display-mf text-3xl font-black text-[#0B2D6B] uppercase sm:text-5xl">
              {isEn ? "INDUSTRIES WE SERVE" : "SEKTOR YANG KAMI LAYANI"}
            </h2>
          </div>

          <div className="grid overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#E2E8F0] gap-px sm:grid-cols-2 lg:grid-cols-5">
            {SEKTOR_LIST.map((s, idx) => {
              const txt = isEn ? s.en : s.id;
              return (
                <div
                  key={txt.title}
                  className="group flex flex-col items-center bg-white p-7 text-center transition duration-300 hover:bg-[#0B2D6B]"
                >
                  <div className="font-display-mf mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#EEF2F8] text-lg font-black text-[#0B2D6B] transition group-hover:border-white/20 group-hover:bg-white/10 group-hover:text-white">
                    0{idx + 1}
                  </div>
                  <h3 className="font-display-mf text-lg font-black text-[#0B2D6B] uppercase transition group-hover:text-white">
                    {txt.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#6B7A93] transition group-hover:text-white/80">
                    {txt.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 14. ALAT UJI KELAS DUNIA (6 REAL EQUIPMENT PHOTOS) */}
      <section id="peralatan" className="border-t border-[#E2E8F0] bg-[#F5F7FA] px-[5vw] py-20 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="mb-2.5 flex items-center gap-2.5 text-[11px] font-extrabold tracking-[3px] text-[#C0152A] uppercase">
                <span className="h-[2px] w-6 bg-[#C0152A]" />
                {isEn ? "Our Instrumentation" : "Peralatan Kami"}
              </div>
              <h2 className="font-display-mf text-3xl leading-[1.03] font-black text-[#0B2D6B] uppercase sm:text-5xl">
                {isEn ? "WORLD-CLASS TEST EQUIPMENT" : "ALAT UJI KELAS DUNIA"}
              </h2>
            </div>
            <p className="max-w-md text-sm text-[#6B7A93]">
              {isEn
                ? "Calibrated Omicron, Kocos, and Megger units ready for direct mobilization to your substation or industrial plant."
                : "Peralatan uji Omicron, Kocos, dan Megger terkalibrasi siap mobilisasi langsung ke lokasi gardu induk maupun pabrik Anda."}
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PERALATAN_LIST.map((eq) => {
              const txt = isEn ? eq.en : eq.id;
              return (
                <article
                  key={txt.title}
                  className="group flex flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xs transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="h-48 overflow-hidden bg-[#EEF2F8]">
                    <img
                      src={eq.img}
                      alt={txt.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <span className="text-[10px] font-extrabold tracking-[2px] text-[#C0152A] uppercase">
                      {eq.brand}
                    </span>
                    <h3 className="font-display-mf mt-1 text-xl font-black text-[#0B2D6B]">
                      {txt.title}
                    </h3>
                    <ul className="mt-3 flex-1 space-y-1.5 text-xs text-[#475569]">
                      {txt.specs.map((sp) => (
                        <li key={sp} className="flex items-start gap-2">
                          <span className="font-bold text-[#C0152A]">›</span>
                          <span>{sp}</span>
                        </li>
                      ))}
                    </ul>
                    <span className="mt-4 inline-flex w-fit items-center gap-2 rounded-full border border-[#0B2D6B]/15 bg-[#0B2D6B]/6 px-3 py-1 text-[10px] font-bold tracking-wider text-[#0B2D6B] uppercase">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                      {txt.avail}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 15. EKOSISTEM DIGITAL MAGFLOW FIELDOPS (TERHUBUNG LANGSUNG KE PLATFORM PRODUKSI) */}
      <section className="border-t border-[#E2E8F0] bg-white px-[5vw] py-20">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-2xl bg-[#05101E] text-white shadow-2xl">
          <div className="grid items-center gap-8 p-8 sm:p-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3.5 py-1 text-[10px] font-extrabold tracking-[2px] text-[#60A5FA] uppercase">
                Magflow FieldOps Platform · Live
              </div>
              <h2 className="font-display-mf text-3xl leading-[1.03] font-black uppercase sm:text-5xl">
                {isEn
                  ? "DIGITAL TRANSPARENCY FROM SITE TO BOARDROOM"
                  : "TRANSPARANSI DIGITAL DARI LAPANGAN KE KLIEN"}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/65">
                {isEn
                  ? "Every project is tracked live through Magflow FieldOps — GPS-verified attendance, daily photo reports, witnessed T&C checklists, digital BAST signing, and an offline-ready Android app."
                  : "Setiap proyek dipantau langsung melalui Magflow FieldOps — absensi GPS, laporan harian berfoto, form uji T&C terverifikasi, tanda tangan BAST digital, serta aplikasi Android offline-ready."}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/portal-masuk?tab=klien"
                  className="rounded bg-white px-5 py-2.5 text-xs font-extrabold tracking-wider text-[#0B2D6B] uppercase transition hover:bg-[#EEF2F8]"
                >
                  {isEn ? "Client Portal Sign In →" : "Masuk Portal Klien →"}
                </Link>
                <Link
                  href="/portal-masuk?tab=karyawan"
                  className="rounded border border-white/25 px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase transition hover:border-white hover:bg-white/10"
                >
                  {isEn ? "Office Panel (ERP)" : "Masuk Panel Kantor"}
                </Link>
                <Link
                  href="/masuk"
                  className="rounded border border-white/25 px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase transition hover:border-white hover:bg-white/10"
                >
                  {isEn ? "Technician Mobile App" : "Aplikasi HP Teknisi"}
                </Link>
                <a
                  href={APK_DOWNLOAD_URL}
                  className="rounded bg-[#C0152A] px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase transition hover:bg-[#8F0D1E]"
                >
                  ↓ Android APK v1.0
                </a>
              </div>
            </div>

            <div className="space-y-2.5 lg:col-span-5">
              {[
                { a: "Laporan Harian Lapangan", b: "Uji rasio belitan & 6 foto bukti GPS", tag: "Live" },
                { a: "Uji Trafo 60 MVA · GI 150 kV", b: "Disaksikan pengawas PLN + QR keaslian", tag: "Lulus", ok: true },
                { a: "BAST Digital Tahap 2", b: "Siap ditandatangani langsung di Portal Klien", tag: "Siap TTD" },
                { a: "Rekrutmen & Tenaga Harian", b: "Pendaftaran teknisi proyek langsung via /karier", tag: "Aktif" },
              ].map((row) => (
                <div
                  key={row.a}
                  className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 px-4 py-3"
                >
                  <div>
                    <div className="text-xs font-bold text-white">{row.a}</div>
                    <div className="text-[11px] text-white/55">{row.b}</div>
                  </div>
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                      row.ok ? "bg-emerald-500/20 text-emerald-300" : "bg-white/10 text-white/80"
                    }`}
                  >
                    {row.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 16. HUBUNGI KAMI + COMPANY PROFILE PDF + GOOGLE MAPS + FORM WA */}
      <section id="contact-sec" className="bg-[#0B2D6B] px-[5vw] py-20 text-white lg:py-24">
        <div className="mx-auto grid max-w-6xl items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="mb-3 flex items-center gap-2.5 text-[11px] font-extrabold tracking-[3px] text-[#E8192F] uppercase">
              <span className="h-[2px] w-6 bg-[#E8192F]" />
              {isEn ? "Contact Us" : "Hubungi Kami"}
            </div>
            <h2 className="font-display-mf text-3xl leading-[1.02] font-black text-white uppercase sm:text-5xl">
              {isEn ? "READY TO PARTNER ON YOUR NEXT PROJECT" : "SIAP MENJADI MITRA PROYEK ANDA"}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/65">
              {isEn
                ? "Consult your substation, electrical installation, solar PV, or T&C needs. Fast response within 1×24 hours."
                : "Konsultasikan kebutuhan proyek kelistrikan, solar PV, atau T&C Anda. Respons cepat, solusi profesional berstandar internasional."}
            </p>

            <div className="mt-7 space-y-3">
              <a
                href={`https://wa.me/${WA_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 rounded-lg border border-white/12 bg-white/7 px-4 py-3.5 transition hover:bg-white/14"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[#C0152A] text-white">
                  <WaIcon className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-[11px] text-white/50">WhatsApp / Telepon</div>
                  <div className="text-sm font-bold text-white">+62 812-1061-6143 (Imadudin, S.T.)</div>
                </div>
              </a>
              <a
                href="mailto:magflow.e.persada@gmail.com"
                className="flex items-center gap-4 rounded-lg border border-white/12 bg-white/7 px-4 py-3.5 transition hover:bg-white/14"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-white/10 text-sm font-bold">
                  @
                </span>
                <div>
                  <div className="text-[11px] text-white/50">Email</div>
                  <div className="text-sm font-bold text-white">magflow.e.persada@gmail.com</div>
                </div>
              </a>
              <div className="flex items-center gap-4 rounded-lg border border-white/12 bg-white/7 px-4 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-white/10 text-sm font-bold">
                  ⌖
                </span>
                <div>
                  <div className="text-[11px] text-white/50">{isEn ? "Office Address" : "Alamat Kantor"}</div>
                  <div className="text-sm font-bold text-white">
                    Jl. Cangkuang Cikalong, Kec. Cangkuang, Kab. Bandung, Jawa Barat 40375
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                className="inline-flex items-center gap-2 rounded border-2 border-white/30 px-5 py-3 text-xs font-bold text-white/90 transition hover:border-white hover:text-white"
              >
                ↓ {isEn ? "Download Company Profile 2026 (PDF)" : "Download Company Profile 2026 (PDF)"}
              </a>
              <a
                href={waDefaultUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded bg-[#25D366] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#1fb55a]"
              >
                <WaIcon className="h-4 w-4" />
                {isEn ? "Chat WhatsApp Now" : "Chat WhatsApp Sekarang"}
              </a>
            </div>

            {/* Google Maps Embed */}
            <div className="mt-6 overflow-hidden rounded-xl border border-white/15 bg-white/5">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d992.0!2d107.5578492!3d-7.0476329!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e68ed2747ebb4b5%3A0x2e03f87bbc31e8b3!2sMagflow!5e0!3m2!1sid!2sid!4v1744200000000!5m2!1sid!2sid"
                width="100%"
                height="240"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Lokasi PT. Magflow Elektrindo Persada"
              />
            </div>
          </div>

          {/* Consultation Form */}
          <div className="lg:sticky lg:top-24 lg:col-span-6">
            <form
              onSubmit={handleSendWa}
              className="rounded-xl bg-white p-7 text-[#1A2235] shadow-2xl sm:p-9"
            >
              <h3 className="font-display-mf text-2xl font-black text-[#0B2D6B] uppercase">
                {isEn ? "SEND PROJECT INQUIRY" : "KIRIM PESAN KONSULTASI"}
              </h3>
              <p className="mt-1 text-xs text-[#6B7A93]">
                {isEn ? "Our engineering team responds within 1×24 hours." : "Tim engineering kami merespons dalam 1×24 jam."}
              </p>

              <div className="mt-6 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#1A2235] uppercase">
                      {isEn ? "Full Name *" : "Nama Lengkap *"}
                    </label>
                    <input
                      type="text"
                      value={fn}
                      onChange={(e) => setFn(e.target.value)}
                      placeholder={isEn ? "Your full name" : "Nama lengkap"}
                      className="w-full rounded-md border-[1.5px] border-[#E2E8F0] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#0B2D6B] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#1A2235] uppercase">
                      WhatsApp *
                    </label>
                    <input
                      type="tel"
                      value={fw}
                      onChange={(e) => setFw(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="w-full rounded-md border-[1.5px] border-[#E2E8F0] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#0B2D6B] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#1A2235] uppercase">
                    {isEn ? "Company" : "Perusahaan"}
                  </label>
                  <input
                    type="text"
                    value={fc}
                    onChange={(e) => setFc(e.target.value)}
                    placeholder={isEn ? "Company name (optional)" : "Nama perusahaan (opsional)"}
                    className="w-full rounded-md border-[1.5px] border-[#E2E8F0] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#0B2D6B] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#1A2235] uppercase">
                    {isEn ? "Service Needed" : "Layanan"}
                  </label>
                  <select
                    value={fsel}
                    onChange={(e) => setFsel(e.target.value)}
                    className="w-full rounded-md border-[1.5px] border-[#E2E8F0] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#0B2D6B] focus:bg-white"
                  >
                    <option value="">{isEn ? "-- Select Service --" : "-- Pilih Layanan --"}</option>
                    <option value="Instalasi Listrik">{isEn ? "Electrical Installation" : "Instalasi Listrik"}</option>
                    <option value="Testing & Commissioning">Testing &amp; Commissioning</option>
                    <option value="Solar Panel / PLTS">Solar Panel / PLTS</option>
                    <option value="Gardu Induk">{isEn ? "Substation (70–500 kV)" : "Gardu Induk (70–500 kV)"}</option>
                    <option value="Preventive Maintenance">Preventive Maintenance</option>
                    <option value="Konsultansi Teknis">{isEn ? "Technical Consulting" : "Konsultansi Teknis"}</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#1A2235] uppercase">
                    {isEn ? "Project Details" : "Detail Proyek"}
                  </label>
                  <textarea
                    rows={4}
                    value={fmsg}
                    onChange={(e) => setFmsg(e.target.value)}
                    placeholder={
                      isEn
                        ? "Tell us about your project location, voltage/capacity, and schedule..."
                        : "Ceritakan lokasi proyek, kapasitas/tegangan, dan jadwal yang direncanakan..."
                    }
                    className="w-full rounded-md border-[1.5px] border-[#E2E8F0] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#0B2D6B] focus:bg-white"
                  />
                </div>

                {formErr && (
                  <p className="rounded bg-red-50 px-3 py-2 text-xs font-semibold text-[#C0152A]">
                    {formErr}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full rounded-md bg-[#C0152A] py-3.5 text-sm font-bold text-white shadow transition hover:bg-[#8F0D1E]"
                >
                  {isEn ? "Send via WhatsApp →" : "Kirim via WhatsApp →"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#05101E] px-[5vw] pt-14 pb-8 text-white/60">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-10 border-b border-white/10 pb-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="flex items-center gap-2.5">
                <img src="/assets/logo.png" alt="Logo Magflow" className="h-8 w-auto" />
                <div>
                  <div className="font-display-mf text-sm font-black tracking-wider text-white">
                    PT. MAGFLOW ELEKTRINDO PERSADA
                  </div>
                  <div className="text-[10px] tracking-wider text-white/40 uppercase">
                    Electrical · Solar · Commissioning
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-white/45">
                {isEn
                  ? "Trusted engineering partner for high-voltage substations, T&C, telecommunications, and solar PV across Indonesia. Certified ISO 9001, 14001 & 45001."
                  : "Mitra terpercaya untuk solusi kelistrikan tegangan tinggi, T&C, telekomunikasi, dan energi surya. Tersertifikasi ISO 9001, 14001, dan 45001."}
              </p>
            </div>

            <div>
              <h4 className="mb-3 text-[11px] font-extrabold tracking-[2px] text-white/40 uppercase">
                {isEn ? "Services" : "Layanan"}
              </h4>
              <ul className="space-y-2 text-xs">
                <li><a href="#layanan" className="hover:text-white">Instalasi Listrik &amp; Mekanikal</a></li>
                <li><a href="#tc-section" className="hover:text-white">Testing &amp; Commissioning</a></li>
                <li><a href="#kalkulator-plts" className="hover:text-white">Solar Panel &amp; PLTS</a></li>
                <li><a href="#proyek" className="hover:text-white">Gardu Induk 70–500 kV</a></li>
                <li><a href="#peralatan" className="hover:text-white">Sewa &amp; Mobilisasi Alat Uji</a></li>
              </ul>
            </div>

            <div>
              <h4 className="mb-3 text-[11px] font-extrabold tracking-[2px] text-white/40 uppercase">
                Platform FieldOps
              </h4>
              <ul className="space-y-2 text-xs">
                <li><Link href="/portal-masuk?tab=klien" className="hover:text-white">Portal Klien</Link></li>
                <li><Link href="/portal-masuk?tab=karyawan" className="hover:text-white">Panel Kantor (ERP)</Link></li>
                <li><Link href="/masuk" className="hover:text-white">Aplikasi HP Teknisi</Link></li>
                <li><Link href="/karier" className="hover:text-white">Karier &amp; Tenaga Harian</Link></li>
                <li><a href={APK_DOWNLOAD_URL} className="font-semibold text-white/85 hover:text-white">Download Android APK v1.0</a></li>
              </ul>
            </div>

            <div>
              <h4 className="mb-3 text-[11px] font-extrabold tracking-[2px] text-white/40 uppercase">
                {isEn ? "Contact" : "Kontak"}
              </h4>
              <ul className="space-y-2 text-xs">
                <li><a href={`https://wa.me/${WA_NUMBER}`} className="hover:text-white">+62 812-1061-6143</a></li>
                <li><a href="mailto:magflow.e.persada@gmail.com" className="hover:text-white">magflow.e.persada@gmail.com</a></li>
                <li>Cangkuang, Kab. Bandung</li>
                <li>Jawa Barat, Indonesia 40375</li>
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-6 text-xs text-white/35">
            <span>© 2026 PT. Magflow Elektrindo Persada. All rights reserved.</span>
            <span>ISO 9001:2015 · ISO 14001 · ISO 45001 · SBU EL004</span>
          </div>
        </div>
      </footer>

      {/* PROJECT DETAIL LIGHTBOX MODAL */}
      {selectedProject && (
        <div
          onClick={() => setSelectedProject(null)}
          className="fixed inset-0 z-[700] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="relative h-64 bg-[#05101E] sm:h-80">
              <img
                src={selectedProject.img}
                alt={isEn ? selectedProject.enText.title : selectedProject.idText.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Tutup detail proyek"
                className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-lg font-bold text-white hover:bg-black"
              >
                ×
              </button>
              <span
                className={`absolute top-3 left-3 rounded px-3 py-1 text-xs font-extrabold text-white uppercase ${BADGE_CLASS[selectedProject.cat]}`}
              >
                {selectedProject.badge} · {selectedProject.year}
              </span>
            </div>
            <div className="p-6">
              <div className="text-xs font-extrabold tracking-widest text-[#0B2D6B] uppercase">
                {selectedProject.client}
              </div>
              <h3 className="font-display-mf mt-1 text-2xl font-black text-[#1A2235]">
                {isEn ? selectedProject.enText.title : selectedProject.idText.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                {isEn ? selectedProject.enText.desc : selectedProject.idText.desc}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {selectedProject.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded border border-[#E2E8F0] bg-[#EEF2F8] px-3 py-1 text-xs font-bold text-[#0B2D6B]"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3 border-t border-[#E2E8F0] pt-4">
                <a
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `Halo PT. Magflow Elektrindo Persada, saya tertarik mendiskusikan proyek serupa "${selectedProject.idText.title}".`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded bg-[#25D366] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1da851]"
                >
                  <WaIcon className="h-4 w-4" />
                  {isEn ? "Inquire Similar Project" : "Konsultasi Proyek Serupa"}
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="rounded border border-[#CBD5E1] px-4 py-2.5 text-xs font-bold text-[#475569] hover:bg-[#F5F7FA]"
                >
                  {isEn ? "Close" : "Tutup"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Back to top + Floating WhatsApp */}
      {scrolled && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label={isEn ? "Back to top" : "Kembali ke atas"}
          className="fixed right-5 bottom-22 z-[550] flex h-11 w-11 items-center justify-center rounded-full bg-[#0B2D6B] text-white shadow-lg transition hover:bg-[#C0152A]"
        >
          ↑
        </button>
      )}
      <a
        href={waDefaultUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat via WhatsApp"
        className="mf-wa-pulse fixed right-5 bottom-5 z-[550] flex h-13 w-13 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl transition hover:scale-110"
      >
        <WaIcon className="h-7 w-7" />
      </a>
    </div>
  );
}
