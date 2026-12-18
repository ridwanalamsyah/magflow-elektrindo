/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AntoraBtn, ShellSitus } from "./ShellSitus";
import { useBahasa } from "./BahasaContext";
import { VerifikasiLaporanPublik } from "./FiturTc";
import { Gardu3DInteraktif } from "./Panggung3D";
import { MITRA_LIST, PROYEK_LIST, WA_NUMBER, type ProyekItem } from "./data";

const SEKTOR_MARQUEE = [
  {
    img: "/assets/generated/img-13f06096ee3641a2.jpg",
    id: "Gardu Induk 70–500 kV",
    en: "70–500 kV Substations",
  },
  {
    img: "/assets/generated/img-69238ca7f2343e93.jpg",
    id: "PLTS Skala Utilitas",
    en: "Utility-Scale Solar PV",
  },
  {
    img: "/assets/generated/img-c5772c64764fdec8.jpg",
    id: "Panel MV/LV & Proteksi",
    en: "MV/LV Switchgear & Relays",
  },
  {
    img: "/assets/generated/img-5272f6841272ec39.jpg",
    id: "Manufaktur & Kawasan Industri",
    en: "Industrial Manufacturing",
  },
  {
    img: "/assets/generated/img-95ea868c93ba0fbe.jpg",
    id: "Overhaul Trafo Daya",
    en: "Power Transformer Overhaul",
  },
  {
    img: "/assets/generated/img-347402af3b67d3ea.jpg",
    id: "SCADA & Otomasi Gardu",
    en: "SCADA & Substation Automation",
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

  // 100% automatic muted background video playback across desktop & mobile (zero manual Play button)
  useEffect(() => {
    const v = videoHeroRef.current;
    if (!v) return;
    const putarOtomatis = () => {
      v.defaultMuted = true;
      v.muted = true;
      v.playsInline = true;
      if (v.paused) {
        void v.play().catch(() => {});
      }
    };
    putarOtomatis();
    const saatVisibilitas = () => {
      if (document.visibilityState === "visible") putarOtomatis();
    };
    v.addEventListener("loadeddata", putarOtomatis);
    v.addEventListener("canplay", putarOtomatis);
    document.addEventListener("visibilitychange", saatVisibilitas);
    window.addEventListener("pointerdown", putarOtomatis, { passive: true, once: true });
    window.addEventListener("touchstart", putarOtomatis, { passive: true, once: true });
    window.addEventListener("scroll", putarOtomatis, { passive: true, once: true });
    return () => {
      v.removeEventListener("loadeddata", putarOtomatis);
      v.removeEventListener("canplay", putarOtomatis);
      document.removeEventListener("visibilitychange", saatVisibilitas);
      window.removeEventListener("pointerdown", putarOtomatis);
      window.removeEventListener("touchstart", putarOtomatis);
      window.removeEventListener("scroll", putarOtomatis);
    };
  }, []);

  // Dealt Moment 1 (rAF DOM word-highlight), Dealt Moment 2 (GPU photo reveal) & Mobile Touch-Focus Parity
  useEffect(() => {
    const el = statementRef.current;
    const words = Array.from(el?.querySelectorAll<HTMLElement>(".ant-word") ?? []);

    let rafId = 0;
    let ticking = false;
    const tulisKata = () => {
      ticking = false;
      const targetEl = statementRef.current;
      if (!targetEl || words.length === 0) return;
      const rect = targetEl.getBoundingClientRect();
      const vh = window.innerHeight || 844;
      const start = vh * 0.88;
      const end = vh * 0.34;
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
      { threshold: 0.12 },
    );
    fotos.forEach((f) => io.observe(f));

    // Pada layar sentuh (HP), aktifkan sorotan kartu & animasi garis bawah/panah otomatis saat kartu berada di zona baca tengah
    let ioSentuh: IntersectionObserver | null = null;
    if (window.matchMedia("(hover: none)").matches) {
      const kartuSentuh = Array.from(
        akarRef.current?.querySelectorAll<HTMLElement>("[data-touch-card]") ?? [],
      );
      if (kartuSentuh.length > 0) {
        ioSentuh = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              entry.target.classList.toggle("is-touch-focus", entry.isIntersecting);
            }
          },
          { rootMargin: "-28% 0px -28% 0px", threshold: 0.25 },
        );
        kartuSentuh.forEach((k) => ioSentuh?.observe(k));
      }
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", jadwalkan);
      window.removeEventListener("resize", jadwalkan);
      io.disconnect();
      ioSentuh?.disconnect();
    };
  }, [isEn]);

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
            1. HERO — Full-Screen 100svh on Mobile + Line-Masked Entrance + Video
            ================================================================= */}
        <section className="ant-mb relative flex min-h-[100svh] w-full flex-col justify-center overflow-hidden bg-[#0B1A33] text-white sm:min-h-dvh">
          <video
            ref={videoHeroRef}
            src="/assets/hero-gardu.mp4"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster="/assets/generated/img-e58d3287bac51485.jpg"
            aria-hidden="true"
            className="ant-hero-media pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#071833]/44"
          />

          <h1 className="u-hero relative z-10 mx-4 text-center text-white sm:mx-6 lg:mx-8">
            {(isEn
              ? ["High-Voltage Grid", "& Industrial Solar,", "On Schedule"]
              : ["Gardu Induk 500 kV", "& PLTS Industri,", "Tepat Jadwal"]
            ).map((baris) => (
              <span key={baris} className="ant-line-mask">
                <span className="ant-line-inner">{baris}</span>
              </span>
            ))}
          </h1>

          <div className="ant-hero-follow absolute inset-x-0 bottom-0 z-10 flex items-end justify-start p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6 lg:p-8">
            <AntoraBtn href="#intro" variant="white-outline" direction="down">
              {isEn ? "Explore" : "Jelajahi"}
            </AntoraBtn>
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
                  Reliable Power,
                  <br />
                  Verified to 500 kV
                </>
              ) : (
                <>
                  Daya Andal,
                  <br />
                  Teruji hingga 500 kV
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
                data-touch-card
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
                  data-touch-card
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
                  data-touch-card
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
            3. SEAMLESS ON.ENERGY X-RAY 3D HARDWARE STAGE (Identical on Mobile & Desktop)
            ================================================================= */}
        <section className="ant-mb bg-[#08152B] py-12 text-white sm:py-16 lg:py-24">
          <div className="ant-section">
            <div className="mb-8 grid items-end gap-5 sm:mb-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="mb-2.5 text-[11.5px] font-semibold tracking-[0.14em] text-[#8AB8FF] uppercase">
                  {isEn
                    ? "INTERACTIVE X-RAY ENGINEERING STAGE · 70–500 KV"
                    : "PANGGUNG REKAYASA 3D X-RAY · 70–500 KV"}
                </p>
                <h2 className="u-h3 text-white">
                  {isEn ? (
                    <>
                      Verified Energization
                      <br />
                      at Any Voltage Scale
                    </>
                  ) : (
                    <>
                      Komisioning Terukur
                      <br />
                      di Setiap Skala Tegangan
                    </>
                  )}
                </h2>
              </div>
              <p className="text-[15.5px] leading-[1.5] text-[#C7DCFA] lg:col-span-5">
                {isEn
                  ? "Inspect internal transformer windings, 3-phase SF6 breakers, IEC 61850 protection racks, and 145 MWac floating PV arrays with live test telemetry."
                  : "Inspeksi belitan inti trafo 500 kV, pemutus SF6 3-fasa, rak proteksi IEC 61850, hingga PLTS Terapung 145 MWac beserta telemetri uji lapangan."}
              </p>
            </div>

            <Gardu3DInteraktif isEn={isEn} modeAwal="gardu" varian="panggung" />

            {/* Alur Busbar Komisioning 3-Tahap yang Menyatu Langsung di Bawah Panggung 3D (Aktif di HP & Desktop) */}
            <div className="mt-6 grid gap-3 lg:mt-8 lg:grid-cols-11 lg:items-stretch lg:gap-0">
              <div className="border border-white/14 bg-white/[0.03] p-4 sm:p-5 lg:col-span-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-6 w-6 items-center justify-center bg-[#15499A] text-[11px] font-semibold text-white tabular-nums">
                    01
                  </span>
                  <span className="text-[11px] tracking-[0.1em] text-[#8AB8FF] uppercase">
                    70–500 KV &amp; PLTS
                  </span>
                </div>
                <h3 className="u-pilat-15 mt-3 text-white">
                  {isEn ? "Switchyard & Solar Erection" : "Instalasi Bay Gardu & PLTS"}
                </h3>
                <p className="mt-1.5 text-[13.5px] leading-[1.5] text-white/74">
                  {isEn
                    ? "Power transformers, 150 kV GIS, SF6 breakers, MV/LV switchgear, and IEEE 80 earthing."
                    : "Ereksi trafo daya, GIS 150 kV, PMT SF6, panel MV/LV industri, dan pembumian IEEE 80."}
                </p>
              </div>

              <div className="flex items-center justify-center py-0.5 lg:col-span-1 lg:py-0" aria-hidden="true">
                <svg viewBox="0 0 80 24" className="hidden h-6 w-full lg:block" fill="none">
                  <line x1="0" y1="12" x2="74" y2="12" stroke="#8AB8FF" strokeOpacity="0.28" strokeWidth="1.8" />
                  <line x1="0" y1="12" x2="74" y2="12" stroke="#8AB8FF" strokeWidth="1.8" className="ant-bus-pulse" />
                  <polyline points="67,6 75,12 67,18" stroke="#8AB8FF" strokeWidth="1.8" />
                </svg>
                <svg width="24" height="26" viewBox="0 0 24 26" className="lg:hidden" fill="none">
                  <line x1="12" y1="0" x2="12" y2="22" stroke="#8AB8FF" strokeOpacity="0.3" strokeWidth="1.8" />
                  <line x1="12" y1="0" x2="12" y2="22" stroke="#8AB8FF" strokeWidth="1.8" className="ant-bus-pulse" />
                  <polyline points="7,17 12,23 17,17" stroke="#8AB8FF" strokeWidth="1.8" />
                </svg>
              </div>

              <div className="border border-white/14 bg-white/[0.03] p-4 sm:p-5 lg:col-span-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-6 w-6 items-center justify-center bg-white text-[11px] font-semibold text-[#0B1A33] tabular-nums">
                    02
                  </span>
                  <span className="text-[11px] tracking-[0.1em] text-[#8AB8FF] uppercase">
                    IEC · SPLN · ITP
                  </span>
                </div>
                <h3 className="u-pilat-15 mt-3 text-white">
                  {isEn ? "Calibrated Primary & Relay Tests" : "Uji Primer & Injeksi Proteksi"}
                </h3>
                <p className="mt-1.5 text-[13.5px] leading-[1.5] text-white/74">
                  Omicron CPC 100 + TD1 · CMC 356 (IEC 61850) · Kocos ACTAS P260 · Megger DLRO 200
                </p>
              </div>

              <div className="flex items-center justify-center py-0.5 lg:col-span-1 lg:py-0" aria-hidden="true">
                <svg viewBox="0 0 80 24" className="hidden h-6 w-full lg:block" fill="none">
                  <line x1="0" y1="12" x2="74" y2="12" stroke="#8AB8FF" strokeOpacity="0.28" strokeWidth="1.8" />
                  <line x1="0" y1="12" x2="74" y2="12" stroke="#8AB8FF" strokeWidth="1.8" className="ant-bus-pulse" />
                  <polyline points="67,6 75,12 67,18" stroke="#8AB8FF" strokeWidth="1.8" />
                </svg>
                <svg width="24" height="26" viewBox="0 0 24 26" className="lg:hidden" fill="none">
                  <line x1="12" y1="0" x2="12" y2="22" stroke="#8AB8FF" strokeOpacity="0.3" strokeWidth="1.8" />
                  <line x1="12" y1="0" x2="12" y2="22" stroke="#8AB8FF" strokeWidth="1.8" className="ant-bus-pulse" />
                  <polyline points="7,17 12,23 17,17" stroke="#8AB8FF" strokeWidth="1.8" />
                </svg>
              </div>

              <div className="border border-[#8AB8FF]/32 bg-[#15499A]/22 p-4 sm:p-5 lg:col-span-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-6 w-6 items-center justify-center bg-[#8AB8FF] text-[11px] font-semibold text-[#08152B] tabular-nums">
                    03
                  </span>
                  <span className="text-[11px] tracking-[0.1em] text-[#CFE3FF] uppercase">
                    HOLD-POINT &amp; QR
                  </span>
                </div>
                <h3 className="u-pilat-15 mt-3 text-white">
                  {isEn ? "Energized Grid & QR Dossier" : "Gardu Siap Energize & Arsip QR"}
                </h3>
                <p className="mt-1.5 text-[13.5px] leading-[1.5] text-white/80">
                  {isEn
                    ? "100% PLN witness compliance; every test sheet stamped with verifiable QR in Client Portal."
                    : "Lulus saksi Hold-Point PLN tepat jadwal; tiap sertifikat uji berstempel QR di Portal Klien."}
                </p>
              </div>
            </div>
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
                      Cirata 145 MWac
                      <br />
                      Floating Solar
                    </>
                  ) : (
                    <>
                      PLTS Terapung
                      <br />
                      Cirata 145 MWac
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
                {isEn ? "Our Edge" : "Keunggulan Kami"}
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
                  j: isEn ? "Calibrated" : "Terkalibrasi",
                  d: isEn
                    ? "In-house Omicron CMC 356, CPC 100 + TD1, Kocos ACTAS P260, and Megger instruments ready for immediate site dispatch."
                    : "Armada Omicron CMC 356, CPC 100 + TD1, Kocos ACTAS P260, dan Megger milik sendiri dengan kalibrasi aktif siap dimobilisasi.",
                },
                {
                  j: isEn ? "Reliable" : "Andal",
                  d: isEn
                    ? "65+ completed substation and industrial power projects with zero-accident HSE discipline alongside PLN, Siemens, and Pertamina."
                    : "65+ proyek gardu induk dan kelistrikan industri tuntas dengan disiplin K3 zero-accident bersama PLN, Siemens, dan Pertamina.",
                },
                {
                  j: isEn ? "Traceable" : "Terverifikasi",
                  d: isEn
                    ? "Every commissioning test sheet carries an official QR code linked to witness records and instrument serial numbers."
                    : "Setiap lembar hasil uji memiliki kode QR resmi yang membuktikan keaslian pengukuran, saksi lapangan, dan seri alat uji.",
                },
                {
                  j: isEn ? "At Any Scale" : "Skala Penuh",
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
              {isEn ? "Built for Every Sector" : "Teruji di Berbagai Sektor"}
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
                Inside Our Field
                <br />
                Operations
              </>
            ) : (
              <>
                Di Lapangan &amp;
                <br />
                Gardu Induk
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
          <h2 className="u-h3 text-[#0B192F]">{isEn ? "Selected Projects" : "Pekerjaan Terbaru"}</h2>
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
                  QR-Verified
                  <br />
                  Test Records
                </>
              ) : (
                <>
                  Verifikasi
                  <br />
                  Hasil Uji QR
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
              ? "Trusted by Utilities, Global EPCs & Industrial Leaders"
              : "Dipercaya Utilitas Kelistrikan, EPC Global & Pemilik Industri"}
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
              ? "Have an Energization Schedule to Hit?"
              : "Punya Target Tanggal Energize?"}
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
