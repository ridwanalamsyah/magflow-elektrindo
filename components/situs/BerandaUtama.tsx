/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AntoraBtn, ShellSitus } from "./ShellSitus";
import { useBahasa } from "./BahasaContext";
import { VerifikasiLaporanPublik } from "./FiturTc";
import { MITRA_LIST, PROYEK_LIST, WA_NUMBER, type ProyekItem } from "./data";

const SEKTOR_MARQUEE = [
  {
    img: "/assets/generated/img-13f06096ee3641a2.jpg",
    id: "GARDU INDUK 70–500 KV",
    en: "70–500 KV SUBSTATIONS",
  },
  {
    img: "/assets/generated/img-69238ca7f2343e93.jpg",
    id: "PLTS SKALA UTILITAS",
    en: "UTILITY-SCALE SOLAR PV",
  },
  {
    img: "/assets/generated/img-c5772c64764fdec8.jpg",
    id: "PANEL MV/LV & PROTEKSI",
    en: "MV/LV SWITCHGEAR & RELAYS",
  },
  {
    img: "/assets/generated/img-5272f6841272ec39.jpg",
    id: "MANUFAKTUR & KAWASAN INDUSTRI",
    en: "INDUSTRIAL MANUFACTURING",
  },
  {
    img: "/assets/generated/img-95ea868c93ba0fbe.jpg",
    id: "OVERHAUL TRAFO DAYA",
    en: "POWER TRANSFORMER OVERHAUL",
  },
  {
    img: "/assets/generated/img-347402af3b67d3ea.jpg",
    id: "SCADA & OTOMASI GARDU",
    en: "SCADA & SUBSTATION AUTOMATION",
  },
];

const ID_SOROTAN = ["tanjung-sauh", "unilever-trafo", "indofood", "pertamina-ep"];

function PanahKecil() {
  return (
    <svg
      width="11"
      height="9"
      viewBox="0 0 11 9"
      fill="none"
      aria-hidden="true"
      className="ant-arrow-step"
    >
      <path
        d="M0.5 4.5H10M10 4.5L6.25 0.75M10 4.5L6.25 8.25"
        stroke="currentColor"
        strokeWidth="1.35"
      />
    </svg>
  );
}

function PanahPanjang({ kiri = false }: { kiri?: boolean }) {
  return (
    <svg
      width="31"
      height="9"
      viewBox="0 0 31 9"
      fill="none"
      className={kiri ? "rotate-180" : ""}
      aria-hidden="true"
    >
      <path
        d="M0.5 4.5H29.75M29.75 4.5L26 0.75M29.75 4.5L26 8.25"
        stroke="currentColor"
        strokeWidth="1.25"
      />
    </svg>
  );
}

export function BerandaUtama() {
  const { isEn } = useBahasa();
  const akarRef = useRef<HTMLDivElement>(null);
  const videoHeroRef = useRef<HTMLVideoElement>(null);
  const statementRef = useRef<HTMLParagraphElement>(null);
  const trackSektorRef = useRef<HTMLDivElement>(null);
  const trackProyekRef = useRef<HTMLDivElement>(null);
  const [proyekDipilih, setProyekDipilih] = useState<ProyekItem | null>(null);
  const [modalTerbuka, setModalTerbuka] = useState(false);
  const [videoDijeda, setVideoDijeda] = useState(false);

  function bukaProyek(p: ProyekItem) {
    setProyekDipilih(p);
    requestAnimationFrame(() => setModalTerbuka(true));
  }

  function tutupProyek() {
    setModalTerbuka(false);
    window.setTimeout(() => setProyekDipilih(null), 120);
  }

  useEffect(() => {
    if (!proyekDipilih) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && tutupProyek();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [proyekDipilih]);

  useEffect(() => {
    const v = videoHeroRef.current;
    if (!v) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      v.pause();
      setVideoDijeda(true);
      return;
    }
    v.defaultMuted = true;
    v.muted = true;
    if (v.paused) {
      void v.play().catch(() => {});
    }
  }, []);

  // Dealt Moment 1 (rAF DOM word-highlight, zero React re-renders) & Dealt Moment 2 (GPU photo reveal)
  useEffect(() => {
    const el = statementRef.current;
    const words = Array.from(el?.querySelectorAll<HTMLElement>(".ant-word") ?? []);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      words.forEach((w) => {
        w.style.opacity = "1";
      });
      return;
    }

    let rafId = 0;
    let ticking = false;
    const tulisKata = () => {
      ticking = false;
      const targetEl = statementRef.current;
      if (!targetEl || words.length === 0) return;
      const rect = targetEl.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const start = vh * 0.92;
      const end = vh * 0.42;
      const p = Math.max(0, Math.min(1, (start - rect.top) / Math.max(1, start - end)));
      const denom = Math.max(1, words.length - 1);
      for (let i = 0; i < words.length; i++) {
        const menyala = p >= (i / denom) * 0.92;
        const nextOpacity = menyala ? "1" : "0.34";
        if (words[i].style.opacity !== nextOpacity) {
          words[i].style.opacity = nextOpacity;
        }
      }
    };

    const jadwalkan = () => {
      if (ticking) return;
      ticking = true;
      rafId = requestAnimationFrame(tulisKata);
    };

    tulisKata();
    window.addEventListener("scroll", jadwalkan, { passive: true });
    window.addEventListener("resize", jadwalkan);

    const fotos = Array.from(
      akarRef.current?.querySelectorAll<HTMLElement>("[data-film-develop]") ?? [],
    );
    fotos.forEach((f) => {
      if (!f.classList.contains("is-developed")) {
        f.classList.add("is-armed");
      }
    });
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-developed");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.14 },
    );
    fotos.forEach((f) => io.observe(f));

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", jadwalkan);
      window.removeEventListener("resize", jadwalkan);
      io.disconnect();
    };
  }, [isEn]);

  function toggleVideoHero() {
    const v = videoHeroRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play().catch(() => {});
    } else {
      v.pause();
    }
  }

  const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    isEn
      ? "Hello PT. Magflow Elektrindo Persada, I would like to consult on a substation, Testing & Commissioning, or solar PV project."
      : "Halo PT. Magflow Elektrindo Persada, saya ingin berkonsultasi mengenai proyek gardu induk, Testing & Commissioning, atau PLTS.",
  )}`;

  const proyekSorotan = ID_SOROTAN.map((id) => PROYEK_LIST.find((p) => p.id === id)!).filter(
    Boolean,
  );

  const kalimatTesis = isEn
    ? "PT. Magflow Elektrindo Persada executes 70–500 kV substation installations, calibrated IEC and SPLN protection testing, and industrial solar plants across Indonesia on schedule."
    : "PT. Magflow Elektrindo Persada melaksanakan instalasi gardu induk 70–500 kV, pengujian proteksi terkalibrasi standar IEC dan SPLN, serta pembangkit surya industri di seluruh Indonesia tepat jadwal.";
  const daftarKataTesis = kalimatTesis.split(" ");

  function geser(ref: React.RefObject<HTMLDivElement | null>, arah: -1 | 1) {
    if (!ref.current) return;
    ref.current.scrollBy({ left: arah * 390, behavior: "smooth" });
  }

  return (
    <ShellSitus heroPenuh>
      <div ref={akarRef}>
        {/* =================================================================
            1. HERO — Line-Masked Entrance + Settling Aerial Video + 1x1 Icon Swap
            ================================================================= */}
        <section className="ant-mb relative flex min-h-[86svh] w-full flex-col justify-center overflow-hidden bg-[#0B1A33] text-white sm:min-h-dvh">
          <video
            ref={videoHeroRef}
            src="/assets/hero-gardu.mp4"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster="/assets/generated/img-e58d3287bac51485.jpg"
            onPlay={() => setVideoDijeda(false)}
            onPause={() => setVideoDijeda(true)}
            aria-hidden="true"
            className="ant-hero-media absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#071833]/44"
          />

          <h1 className="u-hero relative z-10 mx-4 text-center text-white sm:mx-6 lg:mx-8">
            {(isEn
              ? ["HIGH-VOLTAGE", "GRID & SOLAR", "ON SCHEDULE"]
              : ["GARDU INDUK", "500 KV & PLTS", "TEPAT JADWAL"]
            ).map((baris) => (
              <span key={baris} className="ant-line-mask">
                <span className="ant-line-inner">{baris}</span>
              </span>
            ))}
          </h1>

          <div className="ant-hero-follow absolute inset-x-0 bottom-0 z-10 flex items-end justify-between p-4 sm:p-6 lg:p-8">
            <AntoraBtn href="#intro" variant="white-outline" direction="down">
              {isEn ? "Explore" : "Jelajahi"}
            </AntoraBtn>

            <button
              type="button"
              onClick={toggleVideoHero}
              aria-pressed={videoDijeda}
              aria-label={
                videoDijeda
                  ? isEn
                    ? "Play background video"
                    : "Putar video latar"
                  : isEn
                    ? "Pause background video"
                    : "Jeda video latar"
              }
              className="inline-flex h-[48px] w-[48px] items-center justify-center border border-white/60 bg-[#0B1A33]/35 text-white transition-[background-color,border-color,transform] duration-150 hover:border-[#15499A] hover:bg-[#15499A] active:scale-[0.96] sm:h-[44px] sm:w-[44px]"
            >
              <span className="ant-icon-swap" aria-hidden="true">
                <span className={`ant-icon-layer ${videoDijeda ? "is-shown" : "is-hidden"}`}>
                  <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
                    <path d="M2.5 1.5L11.5 7L2.5 12.5V1.5Z" />
                  </svg>
                </span>
                <span className={`ant-icon-layer ${videoDijeda ? "is-hidden" : "is-shown"}`}>
                  <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
                    <rect x="1.5" y="2" width="3" height="10" />
                    <rect x="7.5" y="2" width="3" height="10" />
                  </svg>
                </span>
              </span>
            </button>
          </div>
        </section>

        {/* =================================================================
            2. GROUPED LINK CARDS + Dealt Moment #1 (word-highlight Statement)
            ================================================================= */}
        <section id="intro" className="ant-section ant-mb scroll-mt-20">
          <div className="mb-10 grid items-start gap-5 sm:mb-[80px] sm:gap-8 lg:grid-cols-12">
            <h2 className="u-h3 text-[#0B192F] lg:col-span-7">
              {isEn ? (
                <>
                  RELIABLE POWER,
                  <br />
                  VERIFIED TO 500 KV
                </>
              ) : (
                <>
                  DAYA ANDAL,
                  <br />
                  TERUJI HINGGA 500 KV
                </>
              )}
            </h2>
            <div className="lg:col-span-5 lg:col-start-8 lg:max-w-[508px] lg:justify-self-end lg:text-right">
              <p
                ref={statementRef}
                className="text-[16px] leading-[1.45] text-[#0B192F] sm:text-[18px] sm:leading-[1.4]"
              >
                {daftarKataTesis.map((kata, idx) => (
                  <span key={`${kata}-${idx}`} className="ant-word">
                    {kata}
                    {idx < daftarKataTesis.length - 1 ? " " : ""}
                  </span>
                ))}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-10 lg:flex-row lg:gap-[48px]">
            <div className="flex flex-col lg:flex-1">
              <div className="mb-[20px] flex items-center gap-[8px] text-[#0B192F]/65">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 28 28"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  aria-hidden="true"
                >
                  <circle cx="14" cy="14" r="5" />
                  <path d="M14 3v3.5M14 21.5V25M3 14h3.5M21.5 14H25M6.2 6.2l2.5 2.5M19.3 19.3l2.5 2.5M21.8 6.2l-2.5 2.5M8.7 19.3l-2.5 2.5" />
                </svg>
                <span className="u-pilat-20 leading-[24px]">{isEn ? "Solar" : "Energi Surya"}</span>
              </div>

              <Link
                href="/kalkulator"
                className="ant-card-sand group flex flex-1 flex-col p-[24px] text-[#0B192F] lg:min-h-[300px]"
              >
                <div className="mb-8 lg:mb-[58px] lg:min-h-[48px]">
                  <h3 className="u-pilat-20 leading-[24px] transition-colors duration-200 group-hover:text-[#15499A]">
                    {isEn
                      ? "Industrial & Floating Solar PV"
                      : "PLTS Industri & Terapung 145 MWac"}
                  </h3>
                </div>
                <p className="text-[15px] leading-[1.5] text-[#243247]">
                  {isEn
                    ? "We install industrial rooftop arrays, remote solar-diesel hybrids, and run onshore and offshore predictive maintenance at Cirata 145 MWac."
                    : "Kami memasang PLTS atap kawasan industri, sistem hybrid terpencil, serta menjalankan pemeliharaan prediktif PLTS Terapung Cirata 145 MWac."}
                </p>
                <span className="mt-auto flex items-center gap-[10px] pt-[32px] text-[15px] leading-[22px] font-medium text-[#15499A]">
                  <span className="ant-draw-link">
                    {isEn ? "Open solar PV calculator" : "Hitung estimasi PLTS"}
                  </span>
                  <PanahKecil />
                </span>
              </Link>
            </div>

            <div className="flex flex-col lg:flex-[2]">
              <div className="mb-[20px] flex items-center gap-[8px] text-[#15499A]">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 28 28"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  aria-hidden="true"
                >
                  <path d="M15.5 3.5L7.5 15h6l-1 9.5 8-11.5h-6l1-9.5Z" />
                </svg>
                <span className="u-pilat-20 leading-[24px]">
                  {isEn ? "Power" : "Tegangan Tinggi"}
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-[16px] lg:flex-row">
                <Link
                  href="/layanan"
                  className="ant-card-ice group flex flex-1 flex-col p-[24px] text-[#0B192F] lg:min-h-[300px]"
                >
                  <div className="mb-8 lg:mb-[58px] lg:min-h-[48px]">
                    <h3 className="u-pilat-20 leading-[24px] transition-colors duration-200 group-hover:text-[#15499A]">
                      {isEn ? "70–500 kV Substations & GIS" : "Gardu Induk & GIS 70–500 kV"}
                    </h3>
                  </div>
                  <p className="text-[15px] leading-[1.5] text-[#243247]">
                    {isEn
                      ? "Our field crews execute new bay erections, power transformers, 150 kV urban GIS, MV/LV switchgear, and 500 kV IEEE 80 earthing grids."
                      : "Tim lapangan kami menangani ereksi bay baru, trafo daya, GIS 150 kV perkotaan, panel MV/LV industri, hingga pembumian IEEE 80 pada GITET 500 kV."}
                  </p>
                  <span className="mt-auto flex items-center gap-[10px] pt-[32px] text-[15px] leading-[22px] font-medium text-[#15499A]">
                    <span className="ant-draw-link">
                      {isEn ? "Explore substation services" : "Lihat layanan gardu"}
                    </span>
                    <PanahKecil />
                  </span>
                </Link>

                <Link
                  href="/tc"
                  className="ant-card-ice group flex flex-1 flex-col p-[24px] text-[#0B192F] lg:min-h-[300px]"
                >
                  <div className="mb-8 lg:mb-[58px] lg:min-h-[48px]">
                    <h3 className="u-pilat-20 leading-[24px] transition-colors duration-200 group-hover:text-[#15499A]">
                      {isEn
                        ? "Testing, Protection & QR Reports"
                        : "Testing, Proteksi & Sertifikat QR"}
                    </h3>
                  </div>
                  <p className="text-[15px] leading-[1.5] text-[#243247]">
                    {isEn
                      ? "Engineers run witnessed primary-secondary tests, IEC 61850 relay settings, and CB timing with calibrated Omicron and Kocos instruments."
                      : "Engineer kami menjalankan uji primer-sekunder, proteksi relay IEC 61850, dan timing PMT memakai Omicron serta Kocos terkalibrasi berstempel QR."}
                  </p>
                  <span className="mt-auto flex items-center gap-[10px] pt-[32px] text-[15px] leading-[22px] font-medium text-[#15499A]">
                    <span className="ant-draw-link">
                      {isEn ? "Open testing & QR hub" : "Buka pusat pengujian"}
                    </span>
                    <PanahKecil />
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            3. HEADLINE + ARCHITECTURAL ISOMETRIC SYSTEM ILLUSTRATION
            ================================================================= */}
        <section className="ant-section ant-mb">
          <div className="mb-8 grid sm:mb-14 lg:mb-[104px] lg:grid-cols-12">
            <h2 className="u-h3 text-[#0B192F] lg:col-span-8">
              {isEn ? (
                <>
                  VERIFIED ENERGIZATION
                  <br />
                  AT ANY VOLTAGE SCALE
                </>
              ) : (
                <>
                  KOMISIONING TERUKUR
                  <br />
                  DI SETIAP SKALA TEGANGAN
                </>
              )}
            </h2>
          </div>

          {/* Mobile Vertical 3-Stage Architectural Commissioning Flow (<768px) */}
          <div className="md:hidden">
            <div className="border border-[#15499A]/18 bg-[#EBF3FC]/70 p-4">
              <div className="flex items-start gap-3.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#15499A] text-[12px] font-semibold text-white tabular-nums">
                  01
                </span>
                <div className="min-w-0">
                  <p className="u-pilat-15 text-[#0B192F]">
                    {isEn ? "70–500 KV SWITCHYARD & PV" : "GARDU INDUK 70–500 KV & PLTS"}
                  </p>
                  <p className="mt-1 text-[13.5px] leading-[1.45] text-[#243247]">
                    {isEn
                      ? "Power transformers, GIS 150 kV, PMT/CB, MV/LV switchgear & solar arrays."
                      : "Instalasi trafo daya, GIS 150 kV, PMT, panel MV/LV & pembangkit surya."}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-center py-1" aria-hidden="true">
              <svg width="24" height="30" viewBox="0 0 24 30" fill="none">
                <line x1="12" y1="0" x2="12" y2="26" stroke="#15499A" strokeOpacity="0.28" strokeWidth="2" />
                <line x1="12" y1="0" x2="12" y2="26" stroke="#15499A" strokeWidth="2" className="ant-bus-pulse" />
                <polyline points="7,20 12,27 17,20" stroke="#15499A" strokeWidth="1.8" />
              </svg>
            </div>

            <div className="border border-[#0B1A33]/14 bg-[#F6F5F0] p-4">
              <div className="flex items-start gap-3.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#0B1A33] text-[12px] font-semibold text-white tabular-nums">
                  02
                </span>
                <div className="min-w-0">
                  <p className="u-pilat-15 text-[#0B192F]">
                    {isEn ? "CALIBRATED TESTING & ITP" : "PENGUJIAN PRIMER & SEKUNDER"}
                  </p>
                  <p className="mt-1 text-[13.5px] leading-[1.45] text-[#243247]">
                    Omicron CPC 100 · CMC 356 · Kocos ACTAS P260 · Megger DLRO 200
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-center py-1" aria-hidden="true">
              <svg width="160" height="32" viewBox="0 0 160 32" fill="none">
                <path d="M80,0 L80,12 L34,12 L34,27" stroke="#15499A" strokeWidth="1.8" />
                <polyline points="29,21 34,28 39,21" stroke="#15499A" strokeWidth="1.8" />
                <path d="M80,12 L126,12 L126,27" stroke="#B6302A" strokeWidth="1.8" />
                <polyline points="121,21 126,28 131,21" stroke="#B6302A" strokeWidth="1.8" />
              </svg>
            </div>

            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
              <div className="border border-[#15499A]/20 bg-[#EBF3FC] p-4">
                <p className="u-pilat-15 text-[#15499A]">
                  {isEn ? "WITNESSED ENERGIZATION" : "GARDU SIAP ENERGIZE"}
                </p>
                <p className="mt-1.5 text-[13.5px] leading-[1.45] text-[#243247]">
                  {isEn
                    ? "100% IEC 61850, trip matrix & PLN Hold-Point compliance on schedule."
                    : "Lulus uji proteksi IEC 61850, trip matrix, dan saksi Hold-Point PLN tepat jadwal."}
                </p>
              </div>
              <div className="border border-[#0B1A33]/14 bg-[#F6F5F0] p-4">
                <p className="u-pilat-15 text-[#0B192F]">
                  {isEn ? "QR DOSSIER & PORTAL" : "LAPORAN BER-QR & BAST"}
                </p>
                <p className="mt-1.5 text-[13.5px] leading-[1.45] text-[#243247]">
                  {isEn
                    ? "QR verification code on every test sheet, archived permanently in Client Portal."
                    : "Setiap lembar hasil uji berstempel QR dan tersimpan permanen di Portal Klien."}
                </p>
              </div>
            </div>
          </div>

          {/* Desktop & Tablet Architectural Isometric Illustration (>=768px) */}
          <div className="hidden overflow-x-auto md:block">
            <svg
              viewBox="0 0 1360 450"
              className="block h-auto w-full min-w-[820px]"
              role="img"
              aria-label={
                isEn
                  ? "Magflow commissioning system flow from substation installation to energized grid and QR-verified solar & maintenance"
                  : "Diagram alur sistem komisioning Magflow dari gardu induk menuju energize jaringan dan sertifikat ber-QR"
              }
            >
              <g transform="translate(36, 70)">
                <polygon
                  points="120,210 230,155 305,192 195,247"
                  fill="#EFF4FA"
                  stroke="#0B1A33"
                  strokeWidth="1.2"
                />
                <polygon
                  points="120,210 195,247 195,260 120,223"
                  fill="#DCE8F7"
                  stroke="#0B1A33"
                  strokeWidth="1.2"
                />
                <polygon
                  points="195,247 305,192 305,205 195,260"
                  fill="#C4D7F0"
                  stroke="#0B1A33"
                  strokeWidth="1.2"
                />
                <g stroke="#0B1A33" strokeWidth="1.3" fill="none">
                  <path d="M160,205 L182,42 L198,42 L220,205" />
                  <path d="M150,90 L230,90 M142,126 L238,126" />
                  <path d="M168,90 L212,126 M212,90 L168,126" />
                  <path d="M163,126 L217,168 M217,126 L163,168" />
                  <path d="M160,168 L220,205 M220,168 L160,205" />
                  <path d="M182,42 L190,18 L198,42" />
                  <line x1="150" y1="90" x2="150" y2="104" />
                  <line x1="230" y1="90" x2="230" y2="104" />
                  <line x1="142" y1="126" x2="142" y2="140" />
                  <line x1="238" y1="126" x2="238" y2="140" />
                </g>
                <g transform="translate(215, 128)">
                  <polygon
                    points="0,30 36,12 68,28 32,46"
                    fill="#FFFFFF"
                    stroke="#0B1A33"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="0,30 32,46 32,86 0,70"
                    fill="#EBF3FC"
                    stroke="#0B1A33"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="32,46 68,28 68,68 32,86"
                    fill="#C7DDF9"
                    stroke="#0B1A33"
                    strokeWidth="1.2"
                  />
                  <line x1="22" y1="26" x2="22" y2="8" stroke="#15499A" strokeWidth="1.8" />
                  <line x1="34" y1="32" x2="34" y2="14" stroke="#15499A" strokeWidth="1.8" />
                  <line x1="46" y1="26" x2="46" y2="8" stroke="#15499A" strokeWidth="1.8" />
                </g>
                <text
                  x="190"
                  y="302"
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="600"
                  letterSpacing="0.06em"
                  fill="#0B192F"
                >
                  {isEn ? "70–500 KV SWITCHYARD & PV" : "GARDU INDUK 70–500 KV & PLTS"}
                </text>
                <text x="190" y="324" textAnchor="middle" fontSize="13" fill="#475569">
                  {isEn ? "Transformers, GIS, PMT & Cabling" : "Trafo Daya, GIS, PMT & Jaringan"}
                </text>
              </g>

              <g transform="translate(362, 224)">
                <line x1="0" y1="0" x2="94" y2="0" stroke="#15499A" strokeOpacity="0.28" strokeWidth="2" />
                <line x1="0" y1="0" x2="94" y2="0" stroke="#15499A" strokeWidth="2" className="ant-bus-pulse" />
                <polyline
                  points="84,-7 95,0 84,7"
                  fill="none"
                  stroke="#15499A"
                  strokeWidth="2"
                />
                <circle cx="46" cy="0" r="14" fill="#EBF3FC" stroke="#15499A" strokeWidth="1.2" />
                <path d="M48,-6 L41,1 H46 L44,7 L51,-1 H46 Z" fill="#15499A" />
              </g>

              <g transform="translate(476, 76)">
                <polygon
                  points="20,196 146,133 272,196 146,259"
                  fill="#F6F5F0"
                  stroke="#0B1A33"
                  strokeWidth="1.2"
                />
                <g transform="translate(64, 92)">
                  <polygon
                    points="0,26 42,5 84,26 42,47"
                    fill="#2463C2"
                    stroke="#0B1A33"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="0,26 42,47 42,96 0,75"
                    fill="#15499A"
                    stroke="#0B1A33"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="42,47 84,26 84,75 42,96"
                    fill="#0B2E6B"
                    stroke="#0B1A33"
                    strokeWidth="1.2"
                  />
                </g>
                <g transform="translate(128, 114)">
                  <polygon
                    points="0,26 46,3 92,26 46,49"
                    fill="#FFFFFF"
                    stroke="#0B1A33"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="0,26 46,49 46,98 0,75"
                    fill="#F1F5FB"
                    stroke="#0B1A33"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="46,49 92,26 92,75 46,98"
                    fill="#DCE7F5"
                    stroke="#0B1A33"
                    strokeWidth="1.2"
                  />
                  <line x1="60" y1="54" x2="80" y2="44" stroke="#15499A" strokeWidth="1.1" />
                  <line x1="60" y1="64" x2="80" y2="54" stroke="#15499A" strokeWidth="1.1" />
                  <line x1="60" y1="74" x2="80" y2="64" stroke="#15499A" strokeWidth="1.1" />
                </g>
                <text
                  x="146"
                  y="296"
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="600"
                  letterSpacing="0.06em"
                  fill="#0B192F"
                >
                  {isEn ? "CALIBRATED TESTING & ITP" : "PENGUJIAN PRIMER & SEKUNDER"}
                </text>
                <text x="146" y="318" textAnchor="middle" fontSize="13" fill="#475569">
                  Omicron CPC 100 · CMC 356 · Kocos · Megger
                </text>
              </g>

              <g strokeWidth="2" fill="none">
                <path d="M766,196 C815,196 815,118 874,118" stroke="#15499A" strokeOpacity="0.28" />
                <path d="M766,196 C815,196 815,118 874,118" stroke="#15499A" className="ant-bus-pulse" />
                <polyline points="864,111 875,118 864,125" stroke="#15499A" />
                <path d="M766,246 C815,246 815,322 874,322" stroke="#B6302A" strokeOpacity="0.28" />
                <path d="M766,246 C815,246 815,322 874,322" stroke="#B6302A" className="ant-bus-pulse" />
                <polyline points="864,315 875,322 864,329" stroke="#B6302A" />
              </g>

              <g transform="translate(892, 34)">
                <rect
                  x="0"
                  y="0"
                  width="432"
                  height="168"
                  fill="#EBF3FC"
                  stroke="rgba(21,73,154,0.2)"
                  strokeWidth="1"
                />
                <g transform="translate(28, 34)">
                  <polygon
                    points="0,32 48,8 96,32 48,56"
                    fill="#FFFFFF"
                    stroke="#0B1A33"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="0,32 48,56 48,96 0,72"
                    fill="#D6E7FB"
                    stroke="#0B1A33"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="48,56 96,32 96,72 48,96"
                    fill="#B4D2F7"
                    stroke="#0B1A33"
                    strokeWidth="1.2"
                  />
                </g>
                <text
                  x="152"
                  y="62"
                  fontSize="14"
                  fontWeight="600"
                  letterSpacing="0.06em"
                  fill="#0B192F"
                >
                  {isEn ? "WITNESSED ENERGIZATION" : "GARDU SIAP ENERGIZE"}
                </text>
                <text x="152" y="88" fontSize="13.5" fill="#243247">
                  {isEn
                    ? "100% IEC 61850, trip matrix & PLN"
                    : "Lulus uji proteksi IEC 61850, trip matrix,"}
                </text>
                <text x="152" y="108" fontSize="13.5" fill="#243247">
                  {isEn
                    ? "Hold-Point compliance on schedule."
                    : "dan saksi Hold-Point PLN tepat jadwal."}
                </text>
              </g>

              <g transform="translate(892, 238)">
                <rect
                  x="0"
                  y="0"
                  width="432"
                  height="168"
                  fill="#F6F5F0"
                  stroke="rgba(11,26,51,0.12)"
                  strokeWidth="1"
                />
                <g transform="translate(34, 34)">
                  <rect
                    x="8"
                    y="6"
                    width="72"
                    height="88"
                    fill="#FFFFFF"
                    stroke="#0B1A33"
                    strokeWidth="1.2"
                  />
                  <rect x="20" y="20" width="16" height="16" fill="none" stroke="#15499A" strokeWidth="1.5" />
                  <rect x="44" y="20" width="16" height="16" fill="none" stroke="#15499A" strokeWidth="1.5" />
                  <rect x="20" y="44" width="16" height="16" fill="none" stroke="#15499A" strokeWidth="1.5" />
                  <rect x="47" y="47" width="10" height="10" fill="#B6302A" />
                  <line x1="20" y1="74" x2="64" y2="74" stroke="#0B1A33" strokeWidth="1.2" />
                </g>
                <text
                  x="152"
                  y="62"
                  fontSize="14"
                  fontWeight="600"
                  letterSpacing="0.06em"
                  fill="#0B192F"
                >
                  {isEn ? "QR DOSSIER & CLIENT PORTAL" : "LAPORAN BER-QR & BAST"}
                </text>
                <text x="152" y="88" fontSize="13.5" fill="#243247">
                  {isEn
                    ? "QR verification code on every test"
                    : "Setiap lembar hasil uji berstempel QR"}
                </text>
                <text x="152" y="108" fontSize="13.5" fill="#243247">
                  {isEn
                    ? "sheet, archived in FieldOps Portal."
                    : "dan tersimpan permanen di Portal Klien."}
                </text>
              </g>
            </svg>
          </div>
        </section>

        {/* =================================================================
            4. NOTCHED FLAGSHIP DEPLOYMENT — Dealt Moment #2 (GPU photo reveal)
            ================================================================= */}
        <section className="ant-section ant-mb">
          <div className="lg:grid lg:grid-cols-12 lg:gap-x-[8px]">
            <div className="relative flex min-h-[460px] flex-col justify-end overflow-hidden bg-[#0B1A33] pt-24 text-white sm:grid sm:min-h-[560px] sm:grid-rows-2 sm:pt-0 lg:col-span-10 lg:col-start-2 lg:min-h-[739px]">
              <div className="absolute inset-0 row-span-2">
                <img
                  src="/assets/generated/img-69238ca7f2343e93.jpg"
                  alt="PLTS Terapung Cirata 145 MWac"
                  width={780}
                  height={490}
                  loading="lazy"
                  data-film-develop
                  className="ant-film-develop block h-full w-full object-cover"
                />
                <div aria-hidden="true" className="absolute inset-0 bg-[#071833]/48" />

                <svg
                  viewBox="0 0 151 110"
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-px -left-px h-auto w-[18%] sm:w-[15%]"
                >
                  <polygon points="0,0 151,0 0,110" fill="#FFFFFF" />
                </svg>

                <svg
                  viewBox="0 0 151 110"
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-px -bottom-px h-auto w-[18%] sm:w-[15%]"
                >
                  <polygon points="151,0 151,110 0,110" fill="#FFFFFF" />
                </svg>
              </div>

              <div className="relative z-10 grid items-start gap-y-5 px-5 pb-12 sm:row-start-2 sm:grid-cols-10 sm:gap-y-6 sm:px-8 sm:pb-16 lg:pb-[140px]">
                <h2 className="u-h3 text-white sm:col-span-6">
                  {isEn ? (
                    <>
                      CIRATA 145 MWAC
                      <br />
                      FLOATING SOLAR
                    </>
                  ) : (
                    <>
                      PLTS TERAPUNG
                      <br />
                      CIRATA 145 MWAC
                    </>
                  )}
                </h2>

                <div className="sm:col-span-4 lg:col-span-3 lg:col-start-7">
                  <p className="text-[15.5px] leading-[1.45] text-white/95 sm:text-[16px] sm:leading-[1.4]">
                    {isEn
                      ? "PT. PowerChina International Indonesia entrusted our engineers with onshore and offshore predictive maintenance at Southeast Asia's largest floating solar plant."
                      : "PT. PowerChina International Indonesia mempercayakan tim kami menjalankan pemeliharaan prediktif onshore dan offshore pada PLTS terapung terbesar di Asia Tenggara."}
                  </p>
                  <div className="mt-6 sm:mt-[32px]">
                    <AntoraBtn href="/proyek" variant="white-solid">
                      {isEn ? "View project portfolio" : "Lihat Portofolio Proyek"}
                    </AntoraBtn>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            5. "KEUNGGULAN KAMI" — 4 PILLARS ON DEEP MAGFLOW ELECTRICAL NAVY (#0A1B38)
            ================================================================= */}
        <section className="ant-mb relative overflow-hidden bg-[#0A1B38] py-16 text-white sm:py-[104px] lg:py-[148px]">
          <img
            src="/assets/generated/img-95ea868c93ba0fbe.jpg"
            alt=""
            aria-hidden="true"
            width={1280}
            height={1280}
            loading="lazy"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-22 mix-blend-luminosity contrast-125"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#0A1B38]/76" />

          <div className="ant-section relative z-10 lg:grid lg:grid-cols-12">
            <div className="mb-12 lg:col-span-4 lg:mb-0">
              <h2 className="u-h3 mb-6 text-white sm:mb-[40px]">
                {isEn ? "OUR EDGE" : "KEUNGGULAN KAMI"}
              </h2>
              <p className="mb-7 text-[16px] leading-[1.45] text-[#C7DCFA] sm:mb-[40px] sm:text-[18px] sm:leading-[1.4]">
                {isEn
                  ? "Magflow Elektrindo Persada executes high-voltage commissioning on schedule with our own calibrated test instruments and QR-verified field reports."
                  : "Magflow Elektrindo Persada mengeksekusi proyek tegangan tinggi tepat jadwal dengan armada alat uji milik sendiri dan laporan digital berstempel QR."}
              </p>
              <AntoraBtn href="/tc" variant="white-outline">
                {isEn ? "Explore Testing Hub" : "Pusat Pengujian"}
              </AntoraBtn>
            </div>

            <div className="lg:col-span-5 lg:col-start-8">
              {[
                {
                  j: isEn ? "CALIBRATED" : "TERKALIBRASI",
                  d: isEn
                    ? "In-house Omicron CMC 356, CPC 100 + TD1, Kocos ACTAS P260, and Megger instruments ready for immediate site dispatch."
                    : "Armada Omicron CMC 356, CPC 100 + TD1, Kocos ACTAS P260, dan Megger milik sendiri dengan kalibrasi aktif siap dimobilisasi.",
                },
                {
                  j: isEn ? "RELIABLE" : "ANDAL",
                  d: isEn
                    ? "65+ completed substation and industrial power projects with zero-accident HSE discipline alongside PLN, Siemens, and Pertamina."
                    : "65+ proyek gardu induk dan kelistrikan industri tuntas dengan disiplin K3 zero-accident bersama PLN, Siemens, dan Pertamina.",
                },
                {
                  j: isEn ? "TRACEABLE" : "TERVERIFIKASI",
                  d: isEn
                    ? "Every commissioning test sheet carries an official QR code linked to witness records and instrument serial numbers."
                    : "Setiap lembar hasil uji memiliki kode QR resmi yang membuktikan keaslian pengukuran, saksi lapangan, dan seri alat uji.",
                },
                {
                  j: isEn ? "AT ANY SCALE" : "SKALA PENUH",
                  d: isEn
                    ? "One engineering crew covering 20 kV factory switchgear and rooftop PV up to 500 kV extra-high-voltage switchyards."
                    : "Satu tim rekayasa mulai dari distribusi pabrik 20 kV dan PLTS atap hingga switchyard GITET 500 kV.",
                },
              ].map((item, idx, arr) => (
                <div
                  key={item.j}
                  className={`grid gap-y-2.5 border-t border-white/40 pt-5 sm:grid-cols-5 sm:gap-y-3 sm:pt-[24px] ${
                    idx === arr.length - 1 ? "pb-0" : "pb-9 sm:pb-12 lg:pb-[76px]"
                  }`}
                >
                  <h3 className="u-pilat-15 text-[#8AB8FF] sm:col-span-2 lg:col-span-1">{item.j}</h3>
                  <p className="text-[15px] leading-[1.45] text-white sm:col-span-3 sm:text-[16px] sm:leading-[1.4] lg:col-span-3 lg:col-start-3">
                    {item.d}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =================================================================
            6. "TERUJI DI BERBAGAI SEKTOR" (44px Mobile Tap-Safe Pill Controls)
            ================================================================= */}
        <section className="ant-mb">
          <div className="ant-section mb-8 flex flex-wrap items-center justify-between gap-4 sm:mb-[104px]">
            <h2 className="u-h3 text-[#0B192F] sm:w-8/12">
              {isEn ? "BUILT FOR EVERY SECTOR" : "TERUJI DI BERBAGAI SEKTOR"}
            </h2>
            <div className="flex items-center gap-[8px]">
              <button
                type="button"
                onClick={() => geser(trackSektorRef, -1)}
                aria-label={isEn ? "Previous sector" : "Sektor sebelumnya"}
                className="inline-flex h-[44px] w-[64px] items-center justify-center rounded-full border border-[#15499A] bg-transparent text-[#15499A] transition-[background-color,color,transform] duration-150 hover:bg-[#15499A] hover:text-white active:scale-[0.96] sm:h-[38px] sm:w-[81px]"
              >
                <PanahPanjang kiri />
              </button>
              <button
                type="button"
                onClick={() => geser(trackSektorRef, 1)}
                aria-label={isEn ? "Next sector" : "Sektor berikutnya"}
                className="inline-flex h-[44px] w-[64px] items-center justify-center rounded-full border border-[#15499A] bg-transparent text-[#15499A] transition-[background-color,color,transform] duration-150 hover:bg-[#15499A] hover:text-white active:scale-[0.96] sm:h-[38px] sm:w-[81px]"
              >
                <PanahPanjang />
              </button>
            </div>
          </div>

        <div
          ref={trackSektorRef}
          className="ant-no-scrollbar flex gap-[8px] overflow-x-auto"
        >
          {SEKTOR_MARQUEE.map((s) => (
            <Link
              key={s.id}
              href="/layanan"
              className="group w-[72vw] shrink-0 sm:w-[42vw] lg:w-[calc(25vw-6px)]"
            >
              <div className="mb-[16px] aspect-square w-full overflow-hidden bg-[#EBF3FC] outline-1 -outline-offset-1 outline-black/10">
                <img
                  src={s.img}
                  alt={isEn ? s.en : s.id}
                  width={900}
                  height={900}
                  loading="lazy"
                  className="ant-photo-zoom block h-full w-full object-cover"
                />
              </div>
              <p className="u-pilat-15 px-4 text-[#0B192F] transition-colors duration-200 group-hover:text-[#15499A] sm:px-0">
                {isEn ? s.en : s.id}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* =================================================================
          7. "DI LAPANGAN & GARDU INDUK" (3-Photo Field Collage + Film-Develop)
          ================================================================= */}
      <section className="ant-section ant-mb">
        <div className="mb-12 grid grid-cols-12 items-start border-t border-[#15499A]/16 pt-[24px] sm:mb-[104px]">
          <h2 className="u-h3 col-span-12 text-[#0B192F] sm:col-span-8 lg:col-span-7">
            {isEn ? (
              <>
                INSIDE OUR FIELD
                <br />
                OPERATIONS
              </>
            ) : (
              <>
                DI LAPANGAN &amp;
                <br />
                GARDU INDUK
              </>
            )}
          </h2>
          <div className="col-span-12 mt-6 sm:col-span-4 sm:mt-0 sm:justify-self-end lg:col-span-5">
            <AntoraBtn href="/tentang" variant="black-outline">
              {isEn ? "Company Profile" : "Profil Perusahaan"}
            </AntoraBtn>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-[4px] sm:gap-[8px] lg:h-[630px] lg:overflow-hidden">
          <div className="relative col-span-12 aspect-[1.3/1] overflow-hidden outline-1 -outline-offset-1 outline-black/10 sm:col-span-8 sm:row-span-2 lg:aspect-auto">
            <img
              src="/assets/generated/img-1442c51ec5df0d6a.jpg"
              alt="Gardu Induk 150 kV PLN Sukarame"
              width={1200}
              height={800}
              loading="lazy"
              data-film-develop
              className="ant-film-develop absolute inset-0 block h-full w-full object-cover"
            />
          </div>
          <div className="relative col-span-6 aspect-[1.3/1] overflow-hidden outline-1 -outline-offset-1 outline-black/10 sm:col-span-4 sm:col-start-9 lg:aspect-auto">
            <img
              src="/assets/generated/img-2d5e8b343abf1b48.jpg"
              alt="Pemasangan struktur dan modul PLTS lapangan oleh tim Magflow"
              width={1200}
              height={800}
              loading="lazy"
              data-film-develop
              className="ant-film-develop absolute inset-0 block h-full w-full object-cover"
            />
          </div>
          <div className="relative col-span-6 aspect-[1.3/1] overflow-hidden outline-1 -outline-offset-1 outline-black/10 sm:col-span-4 sm:col-start-9 lg:aspect-auto">
            <img
              src="/assets/generated/img-32ae3cdc287f6d2e.jpg"
              alt="Teknisi tegangan tinggi bekerja pada bushing transformator gardu induk"
              width={960}
              height={720}
              loading="lazy"
              data-film-develop
              className="ant-film-develop absolute inset-0 block h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* =================================================================
          8. RECENT PROJECTS SLIDER
          ================================================================= */}
      <section className="ant-section ant-mb overflow-hidden">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#15499A]/16 pt-[24px] sm:mb-[104px]">
          <h2 className="u-h3 text-[#0B192F]">{isEn ? "SELECTED PROJECTS" : "PEKERJAAN TERBARU"}</h2>
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:gap-6">
            <div className="flex items-center gap-[8px]">
              <button
                type="button"
                onClick={() => geser(trackProyekRef, -1)}
                aria-label={isEn ? "Previous project" : "Proyek sebelumnya"}
                className="inline-flex h-[44px] w-[64px] items-center justify-center rounded-full border border-[#15499A] text-[#15499A] transition-[background-color,color,transform] duration-150 hover:bg-[#15499A] hover:text-white active:scale-[0.96] sm:h-[38px] sm:w-[81px]"
              >
                <PanahPanjang kiri />
              </button>
              <button
                type="button"
                onClick={() => geser(trackProyekRef, 1)}
                aria-label={isEn ? "Next project" : "Proyek berikutnya"}
                className="inline-flex h-[44px] w-[64px] items-center justify-center rounded-full border border-[#15499A] text-[#15499A] transition-[background-color,color,transform] duration-150 hover:bg-[#15499A] hover:text-white active:scale-[0.96] sm:h-[38px] sm:w-[81px]"
              >
                <PanahPanjang />
              </button>
            </div>
            <Link
              href="/proyek"
              className="group inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium whitespace-nowrap text-[#15499A] sm:text-[16px]"
            >
              <span className="ant-draw-link">{isEn ? "View All Projects" : "Semua Proyek"}</span>
              <PanahKecil />
            </Link>
          </div>
        </div>

        <div
          ref={trackProyekRef}
          className="ant-no-scrollbar flex gap-[8px] overflow-x-auto"
        >
          {proyekSorotan.map((p) => {
            const t = isEn ? p.enText : p.idText;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => bukaProyek(p)}
                className="group flex w-[80vw] shrink-0 cursor-pointer flex-col text-left transition-transform duration-150 active:scale-[0.99] sm:w-[44vw] lg:w-[31%]"
              >
                <div className="relative mb-4 aspect-square w-full overflow-hidden bg-[#EBF3FC] outline-1 -outline-offset-1 outline-black/10 sm:mb-[24px]">
                  <img
                    src={p.img}
                    alt={t.title}
                    width={900}
                    height={900}
                    loading="lazy"
                    className="ant-photo-zoom block h-full w-full object-cover"
                  />
                  <span className="absolute top-0 left-0 bg-[#15499A] px-3.5 py-2.5 text-[12.5px] font-medium text-white tabular-nums sm:px-4 sm:py-3 sm:text-[13px]">
                    {p.client} · {p.year}
                  </span>
                </div>
                <h3 className="u-pilat-20 grow pt-1 pr-[4%] text-[#0B192F] transition-colors duration-150 group-hover:text-[#15499A] sm:pt-2 sm:pr-[8%]">
                  {t.title}
                </h3>
              </button>
            );
          })}
        </div>
      </section>

      {/* =================================================================
          9. VERIFIKASI QR (#verifikasi) & BORDERLESS PARTNER LOGOS
          ================================================================= */}
      <section id="verifikasi" className="ant-section ant-mb scroll-mt-20">
        <div className="grid items-start gap-8 border-t border-[#15499A]/16 pt-[24px] sm:gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="u-h3 text-[#0B192F]">
              {isEn ? (
                <>
                  QR-VERIFIED
                  <br />
                  TEST RECORDS
                </>
              ) : (
                <>
                  VERIFIKASI
                  <br />
                  HASIL UJI QR
                </>
              )}
            </h2>
            <p className="mt-4 max-w-md text-[15.5px] leading-[1.45] text-[#243247] sm:mt-6 sm:text-[16px]">
              {isEn
                ? "Project owners and PLN supervisors can verify the authenticity of every PT. Magflow Elektrindo Persada commissioning report and technician badge online."
                : "Pemilik proyek dan pengawas PLN dapat memeriksa langsung keaslian setiap laporan pengujian PT. Magflow Elektrindo Persada serta kartu identitas teknisi lapangan."}
            </p>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <VerifikasiLaporanPublik isEn={isEn} />
          </div>
        </div>

        <div className="mt-16 sm:mt-[140px] lg:mt-[208px]">
          <h3 className="u-pilat-15 mb-10 text-center text-[#15499A] sm:mb-[104px]">
            {isEn
              ? "TRUSTED BY UTILITIES, GLOBAL EPCS & INDUSTRIAL LEADERS"
              : "DIPERCAYA UTILITAS KELISTRIKAN, EPC GLOBAL & PEMILIK INDUSTRI"}
          </h3>

          <div className="grid grid-cols-2 items-center gap-x-6 gap-y-10 sm:grid-cols-4 sm:gap-x-12 sm:gap-y-20 lg:gap-x-[64px] lg:gap-y-[96px]">
            {MITRA_LIST.map((m) => (
              <div
                key={m.name}
                className="mx-auto flex aspect-[3/1] w-full max-w-[78%] items-center justify-center"
              >
                <img
                  src={m.img}
                  alt={m.name}
                  width={180}
                  height={60}
                  loading="lazy"
                  className="h-full max-h-[38px] w-full object-contain opacity-80 grayscale transition-[opacity,filter] duration-150 hover:opacity-100 hover:grayscale-0 sm:max-h-[40px]"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          10. PRE-FOOTER FULL-BLEED CTA
          ================================================================= */}
      <section className="relative grid min-h-[420px] overflow-hidden bg-[#0B1A33] px-5 pt-20 pb-14 sm:min-h-[640px] sm:px-8 sm:pt-[112px] sm:pb-16 lg:min-h-[780px] lg:grid-cols-12 lg:pt-[148px]">
        <img
          src="/assets/generated/img-13f06096ee3641a2.jpg"
          alt="Transformator daya dan struktur gardu induk tegangan tinggi"
          width={900}
          height={600}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#071833]/44" />

        <div className="relative z-10 lg:col-span-4 lg:col-start-2">
          <h2 className="u-h4 mb-7 max-w-sm text-white sm:mb-[40px]">
            {isEn
              ? "HAVE AN ENERGIZATION SCHEDULE TO HIT?"
              : "PUNYA TARGET TANGGAL ENERGIZE?"}
          </h2>
          <AntoraBtn href={waUrl} variant="white-solid" external>
            {isEn ? "Consult on WhatsApp" : "Konsultasi di WhatsApp"}
          </AntoraBtn>
        </div>
      </section>

      {/* Modal Detail Proyek dengan transisi masuk/keluar presisi */}
      {proyekDipilih && (
        <div
          role="dialog"
          aria-modal="true"
          data-state={modalTerbuka ? "open" : "closed"}
          aria-label={isEn ? proyekDipilih.enText.title : proyekDipilih.idText.title}
          onClick={tutupProyek}
          className="ant-overlay-backdrop fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-[#07152B]/75 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            data-state={modalTerbuka ? "open" : "closed"}
            className="ant-modal-panel max-h-[90vh] w-full max-w-2xl overflow-y-auto overscroll-contain border border-[#15499A] bg-white shadow-[0_32px_80px_-24px_rgba(7,21,43,0.65)]"
          >
            <div className="relative aspect-[16/10] bg-[#0B1A33]">
              <img
                src={proyekDipilih.img}
                alt={isEn ? proyekDipilih.enText.title : proyekDipilih.idText.title}
                width={960}
                height={600}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={tutupProyek}
                aria-label={isEn ? "Close project dialog" : "Tutup detail proyek"}
                className="absolute top-0 right-0 grid h-12 w-12 place-items-center bg-white text-xl text-[#0B192F] transition-[background-color,transform] duration-150 hover:bg-[#EBF3FC] active:scale-[0.95]"
              >
                ×
              </button>
            </div>
            <div className="p-6 sm:p-8">
              <p className="text-[14px] font-medium text-[#15499A] tabular-nums">
                {proyekDipilih.client} · {proyekDipilih.year}
              </p>
              <h3 className="u-pilat-20 mt-2 text-[#0B192F]">
                {isEn ? proyekDipilih.enText.title : proyekDipilih.idText.title}
              </h3>
              <p className="mt-4 text-[16px] leading-[1.5] text-[#243247]">
                {isEn ? proyekDipilih.enText.desc : proyekDipilih.idText.desc}
              </p>
              <div className="mt-8 flex justify-end border-t border-[#15499A]/15 pt-6">
                <AntoraBtn
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `Halo PT. Magflow Elektrindo Persada, saya ingin berkonsultasi untuk proyek serupa "${proyekDipilih.idText.title}".`,
                  )}`}
                  variant="black-solid"
                  external
                >
                  {isEn ? "Discuss Similar Project" : "Konsultasi Proyek Serupa"}
                </AntoraBtn>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </ShellSitus>
  );
}
