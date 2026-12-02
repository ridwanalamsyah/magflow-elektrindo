/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  APK_DOWNLOAD_URL,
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
import { OdometerAngka, PilSegmenSpring } from "@/components/ui-moments";

function WaIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export function BerandaUtama() {
  const [lang, setLang] = useState<Lang>("id");
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Interactive tabs (minimalist progressive disclosure)
  const [aboutTab, setAboutTab] = useState<"visi" | "sertifikasi" | "sektor">("visi");
  const [activeTcStep, setActiveTcStep] = useState(0);
  const [cirataMode, setCirataMode] = useState<"foto" | "simulasi">("foto");
  const [projFilter, setProjFilter] = useState<"all" | ProyekItem["cat"]>("all");
  const [showAllProjects, setShowAllProjects] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProyekItem | null>(null);

  // Contact form
  const [fn, setFn] = useState("");
  const [fw, setFw] = useState("");
  const [fc, setFc] = useState("");
  const [fsel, setFsel] = useState("");
  const [fmsg, setFmsg] = useState("");
  const [formErr, setFormErr] = useState<string | null>(null);
  const [formOk, setFormOk] = useState(false);

  const isEn = lang === "en";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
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
  const visibleProjects = showAllProjects ? filteredProjects : filteredProjects.slice(0, 6);

  const waDefaultUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    isEn
      ? "Hello, I would like to discuss an electrical engineering / T&C / solar PV project with PT. Magflow Elektrindo Persada."
      : "Halo, saya ingin berkonsultasi mengenai kebutuhan proyek kelistrikan, T&C, atau PLTS bersama PT. Magflow Elektrindo Persada.",
  )}`;

  async function handleSendWa(e: React.FormEvent) {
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

    // Catat juga ke pipeline prospek database Supabase
    void fetch("/api/publik/prospek", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        peluang: `${fsel || "Konsultasi Proyek"} — ${fc.trim() || nama}`,
        nilai: 0,
        nilaiTeks: "Estimasi menyusul",
        catatan: `Kontak Website: ${nama} (${wa}). ${fmsg.trim() || "Permintaan konsultasi proyek."}`,
      }),
    }).catch(() => {});

    const text = isEn
      ? `Hello PT. Magflow Elektrindo Persada,\n\n*Name:* ${nama}\n*WhatsApp:* ${wa}\n*Company:* ${fc.trim() || "-"}\n*Service:* ${fsel || "-"}\n*Details:*\n${fmsg.trim() || "-"}`
      : `Halo PT. Magflow Elektrindo Persada,\n\n*Nama:* ${nama}\n*WhatsApp:* ${wa}\n*Perusahaan:* ${fc.trim() || "-"}\n*Layanan:* ${fsel || "-"}\n*Detail Proyek:*\n${fmsg.trim() || "-"}`;

    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    setFormOk(true);
    setFn("");
    setFw("");
    setFc("");
    setFsel("");
    setFmsg("");
  }

  return (
    <div className="min-h-dvh bg-white text-zinc-900">
      {/* 1. SINGLE MINIMALIST STICKY NAVBAR */}
      <header
        className={`fixed top-0 right-0 left-0 z-50 transition-all duration-200 ${
          scrolled
            ? "border-b border-zinc-200/80 bg-white/90 backdrop-blur-xl"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6 lg:px-8">
          <a href="#hero" className="flex items-center gap-2.5">
            <img src="/assets/logo.png" alt="PT. Magflow Elektrindo Persada" className="h-8 w-auto" />
            <div className="leading-tight">
              <span
                className={`block text-sm font-semibold tracking-tight transition ${
                  scrolled ? "text-zinc-950" : "text-white"
                }`}
              >
                Magflow Elektrindo
              </span>
              <span
                className={`hidden text-[11px] sm:block ${
                  scrolled ? "text-zinc-500" : "text-white/60"
                }`}
              >
                PT. Magflow Elektrindo Persada
              </span>
            </div>
          </a>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Navigasi utama">
            {[
              { href: "#tentang", id: "Tentang", en: "About" },
              { href: "#layanan", id: "Layanan", en: "Services" },
              { href: "#kalkulator-plts", id: "Kalkulator PLTS", en: "PV Calculator" },
              { href: "#proyek", id: "Proyek", en: "Projects" },
              { href: "#kontak", id: "Kontak", en: "Contact" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition ${
                  scrolled
                    ? "text-zinc-600 hover:text-zinc-950"
                    : "text-white/80 hover:text-white"
                }`}
              >
                {isEn ? item.en : item.id}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {/* Compact ID / EN switch */}
            <button
              type="button"
              onClick={() => setLang((l) => (l === "id" ? "en" : "id"))}
              aria-label="Ganti bahasa"
              className={`hidden h-9 items-center rounded-lg border px-2.5 text-xs font-medium transition sm:inline-flex ${
                scrolled
                  ? "border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                  : "border-white/20 text-white/85 hover:bg-white/10"
              }`}
            >
              {lang === "id" ? "ID · EN" : "EN · ID"}
            </button>

            <Link
              href="/portal-masuk"
              className={`inline-flex h-9 items-center rounded-lg border px-3.5 text-xs font-medium transition ${
                scrolled
                  ? "border-zinc-200 text-zinc-900 hover:bg-zinc-50"
                  : "border-white/25 text-white hover:bg-white/10"
              }`}
            >
              {isEn ? "Sign In" : "Masuk"}
            </Link>

            <a
              href="#kontak"
              className="hidden h-9 items-center rounded-lg bg-[#0B2D6B] px-3.5 text-xs font-medium text-white transition hover:bg-[#15499A] sm:inline-flex"
            >
              {isEn ? "Consult" : "Konsultasi"}
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg lg:hidden ${
                scrolled ? "text-zinc-900" : "text-white"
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
            <div className="flex items-center gap-2.5">
              <img src="/assets/logo.png" alt="Magflow" className="h-8 w-auto" />
              <span className="text-sm font-semibold text-zinc-950">PT. Magflow Elektrindo Persada</span>
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Tutup menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 text-lg text-zinc-700"
            >
              ×
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {[
              { href: "#tentang", id: "Tentang Kami", en: "About Us" },
              { href: "#layanan", id: "Layanan", en: "Services" },
              { href: "#tc-section", id: "Testing & Commissioning", en: "Testing & Commissioning" },
              { href: "#kalkulator-plts", id: "Kalkulator PLTS", en: "Solar PV Calculator" },
              { href: "#proyek", id: "Rekam Jejak Proyek", en: "Projects" },
              { href: "#peralatan", id: "Alat Uji", en: "Equipment" },
              { href: "#kontak", id: "Kontak", en: "Contact" },
            ].map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="border-b border-zinc-100 py-2.5 text-lg font-medium text-zinc-900"
              >
                {isEn ? l.en : l.id}
              </a>
            ))}
          </div>

          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/portal-masuk?tab=karyawan"
                onClick={() => setMenuOpen(false)}
                className="flex h-11 items-center justify-center rounded-xl bg-[#0B2D6B] text-xs font-medium text-white"
              >
                Panel Kantor
              </Link>
              <Link
                href="/portal-masuk?tab=klien"
                onClick={() => setMenuOpen(false)}
                className="flex h-11 items-center justify-center rounded-xl border border-zinc-200 text-xs font-medium text-zinc-900"
              >
                Portal Klien
              </Link>
            </div>
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setLang((l) => (l === "id" ? "en" : "id"))}
                className="text-xs font-medium text-zinc-600"
              >
                Bahasa: {lang.toUpperCase()}
              </button>
              <a href={APK_DOWNLOAD_URL} className="text-xs font-medium text-[#0B2D6B]">
                Unduh Aplikasi Android (APK) →
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 2. HERO (ARCHITECTURAL DARK EDITORIAL + SINGLE METRIC STRIP) */}
      <section id="hero" className="relative flex min-h-[92svh] flex-col justify-between overflow-hidden bg-[#090F1E] pt-28 pb-12 text-white">
        <div className="absolute inset-0 z-0">
          <img
            src="/assets/generated/img-13f06096ee3641a2.jpg"
            alt="Gardu Induk Tegangan Tinggi PT. Magflow Elektrindo Persada"
            fetchPriority="high"
            className="h-full w-full object-cover object-center opacity-55"
          />
          <HeroArcCanvas />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(9,15,30,0.72) 0%, rgba(9,15,30,0.68) 55%, rgba(9,15,30,0.96) 100%)",
            }}
          />
        </div>

        <div className="relative z-10 mx-auto my-auto w-full max-w-6xl px-6 py-12 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-medium text-white/85 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C0152A]" />
              <span>ISO 9001 · ISO 14001 · ISO 45001 · SBU EL004</span>
            </div>

            <h1 className="mt-6 text-4xl leading-[1.08] font-semibold tracking-[-0.035em] text-white sm:text-6xl lg:text-[64px]">
              {isEn ? (
                <>High-voltage electrical engineering &amp; solar PV, built for grid reliability.</>
              ) : (
                <>Rekayasa kelistrikan tegangan tinggi &amp; PLTS yang presisi di lapangan.</>
              )}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              {isEn
                ? "From 500 kV extra-high-voltage substations to 145 MWac floating solar — executed on site by BNSP-certified engineers to IEC and IEEE standards."
                : "Dari gardu induk 500 kV hingga PLTS terapung 145 MWac — dikerjakan langsung oleh insinyur bersertifikat BNSP dengan standar internasional IEC & IEEE."}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={waDefaultUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-100"
              >
                <WaIcon className="h-4 w-4 text-[#0B2D6B]" />
                <span>{isEn ? "Schedule Consultation" : "Konsultasi Proyek"}</span>
              </a>
              <a
                href="#proyek"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 text-sm font-medium text-white backdrop-blur transition hover:bg-white/10"
              >
                <span>{isEn ? "View Track Record" : "Lihat Rekam Jejak"}</span>
                <span>→</span>
              </a>
              <a
                href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                className="inline-flex h-12 items-center gap-2 rounded-xl px-4 text-sm font-medium text-white/75 transition hover:text-white"
              >
                <span>↓ Company Profile 2026 (PDF)</span>
              </a>
            </div>
          </div>
        </div>

        {/* Single Clean Bottom KPI Strip */}
        <div className="relative z-10 mx-auto w-full max-w-6xl px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 border-t border-white/12 pt-7 sm:grid-cols-4">
            <div>
              <p className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                <OdometerAngka nilai={65} akhiran="+" />
              </p>
              <p className="mt-1 text-xs text-white/55">
                {isEn ? "Completed projects" : "Proyek selesai di Indonesia"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                <OdometerAngka nilai={500} akhiran=" kV" />
              </p>
              <p className="mt-1 text-xs text-white/55">
                {isEn ? "Max voltage handled" : "Tegangan maksimal ditangani"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                <OdometerAngka nilai={145} akhiran=" MWac" />
              </p>
              <p className="mt-1 text-xs text-white/55">
                {isEn ? "Cirata Floating Solar PdM" : "PdM PLTS Terapung Cirata"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Zero</p>
              <p className="mt-1 text-xs text-white/55">
                {isEn ? "K3 safety incident record" : "Rekor keselamatan kerja K3"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. PARTNER TRUST STRIP (MONOCHROME MINIMALIST) */}
      <section className="overflow-hidden border-b border-zinc-200 bg-white py-10">
        <div className="mx-auto max-w-6xl px-6 lg:px-8">
          <p className="mb-6 text-center text-xs font-medium text-zinc-500">
            {isEn
              ? "Trusted by national utilities, EPC leaders, and industrial operators"
              : "Dipercaya oleh utilitas nasional, kontraktor EPC global, dan operator industri"}
          </p>
        </div>
        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-white to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-white to-transparent" />
          <div className="mf-partner-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-12 px-6" aria-hidden={dup === 1}>
                {MITRA_LIST.map((m) => (
                  <img
                    key={`${dup}-${m.name}`}
                    src={m.img}
                    alt={m.name}
                    title={m.name}
                    loading="lazy"
                    className="h-9 max-w-[110px] shrink-0 object-contain opacity-55 grayscale mix-blend-multiply transition duration-300 hover:opacity-100 hover:grayscale-0"
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. TENTANG KAMI (EDITORIAL 2-COLUMN + INTERACTIVE TABS) */}
      <section id="tentang" className="bg-white px-6 py-24 lg:px-8 lg:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100">
              <img
                src="/assets/generated/img-234512407d2ac9d8.jpg"
                alt="Tim Engineering PT. Magflow Elektrindo Persada di lokasi gardu induk"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50/70 px-4 py-3 text-xs">
              <span className="font-medium text-zinc-900">PT. Magflow Elektrindo Persada</span>
              <span className="text-zinc-500">{isEn ? "Est. 2020 · Bandung" : "Berdiri 2020 · Bandung"}</span>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#0B2D6B]">
                {isEn ? "About Magflow" : "Tentang Kami"}
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
                {isEn
                  ? "Built on engineering discipline, verified on live grids."
                  : "Dibangun di atas disiplin teknik dan rekam jejak lapangan nyata."}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-zinc-600 sm:text-base">
                {isEn
                  ? "Headquartered in Bandung, West Java, PT. Magflow Elektrindo Persada specializes in high-voltage Testing & Commissioning (70–500 kV), substation erection, solar PV systems, and preventive maintenance across Java, Sumatra, Kalimantan, and Eastern Indonesia."
                  : "Berbasis di Bandung, Jawa Barat, PT. Magflow Elektrindo Persada fokus pada jasa Testing & Commissioning gardu induk 70–500 kV, instalasi kelistrikan industri, PLTS skala utilitas, serta pemeliharaan preventif di Jawa, Sumatera, Kalimantan, hingga Indonesia Timur."}
              </p>
            </div>

            <PilSegmenSpring<"visi" | "sertifikasi" | "sektor">
              nilai={aboutTab}
              onUbah={setAboutTab}
              opsi={[
                { id: "visi", label: isEn ? "Vision & Mission" : "Visi & Misi" },
                { id: "sertifikasi", label: isEn ? "Certifications" : "Sertifikasi" },
                { id: "sektor", label: isEn ? "Industries" : "Sektor Industri" },
              ]}
            />

            {aboutTab === "visi" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-zinc-200 p-5">
                  <h3 className="text-sm font-semibold text-zinc-950">{isEn ? "Vision" : "Visi"}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                    {isEn
                      ? "To be Indonesia's most reliable and innovative engineering partner in electrical power, commissioning, and renewable energy."
                      : "Menjadi mitra rekayasa kelistrikan, komisioning, dan energi terbarukan yang paling andal serta inovatif di Indonesia."}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 p-5">
                  <h3 className="text-sm font-semibold text-zinc-950">{isEn ? "Mission" : "Misi"}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                    {isEn
                      ? "Deliver zero-accident execution, calibrated diagnostics, transparent digital reporting, and timely handover on every project."
                      : "Menjalankan setiap proyek dengan standar K3 zero-accident, alat uji terkalibrasi, pelaporan digital transparan, dan serah terima tepat waktu."}
                  </p>
                </div>
              </div>
            )}

            {aboutTab === "sertifikasi" && (
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { kode: "ISO 9001:2015", ket: isEn ? "Quality Management System" : "Sistem Manajemen Mutu" },
                  { kode: "ISO 14001:2015", ket: isEn ? "Environmental Management" : "Sistem Manajemen Lingkungan" },
                  { kode: "ISO 45001:2018", ket: isEn ? "Occupational Health & Safety" : "Keselamatan & Kesehatan Kerja" },
                  { kode: "SBU EL004 & IUJK", ket: isEn ? "High-Voltage Transmission & Electrical" : "Transmisi Tenaga Listrik & Konstruksi" },
                ].map((c) => (
                  <div key={c.kode} className="rounded-xl border border-zinc-200 px-4 py-3.5">
                    <p className="text-sm font-semibold text-[#0B2D6B]">{c.kode}</p>
                    <p className="mt-0.5 text-xs text-zinc-600">{c.ket}</p>
                  </div>
                ))}
              </div>
            )}

            {aboutTab === "sektor" && (
              <div className="grid gap-3 sm:grid-cols-2">
                {SEKTOR_LIST.map((s) => {
                  const txt = isEn ? s.en : s.id;
                  return (
                    <div key={txt.title} className="rounded-xl border border-zinc-200 px-4 py-3">
                      <p className="text-sm font-semibold text-zinc-950">{txt.title}</p>
                      <p className="mt-0.5 text-xs text-zinc-600">{txt.desc}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. LAYANAN UTAMA (CLEAN 3x2 ARCHITECTURAL GRID) */}
      <section id="layanan" className="border-t border-zinc-200 bg-zinc-50/70 px-6 py-24 lg:px-8 lg:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#0B2D6B]">
              {isEn ? "Core Capabilities" : "Layanan Utama"}
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
              {isEn ? "End-to-end electrical & solar execution" : "Solusi lengkap dari instalasi hingga komisioning"}
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {LAYANAN_LIST.map((item) => {
              const txt = isEn ? item.en : item.id;
              return (
                <article
                  key={item.no}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition duration-200 hover:border-zinc-300 hover:shadow-md"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-zinc-100">
                    <img
                      src={item.img}
                      alt={txt.judul}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="absolute top-3 left-3 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-zinc-900 backdrop-blur">
                      {item.no}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-base font-semibold text-zinc-950">{txt.judul}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-600">{txt.deskripsi}</p>
                    <a
                      href={item.href === "#contact-sec" ? "#kontak" : item.href}
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2D6B] transition group-hover:gap-2"
                    >
                      <span>{txt.cta}</span>
                      <span>→</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. TESTING & COMMISSIONING (EDITORIAL DARK ANCHOR + LIVE RELAY CANVAS) */}
      <section id="tc-section" className="bg-[#090F1E] px-6 py-24 text-white lg:px-8 lg:py-28">
        <div className="mx-auto grid max-w-6xl items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-wider text-sky-400">
              Testing &amp; Commissioning · LV – EHV 500 kV
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">
              {isEn ? "Rigorous 4-stage commissioning workflow" : "Alur pengujian 4 tahap berstandar IEC & IEEE"}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/65">
              {isEn
                ? "Every test record is calibrated, witnessed with PLN/client engineers, and verifiable via digital QR authentication."
                : "Setiap parameter uji tercatat dengan alat terkalibrasi, disaksikan langsung pengawas PLN/klien, dan dilengkapi kode verifikasi QR."}
            </p>

            <div className="mt-8 divide-y divide-white/10 border-t border-white/10">
              {TC_STEPS.map((st, idx) => {
                const txt = isEn ? st.en : st.id;
                const aktif = activeTcStep === idx;
                return (
                  <button
                    key={st.no}
                    type="button"
                    onClick={() => setActiveTcStep(idx)}
                    className="flex w-full items-start gap-4 py-4 text-left transition"
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition ${
                        aktif ? "bg-white text-zinc-950" : "border border-white/20 text-white/70"
                      }`}
                    >
                      {st.no}
                    </span>
                    <div>
                      <h3 className={`text-sm font-semibold ${aktif ? "text-white" : "text-white/75"}`}>
                        {txt.title}
                      </h3>
                      {aktif && <p className="mt-1.5 text-xs leading-relaxed text-white/65">{txt.desc}</p>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-white/12 bg-white/5 p-2">
              <RelayTestingCanvas />
            </div>

            <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-6">
              <h3 className="text-sm font-semibold text-white">
                {isEn ? "Standard T&C test scope" : "Lingkup pengujian standar"}
              </h3>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {TC_SCOPE.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs text-white/75">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FLAGSHIP SHOWCASE: CIRATA 145 MWac FLOATING SOLAR */}
      <section id="solar-sec" className="bg-zinc-50/70 px-6 py-24 lg:px-8 lg:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#0B2D6B]">
                {isEn ? "Flagship Renewable Project" : "Proyek Unggulan Energi Surya"}
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
                Cirata 145 MWac Floating Solar
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                {isEn
                  ? "Entrusted by PT. PowerChina International Indonesia for Onshore & Offshore Predictive Maintenance at Southeast Asia's largest floating solar power plant."
                  : "Dipercaya PT. PowerChina International Indonesia untuk Predictive Maintenance Onshore & Offshore pada pembangkit listrik tenaga surya terapung terbesar di Asia Tenggara."}
              </p>
            </div>

            <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white">
              {[
                {
                  k: isEn ? "Capacity" : "Kapasitas",
                  v: "145 MWac (Terbesar di Asia Tenggara)",
                },
                {
                  k: isEn ? "Partner" : "Mitra Utama",
                  v: "PT. PowerChina International Indonesia",
                },
                {
                  k: isEn ? "Scope & Year" : "Lingkup & Tahun",
                  v: "PdM Onshore & Offshore · Waduk Cirata (2025)",
                },
              ].map((row) => (
                <div key={row.k} className="px-4 py-3.5">
                  <p className="text-[11px] font-medium text-zinc-500">{row.k}</p>
                  <p className="mt-0.5 text-sm font-medium text-zinc-950">{row.v}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div className="flex justify-end">
              <div className="w-full max-w-xs">
                <PilSegmenSpring<"foto" | "simulasi">
                  nilai={cirataMode}
                  onUbah={setCirataMode}
                  opsi={[
                    { id: "foto", label: isEn ? "Site Photo" : "Foto Lapangan" },
                    { id: "simulasi", label: isEn ? "Live Simulation" : "Simulasi Live" },
                  ]}
                />
              </div>
            </div>

            {cirataMode === "foto" ? (
              <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
                <img
                  src="/assets/generated/img-69238ca7f2343e93.jpg"
                  alt="PLTS Terapung Cirata 145 MWac"
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-[#090F1E] p-2">
                <FloatingSolarCanvas />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 8. KALKULATOR PLTS ENTERPRISE */}
      <KalkulatorPltsEnterprise lang={lang} />

      {/* 9. REKAM JEJAK PROYEK (CURATED 6 + EXPAND ALL 17 + LIGHTBOX) */}
      <section id="proyek" className="bg-zinc-50/70 px-6 py-24 lg:px-8 lg:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#0B2D6B]">
                {isEn ? "Selected Portfolio" : "Rekam Jejak Proyek"}
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
                {isEn ? "65+ completed projects nationwide" : "65+ proyek terselesaikan di seluruh Indonesia"}
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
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
                  onClick={() => {
                    setProjFilter(f.k);
                    setShowAllProjects(false);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    projFilter === f.k
                      ? "bg-zinc-950 text-white"
                      : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950"
                  }`}
                >
                  {isEn ? f.en : f.id}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProjects.map((p) => {
              const txt = isEn ? p.enText : p.idText;
              return (
                <article
                  key={p.id}
                  onClick={() => setSelectedProject(p)}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition duration-200 hover:border-zinc-300 hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100">
                    <img
                      src={p.img}
                      alt={txt.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="absolute top-3 left-3 rounded-md bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-zinc-900 backdrop-blur">
                      {p.badge}
                    </span>
                    <span className="absolute top-3 right-3 rounded-md bg-zinc-950/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
                      {p.year}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs font-medium text-[#0B2D6B]">{p.client}</p>
                    <h3 className="mt-1 text-base font-semibold leading-snug text-zinc-950">{txt.title}</h3>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-zinc-600">{txt.desc}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5 border-t border-zinc-100 pt-3">
                      {p.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600"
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

          {filteredProjects.length > 6 && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => setShowAllProjects((v) => !v)}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-zinc-300 bg-white px-6 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50"
              >
                {showAllProjects
                  ? isEn
                    ? "Show fewer projects"
                    : "Tampilkan lebih ringkas"
                  : isEn
                    ? `View all ${filteredProjects.length} documented projects`
                    : `Tampilkan semua ${filteredProjects.length} dokumentasi proyek`}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 10. APRESIASI MITRA (OFFICIAL SIGNED LETTERS) */}
      <section id="testimoni" className="border-t border-zinc-200 bg-white px-6 py-24 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#0B2D6B]">
              {isEn ? "Partner Recognition" : "Apresiasi Mitra"}
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
              {isEn ? "Official signed letters of appreciation" : "Surat penghargaan resmi dari mitra strategis"}
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <article className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50/50 p-7">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold tracking-widest text-zinc-950">SIEMENS</span>
                  <span className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-medium text-zinc-600">
                    20 Sep 2018 · Proyek KDL HSM#2
                  </span>
                </div>
                <blockquote className="mt-5 text-sm leading-relaxed text-zinc-700">
                  &ldquo;Through this letter, we express our appreciation for the success in completing the KDL
                  HSM#2 project. We hereby give appreciation to PT. Magflow Elektrindo Persada, for achieving
                  the project on time and well received.&rdquo;
                </blockquote>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-zinc-200 pt-4">
                <div>
                  <p className="text-sm font-semibold text-zinc-950">Gelar Caesar</p>
                  <p className="text-xs text-zinc-500">Project Manager — PT. Siemens Indonesia</p>
                </div>
                <span className="text-xs font-medium text-emerald-700">On-Time Delivery</span>
              </div>
            </article>

            <article className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50/50 p-7">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold tracking-tight text-zinc-950">MULTIFAB</span>
                  <span className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-medium text-zinc-600">
                    22 Jan 2024 · GI 150 kV Kentungan II
                  </span>
                </div>
                <blockquote className="mt-5 text-sm leading-relaxed text-zinc-700">
                  &ldquo;Through this letter we express our appreciation for the successful completion of the
                  GI 150 kV Kentungan II (Kalasan) project. We hereby give our appreciation to PT. Magflow
                  Elektrindo Persada, for achieving the project on time and being well received.&rdquo;
                </blockquote>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-zinc-200 pt-4">
                <div>
                  <p className="text-sm font-semibold text-zinc-950">Widyanto Puji Raharjo</p>
                  <p className="text-xs text-zinc-500">Project Manager — PT. Multi Fabrindo Gemilang</p>
                </div>
                <span className="text-xs font-medium text-emerald-700">GI 150 kV Verified</span>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 11. PERALATAN UJI TERKALIBRASI */}
      <section id="peralatan" className="border-t border-zinc-200 bg-zinc-50/70 px-6 py-24 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs font-semibold tracking-wider text-[#0B2D6B]">
                {isEn ? "Calibrated Fleet" : "Peralatan Uji Terkalibrasi"}
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
                {isEn ? "World-class diagnostic instrumentation" : "Alat uji Omicron, Kocos, & Megger siap mobilisasi"}
              </h2>
            </div>
            <p className="max-w-sm text-sm text-zinc-600">
              {isEn
                ? "Every instrument is tracked with active calibration certificates before field dispatch."
                : "Setiap unit dipantau masa berlaku sertifikat kalibrasinya sebelum dimobilisasi ke proyek atau disewakan."}
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {PERALATAN_LIST.map((eq) => {
              const txt = isEn ? eq.en : eq.id;
              return (
                <article
                  key={txt.title}
                  className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-zinc-100">
                    <img
                      src={eq.img}
                      alt={txt.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-[11px] font-semibold tracking-wider text-[#0B2D6B]">{eq.brand}</p>
                    <h3 className="mt-1 text-base font-semibold text-zinc-950">{txt.title}</h3>
                    <ul className="mt-3 flex-1 space-y-1.5 text-xs text-zinc-600">
                      {txt.specs.slice(0, 3).map((sp) => (
                        <li key={sp} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-zinc-400" />
                          <span>{sp}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex items-center gap-2 border-t border-zinc-100 pt-3 text-xs font-medium text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      <span>{txt.avail}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 12. PLATFORM DIGITAL MAGFLOW FIELDOPS (3-CARD BENTO, ZERO PWA) */}
      <section className="border-t border-zinc-200 bg-white px-6 py-24 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#0B2D6B]">Magflow FieldOps</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
                {isEn ? "One platform connecting site, office, and client" : "Satu ekosistem dari lapangan, kantor, hingga klien"}
              </h2>
            </div>
            <Link
              href="/karier"
              className="text-sm font-medium text-[#0B2D6B] hover:underline"
            >
              {isEn ? "Open field careers →" : "Lowongan & tenaga harian →"}
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6">
              <div>
                <span className="inline-flex rounded-md bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 ring-1 ring-zinc-200">
                  ERP Internal
                </span>
                <h3 className="mt-4 text-lg font-semibold text-zinc-950">Panel Kantor</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  {isEn
                    ? "Manage projects, Kurva S, T&C ITP checklists, payroll, invoicing, and calibrated tool inventory in real time."
                    : "Kelola proyek, Kurva S, ITP uji, payroll, tagihan termin, dan inventaris alat uji terkalibrasi secara terpusat."}
                </p>
              </div>
              <Link
                href="/portal-masuk?tab=karyawan"
                className="mt-6 inline-flex h-10 w-fit items-center rounded-xl bg-zinc-950 px-4 text-xs font-medium text-white transition hover:bg-zinc-800"
              >
                Masuk Panel Kantor →
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6">
              <div>
                <span className="inline-flex rounded-md bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 ring-1 ring-zinc-200">
                  Client Access
                </span>
                <h3 className="mt-4 text-lg font-semibold text-zinc-950">Portal Klien</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  {isEn
                    ? "Track live progress photos, verify T&C test QR reports, sign BAST handovers digitally, and monitor PLTS yield."
                    : "Pantau progres foto lapangan, verifikasi QR hasil uji T&C, tanda tangan BAST digital, dan unduh laporan bulanan."}
                </p>
              </div>
              <Link
                href="/portal-masuk?tab=klien"
                className="mt-6 inline-flex h-10 w-fit items-center rounded-xl border border-zinc-300 bg-white px-4 text-xs font-medium text-zinc-900 transition hover:bg-zinc-100"
              >
                Masuk Portal Klien →
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-2xl bg-[#090F1E] p-6 text-white">
              <div>
                <span className="inline-flex rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-white/85">
                  Android Native · v1.0.0
                </span>
                <h3 className="mt-4 text-lg font-semibold text-white">Aplikasi Android Teknisi</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">
                  {isEn
                    ? "Dedicated offline-ready Android APK for GPS attendance, watermarked field photos, LOTO safety, and digital T&C forms."
                    : "Aplikasi Android khusus tim lapangan untuk absen GPS, laporan harian berfoto, keselamatan LOTO/TBM, dan form uji digital tanpa sinyal."}
                </p>
              </div>
              <a
                href={APK_DOWNLOAD_URL}
                className="mt-6 inline-flex h-10 w-fit items-center rounded-xl bg-white px-4 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-100"
              >
                ↓ Unduh APK Android (3 MB)
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 13. KONTAK & LOKASI (CLEAN LIGHT 2-COLUMN) */}
      <section id="kontak" className="border-t border-zinc-200 bg-zinc-50/70 px-6 py-24 lg:px-8">
        <div className="mx-auto grid max-w-6xl items-start gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#0B2D6B]">
                {isEn ? "Contact & Office" : "Hubungi Kami"}
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
                {isEn ? "Let’s discuss your next project" : "Diskusikan kebutuhan proyek Anda"}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                {isEn
                  ? "Our engineering team responds within 1×24 hours for technical inquiries, tenders, and site surveys."
                  : "Tim engineering kami siap merespons dalam 1×24 jam untuk kebutuhan tender, survei lokasi, maupun mobilisasi alat uji."}
              </p>
            </div>

            <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white text-sm">
              <a
                href={`https://wa.me/${WA_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-4 py-3.5 transition hover:bg-zinc-50"
              >
                <div>
                  <p className="text-xs text-zinc-500">WhatsApp / Telepon</p>
                  <p className="font-medium text-zinc-950">+62 812-1061-6143 (Imadudin, S.T.)</p>
                </div>
                <span className="text-xs font-medium text-[#0B2D6B]">Chat →</span>
              </a>
              <a
                href="mailto:magflow.e.persada@gmail.com"
                className="flex items-center justify-between px-4 py-3.5 transition hover:bg-zinc-50"
              >
                <div>
                  <p className="text-xs text-zinc-500">Email Resmi</p>
                  <p className="font-medium text-zinc-950">magflow.e.persada@gmail.com</p>
                </div>
                <span className="text-xs font-medium text-[#0B2D6B]">Email →</span>
              </a>
              <div className="px-4 py-3.5">
                <p className="text-xs text-zinc-500">{isEn ? "Head Office" : "Kantor Pusat"}</p>
                <p className="font-medium text-zinc-950">
                  Jl. Cangkuang Cikalong, Kec. Cangkuang, Kab. Bandung, Jawa Barat 40375
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d992.0!2d107.5578492!3d-7.0476329!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e68ed2747ebb4b5%3A0x2e03f87bbc31e8b3!2sMagflow!5e0!3m2!1sid!2sid!4v1744200000000!5m2!1sid!2sid"
                width="100%"
                height="210"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Lokasi PT. Magflow Elektrindo Persada"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={(e) => void handleSendWa(e)}
              className="rounded-2xl border border-zinc-200 bg-white p-7 sm:p-8"
            >
              <h3 className="text-lg font-semibold text-zinc-950">
                {isEn ? "Send a project inquiry" : "Kirim rincian proyek"}
              </h3>
              <p className="mt-1 text-xs text-zinc-500">
                {isEn
                  ? "Recorded to our engineering pipeline and routed directly to WhatsApp."
                  : "Tercatat otomatis di sistem proyek kami dan langsung terhubung ke WhatsApp tim teknik."}
              </p>

              <div className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                      {isEn ? "Full name *" : "Nama lengkap *"}
                    </label>
                    <input
                      type="text"
                      value={fn}
                      onChange={(e) => setFn(e.target.value)}
                      placeholder={isEn ? "Your name" : "Nama lengkap Anda"}
                      className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 text-sm outline-none transition focus:border-[#0B2D6B] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-700">WhatsApp *</label>
                    <input
                      type="tel"
                      value={fw}
                      onChange={(e) => setFw(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 text-sm outline-none transition focus:border-[#0B2D6B] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                      {isEn ? "Company" : "Perusahaan"}
                    </label>
                    <input
                      type="text"
                      value={fc}
                      onChange={(e) => setFc(e.target.value)}
                      placeholder={isEn ? "Optional" : "Nama perusahaan (opsional)"}
                      className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 text-sm outline-none transition focus:border-[#0B2D6B] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                      {isEn ? "Service needed" : "Layanan dibutuhkan"}
                    </label>
                    <select
                      value={fsel}
                      onChange={(e) => setFsel(e.target.value)}
                      className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-sm outline-none transition focus:border-[#0B2D6B] focus:bg-white"
                    >
                      <option value="">{isEn ? "Select service" : "Pilih layanan"}</option>
                      <option value="Testing & Commissioning">Testing &amp; Commissioning</option>
                      <option value="Gardu Induk 70-500 kV">Gardu Induk 70–500 kV</option>
                      <option value="Solar Panel / PLTS">Solar Panel / PLTS</option>
                      <option value="Instalasi Listrik Industri">Instalasi Listrik Industri</option>
                      <option value="Preventive Maintenance">Preventive Maintenance</option>
                      <option value="Sewa Alat Uji">Sewa &amp; Mobilisasi Alat Uji</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                    {isEn ? "Project summary" : "Ringkasan proyek"}
                  </label>
                  <textarea
                    rows={4}
                    value={fmsg}
                    onChange={(e) => setFmsg(e.target.value)}
                    placeholder={
                      isEn
                        ? "Site location, voltage/kWp capacity, and target timeline..."
                        : "Lokasi proyek, kapasitas tegangan/kWp, dan perkiraan jadwal..."
                    }
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 p-3.5 text-sm outline-none transition focus:border-[#0B2D6B] focus:bg-white"
                  />
                </div>

                {formErr && (
                  <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {formErr}
                  </p>
                )}
                {formOk && (
                  <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
                    {isEn
                      ? "Inquiry logged and WhatsApp opened."
                      : "Permintaan tercatat di pipeline proyek kami dan WhatsApp dibuka."}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <a
                    href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                    download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                    className="text-xs font-medium text-zinc-600 underline underline-offset-4 hover:text-zinc-950"
                  >
                    ↓ Company Profile 2026 (PDF)
                  </a>
                  <button
                    type="submit"
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0B2D6B] px-6 text-sm font-medium text-white transition hover:bg-[#15499A]"
                  >
                    <WaIcon className="h-4 w-4" />
                    <span>{isEn ? "Send via WhatsApp" : "Kirim via WhatsApp"}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* 14. RESTRAINED DARK FOOTER */}
      <footer className="bg-[#090F1E] px-6 pt-16 pb-10 text-white/60 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-10 border-b border-white/10 pb-12 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <img src="/assets/logo.png" alt="Logo Magflow" className="h-7 w-auto" />
                <span className="text-sm font-semibold text-white">PT. Magflow Elektrindo Persada</span>
              </div>
              <p className="text-xs leading-relaxed text-white/50">
                {isEn
                  ? "High-voltage substations, T&C, solar PV, and preventive maintenance across Indonesia."
                  : "Rekayasa gardu induk tegangan tinggi, Testing & Commissioning, PLTS, dan pemeliharaan kelistrikan."}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-white">{isEn ? "Services" : "Layanan"}</h4>
              <ul className="mt-3 space-y-2 text-xs">
                <li><a href="#layanan" className="hover:text-white">Instalasi Listrik &amp; Mekanikal</a></li>
                <li><a href="#tc-section" className="hover:text-white">Testing &amp; Commissioning</a></li>
                <li><a href="#kalkulator-plts" className="hover:text-white">Solar Panel &amp; PLTS</a></li>
                <li><a href="#peralatan" className="hover:text-white">Alat Uji Terkalibrasi</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-white">Magflow FieldOps</h4>
              <ul className="mt-3 space-y-2 text-xs">
                <li><Link href="/portal-masuk?tab=karyawan" className="hover:text-white">Panel Kantor (ERP)</Link></li>
                <li><Link href="/portal-masuk?tab=klien" className="hover:text-white">Portal Klien</Link></li>
                <li><Link href="/karier" className="hover:text-white">Karier &amp; Tenaga Harian</Link></li>
                <li><a href={APK_DOWNLOAD_URL} className="text-white/85 hover:text-white">Aplikasi Android (APK v1.0)</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-white">{isEn ? "Contact" : "Kontak"}</h4>
              <ul className="mt-3 space-y-2 text-xs">
                <li><a href={`https://wa.me/${WA_NUMBER}`} className="hover:text-white">+62 812-1061-6143</a></li>
                <li><a href="mailto:magflow.e.persada@gmail.com" className="hover:text-white">magflow.e.persada@gmail.com</a></li>
                <li>Cangkuang, Kab. Bandung 40375</li>
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-6 text-xs text-white/40">
            <span>© 2026 PT. Magflow Elektrindo Persada</span>
            <span>ISO 9001:2015 · ISO 14001 · ISO 45001 · SBU EL004</span>
          </div>
        </div>
      </footer>

      {/* PROJECT LIGHTBOX MODAL */}
      {selectedProject && (
        <div
          onClick={() => setSelectedProject(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="relative aspect-[16/10] bg-zinc-900">
              <img
                src={selectedProject.img}
                alt={isEn ? selectedProject.enText.title : selectedProject.idText.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Tutup modal"
                className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-base font-semibold text-zinc-900 shadow"
              >
                ×
              </button>
            </div>
            <div className="p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                <span className="font-semibold text-[#0B2D6B]">{selectedProject.client}</span>
                <span>·</span>
                <span>{selectedProject.year}</span>
                <span>·</span>
                <span>{selectedProject.badge}</span>
              </div>
              <h3 className="mt-2 text-xl font-semibold text-zinc-950">
                {isEn ? selectedProject.enText.title : selectedProject.idText.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                {isEn ? selectedProject.enText.desc : selectedProject.idText.desc}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {selectedProject.tags.map((tag) => (
                  <span key={tag} className="rounded-md bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700">
                    {tag}
                  </span>
                ))}
              </div>
              <div className="mt-6 flex justify-end gap-2.5 border-t border-zinc-100 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="h-10 rounded-xl border border-zinc-200 px-4 text-xs font-medium text-zinc-700"
                >
                  {isEn ? "Close" : "Tutup"}
                </button>
                <a
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `Halo PT. Magflow, saya tertarik dengan proyek serupa "${selectedProject.idText.title}".`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center rounded-xl bg-[#0B2D6B] px-4 text-xs font-medium text-white"
                >
                  {isEn ? "Consult similar scope →" : "Konsultasi proyek serupa →"}
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
