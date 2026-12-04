/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShellSitus } from "./ShellSitus";
import { useBahasa } from "./BahasaContext";
import { Gardu3DInteraktif, Kartu3D } from "./Panggung3D";
import { FloatingSolarCanvas, HeroArcCanvas, RelayTestingCanvas } from "./CanvasSimulasi";
import { VerifikasiLaporanPublik } from "./FiturTc";
import {
  APK_DOWNLOAD_URL,
  LAYANAN_LIST,
  MITRA_LIST,
  PERALATAN_LIST,
  PROYEK_LIST,
  WA_NUMBER,
  type ProyekItem,
} from "./data";
import { OdometerAngka, PilSegmenSpring } from "@/components/ui-moments";

export function BerandaUtama() {
  const { isEn } = useBahasa();
  const [cirataMode, setCirataMode] = useState<"foto" | "simulasi">("foto");
  const [selectedProject, setSelectedProject] = useState<ProyekItem | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedProject(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const proyekUnggulan = PROYEK_LIST.slice(0, 6);
  const alatUnggulan = PERALATAN_LIST.slice(0, 3);
  const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    isEn
      ? "Hello PT. Magflow Elektrindo Persada, I would like to discuss a Testing & Commissioning / Substation / Solar PV project."
      : "Halo PT. Magflow Elektrindo Persada, saya ingin berkonsultasi mengenai kebutuhan proyek Testing & Commissioning, gardu induk, atau PLTS.",
  )}`;

  return (
    <ShellSitus heroGelap>
      {/* 1. FULL-BLEED DRAMATIC SUBSTATION HERO + LIVE ARC CANVAS + 3D INTERACTIVE STAGE */}
      <section className="relative flex min-h-[92svh] flex-col justify-between overflow-hidden bg-[#050C20] pt-24 pb-10 text-white lg:pt-28 lg:pb-12">
        <div className="pointer-events-none absolute inset-0 z-0">
          <img
            src="/assets/generated/img-13f06096ee3641a2.jpg"
            alt="Gardu Induk Tegangan Tinggi PT. Magflow Elektrindo Persada"
            fetchPriority="high"
            className="h-full w-full object-cover object-center opacity-75"
          />
          <HeroArcCanvas />
          <div
            className="absolute inset-0 z-[2]"
            style={{
              background:
                "linear-gradient(108deg, rgba(5,12,32,0.92) 0%, rgba(11,45,107,0.68) 48%, rgba(5,12,32,0.42) 100%)",
            }}
          />
        </div>

        <div className="relative z-10 mx-auto my-auto w-full max-w-6xl px-6 py-8 lg:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-white backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-[#E8192F]" />
                <span>ISO 9001 · ISO 14001 · ISO 45001 · SBU EL004</span>
              </div>

              <h1 className="mt-5 text-4xl leading-[1.06] font-semibold tracking-[-0.03em] text-white sm:text-5xl lg:text-[56px]">
                {isEn ? (
                  <>
                    High-Voltage <span className="text-[#FF4D63]">Testing &amp; Commissioning</span> &amp; Solar PV.
                  </>
                ) : (
                  <>
                    Spesialis <span className="text-[#FF4D63]">Testing &amp; Commissioning</span> &amp; Kelistrikan 500 kV.
                  </>
                )}
              </h1>

              <p className="mt-4 max-w-xl text-[15px] leading-[1.52] text-white/80">
                {isEn
                  ? "From 70–500 kV extra-high-voltage substations to 145 MWac floating solar — executed directly on site by BNSP-certified engineers with calibrated Omicron, Kocos, and Megger instruments."
                  : "Dari gardu induk 70–500 kV hingga PLTS terapung 145 MWac — dikerjakan langsung di lapangan oleh insinyur bersertifikat BNSP dengan alat uji Omicron, Kocos, & Megger terkalibrasi."}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/tc"
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#C0152A] px-6 text-sm font-semibold text-white shadow-lg shadow-[#C0152A]/25 transition hover:bg-[#9E1022]"
                >
                  <span>{isEn ? "T&C Estimator & Hub" : "Estimator & Hub T&C"}</span>
                  <span>→</span>
                </Link>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center rounded-xl border border-white/30 bg-white/10 px-5 text-sm font-medium text-white backdrop-blur transition hover:bg-white/20"
                >
                  {isEn ? "Free Consultation" : "Konsultasi Proyek"}
                </a>
                <a
                  href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                  download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                  className="inline-flex h-12 items-center px-2 text-xs font-medium text-white/80 transition hover:text-white"
                >
                  ↓ Company Profile 2026 (PDF)
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <Gardu3DInteraktif isEn={isEn} />
            </div>
          </div>
        </div>

        {/* Hero Integrated KPI Dock */}
        <div className="relative z-10 mx-auto w-full max-w-6xl px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-5 rounded-2xl border border-white/15 bg-[#050C20]/70 px-6 py-5 backdrop-blur-md sm:grid-cols-4">
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">
                <OdometerAngka nilai={65} akhiran="+" />
              </p>
              <p className="mt-0.5 text-xs text-white/65">
                {isEn ? "Completed projects" : "Proyek terselesaikan"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">
                <OdometerAngka nilai={500} akhiran=" kV" />
              </p>
              <p className="mt-0.5 text-xs text-white/65">
                {isEn ? "Max EHV voltage" : "Tegangan tertinggi"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">
                <OdometerAngka nilai={145} akhiran=" MWac" />
              </p>
              <p className="mt-0.5 text-xs text-white/65">
                {isEn ? "Cirata Floating Solar" : "PdM PLTS Cirata"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-emerald-400 sm:text-3xl">Zero</p>
              <p className="mt-0.5 text-xs text-white/65">
                {isEn ? "K3 safety incident record" : "Rekor kecelakaan K3"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PARTNER TRUST MARQUEE (11 MITRA STRATEGIS) */}
      <section className="overflow-hidden border-b border-zinc-200 bg-white py-8">
        <div className="mx-auto max-w-6xl px-6 lg:px-8">
          <p className="mb-5 text-center text-xs font-medium text-zinc-500">
            {isEn
              ? "Trusted by national utilities, global EPC leaders, and industrial operators"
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
                    className="h-9 max-w-[110px] shrink-0 object-contain opacity-65 grayscale mix-blend-multiply transition duration-300 hover:opacity-100 hover:grayscale-0"
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. PUSAT FITUR TESTING & COMMISSIONING (CEK QR LANGSUNG + OSILOSKOP RELAY + LINK /TC) */}
      <section className="bg-zinc-50/70 px-6 py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#C0152A]">
                {isEn ? "Core Specialty · 20 kV – 500 kV" : "Spesialisasi Utama · 20 kV – 500 kV"}
              </p>
              <h2 className="mt-1 text-2xl leading-[1.15] font-semibold tracking-[-0.025em] text-zinc-950 sm:text-3xl">
                {isEn
                  ? "Testing & Commissioning tools for EPC & PLN engineers"
                  : "Perangkat interaktif Testing & Commissioning untuk EPC & PLN"}
              </h2>
            </div>
            <Link
              href="/tc"
              className="inline-flex h-10 items-center rounded-xl bg-[#0B2D6B] px-4 text-xs font-semibold text-white transition hover:bg-[#15499A]"
            >
              {isEn ? "Open Full T&C Hub →" : "Buka T&C Hub Lengkap →"}
            </Link>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-6">
              <VerifikasiLaporanPublik isEn={isEn} />

              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  {
                    href: "/tc",
                    judul: isEn ? "T&C Estimator" : "Estimator T&C",
                    ket: isEn ? "Duration, crew & tools for 20–500 kV" : "Durasi, tim & alat uji 20–500 kV",
                  },
                  {
                    href: "/tc",
                    judul: isEn ? "IEC/SPLN Matrix" : "Matriks ITP",
                    ket: isEn ? "Trafo, PMT, CT/VT, Relay & GIS" : "Trafo, PMT, CT/VT, Relay & GIS",
                  },
                  {
                    href: "/tc",
                    judul: isEn ? "Tool Dispatch" : "Sewa Alat Uji",
                    ket: isEn ? "Omicron, Kocos & Megger + operator" : "Omicron, Kocos & Megger + operator",
                  },
                ].map((c) => (
                  <Kartu3D
                    key={c.judul}
                    className="rounded-xl border border-zinc-200 bg-white transition hover:border-[#0B2D6B]/40"
                  >
                    <Link href={c.href} className="block p-4">
                      <p className="text-sm font-semibold text-[#0B2D6B]">{c.judul}</p>
                      <p className="mt-1 text-xs leading-[1.4] text-zinc-600">{c.ket}</p>
                    </Link>
                  </Kartu3D>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl bg-[#090F1E] p-3 text-white shadow-lg lg:col-span-6">
              <RelayTestingCanvas />
            </div>
          </div>
        </div>
      </section>

      {/* 4. 6 LAYANAN UTAMA DENGAN FOTO ASLI & KARTU 3D */}
      <section className="border-t border-zinc-200 bg-white px-6 py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-[#0B2D6B]">
                {isEn ? "Engineering Services" : "Layanan Utama"}
              </p>
              <h2 className="mt-1 text-2xl leading-[1.15] font-semibold tracking-[-0.025em] text-zinc-950 sm:text-3xl">
                {isEn ? "Complete electrical & renewable solutions" : "Solusi kelistrikan dari instalasi hingga komisioning"}
              </h2>
            </div>
            <Link href="/layanan" className="text-sm font-semibold text-[#0B2D6B] hover:underline">
              {isEn ? "Explore all services & equipment →" : "Lihat detail layanan & alat uji →"}
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {LAYANAN_LIST.map((item) => {
              const txt = isEn ? item.en : item.id;
              const href =
                item.href === "#kalkulator-plts"
                  ? "/kalkulator"
                  : item.href === "#tc-section"
                    ? "/tc"
                    : "/layanan";
              return (
                <Kartu3D
                  key={item.no}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-zinc-100">
                    <img
                      src={item.img}
                      alt={txt.judul}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                    />
                    <span className="absolute top-3 left-3 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-zinc-900 backdrop-blur">
                      {item.no}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-base font-semibold text-zinc-950">{txt.judul}</h3>
                    <p className="mt-1.5 flex-1 text-xs leading-[1.48] text-zinc-600">{txt.deskripsi}</p>
                    <Link
                      href={href}
                      className="mt-3.5 inline-flex items-center gap-1 text-xs font-semibold text-[#0B2D6B] hover:underline"
                    >
                      <span>{txt.cta}</span>
                      <span>→</span>
                    </Link>
                  </div>
                </Kartu3D>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. CIRATA 145 MWac FLOATING SOLAR + KALKULATOR PLTS 3D */}
      <section className="bg-[#090F1E] px-6 py-14 text-white lg:px-8 lg:py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="text-xs font-semibold text-amber-400">
              {isEn ? "Utility-Scale Solar Energy" : "Proyek Unggulan Energi Surya"}
            </p>
            <h2 className="text-2xl leading-[1.15] font-semibold tracking-[-0.025em] text-white sm:text-3xl">
              Cirata 145 MWac Floating Solar Power Plant
            </h2>
            <p className="text-sm leading-[1.52] text-white/70">
              {isEn
                ? "Entrusted by PT. PowerChina International Indonesia for Onshore & Offshore Predictive Maintenance at Southeast Asia's largest floating solar power plant."
                : "Dipercaya PT. PowerChina International Indonesia untuk pelaksanaan Predictive Maintenance Onshore & Offshore pada pembangkit surya terapung terbesar di Asia Tenggara."}
            </p>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl border border-white/12 bg-white/[0.04] p-3.5">
                <p className="text-[11px] text-white/50">{isEn ? "Capacity" : "Kapasitas"}</p>
                <p className="mt-0.5 text-sm font-semibold text-white">145 MWac</p>
              </div>
              <div className="rounded-xl border border-white/12 bg-white/[0.04] p-3.5">
                <p className="text-[11px] text-white/50">{isEn ? "Partner" : "Mitra Utama"}</p>
                <p className="mt-0.5 text-sm font-semibold text-white">PowerChina</p>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/kalkulator"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-100"
              >
                <span>{isEn ? "Open 3D Solar PV Calculator →" : "Buka Kalkulator PLTS 3D →"}</span>
              </Link>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-7">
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
              <div className="overflow-hidden rounded-2xl border border-white/15">
                <img
                  src="/assets/generated/img-69238ca7f2343e93.jpg"
                  alt="PLTS Terapung Cirata 145 MWac"
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-black/30 p-2">
                <FloatingSolarCanvas />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6. REKAM JEJAK 6 PROYEK UNGGULAN + LIGHTBOX + LINK KE /PROYEK */}
      <section className="border-b border-zinc-200 bg-zinc-50/70 px-6 py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0B2D6B]">
                {isEn ? "Selected Portfolio" : "Rekam Jejak Proyek"}
              </p>
              <h2 className="mt-1 text-2xl leading-[1.15] font-semibold tracking-[-0.025em] text-zinc-950 sm:text-3xl">
                {isEn ? "65+ completed projects nationwide" : "65+ proyek terselesaikan di seluruh Indonesia"}
              </h2>
            </div>
            <Link href="/proyek" className="text-sm font-semibold text-[#0B2D6B] hover:underline">
              {isEn ? "View all 17 documented projects →" : "Lihat seluruh 17 dokumentasi proyek →"}
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {proyekUnggulan.map((p) => {
              const txt = isEn ? p.enText : p.idText;
              return (
                <Kartu3D
                  key={p.id}
                  onClick={() => setSelectedProject(p)}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100">
                    <img
                      src={p.img}
                      alt={txt.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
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
                    <h3 className="mt-1 text-base leading-[1.25] font-semibold text-zinc-950">{txt.title}</h3>
                    <p className="mt-1.5 flex-1 text-xs leading-[1.45] text-zinc-600">{txt.desc}</p>
                  </div>
                </Kartu3D>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. APRESIASI RESMI MITRA + ARMADA ALAT UJI */}
      <section className="bg-white px-6 py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-6xl space-y-12">
          {/* Surat Penghargaan Siemens & Multifab */}
          <div>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#0B2D6B]">
                  {isEn ? "Partner Appreciation" : "Apresiasi Resmi Mitra"}
                </p>
                <h2 className="mt-1 text-2xl leading-[1.15] font-semibold tracking-[-0.025em] text-zinc-950 sm:text-3xl">
                  {isEn ? "Recognized by world-class partners" : "Surat penghargaan bertanda tangan dari mitra"}
                </h2>
              </div>
              <Link href="/tentang" className="text-sm font-semibold text-[#0B2D6B] hover:underline">
                {isEn ? "About & ISO certifications →" : "Tentang & sertifikasi ISO →"}
              </Link>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50/60 p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-bold tracking-wider text-zinc-950">SIEMENS</span>
                    <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-600">
                      20 Sep 2018 · KDL HSM#2
                    </span>
                  </div>
                  <blockquote className="mt-4 text-sm leading-[1.52] text-zinc-700">
                    &ldquo;Through this letter, we express our appreciation for the success in completing the KDL
                    HSM#2 project on time and well received.&rdquo;
                  </blockquote>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-zinc-200 pt-3.5 text-xs">
                  <span className="font-semibold text-zinc-950">Gelar Caesar — PT. Siemens Indonesia</span>
                  <span className="font-medium text-emerald-700">On-Time Delivery</span>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50/60 p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-bold tracking-tight text-zinc-950">MULTIFAB</span>
                    <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-600">
                      22 Jan 2024 · GI 150 kV Kentungan II
                    </span>
                  </div>
                  <blockquote className="mt-4 text-sm leading-[1.52] text-zinc-700">
                    &ldquo;Through this letter we express our appreciation for the successful completion of the
                    GI 150 kV Kentungan II (Kalasan) project on time and well received.&rdquo;
                  </blockquote>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-zinc-200 pt-3.5 text-xs">
                  <span className="font-semibold text-zinc-950">Widyanto P. Raharjo — PT. Multi Fabrindo</span>
                  <span className="font-medium text-emerald-700">GI 150 kV Verified</span>
                </div>
              </div>
            </div>
          </div>

          {/* Cuplikan 3 Alat Uji Kelas Dunia */}
          <div>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#0B2D6B]">
                  {isEn ? "Calibrated Fleet" : "Armada Alat Uji Terkalibrasi"}
                </p>
                <h2 className="mt-1 text-2xl leading-[1.15] font-semibold tracking-[-0.025em] text-zinc-950 sm:text-3xl">
                  {isEn ? "Omicron, Kocos & Megger ready to mobilize" : "Instrumen Omicron, Kocos, & Megger siap mobilisasi"}
                </h2>
              </div>
              <Link href="/layanan#peralatan" className="text-sm font-semibold text-[#0B2D6B] hover:underline">
                {isEn ? "View all 6 test units →" : "Lihat seluruh 6 unit alat uji →"}
              </Link>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {alatUnggulan.map((eq) => {
                const txt = isEn ? eq.en : eq.id;
                return (
                  <Kartu3D
                    key={txt.title}
                    className="overflow-hidden rounded-2xl border border-zinc-200 bg-white"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-zinc-100">
                      <img src={eq.img} alt={txt.title} loading="lazy" className="h-full w-full object-cover" />
                    </div>
                    <div className="p-4">
                      <p className="text-[11px] font-semibold tracking-[0.04em] text-[#0B2D6B]">{eq.brand}</p>
                      <h3 className="mt-0.5 text-sm font-semibold text-zinc-950">{txt.title}</h3>
                      <p className="mt-1 text-xs text-emerald-700">{txt.avail}</p>
                    </div>
                  </Kartu3D>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 8. EKOSISTEM MAGFLOW FIELDOPS & CTA KONTAK */}
      <section className="border-t border-zinc-200 bg-zinc-50/70 px-6 py-14 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="grid gap-5 md:grid-cols-3">
            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6">
              <div>
                <span className="inline-flex rounded-md bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
                  Internal Kantor
                </span>
                <h3 className="mt-3 text-base font-semibold text-zinc-950">Panel Kantor</h3>
                <p className="mt-1.5 text-xs leading-[1.48] text-zinc-600">
                  Pantau absensi lapangan, Kurva S, ITP uji, payroll, tagihan termin, dan kalibrasi alat uji.
                </p>
              </div>
              <Link
                href="/portal-masuk"
                className="mt-5 inline-flex h-9 w-fit items-center rounded-lg bg-zinc-950 px-4 text-xs font-medium text-white transition hover:bg-zinc-800"
              >
                Masuk Panel Kantor →
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6">
              <div>
                <span className="inline-flex rounded-md bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
                  Akses Klien
                </span>
                <h3 className="mt-3 text-base font-semibold text-zinc-950">Portal Klien</h3>
                <p className="mt-1.5 text-xs leading-[1.48] text-zinc-600">
                  Pantau foto progres harian, verifikasi QR laporan pengujian T&amp;C, dan tanda tangan BAST digital.
                </p>
              </div>
              <Link
                href="/portal-masuk"
                className="mt-5 inline-flex h-9 w-fit items-center rounded-lg border border-zinc-300 bg-white px-4 text-xs font-medium text-zinc-900 transition hover:bg-zinc-50"
              >
                Masuk Portal Klien →
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-2xl bg-[#0B2D6B] p-6 text-white">
              <div>
                <span className="inline-flex rounded-md bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white">
                  Android · v1.0.0
                </span>
                <h3 className="mt-3 text-base font-semibold text-white">Aplikasi Android Teknisi</h3>
                <p className="mt-1.5 text-xs leading-[1.48] text-white/75">
                  Aplikasi Android lapangan untuk absen GPS, laporan harian berfoto, K3/LOTO, dan form uji tanpa sinyal.
                </p>
              </div>
              <a
                href={APK_DOWNLOAD_URL}
                className="mt-5 inline-flex h-9 w-fit items-center rounded-lg bg-white px-4 text-xs font-semibold text-[#0B2D6B] transition hover:bg-zinc-100"
              >
                ↓ Unduh APK Android (3 MB)
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#090F1E] p-7 text-white">
            <div>
              <h2 className="text-xl font-semibold text-white">
                {isEn ? "Ready to partner on your next substation or solar project?" : "Siap bermitra untuk proyek gardu induk atau PLTS Anda?"}
              </h2>
              <p className="mt-1 text-xs text-white/65">
                {isEn ? "Fast 1×24 hour response · Cangkuang, Bandung, Indonesia" : "Respons cepat 1×24 jam · Cangkuang, Kab. Bandung, Jawa Barat"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/kontak"
                className="inline-flex h-10 items-center rounded-xl bg-[#C0152A] px-5 text-xs font-semibold text-white transition hover:bg-[#9E1022]"
              >
                {isEn ? "Contact Engineering Team →" : "Hubungi Tim Engineering →"}
              </Link>
              <Link
                href="/karier"
                className="inline-flex h-10 items-center rounded-xl border border-white/20 px-4 text-xs font-medium text-white transition hover:bg-white/10"
              >
                {isEn ? "Careers" : "Karier Proyek"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* PROJECT DETAIL LIGHTBOX MODAL */}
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
            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                <span className="font-semibold text-[#0B2D6B]">{selectedProject.client}</span>
                <span>·</span>
                <span>{selectedProject.year}</span>
                <span>·</span>
                <span>{selectedProject.badge}</span>
              </div>
              <h3 className="mt-1.5 text-xl font-semibold text-zinc-950">
                {isEn ? selectedProject.enText.title : selectedProject.idText.title}
              </h3>
              <p className="mt-2 text-sm leading-[1.5] text-zinc-600">
                {isEn ? selectedProject.enText.desc : selectedProject.idText.desc}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {selectedProject.tags.map((tag) => (
                  <span key={tag} className="rounded-md bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700">
                    {tag}
                  </span>
                ))}
              </div>
              <div className="mt-5 flex justify-end gap-2.5 border-t border-zinc-100 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="h-10 rounded-xl border border-zinc-200 px-4 text-xs font-medium text-zinc-700"
                >
                  {isEn ? "Close" : "Tutup"}
                </button>
                <a
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `Halo PT. Magflow, saya tertarik berkonsultasi mengenai proyek serupa "${selectedProject.idText.title}".`,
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
    </ShellSitus>
  );
}
