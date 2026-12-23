/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AntoraBtn, ShellSitus } from "./ShellSitus";
import { useBahasa } from "./BahasaContext";
import { Kisah3D } from "./Kisah3D";
import { Panah, TautanPanah } from "./Bagian";
import { KartuPanduan } from "./HalamanInfo";
import { FOTO_3D } from "./isi-layanan";
import { PANDUAN } from "./isi-panduan";
import { KabarLapangan } from "./IsiBerkala";
import { PanduKebutuhan } from "./PanduKebutuhan";
import { PetaProyek } from "./PetaProyek";
import { MITRA_LIST, PROYEK_LIST, WA_NUMBER, type ProyekItem } from "./data";
import type { IsiSitus, KontenSitus } from "@/lib/server/situs-konten";

const SEKTOR_MARQUEE = [
  {
    href: "/layanan/gardu-induk",
    img: "/assets/generated/img-13f06096ee3641a2.jpg",
    id: "Gardu Induk 70–500 kV",
    en: "70–500 kV Substations",
  },
  {
    href: "/layanan/plts",
    img: "/assets/generated/img-69238ca7f2343e93.jpg",
    id: "PLTS Skala Besar",
    en: "Utility-Scale Solar PV",
  },
  {
    href: "/layanan/instalasi-listrik",
    img: "/assets/generated/img-c5772c64764fdec8.jpg",
    id: "Panel MV/LV & Proteksi",
    en: "MV/LV Switchgear & Relays",
  },
  {
    href: "/sektor#manufaktur",
    img: "/assets/generated/img-5272f6841272ec39.jpg",
    id: "Manufaktur & Kawasan Industri",
    en: "Industrial Manufacturing",
  },
  {
    href: "/layanan/pemeliharaan",
    img: "/assets/generated/img-95ea868c93ba0fbe.jpg",
    id: "Perbaikan Besar Trafo Daya",
    en: "Power Transformer Overhaul",
  },
  {
    href: "/layanan/otomasi-gardu",
    img: "/assets/generated/img-347402af3b67d3ea.jpg",
    id: "Otomasi Gardu",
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

export function BerandaUtama({ konten, proyekList = PROYEK_LIST, sorotanCms = [], kabar = [] }: { konten?: KontenSitus; proyekList?: ProyekItem[]; sorotanCms?: string[]; kabar?: IsiSitus[] }) {
  const { isEn } = useBahasa();
  const akarRef = useRef<HTMLDivElement>(null);
  const videoHeroRef = useRef<HTMLVideoElement>(null);
  const [videoJalan, setVideoJalan] = useState(false);
  const statementRef = useRef<HTMLParagraphElement>(null);
  const trackSektorRef = useRef<HTMLDivElement>(null);
  const trackProyekRef = useRef<HTMLDivElement>(null);

  // 100% automatic muted background video playback across desktop & mobile (zero manual Play button)
  useEffect(() => {
    const v = videoHeroRef.current;
    if (!v) return;
    let terlihat = true;
    const tampilkan = () => setVideoJalan(true);
    const putarOtomatis = () => {
      if (!terlihat) return;
      v.defaultMuted = true;
      v.muted = true;
      v.playsInline = true;
      if (v.paused) {
        void v.play().catch(() => {});
      }
    };
    putarOtomatis();
    if (!v.paused && v.readyState >= 3) tampilkan();
    v.addEventListener("playing", tampilkan);
    // Berhenti begitu hero lewat dari layar, supaya gulir di HP tetap ringan.
    const io = new IntersectionObserver(([e]) => {
      terlihat = e.isIntersecting;
      if (terlihat) putarOtomatis();
      else v.pause();
    });
    io.observe(v);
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
      io.disconnect();
      v.removeEventListener("playing", tampilkan);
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

  const nomorWa = konten?.kontak.wa || WA_NUMBER;
  const waUrl = `https://wa.me/${nomorWa}?text=${encodeURIComponent(
    isEn
      ? "Hello PT. Magflow Elektrindo Persada, I would like to consult on a substation, Testing & Commissioning, or solar PV project."
      : "Halo PT. Magflow Elektrindo Persada, saya ingin berkonsultasi mengenai proyek gardu induk, pengujian dan komisioning, atau PLTS.",
  )}`;

  const proyekSorotan = [...sorotanCms, ...ID_SOROTAN].slice(0, Math.max(4, sorotanCms.length)).map((id) => proyekList.find((p) => p.id === id)!).filter(
    Boolean,
  );

  const kalimatTesis = konten ? (isEn ? konten.pernyataan.en : konten.pernyataan.id) : isEn
    ? "PT. Magflow Elektrindo Persada executes 70–500 kV substation installations, calibrated IEC and SPLN protection testing, and industrial solar plants across Indonesia on schedule."
    : "PT. Magflow Elektrindo Persada melaksanakan instalasi gardu induk 70–500 kV, pengujian proteksi terkalibrasi standar IEC dan SPLN, serta pembangkit surya industri di seluruh Indonesia tepat jadwal.";
  const h = konten?.hero;
  const videoSendiri = h?.video && h.video !== "/assets/hero-gardu.mp4" ? h.video : undefined;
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
        {/* Setinggi dua layar: hero menempel hanya sampai tertutup panel biru, lalu ikut tergulir pergi.
            Tanpa batas ini hero tinggal di belakang seluruh halaman dan mengintip saat digulir cepat di HP. */}
        <div className="relative z-0 -mb-[100svh] h-[200svh]">
        <section className="on-hero sticky top-0 z-0 flex h-[100svh] w-full flex-col justify-end overflow-hidden bg-black text-white">
          {/* Gambar bingkai pertama tampil lebih dulu dan sudah pas; video baru muncul di atasnya setelah benar-benar berputar. */}
          {(!h || h.poster) && <img src={h?.poster ?? "/assets/hero-gardu.jpg"} alt="" fetchPriority="high" className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center" />}
          <video
            ref={videoHeroRef}
            src={videoSendiri}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ${videoJalan ? "opacity-100" : "opacity-0"}`}
          >
            {!videoSendiri && (
              <>
                {/* HP tegak hanya memperlihatkan bagian tengah, jadi berkasnya cukup bagian itu. */}
                <source media="(max-aspect-ratio: 2/3)" src="/assets/hero-gardu-hp.mp4" type="video/mp4" />
                <source src="/assets/hero-gardu.mp4" type="video/mp4" />
              </>
            )}
          </video>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/25 to-black/80" />

          <div className="relative z-10 mx-auto w-full max-w-[1264px] px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:pb-9">
            <h1 className="on-judul max-w-[13ch] text-[44px] leading-[1.02] font-light tracking-[-0.02em] sm:text-[64px] lg:text-[84px]">
              {(h ? (isEn ? h.judul_en : h.judul_id).split("\n") : isEn ? ["The power layer", "for Indonesia’s grid."] : ["Lapisan daya", "untuk jaringan Indonesia."]).map((baris, i) => (
                <span key={baris} className="ant-line-mask block">
                  <span className="ant-line-inner block" style={{ animationDelay: `${i * 90}ms` }}>
                    {baris}
                  </span>
                </span>
              ))}
            </h1>
            <div className="ant-hero-follow mt-10 flex flex-col gap-5 sm:mt-16 sm:flex-row sm:items-end sm:justify-between">
              <p className="max-w-[380px] text-[15px] leading-[1.5] text-white/80 sm:text-[16px]">
                {h ? (isEn ? h.sub_en : h.sub_id) : isEn
                  ? "Substations up to 500 kV, calibrated protection testing, and industrial solar — delivered on schedule across Indonesia."
                  : "Gardu induk hingga 500 kV, pengujian proteksi terkalibrasi, dan PLTS industri — selesai tepat jadwal di seluruh Indonesia."}
              </p>
              <Link
                href={h?.kartu_tautan || "/tc"}
                className="group block w-full max-w-[340px] rounded-[14px] bg-[#2560F0] p-4 text-white transition-transform duration-300 hover:-translate-y-0.5"
              >
                <span className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.08em] uppercase">
                  <span className="size-1.5 rounded-full bg-white" /> {h ? (isEn ? h.kartu_judul_en : h.kartu_judul_id) : isEn ? "Explore testing" : "Lihat pengujian"}
                </span>
                <span className="mt-2 block text-[15.5px] leading-[1.4] text-white/90">
                  {h ? (isEn ? h.kartu_isi_en : h.kartu_isi_id) : isEn ? "Every device checked before it goes live." : "Setiap peralatan dicek sebelum dinyalakan."}
                </span>
              </Link>
            </div>
          </div>
        </section>
        </div>

        {/* Panel pernyataan biru yang naik menutupi hero saat digulir (gaya panel ON.energy) */}
        <div className="relative z-10">
          <section className="on-panel rounded-t-[18px] bg-[#2560F0] px-7 pt-[30vh] pb-12 text-white sm:px-12 sm:pb-16 lg:px-10 lg:pt-[38vh]">
            <div className="mx-auto w-full max-w-[1200px]">
            <p ref={statementRef} className="max-w-[1000px] text-[26px] leading-[1.18] font-light tracking-[-0.01em] sm:text-[38px] lg:text-[52px]">
              {daftarKataTesis.map((kata, idx) => (
                <span key={`${kata}-${idx}`} className="ant-word">
                  {kata}
                  {idx < daftarKataTesis.length - 1 ? " " : ""}
                </span>
              ))}
            </p>
            </div>
          </section>
          <div className="relative bg-white">
        {/* =================================================================
            2. GROUPED LINK CARDS + Dealt Moment #1 (word-highlight Statement)
            ================================================================= */}
        <section id="intro" className="ant-section ant-mb scroll-mt-24 pt-12 sm:pt-16 lg:pt-20">
          <div className="mb-10 grid items-start gap-5 sm:mb-14 sm:gap-8 lg:grid-cols-12">
            <h2 data-muncul className="u-h3 text-[#0B192F] lg:col-span-7">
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
            <p className="text-[16px] leading-[1.5] text-[#0B192F]/75 lg:col-span-5 lg:col-start-8 lg:max-w-[460px] lg:justify-self-end">
              {isEn
                ? "One accountable team from installation to energize: our own engineers, our own calibrated test fleet, and digital reports your auditors can verify."
                : "Satu tim yang bertanggung jawab dari instalasi sampai listrik menyala: engineer sendiri, alat uji terkalibrasi sendiri, dan laporan digital yang siap diperiksa auditor Anda."}
            </p>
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
                  href="/layanan/gardu-induk"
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
                        ? "Testing & Commissioning"
                        : "Pengujian & Komisioning"}
                    </h3>
                  </div>
                  <p className="text-[15px] leading-[1.5] text-[#243247]">
                    {isEn
                      ? "We make sure transformers, breakers and protection work properly, so your site switches on safely and on time."
                      : "Kami pastikan trafo, pemutus, dan sistem proteksi bekerja benar, agar fasilitas Anda menyala aman dan tepat waktu."}
                  </p>
                  <span className="mt-auto flex items-center gap-[10px] pt-[32px] text-[15px] leading-[22px] font-medium text-[#15499A]">
                    <span className="ant-draw-link">
                      {isEn ? "Learn more" : "Selengkapnya"}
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
        <Kisah3D isEn={isEn} label={["Cara kami bekerja", "How we deliver"]} foto={FOTO_3D.gardu} />

        {/* =================================================================
            4. NOTCHED FLAGSHIP DEPLOYMENT — Dealt Moment #2 (GPU photo reveal)
            ================================================================= */}
        <section className="ant-section ant-mb pt-12 sm:pt-16 lg:pt-20">
          <div className="lg:grid lg:grid-cols-12 lg:gap-x-[8px]">
            <div data-muncul className="relative flex min-h-[460px] flex-col justify-end overflow-hidden bg-[#0B1A33] pt-24 text-white sm:grid sm:min-h-[560px] sm:grid-rows-2 sm:pt-0 lg:col-span-10 lg:col-start-2 lg:min-h-[739px]">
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
                <h2 data-muncul className="u-h3 text-white sm:col-span-6">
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
                      : "PT. PowerChina International Indonesia mempercayakan tim kami menjalankan pemeliharaan prediktif, di darat dan di atas air, pada PLTS terapung terbesar di Asia Tenggara."}
                  </p>
                  <div className="mt-6 sm:mt-[32px]">
                    <AntoraBtn href="/proyek/cirata" variant="white-solid">
                      {isEn ? "See the project" : "Lihat proyeknya"}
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
        <section className="ant-mb relative overflow-hidden bg-[#0B1A33] py-16 text-white sm:py-20 lg:py-24">
          <img
            src="/assets/generated/img-e58d3287bac51485.jpg"
            alt=""
            aria-hidden="true"
            width={1200}
            height={750}
            loading="lazy"
            className="absolute inset-y-0 right-0 h-full w-full object-cover opacity-35 lg:w-[62%]"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B1A33] via-[#0B1A33]/92 to-[#0B1A33]/55" />

          <div className="ant-section relative z-10 lg:grid lg:grid-cols-12 lg:items-center lg:gap-x-8">
            <div className="mb-10 lg:col-span-4 lg:mb-0">
              <h2 data-muncul className="u-h3 mb-5 text-white sm:mb-6">
                {isEn ? "Our Edge" : "Keunggulan Kami"}
              </h2>
              <p className="mb-7 text-[16px] leading-[1.5] text-[#C7DCFA] sm:mb-8 sm:text-[17px]">
                {isEn
                  ? "One team from design to switch-on, so you deal with fewer parties and fewer delays."
                  : "Satu tim dari perencanaan sampai listrik menyala, dengan satu penanggung jawab dan jadwal yang lebih terkendali."}
              </p>
              <AntoraBtn href="/layanan" variant="white-outline">
                {isEn ? "Our services" : "Lihat layanan"}
              </AntoraBtn>
            </div>

            <div className="grid gap-px overflow-hidden rounded-[14px] border border-white/12 bg-white/12 sm:grid-cols-2 lg:col-span-7 lg:col-start-6">
              {[
                {
                  j: isEn ? "Own equipment" : "Peralatan sendiri",
                  d: isEn
                    ? "Our own test equipment, ready to mobilise, so work isn't held up waiting for rentals."
                    : "Alat uji milik sendiri yang siap dikirim ke lokasi, sehingga jadwal Anda tetap terjaga.",
                },
                {
                  j: isEn ? "Reliable" : "Andal",
                  d: isEn
                    ? "65+ projects delivered with PLN, Siemens and Pertamina, with zero accidents."
                    : "65+ proyek tuntas bersama PLN, Siemens, dan Pertamina tanpa kecelakaan kerja.",
                },
                {
                  j: isEn ? "Clear reporting" : "Laporan jelas",
                  d: isEn
                    ? "Daily progress and complete test reports, so you always know where your project stands."
                    : "Progres harian dan laporan uji lengkap, sehingga Anda selalu tahu perkembangan proyek.",
                },
                {
                  j: isEn ? "Any scale" : "Segala skala",
                  d: isEn
                    ? "From factory panels and rooftop solar to the largest national-grid substations."
                    : "Dari panel pabrik dan PLTS atap sampai gardu induk jaringan nasional.",
                },
              ].map((item, idx) => (
                <div key={item.j} className="bg-[#0B1A33]/80 p-6 backdrop-blur-sm sm:p-7">
                  <p className="text-[12px] font-semibold tabular-nums text-white/40">0{idx + 1}</p>
                  <h3 className="mt-3 text-[18px] font-medium text-white">{item.j}</h3>
                  <p className="mt-2 text-[14.5px] leading-[1.5] text-white/72">{item.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =================================================================
            6. "TERUJI DI BERBAGAI SEKTOR" (44px Mobile Tap-Safe Pill Controls)
            ================================================================= */}
        <section className="ant-mb">
          <div className="ant-section mb-8 flex flex-wrap items-center justify-between gap-4 sm:mb-14">
            <h2 data-muncul className="u-h3 text-[#0B192F] sm:w-8/12">
              {isEn ? "Built for Every Sector" : "Teruji di Berbagai Sektor"}
            </h2>
            <div className="flex items-center gap-[8px]">
              <button
                type="button"
                onClick={() => geser(trackSektorRef, -1)}
                aria-label={isEn ? "Previous sector" : "Sektor sebelumnya"}
                className="inline-flex h-[44px] w-[64px] items-center justify-center rounded-[10px] border border-[#15499A] bg-transparent text-[#15499A] transition-[background-color,color,transform] duration-150 hover:bg-[#15499A] hover:text-white active:scale-[0.96] sm:h-[38px] sm:w-[81px]"
              >
                <PanahPanjang kiri />
              </button>
              <button
                type="button"
                onClick={() => geser(trackSektorRef, 1)}
                aria-label={isEn ? "Next sector" : "Sektor berikutnya"}
                className="inline-flex h-[44px] w-[64px] items-center justify-center rounded-[10px] border border-[#15499A] bg-transparent text-[#15499A] transition-[background-color,color,transform] duration-150 hover:bg-[#15499A] hover:text-white active:scale-[0.96] sm:h-[38px] sm:w-[81px]"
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
              href={s.href}
              className="group w-[72vw] shrink-0 sm:w-[42vw] lg:w-[calc(25vw-6px)]"
            >
              <div className="mb-[16px] aspect-square w-full overflow-hidden rounded-[14px] bg-[#EBF3FC] outline-1 -outline-offset-1 outline-black/10">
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

      <PetaProyek proyekList={proyekList} />

      {/* =================================================================
          7. "DI LAPANGAN & GARDU INDUK" (3-Photo Field Collage + Film-Develop)
          ================================================================= */}
      <section className="ant-section ant-mb">
        <div className="mb-12 grid grid-cols-12 items-start border-t border-[#15499A]/16 pt-[24px] sm:mb-14">
          <h2 data-muncul className="u-h3 col-span-12 text-[#0B192F] sm:col-span-8 lg:col-span-7">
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
          <div className="relative col-span-12 aspect-[1.3/1] overflow-hidden rounded-[14px] outline-1 -outline-offset-1 outline-black/10 sm:col-span-8 sm:row-span-2 lg:aspect-auto">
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
          <div className="relative col-span-6 aspect-[1.3/1] overflow-hidden rounded-[14px] outline-1 -outline-offset-1 outline-black/10 sm:col-span-4 sm:col-start-9 lg:aspect-auto">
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
          <div className="relative col-span-6 aspect-[1.3/1] overflow-hidden rounded-[14px] outline-1 -outline-offset-1 outline-black/10 sm:col-span-4 sm:col-start-9 lg:aspect-auto">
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
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#15499A]/16 pt-[24px] sm:mb-14">
          <h2 data-muncul className="u-h3 text-[#0B192F]">{isEn ? "Selected Projects" : "Pekerjaan Terbaru"}</h2>
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:gap-6">
            <div className="flex items-center gap-[8px]">
              <button
                type="button"
                onClick={() => geser(trackProyekRef, -1)}
                aria-label={isEn ? "Previous project" : "Proyek sebelumnya"}
                className="inline-flex h-[44px] w-[64px] items-center justify-center rounded-[10px] border border-[#15499A] text-[#15499A] transition-[background-color,color,transform] duration-150 hover:bg-[#15499A] hover:text-white active:scale-[0.96] sm:h-[38px] sm:w-[81px]"
              >
                <PanahPanjang kiri />
              </button>
              <button
                type="button"
                onClick={() => geser(trackProyekRef, 1)}
                aria-label={isEn ? "Next project" : "Proyek berikutnya"}
                className="inline-flex h-[44px] w-[64px] items-center justify-center rounded-[10px] border border-[#15499A] text-[#15499A] transition-[background-color,color,transform] duration-150 hover:bg-[#15499A] hover:text-white active:scale-[0.96] sm:h-[38px] sm:w-[81px]"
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
              <Link
                key={p.id}
                href={`/proyek/${p.id}`}
                className="group flex w-[80vw] shrink-0 cursor-pointer flex-col text-left transition-transform duration-150 active:scale-[0.99] sm:w-[44vw] lg:w-[31%]"
              >
                <div className="relative mb-4 aspect-square w-full overflow-hidden rounded-[14px] bg-[#EBF3FC] outline-1 -outline-offset-1 outline-black/10 sm:mb-[24px]">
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
              </Link>
            );
          })}
        </div>
      </section>

      {/* Jelajahi: dua halaman bergerak */}
      <section className="ant-section ant-mb">
        <h2 data-muncul className="u-h3 mb-10 max-w-[16ch] text-[#0B192F] sm:mb-14">
          {isEn ? "See how power works" : "Jelajahi sistem kelistrikan"}
        </h2>
        <div className="grid gap-5 lg:grid-cols-12">
          {[
            { href: "/di-dalam-trafo", img: "/assets/jelajah-trafo.webp", j: isEn ? "Inside a transformer" : "Di dalam trafo", d: isEn ? "See its parts and how it works in 3D." : "Kenali bagian dan cara kerjanya dalam 3D.", k: "lg:col-span-5" },
            { href: "/perjalanan-listrik", img: "/assets/jelajah-perjalanan.webp", j: isEn ? "Follow the power" : "Ikuti perjalanan listrik", d: isEn ? "From the power plant to the machines in your factory." : "Dari pembangkit sampai lini produksi Anda.", k: "lg:col-span-7" },
          ].map((x) => (
            <Link key={x.href} href={x.href} data-muncul className={`group relative isolate block h-[440px] overflow-hidden rounded-[18px] bg-[#0A1220] text-white sm:h-[560px] ${x.k}`}>
              <img src={x.img} alt="" loading="lazy" className="ant-photo-zoom absolute inset-0 -z-20 h-full w-full object-cover" />
              <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#071021] via-[#071021]/25 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 p-6 sm:p-9">
                <span>
                  <span className="block text-[28px] leading-[1.08] font-light tracking-[-0.015em] sm:text-[38px]">{x.j}</span>
                  <span className="mt-2 block text-[16px] leading-[1.5] text-white/80">{x.d}</span>
                </span>
                <Panah className="mb-2 scale-150 transition-transform duration-200 group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <KabarLapangan kabar={kabar} />

      <PanduKebutuhan />

      <section className="ant-section ant-mb">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 sm:mb-14">
          <h2 data-muncul className="u-h3 text-[#0B192F]">
            {isEn ? "Useful guides" : "Panduan untuk Anda"}
          </h2>
          <TautanPanah href="/panduan">{isEn ? "All guides" : "Semua panduan"}</TautanPanah>
        </div>
        <KartuPanduan isi={PANDUAN.slice(0, 3)} />
      </section>

      {/* =================================================================
          9. LOGO KLIEN
          ================================================================= */}
      <section id="verifikasi" className="ant-section ant-mb scroll-mt-20">
        <div className="border-t border-[#15499A]/16 pt-16 sm:pt-20">
          <h3 className="u-pilat-15 mb-10 text-center text-[#15499A] sm:mb-14">
            {isEn
              ? "Trusted by Utilities, Global EPCs & Industrial Leaders"
              : "Dipercaya PLN, Kontraktor Global & Pelaku Industri"}
          </h3>

          <div className="space-y-8 sm:space-y-12">
            {[MITRA_LIST.slice(0, 6), MITRA_LIST.slice(6)].map((baris, r) => (
              <div key={r} className={`mf-pita${r === 1 ? " mf-pita--balik" : ""}`}>
                {[0, 1].map((salinan) => (
                  <div key={salinan} className="mf-pita-isi" aria-hidden={salinan === 1 ? true : undefined}>
                    {[...baris, ...baris].map((m, i) => (
                      <img
                        key={`${m.name}-${i}`}
                        src={m.img}
                        alt={salinan === 0 && i < baris.length ? m.name : ""}
                        width={180}
                        height={60}
                        loading="lazy"
                        className="h-[44px] w-[150px] shrink-0 object-contain opacity-75 grayscale transition-[opacity,filter] duration-200 hover:opacity-100 hover:grayscale-0 sm:h-[52px] sm:w-[180px]"
                      />
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          10. PRE-FOOTER FULL-BLEED CTA
          ================================================================= */}
      <section className="relative flex min-h-[420px] items-center overflow-hidden bg-[#0B1A33] py-20 text-white sm:min-h-[500px] lg:min-h-[560px]">
        <img
          src="/assets/generated/img-13f06096ee3641a2.jpg"
          alt="Transformator daya dan struktur gardu induk tegangan tinggi"
          width={1200}
          height={800}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#071429]/82 via-[#071429]/55 to-[#071429]/25"
        />

        <div className="ant-section relative z-10">
          <div className="max-w-lg lg:ml-[8.333%]">
            <h2 className="u-h3 text-white">
              {isEn
                ? "Have an Energization Schedule to Hit?"
                : "Sudah Punya Target Operasi?"}
            </h2>
            <p className="mt-4 text-[16px] leading-[1.55] text-white/80">
              {isEn
                ? "Discuss substation installation, IEC/SPLN protection testing, or solar PV directly with our engineers."
                : "Diskusikan jadwal instalasi gardu, pengujian proteksi IEC/SPLN, atau PLTS langsung bersama tim engineer kami."}
            </p>
            <div className="mt-8">
              <AntoraBtn href={waUrl} variant="white-solid" external>
                {isEn ? "Consult on WhatsApp" : "Konsultasi di WhatsApp"}
              </AntoraBtn>
            </div>
          </div>
        </div>
      </section>
          </div>
        </div>
      </div>
    </ShellSitus>
  );
}
