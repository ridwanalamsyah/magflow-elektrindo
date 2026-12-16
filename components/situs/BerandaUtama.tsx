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
    <svg width="11" height="9" viewBox="0 0 11 9" fill="none" aria-hidden>
      <path
        d="M0.5 4.5H10M10 4.5L6.25 0.75M10 4.5L6.25 8.25"
        stroke="currentColor"
        strokeWidth="1.25"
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
      aria-hidden
    >
      <path
        d="M0.5 4.5H29.75M29.75 4.5L26 0.75M29.75 4.5L26 8.25"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function BerandaUtama() {
  const { isEn } = useBahasa();
  const trackSektorRef = useRef<HTMLDivElement>(null);
  const trackProyekRef = useRef<HTMLDivElement>(null);
  const [proyekDipilih, setProyekDipilih] = useState<ProyekItem | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setProyekDipilih(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    isEn
      ? "Hello PT. Magflow Elektrindo Persada, I would like to consult on a substation, Testing & Commissioning, or solar PV project."
      : "Halo PT. Magflow Elektrindo Persada, saya ingin berkonsultasi mengenai proyek gardu induk, Testing & Commissioning, atau PLTS.",
  )}`;

  const proyekSorotan = ID_SOROTAN.map((id) => PROYEK_LIST.find((p) => p.id === id)!).filter(
    Boolean,
  );

  function geser(ref: React.RefObject<HTMLDivElement | null>, arah: -1 | 1) {
    if (!ref.current) return;
    ref.current.scrollBy({ left: arah * 390, behavior: "smooth" });
  }

  return (
    <ShellSitus heroPenuh>
      {/* =================================================================
          1. HERO (1:1 Antora section.Hero: 100% Real Drone Substation Photo,
             rgba(0,0,0,0.3) flat screen, centered 114px uppercase H1,
             ONLY bottom-left "Jelajahi | ↓" split button, 208px bottom margin)
          ================================================================= */}
      <section className="ant-mb relative flex min-h-screen w-full flex-col justify-center overflow-hidden bg-black text-white">
        <img
          src="/assets/generated/img-e58d3287bac51485.jpg"
          alt={
            isEn
              ? "Aerial view of a high-voltage PLN substation commissioned by Magflow"
              : "Foto udara gardu induk tegangan tinggi PLN yang ditangani Magflow"
          }
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-black/32"
        />

        <h1 className="u-hero relative z-10 mx-4 text-center text-white sm:mx-6 lg:mx-8">
          {isEn ? (
            <>
              HIGH-VOLTAGE
              <br />
              GRID &amp; SOLAR
              <br />
              ON SCHEDULE
            </>
          ) : (
            <>
              GARDU INDUK
              <br />
              500 KV &amp; PLTS
              <br />
              TEPAT JADWAL
            </>
          )}
        </h1>

        <div className="absolute inset-x-0 bottom-0 z-10 p-4 sm:p-6 lg:p-8">
          <AntoraBtn href="#intro" variant="white-outline" direction="down">
            {isEn ? "Explore" : "Jelajahi"}
          </AntoraBtn>
        </div>
      </section>

      {/* =================================================================
          2. GROUPED LINK CARDS (1:1 Antora section#intro:
             Left 50px H2 + Right-aligned 18px paragraph, 80px gap,
             PLTS group [1 #F7F5F0 card] + 48px gap + TEGANGAN TINGGI group [2 #EBF5FA cards],
             ZERO images inside cards, ZERO numbered eyebrows)
          ================================================================= */}
      <section id="intro" className="ant-section ant-mb scroll-mt-20">
        <div className="mb-14 grid items-start gap-8 sm:mb-[80px] lg:grid-cols-12">
          <h2 className="u-h3 lg:col-span-7">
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
            <p className="text-[18px] leading-[1.35] text-black">
              {isEn
                ? "Magflow executes 70–500 kV substation installations, calibrated IEC/SPLN protection testing, and industrial solar plants across Indonesia without schedule slippage."
                : "Magflow melaksanakan instalasi gardu induk 70–500 kV, pengujian proteksi terkalibrasi standar IEC/SPLN, serta pembangkit surya industri di seluruh Indonesia tepat jadwal."}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-10 lg:flex-row lg:gap-[48px]">
          {/* Group 1: PLTS / Solar (flex: 1, #F7F5F0 Sand) */}
          <div className="flex flex-col lg:flex-1">
            <div className="mb-[20px] flex items-center gap-[8px] text-black/50">
              <svg
                width="24"
                height="24"
                viewBox="0 0 28 28"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
                aria-hidden
              >
                <circle cx="14" cy="14" r="5" />
                <path d="M14 3v3.5M14 21.5V25M3 14h3.5M21.5 14H25M6.2 6.2l2.5 2.5M19.3 19.3l2.5 2.5M21.8 6.2l-2.5 2.5M8.7 19.3l-2.5 2.5" />
              </svg>
              <span className="u-pilat-20 leading-[24px]">{isEn ? "Solar" : "Energi Surya"}</span>
            </div>

            <Link
              href="/kalkulator"
              className="ant-card-sand flex flex-1 flex-col p-[24px] text-black lg:min-h-[300px]"
            >
              <div className="mb-8 lg:mb-[58px] lg:min-h-[48px]">
                <h3 className="u-pilat-20 leading-[24px]">
                  {isEn
                    ? "Industrial & Floating Solar PV"
                    : "PLTS Industri & Terapung 145 MWac"}
                </h3>
              </div>
              <p className="text-[15px] leading-[22px] text-[#333333]">
                {isEn
                  ? "Turns factory rooftops and utility reservoirs into dependable clean power, from 500 kWp industrial arrays to Cirata 145 MWac predictive maintenance."
                  : "Instalasi PLTS atap kawasan industri, sistem hybrid terpencil, hingga pemeliharaan prediktif PLTS Terapung Cirata 145 MWac."}
              </p>
              <span className="mt-auto flex items-center gap-[10px] pt-[32px] text-[15px] leading-[22px]">
                <span className="underline underline-offset-[3px]">
                  {isEn ? "Learn more" : "Pelajari lebih lanjut"}
                </span>
                <PanahKecil />
              </span>
            </Link>
          </div>

          {/* Group 2: Power / High-Voltage (flex: 2, 2 cards with 16px gap, #EBF5FA Ice) */}
          <div className="flex flex-col lg:flex-[2]">
            <div className="mb-[20px] flex items-center gap-[8px] text-black/50">
              <svg
                width="24"
                height="24"
                viewBox="0 0 28 28"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
                aria-hidden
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
                className="ant-card-ice flex flex-1 flex-col p-[24px] text-black lg:min-h-[300px]"
              >
                <div className="mb-8 lg:mb-[58px] lg:min-h-[48px]">
                  <h3 className="u-pilat-20 leading-[24px]">
                    {isEn ? "70–500 kV Substations & GIS" : "Gardu Induk & GIS 70–500 kV"}
                  </h3>
                </div>
                <p className="text-[15px] leading-[22px] text-[#333333]">
                  {isEn
                    ? "Pairs engineering discipline with utility compliance for bay erections, power transformers, 150 kV GIS, and 500 kV IEEE 80 earthing grids."
                    : "Ereksi bay baru, instalasi trafo daya, GIS 150 kV perkotaan, panel MV/LV industri, hingga pembumian IEEE 80 pada GITET 500 kV."}
                </p>
                <span className="mt-auto flex items-center gap-[10px] pt-[32px] text-[15px] leading-[22px]">
                  <span className="underline underline-offset-[3px]">
                    {isEn ? "Learn more" : "Pelajari lebih lanjut"}
                  </span>
                  <PanahKecil />
                </span>
              </Link>

              <Link
                href="/tc"
                className="ant-card-ice flex flex-1 flex-col p-[24px] text-black lg:min-h-[300px]"
              >
                <div className="mb-8 lg:mb-[58px] lg:min-h-[48px]">
                  <h3 className="u-pilat-20 leading-[24px]">
                    {isEn
                      ? "Testing, Protection & QR Reports"
                      : "Testing, Proteksi & Sertifikat QR"}
                  </h3>
                </div>
                <p className="text-[15px] leading-[22px] text-[#333333]">
                  {isEn
                    ? "Delivers witnessed primary-secondary testing, IEC 61850 relay commissioning, and QR-verified reports using calibrated Omicron and Kocos fleets."
                    : "Pengujian primer-sekunder, proteksi relay IEC 61850, dan timing PMT memakai Omicron & Kocos terkalibrasi dengan laporan ber-QR."}
                </p>
                <span className="mt-auto flex items-center gap-[10px] pt-[32px] text-[15px] leading-[22px]">
                  <span className="underline underline-offset-[3px]">
                    {isEn ? "Learn more" : "Pelajari lebih lanjut"}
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
             (1:1 Antora Section 3: Pure white ground, 104px margin below H2,
             refined isometric line-art illustration branching into #EBF5FA & #F7F5F0)
          ================================================================= */}
      <section className="ant-section ant-mb">
        <div className="mb-14 grid lg:mb-[104px] lg:grid-cols-12">
          <h2 className="u-h3 lg:col-span-8">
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

        <div className="overflow-x-auto">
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
            {/* STAGE 1: Isometric High-Voltage Transmission Tower & Switchyard */}
            <g transform="translate(36, 70)">
              {/* Isometric concrete plinth */}
              <polygon
                points="120,210 230,155 305,192 195,247"
                fill="#F3F4F6"
                stroke="#111111"
                strokeWidth="1.2"
              />
              <polygon
                points="120,210 195,247 195,260 120,223"
                fill="#E5E7EB"
                stroke="#111111"
                strokeWidth="1.2"
              />
              <polygon
                points="195,247 305,192 305,205 195,260"
                fill="#D1D5DB"
                stroke="#111111"
                strokeWidth="1.2"
              />
              {/* Lattice Transmission Tower */}
              <g stroke="#111111" strokeWidth="1.3" fill="none">
                <path d="M160,205 L182,42 L198,42 L220,205" />
                <path d="M150,90 L230,90 M142,126 L238,126" />
                <path d="M168,90 L212,126 M212,90 L168,126" />
                <path d="M163,126 L217,168 M217,126 L163,168" />
                <path d="M160,168 L220,205 M220,168 L160,205" />
                <path d="M182,42 L190,18 L198,42" />
                {/* Insulator drops */}
                <line x1="150" y1="90" x2="150" y2="104" />
                <line x1="230" y1="90" x2="230" y2="104" />
                <line x1="142" y1="126" x2="142" y2="140" />
                <line x1="238" y1="126" x2="238" y2="140" />
              </g>
              {/* Isometric Step-Up Transformer */}
              <g transform="translate(215, 128)">
                <polygon
                  points="0,30 36,12 68,28 32,46"
                  fill="#FFFFFF"
                  stroke="#111111"
                  strokeWidth="1.2"
                />
                <polygon
                  points="0,30 32,46 32,86 0,70"
                  fill="#EBF5FA"
                  stroke="#111111"
                  strokeWidth="1.2"
                />
                <polygon
                  points="32,46 68,28 68,68 32,86"
                  fill="#CBE6F3"
                  stroke="#111111"
                  strokeWidth="1.2"
                />
                {/* Bushings */}
                <line x1="22" y1="26" x2="22" y2="8" stroke="#111111" strokeWidth="1.8" />
                <line x1="34" y1="32" x2="34" y2="14" stroke="#111111" strokeWidth="1.8" />
                <line x1="46" y1="26" x2="46" y2="8" stroke="#111111" strokeWidth="1.8" />
              </g>
              <text
                x="190"
                y="302"
                textAnchor="middle"
                fontSize="14"
                fontWeight="600"
                letterSpacing="0.06em"
                fill="#000000"
              >
                {isEn ? "70–500 KV SWITCHYARD & PV" : "GARDU INDUK 70–500 KV & PLTS"}
              </text>
              <text x="190" y="324" textAnchor="middle" fontSize="13" fill="#555555">
                {isEn ? "Transformers, GIS, PMT & Cabling" : "Trafo Daya, GIS, PMT & Jaringan"}
              </text>
            </g>

            {/* FLOW ARROW 1 -> 2 (Sky-Blue Energy Arrow) */}
            <g transform="translate(362, 224)">
              <line x1="0" y1="0" x2="94" y2="0" stroke="#7CC2DF" strokeWidth="2" />
              <polyline
                points="84,-7 95,0 84,7"
                fill="none"
                stroke="#7CC2DF"
                strokeWidth="2"
              />
              <circle cx="46" cy="0" r="14" fill="#EBF5FA" stroke="#7CC2DF" strokeWidth="1.2" />
              <path
                d="M48,-6 L41,1 H46 L44,7 L51,-1 H46 Z"
                fill="#2E86AB"
              />
            </g>

            {/* STAGE 2: Isometric Calibrated Diagnostic Modules (Omicron / Kocos) */}
            <g transform="translate(476, 76)">
              {/* Platform */}
              <polygon
                points="20,196 146,133 272,196 146,259"
                fill="#F7F5F0"
                stroke="#111111"
                strokeWidth="1.2"
              />
              {/* Carbon-dark reference calibration core */}
              <g transform="translate(64, 92)">
                <polygon
                  points="0,26 42,5 84,26 42,47"
                  fill="#3A3C3E"
                  stroke="#111111"
                  strokeWidth="1.2"
                />
                <polygon
                  points="0,26 42,47 42,96 0,75"
                  fill="#242526"
                  stroke="#111111"
                  strokeWidth="1.2"
                />
                <polygon
                  points="42,47 84,26 84,75 42,96"
                  fill="#171819"
                  stroke="#111111"
                  strokeWidth="1.2"
                />
              </g>
              {/* White Modular Diagnostic Test Unit (Antora Module Twin) */}
              <g transform="translate(128, 114)">
                <polygon
                  points="0,26 46,3 92,26 46,49"
                  fill="#FFFFFF"
                  stroke="#111111"
                  strokeWidth="1.2"
                />
                <polygon
                  points="0,26 46,49 46,98 0,75"
                  fill="#F4F5F6"
                  stroke="#111111"
                  strokeWidth="1.2"
                />
                <polygon
                  points="46,49 92,26 92,75 46,98"
                  fill="#E4E7EA"
                  stroke="#111111"
                  strokeWidth="1.2"
                />
                {/* Diagnostic panel lines */}
                <line x1="60" y1="54" x2="80" y2="44" stroke="#111111" strokeWidth="1" />
                <line x1="60" y1="64" x2="80" y2="54" stroke="#111111" strokeWidth="1" />
                <line x1="60" y1="74" x2="80" y2="64" stroke="#111111" strokeWidth="1" />
              </g>
              <text
                x="146"
                y="296"
                textAnchor="middle"
                fontSize="14"
                fontWeight="600"
                letterSpacing="0.06em"
                fill="#000000"
              >
                {isEn ? "CALIBRATED TESTING & ITP" : "PENGUJIAN PRIMER & SEKUNDER"}
              </text>
              <text x="146" y="318" textAnchor="middle" fontSize="13" fill="#555555">
                Omicron CPC 100 · CMC 356 · Kocos · Megger
              </text>
            </g>

            {/* SPLIT BRANCH ARROWS 2 -> 3A (Top Power) & 3B (Bottom QR / Solar) */}
            <g strokeWidth="2" fill="none">
              {/* Top branch (Ice-blue power) */}
              <path d="M766,196 C815,196 815,118 874,118" stroke="#7CC2DF" />
              <polyline points="864,111 875,118 864,125" stroke="#7CC2DF" />
              {/* Bottom branch (Warm-gold verification) */}
              <path d="M766,246 C815,246 815,322 874,322" stroke="#D9BC55" />
              <polyline points="864,315 875,322 864,329" stroke="#D9BC55" />
            </g>

            {/* OUTPUT 3A (TOP): #EBF5FA Energized Grid & Protection */}
            <g transform="translate(892, 34)">
              <rect
                x="0"
                y="0"
                width="432"
                height="168"
                fill="#EBF5FA"
                stroke="rgba(0,0,0,0.1)"
                strokeWidth="1"
              />
              {/* Isometric energized control building */}
              <g transform="translate(28, 34)">
                <polygon
                  points="0,32 48,8 96,32 48,56"
                  fill="#FFFFFF"
                  stroke="#111111"
                  strokeWidth="1.2"
                />
                <polygon
                  points="0,32 48,56 48,96 0,72"
                  fill="#D7ECF7"
                  stroke="#111111"
                  strokeWidth="1.2"
                />
                <polygon
                  points="48,56 96,32 96,72 48,96"
                  fill="#B8DCEF"
                  stroke="#111111"
                  strokeWidth="1.2"
                />
              </g>
              <text
                x="152"
                y="62"
                fontSize="14"
                fontWeight="600"
                letterSpacing="0.06em"
                fill="#000000"
              >
                {isEn ? "WITNESSED ENERGIZATION" : "GARDU SIAP ENERGIZE"}
              </text>
              <text x="152" y="88" fontSize="13.5" fill="#333333">
                {isEn
                  ? "100% IEC 61850, trip matrix & PLN"
                  : "Lulus uji proteksi IEC 61850, trip matrix,"}
              </text>
              <text x="152" y="108" fontSize="13.5" fill="#333333">
                {isEn
                  ? "Hold-Point compliance on schedule."
                  : "dan saksi Hold-Point PLN tepat jadwal."}
              </text>
            </g>

            {/* OUTPUT 3B (BOTTOM): #F7F5F0 QR-Verified Handover & Solar O&M */}
            <g transform="translate(892, 238)">
              <rect
                x="0"
                y="0"
                width="432"
                height="168"
                fill="#F7F5F0"
                stroke="rgba(0,0,0,0.1)"
                strokeWidth="1"
              />
              {/* Isometric QR Dossier & Solar Module */}
              <g transform="translate(34, 34)">
                <rect
                  x="8"
                  y="6"
                  width="72"
                  height="88"
                  fill="#FFFFFF"
                  stroke="#111111"
                  strokeWidth="1.2"
                />
                <rect x="20" y="20" width="16" height="16" fill="none" stroke="#111111" strokeWidth="1.4" />
                <rect x="44" y="20" width="16" height="16" fill="none" stroke="#111111" strokeWidth="1.4" />
                <rect x="20" y="44" width="16" height="16" fill="none" stroke="#111111" strokeWidth="1.4" />
                <rect x="47" y="47" width="10" height="10" fill="#111111" />
                <line x1="20" y1="74" x2="64" y2="74" stroke="#111111" strokeWidth="1.2" />
              </g>
              <text
                x="152"
                y="62"
                fontSize="14"
                fontWeight="600"
                letterSpacing="0.06em"
                fill="#000000"
              >
                {isEn ? "QR DOSSIER & CLIENT PORTAL" : "LAPORAN BER-QR & BAST"}
              </text>
              <text x="152" y="88" fontSize="13.5" fill="#333333">
                {isEn
                  ? "Cryptographic QR authenticity stamp"
                  : "Setiap lembar hasil uji berstempel QR"}
              </text>
              <text x="152" y="108" fontSize="13.5" fill="#333333">
                {isEn
                  ? "and permanent archive in FieldOps Portal."
                  : "dan tersimpan permanen di Portal Klien."}
              </text>
            </g>
          </svg>
        </div>
      </section>

      {/* =================================================================
          4. NOTCHED FLAGSHIP DEPLOYMENT (1:1 Antora "Project Big Stone":
             10 of 12 columns centered, real Cirata 145 MWac photo,
             rgba(0,0,0,0.4) screen, white top-left & bottom-right triangle notches,
             bottom-half 10-col grid with 50px H2 + 16px body + 58px white split button)
          ================================================================= */}
      <section className="ant-section ant-mb">
        <div className="lg:grid lg:grid-cols-12 lg:gap-x-[8px]">
          <div className="relative grid min-h-[540px] grid-rows-2 overflow-hidden text-white lg:col-span-10 lg:col-start-2 lg:min-h-[739px]">
            {/* Full-bleed NotchedImage */}
            <div className="absolute inset-0 row-span-2">
              <img
                src="/assets/generated/img-69238ca7f2343e93.jpg"
                alt="PLTS Terapung Cirata 145 MWac"
                loading="lazy"
                className="block h-full w-full object-cover"
              />
              <div aria-hidden className="absolute inset-0 bg-black/40" />

              {/* Exact White Top-Left Corner Cutout Triangle */}
              <svg
                viewBox="0 0 151 110"
                aria-hidden
                className="pointer-events-none absolute -top-px -left-px h-auto w-[20%] sm:w-[15%]"
              >
                <polygon points="0,0 151,0 0,110" fill="#FFFFFF" />
              </svg>

              {/* Exact White Bottom-Right Corner Cutout Triangle */}
              <svg
                viewBox="0 0 151 110"
                aria-hidden
                className="pointer-events-none absolute -right-px -bottom-px h-auto w-[20%] sm:w-[15%]"
              >
                <polygon points="151,0 151,110 0,110" fill="#FFFFFF" />
              </svg>
            </div>

            {/* Content Row (row-start-2, 10-col inner grid) */}
            <div className="relative z-10 row-start-2 grid items-start gap-y-6 px-6 pb-16 sm:grid-cols-10 sm:px-8 lg:pb-[140px]">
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
                <p className="text-[16px] leading-[1.35] text-white">
                  {isEn
                    ? "Entrusted by PT. PowerChina International Indonesia for onshore and offshore predictive maintenance at Southeast Asia's largest floating solar plant."
                    : "Dipercaya PT. PowerChina International Indonesia dalam pemeliharaan prediktif onshore & offshore pada PLTS terapung terbesar di Asia Tenggara."}
                </p>
                <div className="mt-[32px]">
                  <AntoraBtn href="/proyek" variant="white-solid">
                    {isEn ? "Learn more" : "Lihat Proyek"}
                  </AntoraBtn>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          5. "OUR EDGE" — 4 PILLARS (1:1 Antora final_step_28.png:
             Full-bleed dark industrial hardware band, padding 148px 32px,
             Left 4 cols [50px H2 + 18px opacity-60 copy + 58px white outlined CTA],
             3-col empty middle void,
             Right 5 cols [4 rows with ONLY 1px top white border, 15px title + 16px copy])
          ================================================================= */}
      <section className="ant-mb relative overflow-hidden bg-black py-[104px] text-white lg:py-[148px]">
        <img
          src="/assets/generated/img-95ea868c93ba0fbe.jpg"
          alt=""
          aria-hidden
          loading="lazy"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 grayscale contrast-125"
        />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/55" />

        <div className="ant-section relative z-10 lg:grid lg:grid-cols-12">
          <div className="mb-14 lg:col-span-4 lg:mb-0">
            <h2 className="u-h3 mb-[40px] text-white">
              {isEn ? "OUR EDGE" : "KEUNGGULAN KAMI"}
            </h2>
            <p className="mb-[40px] text-[18px] leading-[1.35] text-white/60">
              {isEn
                ? "Magflow delivers zero-accident high-voltage execution backed by our own calibrated test fleet and verifiable digital reports."
                : "Magflow menghadirkan eksekusi tegangan tinggi tepat jadwal dengan armada alat uji milik sendiri dan laporan digital terverifikasi."}
            </p>
            <AntoraBtn href="/tc" variant="white-outline">
              {isEn ? "Testing Hub" : "Pengujian"}
            </AntoraBtn>
          </div>

          <div className="lg:col-span-5 lg:col-start-8">
            {[
              {
                j: isEn ? "CALIBRATED" : "TERKALIBRASI",
                d: isEn
                  ? "In-house Omicron CMC 356, CPC 100 + TD1, Kocos ACTAS P260, and Megger instruments ready for immediate mobilization."
                  : "Armada Omicron CMC 356, CPC 100 + TD1, Kocos ACTAS P260, dan Megger milik sendiri dengan kalibrasi aktif siap dimobilisasi.",
              },
              {
                j: isEn ? "RELIABLE" : "ANDAL",
                d: isEn
                  ? "65+ completed substation and industrial power projects with zero-accident HSE discipline and strict LOTO compliance."
                  : "65+ proyek gardu induk dan kelistrikan industri tuntas dengan disiplin K3 zero-accident bersama PLN, Siemens, dan Pertamina.",
              },
              {
                j: isEn ? "TRACEABLE" : "TERVERIFIKASI",
                d: isEn
                  ? "Every commissioning test sheet carries an authentic QR code linked to witness records and calibration validity."
                  : "Setiap lembar hasil uji memiliki kode QR resmi yang membuktikan keaslian pengukuran, saksi lapangan, dan seri alat uji.",
              },
              {
                j: isEn ? "AT ANY SCALE" : "SKALA PENUH",
                d: isEn
                  ? "One engineering partner from 20 kV factory switchgear and rooftop PV up to 500 kV extra-high-voltage switchyards."
                  : "Satu mitra rekayasa mulai dari distribusi pabrik 20 kV dan PLTS atap hingga switchyard GITET 500 kV.",
              },
            ].map((item, idx, arr) => (
              <div
                key={item.j}
                className={`grid gap-y-3 border-t border-white pt-[24px] sm:grid-cols-5 ${
                  idx === arr.length - 1 ? "pb-0" : "pb-12 lg:pb-[76px]"
                }`}
              >
                <h3 className="u-pilat-15 text-white sm:col-span-2 lg:col-span-1">{item.j}</h3>
                <p className="text-[16px] leading-[1.35] text-white sm:col-span-3 lg:col-span-3 lg:col-start-3">
                  {item.d}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          6. "BUILT FOR EVERY INDUSTRY" (1:1 Antora Section 6:
             50px H2 + pill prev/next arrows [81x35px], 104px header margin,
             full-bleed 4-up 1:1 square real photos with 8px gap + 15px uppercase title,
             ZERO card borders, ZERO overlays)
          ================================================================= */}
      <section className="ant-mb">
        <div className="ant-section mb-12 flex flex-wrap items-center justify-between gap-4 sm:mb-[104px]">
          <h2 className="u-h3 sm:w-8/12">
            {isEn ? "BUILT FOR EVERY SECTOR" : "TERUJI DI BERBAGAI SEKTOR"}
          </h2>
          <div className="flex items-center gap-[8px]">
            <button
              type="button"
              onClick={() => geser(trackSektorRef, -1)}
              aria-label={isEn ? "Previous sector" : "Sektor sebelumnya"}
              className="inline-flex h-[35px] w-[81px] items-center justify-center rounded-full border border-black bg-transparent text-black transition-colors hover:bg-black hover:text-white"
            >
              <PanahPanjang kiri />
            </button>
            <button
              type="button"
              onClick={() => geser(trackSektorRef, 1)}
              aria-label={isEn ? "Next sector" : "Sektor berikutnya"}
              className="inline-flex h-[35px] w-[81px] items-center justify-center rounded-full border border-black bg-transparent text-black transition-colors hover:bg-black hover:text-white"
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
              <div className="mb-[16px] aspect-square w-full overflow-hidden bg-[#F7F5F0]">
                <img
                  src={s.img}
                  alt={isEn ? s.en : s.id}
                  loading="lazy"
                  className="block h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <p className="u-pilat-15 px-4 text-black sm:px-0">{isEn ? s.en : s.id}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* =================================================================
          7. "INSIDE OUR FIELD OPERATIONS" (1:1 Antora Factory Collage:
             border-t border-black/10 pt-6, 104px margin, 50px H2 + outlined black CTA,
             12-col gap-[8px] lg:h-[630px] 3-photo pure collage with ZERO captions)
          ================================================================= */}
      <section className="ant-section ant-mb">
        <div className="mb-12 grid grid-cols-12 items-start border-t border-black/10 pt-[24px] sm:mb-[104px]">
          <h2 className="u-h3 col-span-12 sm:col-span-8 lg:col-span-7">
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
              {isEn ? "Learn More" : "Profil Kami"}
            </AntoraBtn>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-[4px] sm:gap-[8px] lg:h-[630px] lg:overflow-hidden">
          <div className="relative col-span-12 aspect-[1.3/1] sm:col-span-8 sm:row-span-2 lg:aspect-auto">
            <img
              src="/assets/generated/img-1442c51ec5df0d6a.jpg"
              alt="Gardu Induk 150 kV PLN Sukarame"
              loading="lazy"
              className="absolute inset-0 block h-full w-full object-cover"
            />
          </div>
          <div className="relative col-span-6 aspect-[1.3/1] sm:col-span-4 sm:col-start-9 lg:aspect-auto">
            <img
              src="/assets/generated/img-2d5e8b343abf1b48.jpg"
              alt="Pemasangan struktur dan modul PLTS lapangan oleh tim Magflow"
              loading="lazy"
              className="absolute inset-0 block h-full w-full object-cover"
            />
          </div>
          <div className="relative col-span-6 aspect-[1.3/1] sm:col-span-4 sm:col-start-9 lg:aspect-auto">
            <img
              src="/assets/generated/img-32ae3cdc287f6d2e.jpg"
              alt="Teknisi tegangan tinggi bekerja pada bushing transformator gardu induk"
              loading="lazy"
              className="absolute inset-0 block h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* =================================================================
          8. RECENT PROJECTS SLIDER (1:1 Antora "IN THE MEDIA" card anatomy:
             1:1 square photo + solid black top-left client badge +
             left-bordered 20px uppercase headline)
          ================================================================= */}
      <section className="ant-section ant-mb overflow-hidden">
        <div className="mb-12 flex flex-wrap items-center justify-between gap-4 border-t border-black/10 pt-[24px] sm:mb-[104px]">
          <h2 className="u-h3">{isEn ? "SELECTED PROJECTS" : "PEKERJAAN TERBARU"}</h2>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-[8px]">
              <button
                type="button"
                onClick={() => geser(trackProyekRef, -1)}
                aria-label="Sebelumnya"
                className="inline-flex h-[35px] w-[81px] items-center justify-center rounded-full border border-black text-black transition-colors hover:bg-black hover:text-white"
              >
                <PanahPanjang kiri />
              </button>
              <button
                type="button"
                onClick={() => geser(trackProyekRef, 1)}
                aria-label="Berikutnya"
                className="inline-flex h-[35px] w-[81px] items-center justify-center rounded-full border border-black text-black transition-colors hover:bg-black hover:text-white"
              >
                <PanahPanjang />
              </button>
            </div>
            <Link
              href="/proyek"
              className="inline-flex items-center gap-2 text-[16px] text-black hover:opacity-55"
            >
              <span>{isEn ? "View All" : "Semua Proyek"}</span>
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
                onClick={() => setProyekDipilih(p)}
                className="group flex w-[80vw] shrink-0 flex-col text-left sm:w-[44vw] lg:w-[31%]"
              >
                <div className="relative mb-[24px] aspect-square w-full overflow-hidden bg-[#F7F5F0]">
                  <img
                    src={p.img}
                    alt={t.title}
                    loading="lazy"
                    className="block h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute top-0 left-0 bg-black px-4 py-3 text-[13px] font-medium text-white">
                    {p.client} · {p.year}
                  </span>
                </div>
                <h3 className="u-pilat-20 grow border-l border-black/10 pt-6 pr-[12%] pl-5 text-black group-hover:opacity-65">
                  {t.title}
                </h3>
              </button>
            );
          })}
        </div>
      </section>

      {/* =================================================================
          9. VERIFIKASI QR (#verifikasi) & BORDERLESS PARTNER LOGOS
             (1:1 Antora "BACKED BY WORLD-CLASS PARTNERS": centered 15px heading,
             104px margin, completely borderless 4x3 spacious monochrome grid)
          ================================================================= */}
      <section id="verifikasi" className="ant-section ant-mb scroll-mt-20">
        <div className="grid items-start gap-10 border-t border-black/10 pt-[24px] lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="u-h3 text-black">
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
            <p className="mt-6 max-w-md text-[16px] leading-[1.35] text-[#333333]">
              {isEn
                ? "Every Magflow commissioning report and technician badge can be verified online by project owners and PLN supervisors."
                : "Setiap laporan pengujian Magflow dan kartu identitas teknisi lapangan dapat dicek keasliannya secara langsung oleh pemilik proyek maupun pengawas PLN."}
            </p>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <VerifikasiLaporanPublik isEn={isEn} />
          </div>
        </div>

        {/* Borderless Partner Logo Grid */}
        <div className="mt-[120px] sm:mt-[208px]">
          <h5 className="u-pilat-15 mb-14 text-center text-black sm:mb-[104px]">
            {isEn
              ? "TRUSTED BY UTILITIES, GLOBAL EPCS & INDUSTRIAL LEADERS"
              : "DIPERCAYA UTILITAS KELISTRIKAN, EPC GLOBAL & PEMILIK INDUSTRI"}
          </h5>

          <div className="grid grid-cols-2 items-center gap-x-8 gap-y-12 sm:grid-cols-4 sm:gap-x-12 sm:gap-y-20 lg:gap-x-[64px] lg:gap-y-[96px]">
            {MITRA_LIST.map((m) => (
              <div
                key={m.name}
                className="mx-auto flex aspect-[3/1] w-full max-w-[76%] items-center justify-center"
              >
                <img
                  src={m.img}
                  alt={m.name}
                  loading="lazy"
                  className="h-full max-h-[40px] w-full object-contain opacity-75 grayscale transition duration-200 hover:opacity-100"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          10. PRE-FOOTER FULL-BLEED CTA (1:1 Antora div#cta.FullCta:
              Real golden-hour substation photo, min-h-[760px], rgba(0,0,0,0.22),
              content at col-start-2 col-span-4, 30px u-h4 + 58px white split CTA)
          ================================================================= */}
      <section className="relative grid min-h-[560px] overflow-hidden px-6 pt-[112px] pb-16 sm:min-h-[660px] sm:px-8 lg:min-h-[780px] lg:grid-cols-12 lg:pt-[148px]">
        <img
          src="/assets/generated/img-13f06096ee3641a2.jpg"
          alt="Transformator daya dan struktur gardu induk tegangan tinggi"
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/28" />

        <div className="relative z-10 lg:col-span-4 lg:col-start-2">
          <h4 className="u-h4 mb-[40px] max-w-sm text-white">
            {isEn
              ? "HAVE AN ENERGIZATION SCHEDULE TO HIT?"
              : "PUNYA TARGET TANGGAL ENERGIZE?"}
          </h4>
          <AntoraBtn href={waUrl} variant="white-solid" external>
            {isEn ? "Get in Touch" : "Hubungi Kami"}
          </AntoraBtn>
        </div>
      </section>

      {/* Modal Detail Proyek */}
      {proyekDipilih && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? proyekDipilih.enText.title : proyekDipilih.idText.title}
          onClick={() => setProyekDipilih(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-white"
          >
            <div className="relative aspect-[16/10] bg-black">
              <img src={proyekDipilih.img} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setProyekDipilih(null)}
                aria-label={isEn ? "Close" : "Tutup"}
                className="absolute top-0 right-0 grid h-12 w-12 place-items-center bg-white text-xl text-black hover:bg-[#F7F5F0]"
              >
                ×
              </button>
            </div>
            <div className="p-6 sm:p-8">
              <p className="text-[14px] text-black/55">
                {proyekDipilih.client} · {proyekDipilih.year}
              </p>
              <h3 className="u-pilat-20 mt-2 text-black">
                {isEn ? proyekDipilih.enText.title : proyekDipilih.idText.title}
              </h3>
              <p className="mt-4 text-[16px] leading-[1.45] text-[#333333]">
                {isEn ? proyekDipilih.enText.desc : proyekDipilih.idText.desc}
              </p>
              <div className="mt-8 flex justify-end border-t border-black/10 pt-6">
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
    </ShellSitus>
  );
}
