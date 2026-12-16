/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AntoraBtn, ShellSitus } from "./ShellSitus";
import { useBahasa } from "./BahasaContext";
import { VerifikasiLaporanPublik } from "./FiturTc";
import { LAYANAN_LIST, MITRA_LIST, PROYEK_LIST, WA_NUMBER, type ProyekItem } from "./data";

/** 4 tahap komisioning pada diagram skematik SVG penuh (gaya Antora Homepage-Diagram). */
const TAHAP_SKEMATIK = [
  {
    kode: "01",
    std: "IEC 61936 · PUIL 2011",
    alat: "SLD Audit · Torque & Megger 5 kV",
    id: {
      nama: "Instalasi & Pra-Komisioning",
      uraian:
        "Pemeriksaan fisik ereksi bay 70–500 kV, kontinuitas pembumian IEEE 80, dan kesesuaian pengawatan panel terhadap gambar kerja terverifikasi.",
    },
    en: {
      nama: "Erection & Pre-Commissioning",
      uraian:
        "Physical verification of 70–500 kV bay erection, IEEE 80 grounding continuity, and control wiring against approved engineering drawings.",
    },
  },
  {
    kode: "02",
    std: "IEC 60076 · IEC 62271-100",
    alat: "Omicron CPC 100 + TD1 · Kocos ACTAS P260",
    id: {
      nama: "Uji Primer & Diagnostik Isolasi",
      uraian:
        "Pengujian TTR, tan delta bushing/belitan, tahanan kontak mikro-ohm 200 A DC, dan keserempakan mekanik PMT pada seluruh kutub.",
    },
    en: {
      nama: "Primary & Dielectric Diagnostics",
      uraian:
        "Transformer turns ratio, bushing/winding tan delta, 200 A DC contact resistance, and simultaneous circuit breaker timing across all poles.",
    },
  },
  {
    kode: "03",
    std: "SPLN T5.002 · IEC 61850",
    alat: "Omicron CMC 356 · IEDScout",
    id: {
      nama: "Proteksi Relay & Saksi Energize",
      uraian:
        "Injeksi sekunder proteksi jarak (21), diferensial (87T/87L), uji GOOSE < 3 ms, dan trip matrix yang disaksikan langsung pengawas Hold-Point PLN.",
    },
    en: {
      nama: "Relay Protection & Witnessed Energization",
      uraian:
        "Secondary injection for distance (21) and differential (87T/87L) relays, GOOSE < 3 ms latency verification, and client-witnessed trip matrix.",
    },
  },
  {
    kode: "04",
    std: "ISO 9001:2015 · D1 LEDGER",
    alat: "Sertifikat Ber-QR · Portal FieldOps",
    id: {
      nama: "Sertifikat Ber-QR & Serah Terima BAST",
      uraian:
        "Penerbitan laporan uji teraudit dengan kode QR kriptografis per bay serta akses arsip permanen melalui Portal Klien Magflow.",
    },
    en: {
      nama: "QR-Verified Certificate & Handover",
      uraian:
        "Issuance of audited commissioning dossiers stamped with verifiable QR codes per bay and permanent archive access in the Client Portal.",
    },
  },
] as const;

/** Proyek terbaru kurasi resolusi tinggi (2023–2026, selaras pendirian perusahaan & tinggi kartu presisi). */
const ID_PROYEK_SOROTAN = ["tanjung-sauh", "unilever-trafo", "indofood", "pertamina-ep"];

export function BerandaUtama() {
  const { isEn } = useBahasa();
  const [tahapAktif, setTahapAktif] = useState(0);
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

  const layananSekunder = LAYANAN_LIST.filter((l) => !["03", "02", "04"].includes(l.no));
  const proyekSorotan = ID_PROYEK_SOROTAN.map((id) => PROYEK_LIST.find((p) => p.id === id)!).filter(
    Boolean,
  );
  const cirata = PROYEK_LIST.find((p) => p.id === "cirata")!;
  const detailTahap = TAHAP_SKEMATIK[tahapAktif];

  return (
    <ShellSitus heroPenuh>
      {/* =================================================================
          1. HERO FULL-VIEWPORT ARSITEKTURAL (1:1 Antora Energy Crane-Rigging Hero)
          ================================================================= */}
      <section className="relative flex min-h-[720px] h-[100svh] max-h-[960px] w-full items-center justify-center overflow-hidden bg-[#1F2122] text-white">
        <img
          src="/assets/antora/hero-substation.jpg"
          alt={
            isEn
              ? "500 kV high-voltage substation transformer rigging and commissioning by Magflow engineers"
              : "Instalasi dan komisioning transformator gardu induk tegangan tinggi oleh tim engineer Magflow"
          }
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Scrim sinematik natural: menjaga langit slate-biru di atas & ketajaman huruf putih di tengah */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(28,44,53,0.52) 0%, rgba(17,22,25,0.26) 46%, rgba(17,22,25,0.68) 100%)",
          }}
        />

        {/* Judul Monumental Tengah Uppercase (Tanpa Biscuit Pill, Murni Gaya Antora) */}
        <div className="relative z-10 px-6 text-center">
          <h1 className="ant-display-hero mx-auto max-w-5xl text-[46px] text-white drop-shadow-[0_4px_28px_rgba(0,0,0,0.32)] sm:text-[72px] lg:text-[96px]">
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
                SIAP ENERGIZE
                <br />
                TEPAT JADWAL
              </>
            )}
          </h1>
        </div>

        {/* Jangkar Bawah Hero: Kiri "Jelajahi | ↓" Split-Cell, Kanan Koordinat Teknis & Verifikasi QR */}
        <div className="absolute inset-x-0 bottom-7 z-10 sm:bottom-9">
          <div className="ant-shell flex flex-wrap items-end justify-between gap-6">
            <AntoraBtn href="#kapabilitas" variant="ghost-light" direction="down">
              {isEn ? "Explore" : "Jelajahi"}
            </AntoraBtn>

            <div className="flex flex-col items-start gap-1.5 sm:items-end">
              <p className="ant-mono text-[10.5px] text-white/80">
                {isEn
                  ? "70–500 KV SUBSTATIONS · 145 MWAC FLOATING PV · IEC & SPLN ITP"
                  : "GARDU INDUK 70–500 KV · PLTS CIRATA 145 MWAC · UJI IEC & SPLN"}
              </p>
              <a
                href="#verifikasi"
                className="inline-flex items-center gap-2 text-[13px] font-medium text-white underline decoration-white/50 underline-offset-4 transition hover:decoration-white"
              >
                <span>
                  {isEn
                    ? "Verify a QR test certificate →"
                    : "Verifikasi keaslian sertifikat uji ber-QR →"}
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          2. TESIS REKAYASA ASIMETRIS & TAKSONOMI KARTU KROMATIK (#EFF5FA vs #F4F2ED)
          ================================================================= */}
      <section id="kapabilitas" className="scroll-mt-14 border-b border-[#111111]/14 bg-white py-20 lg:py-28">
        <div className="ant-shell">
          <p className="ant-mono text-[#6E6E68]">
            {isEn ? "01 / CORE CAPABILITIES" : "01 / KAPABILITAS REKAYASA"}
          </p>

          <div className="mt-4 grid items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="ant-display text-[34px] text-[#111111] sm:text-[48px] lg:text-[60px]">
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
            </div>
            <div className="space-y-6 lg:col-span-5">
              <p className="max-w-md text-[15.5px] leading-[1.6] text-[#444440]">
                {isEn
                  ? "Magflow executes high-voltage substation installations, primary-secondary diagnostics, and industrial solar PV across Indonesia—delivering schedule certainty and QR-traceable test sheets."
                  : "Magflow menangani instalasi gardu induk 70–500 kV, pengujian primer-sekunder terkalibrasi, serta pembangkit surya industri—dengan kepastian jadwal energize dan laporan uji ber-QR."}
              </p>
              <AntoraBtn href="/layanan" variant="outline-ink">
                {isEn ? "Explore Capabilities" : "Semua Layanan"}
              </AntoraBtn>
            </div>
          </div>

          {/* 3 Kartu Fungsional: Es-Biru (#EFF5FA) untuk Gardu & T&C, Batu Hangat (#F4F2ED) untuk PLTS */}
          <div className="mt-14 grid gap-5 lg:grid-cols-3">
            {/* Kartu 1: Gardu Induk (Power Tint #EFF5FA) */}
            <Link
              href="/layanan"
              className="group flex flex-col justify-between border border-[#111111]/14 bg-[#EFF5FA] p-7 transition-colors hover:border-[#111111]/45 sm:p-8"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="ant-mono text-[#444440]">POWER · 70–500 KV</span>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#111111"
                    strokeWidth="1.35"
                    aria-hidden
                  >
                    <path d="M12 2L7 22M12 2l5 20M5 9h14M6.5 15h11M3 9l2 2M21 9l-2 2" />
                  </svg>
                </div>
                <div className="mt-6 aspect-[16/10] overflow-hidden border border-[#111111]/12 bg-white">
                  <img
                    src="/assets/antora/field-hv-testing.jpg"
                    alt={isEn ? "High-voltage substation switchyard" : "Switchyard gardu induk tegangan tinggi"}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <h3 className="ant-title mt-6 text-[23px] text-[#111111]">
                  {isEn ? "Substation & GIS Engineering" : "Gardu Induk & Substation"}
                </h3>
                <p className="mt-2.5 text-[14px] leading-[1.6] text-[#444440]">
                  {isEn
                    ? "Erection, bay expansion, transformer installation, 150 kV GIS, and IEEE 80 earthing grids up to 500 kV GITET."
                    : "Ereksi bay baru, instalasi trafo daya, GIS 150 kV perkotaan, hingga sistem pembumian IEEE 80 pada GITET 500 kV."}
                </p>
              </div>
              <div className="mt-8 flex items-center justify-between border-t border-[#111111]/14 pt-4 text-[13px] font-medium text-[#111111]">
                <span>{isEn ? "Substation scope" : "Lingkup gardu induk"}</span>
                <span className="transition-transform group-hover:translate-x-1" aria-hidden>
                  →
                </span>
              </div>
            </Link>

            {/* Kartu 2: Testing & Commissioning (Power Tint #EFF5FA) */}
            <Link
              href="/tc"
              className="group flex flex-col justify-between border border-[#111111]/14 bg-[#EFF5FA] p-7 transition-colors hover:border-[#111111]/45 sm:p-8"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="ant-mono text-[#444440]">DIAGNOSTICS · IEC 61850</span>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#111111"
                    strokeWidth="1.35"
                    aria-hidden
                  >
                    <path d="M2 12h4l3-7 5 14 3-7h5" />
                  </svg>
                </div>
                <div className="mt-6 aspect-[16/10] overflow-hidden border border-[#111111]/12 bg-white">
                  <img
                    src="/assets/antora/field-relay-testing.jpg"
                    alt={
                      isEn
                        ? "Engineers performing IEC 61850 protection relay testing"
                        : "Engineer melakukan pengujian relay proteksi IEC 61850"
                    }
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <h3 className="ant-title mt-6 text-[23px] text-[#111111]">
                  Testing &amp; Commissioning
                </h3>
                <p className="mt-2.5 text-[14px] leading-[1.6] text-[#444440]">
                  {isEn
                    ? "Primary & secondary injection, relay protection settings, tan delta, and CB timing with calibrated Omicron, Kocos, and Megger fleets."
                    : "Injeksi primer-sekunder, proteksi relay, tan delta, dan timing PMT memakai armada Omicron, Kocos, serta Megger terkalibrasi."}
                </p>
              </div>
              <div className="mt-8 flex items-center justify-between border-t border-[#111111]/14 pt-4 text-[13px] font-medium text-[#111111]">
                <span>{isEn ? "Open T&C Hub & ITP" : "Buka Pusat T&C & ITP"}</span>
                <span className="transition-transform group-hover:translate-x-1" aria-hidden>
                  →
                </span>
              </div>
            </Link>

            {/* Kartu 3: Solar PV & PLTS (Solar/Warm Stone Tint #F4F2ED) */}
            <Link
              href="/kalkulator"
              className="group flex flex-col justify-between border border-[#111111]/14 bg-[#F4F2ED] p-7 transition-colors hover:border-[#111111]/45 sm:p-8"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="ant-mono text-[#444440]">SOLAR · UP TO 145 MWAC</span>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#111111"
                    strokeWidth="1.35"
                    aria-hidden
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" />
                  </svg>
                </div>
                <div className="mt-6 aspect-[16/10] overflow-hidden border border-[#111111]/12 bg-white">
                  <img
                    src="/assets/generated/img-5272f6841272ec39.jpg"
                    alt={isEn ? "Industrial rooftop solar PV array" : "Instalasi panel surya PLTS atap industri"}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <h3 className="ant-title mt-6 text-[23px] text-[#111111]">
                  {isEn ? "Industrial & Floating Solar PV" : "Solar Panel & PLTS Industri"}
                </h3>
                <p className="mt-2.5 text-[14px] leading-[1.6] text-[#444440]">
                  {isEn
                    ? "C&I rooftop arrays, remote off-grid hybrids, and predictive maintenance for the 145 MWac Cirata Floating Solar plant."
                    : "Instalasi PLTS atap pabrik, sistem hybrid stasiun terpencil, hingga pemeliharaan prediktif PLTS Terapung Cirata 145 MWac."}
                </p>
              </div>
              <div className="mt-8 flex items-center justify-between border-t border-[#111111]/14 pt-4 text-[13px] font-medium text-[#111111]">
                <span>{isEn ? "Launch 3D PV Calculator" : "Simulasi PLTS 3D"}</span>
                <span className="transition-transform group-hover:translate-x-1" aria-hidden>
                  →
                </span>
              </div>
            </Link>
          </div>

          {/* Baris Sekunder 3-Kolom Interaktif (Seluruhnya Dapat Diklik, 0px Hairline) */}
          <div className="mt-5 grid divide-y divide-[#111111]/14 border border-[#111111]/14 bg-white md:grid-cols-3 md:divide-x md:divide-y-0">
            {layananSekunder.map((item) => {
              const t = isEn ? item.en : item.id;
              return (
                <Link
                  key={item.no}
                  href="/layanan"
                  className="group flex flex-col justify-between p-6 transition-colors hover:bg-[#FAFAFA]"
                >
                  <div>
                    <span className="ant-mono text-[10px] text-[#6E6E68]">SCOPE {item.no}</span>
                    <p className="ant-title mt-2 text-[18px] text-[#111111]">{t.judul}</p>
                    <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[#444440]">
                      {t.deskripsi}
                    </p>
                  </div>
                  <span className="ant-mono mt-4 inline-flex items-center gap-1.5 text-[10.5px] text-[#111111]">
                    <span>{isEn ? "VIEW SPECIFICATION" : "LIHAT SPESIFIKASI"}</span>
                    <span className="transition-transform group-hover:translate-x-1">→</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================
          3. DIAGRAM SKEMATIK SVG ARSITEKTURAL PENUH (1:1 Antora System Diagram)
          ================================================================= */}
      <section className="border-b border-[#111111]/14 bg-white py-20 lg:py-28">
        <div className="ant-shell">
          <p className="ant-mono text-[#6E6E68]">
            {isEn ? "02 / SYSTEM ARCHITECTURE" : "02 / ARSITEKTUR PENGUJIAN & VERIFIKASI"}
          </p>

          <div className="mt-4 grid items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="ant-display text-[32px] text-[#111111] sm:text-[44px] lg:text-[54px]">
                {isEn ? (
                  <>
                    END-TO-END COMMISSIONING
                    <br />
                    AT UTILITY SCALE
                  </>
                ) : (
                  <>
                    ALUR KOMISIONING &amp; JEJAK
                    <br />
                    UJI TERVERIFIKASI QR
                  </>
                )}
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="max-w-md text-[15px] leading-[1.6] text-[#444440]">
                {isEn
                  ? "Select any stage in our single-line commissioning architecture to inspect the standards, instruments, and digital verification trail."
                  : "Klik salah satu blok pada skematik satu-garis di bawah untuk memeriksa standar acuan IEC/SPLN, instrumen uji, dan keluaran dokumennya."}
              </p>
            </div>
          </div>

          {/* Full-Width Architectural SVG Single-Line Diagram */}
          <div className="mt-12 border border-[#111111]/16 bg-[#FAFAFA] p-4 sm:p-8">
            <div className="overflow-x-auto">
              <svg
                viewBox="0 0 1160 280"
                className="h-auto w-full min-w-[780px]"
                role="img"
                aria-label={
                  isEn
                    ? "Magflow 4-stage substation commissioning and QR verification schematic"
                    : "Diagram skematik 4 tahap komisioning gardu induk dan verifikasi QR Magflow"
                }
              >
                {/* Garis Busbar Utama 150-500 kV */}
                <line
                  x1="60"
                  y1="140"
                  x2="1100"
                  y2="140"
                  stroke="#111111"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                />

                {/* Blok 01: Pra-Komisioning & Switchyard */}
                <g
                  onClick={() => setTahapAktif(0)}
                  className="cursor-pointer"
                >
                  <rect
                    x="36"
                    y="44"
                    width="238"
                    height="192"
                    fill={tahapAktif === 0 ? "#EFF5FA" : "#FFFFFF"}
                    stroke="#111111"
                    strokeWidth={tahapAktif === 0 ? "2" : "1"}
                  />
                  <text x="56" y="74" fontSize="11" fontFamily="monospace" fill="#6E6E68">
                    STAGE 01 · SWITCHYARD
                  </text>
                  {/* Simbol Trafo Dua Lingkaran + Ground */}
                  <circle cx="132" cy="134" r="22" fill="none" stroke="#111111" strokeWidth="1.5" />
                  <circle cx="164" cy="134" r="22" fill="none" stroke="#111111" strokeWidth="1.5" />
                  <line x1="94" y1="134" x2="110" y2="134" stroke="#111111" strokeWidth="1.5" />
                  <line x1="186" y1="134" x2="204" y2="134" stroke="#111111" strokeWidth="1.5" />
                  <text x="56" y="196" fontSize="14" fontWeight="600" fill="#111111">
                    {isEn ? "70–500 kV Bay & PV" : "Bay 70–500 kV & PLTS"}
                  </text>
                  <text x="56" y="216" fontSize="11" fontFamily="monospace" fill="#444440">
                    SLD · IEEE 80 GROUND
                  </text>
                </g>

                {/* Panah Konektor 1 -> 2 */}
                <path d="M274 140 H314 L306 134 M314 140 L306 146" stroke="#111111" strokeWidth="1.5" fill="none" />

                {/* Blok 02: Uji Primer & Diagnostik */}
                <g
                  onClick={() => setTahapAktif(1)}
                  className="cursor-pointer"
                >
                  <rect
                    x="320"
                    y="44"
                    width="238"
                    height="192"
                    fill={tahapAktif === 1 ? "#EFF5FA" : "#FFFFFF"}
                    stroke="#111111"
                    strokeWidth={tahapAktif === 1 ? "2" : "1"}
                  />
                  <text x="340" y="74" fontSize="11" fontFamily="monospace" fill="#6E6E68">
                    STAGE 02 · PRIMARY TEST
                  </text>
                  {/* Simbol Gelombang Injeksi & CB Box */}
                  <rect x="394" y="112" width="44" height="44" fill="none" stroke="#111111" strokeWidth="1.5" />
                  <path d="M404 144 L428 122" stroke="#111111" strokeWidth="1.5" />
                  <path d="M452 134 Q462 114 472 134 T492 134" fill="none" stroke="#111111" strokeWidth="1.5" />
                  <text x="340" y="196" fontSize="14" fontWeight="600" fill="#111111">
                    {isEn ? "Primary Diagnostics" : "Uji Primer & Isolasi"}
                  </text>
                  <text x="340" y="216" fontSize="11" fontFamily="monospace" fill="#444440">
                    CPC 100 · ACTAS P260
                  </text>
                </g>

                {/* Panah Konektor 2 -> 3 */}
                <path d="M558 140 H598 L590 134 M598 140 L590 146" stroke="#111111" strokeWidth="1.5" fill="none" />

                {/* Blok 03: Proteksi Relay & Hold-Point */}
                <g
                  onClick={() => setTahapAktif(2)}
                  className="cursor-pointer"
                >
                  <rect
                    x="604"
                    y="44"
                    width="238"
                    height="192"
                    fill={tahapAktif === 2 ? "#EFF5FA" : "#FFFFFF"}
                    stroke="#111111"
                    strokeWidth={tahapAktif === 2 ? "2" : "1"}
                  />
                  <text x="624" y="74" fontSize="11" fontFamily="monospace" fill="#6E6E68">
                    STAGE 03 · PROTECTION
                  </text>
                  {/* Simbol IED Relay 87/21 + GOOSE */}
                  <rect x="684" y="108" width="76" height="52" fill="none" stroke="#111111" strokeWidth="1.5" />
                  <text x="699" y="139" fontSize="13" fontFamily="monospace" fontWeight="600" fill="#111111">
                    87 / 21
                  </text>
                  <text x="624" y="196" fontSize="14" fontWeight="600" fill="#111111">
                    {isEn ? "IEC 61850 & Energize" : "Proteksi & Saksi PLN"}
                  </text>
                  <text x="624" y="216" fontSize="11" fontFamily="monospace" fill="#444440">
                    CMC 356 · HOLD POINT
                  </text>
                </g>

                {/* Panah Konektor 3 -> 4 */}
                <path d="M842 140 H882 L874 134 M882 140 L874 146" stroke="#111111" strokeWidth="1.5" fill="none" />

                {/* Blok 04: Sertifikat Ber-QR & FieldOps */}
                <g
                  onClick={() => setTahapAktif(3)}
                  className="cursor-pointer"
                >
                  <rect
                    x="888"
                    y="44"
                    width="236"
                    height="192"
                    fill={tahapAktif === 3 ? "#F4F2ED" : "#FFFFFF"}
                    stroke="#111111"
                    strokeWidth={tahapAktif === 3 ? "2" : "1"}
                  />
                  <text x="908" y="74" fontSize="11" fontFamily="monospace" fill="#6E6E68">
                    STAGE 04 · QR LEDGER
                  </text>
                  {/* Simbol Matriks QR Arsitektural */}
                  <rect x="982" y="108" width="18" height="18" fill="none" stroke="#111111" strokeWidth="1.6" />
                  <rect x="1012" y="108" width="18" height="18" fill="none" stroke="#111111" strokeWidth="1.6" />
                  <rect x="982" y="138" width="18" height="18" fill="none" stroke="#111111" strokeWidth="1.6" />
                  <rect x="1015" y="141" width="12" height="12" fill="#111111" />
                  <text x="908" y="196" fontSize="14" fontWeight="600" fill="#111111">
                    {isEn ? "QR Report & BAST" : "Laporan QR & BAST"}
                  </text>
                  <text x="908" y="216" fontSize="11" fontFamily="monospace" fill="#444440">
                    CLOUDFLARE D1 VERIFIED
                  </text>
                </g>
              </svg>
            </div>

            {/* Pemilih Tahap & Detail Spesifikasi Aktif */}
            <div className="mt-6 grid border-t border-l border-[#111111]/15 sm:grid-cols-2 lg:grid-cols-4">
              {TAHAP_SKEMATIK.map((t, idx) => {
                const aktif = tahapAktif === idx;
                const teks = isEn ? t.en : t.id;
                return (
                  <button
                    key={t.kode}
                    type="button"
                    onClick={() => setTahapAktif(idx)}
                    className={`flex flex-col justify-between border-r border-b border-[#111111]/15 p-5 text-left transition ${
                      aktif ? "bg-[#111111] text-white" : "bg-white text-[#111111] hover:bg-[#EFF5FA]"
                    }`}
                  >
                    <span className={`ant-mono text-[10.5px] ${aktif ? "text-white/65" : "text-[#6E6E68]"}`}>
                      {t.kode} · {t.std}
                    </span>
                    <span className="mt-3 block text-[15px] font-semibold">{teks.nama}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border border-[#111111]/14 bg-white px-6 py-5">
              <div className="max-w-2xl">
                <p className="ant-mono text-[10.5px] text-[#6E6E68]">
                  STAGE {detailTahap.kode} · {detailTahap.alat}
                </p>
                <p className="mt-1.5 text-[14.5px] leading-[1.6] text-[#111111]">
                  {isEn ? detailTahap.en.uraian : detailTahap.id.uraian}
                </p>
              </div>
              <AntoraBtn href="/tc" variant="outline-ink">
                {isEn ? "Inspect ITP Matrix" : "Lihat Matriks ITP"}
              </AntoraBtn>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          4. MONUMENTAL FLAGSHIP DEPLOYMENT (1:1 Antora "Project Big Stone" Anchor)
          ================================================================= */}
      <section className="border-b border-[#111111]/14 bg-[#F4F2ED] py-20 lg:py-28">
        <div className="ant-shell">
          <div className="grid items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="ant-mono text-[#6E6E68]">
                {isEn
                  ? "03 / FLAGSHIP UTILITY DEPLOYMENT · WEST JAVA"
                  : "03 / PROYEK UNGGULAN SKALA UTILITAS · JAWA BARAT"}
              </p>
              <h2 className="ant-display mt-4 text-[34px] text-[#111111] sm:text-[48px] lg:text-[60px]">
                {isEn ? "CIRATA 145 MWAC FLOATING SOLAR" : "PLTS TERAPUNG CIRATA 145 MWAC"}
              </h2>
            </div>
            <div className="flex lg:col-span-4 lg:justify-end">
              <AntoraBtn href="/proyek" variant="outline-ink">
                {isEn ? `All ${PROYEK_LIST.length} Projects` : `Semua ${PROYEK_LIST.length} Proyek`}
              </AntoraBtn>
            </div>
          </div>

          <div className="mt-10 border border-[#111111]/16 bg-white">
            <div className="aspect-[16/8.5] w-full overflow-hidden bg-[#1F2122]">
              <img
                src={cirata.img}
                alt="Cirata 145 MWac Floating Solar Power Plant"
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="grid divide-y divide-[#111111]/14 border-t border-[#111111]/14 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
              {[
                {
                  k: isEn ? "CAPACITY" : "KAPASITAS",
                  v: "145 MWac",
                },
                {
                  k: isEn ? "EPC PARTNER" : "MITRA EPC",
                  v: "PowerChina International",
                },
                {
                  k: isEn ? "SCOPE" : "LINGKUP KERJA",
                  v: isEn ? "Onshore & Offshore PdM" : "PdM Onshore & Offshore",
                },
                {
                  k: isEn ? "BENCHMARK" : "SKALA REGIONAL",
                  v: isEn ? "Largest Floating PV in SE Asia" : "Terbesar di Asia Tenggara",
                },
              ].map((s) => (
                <div key={s.k} className="p-5 sm:p-6">
                  <p className="ant-mono text-[10px] text-[#6E6E68]">{s.k}</p>
                  <p className="ant-title mt-1.5 text-[18px] text-[#111111]">{s.v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          5. 4-PILLAR "OUR EDGE" ARCHITECTURAL GRID + VERIFIKASI QR INTERAKTIF
          ================================================================= */}
      <section id="verifikasi" className="scroll-mt-14 border-b border-[#111111]/14 bg-white py-20 lg:py-28">
        <div className="ant-shell">
          <p className="ant-mono text-[#6E6E68]">
            {isEn ? "04 / OUR EDGE & VERIFICATION" : "04 / KEUNGGULAN EKSEKUSI & VERIFIKASI QR"}
          </p>
          <h2 className="ant-display mt-4 max-w-3xl text-[32px] text-[#111111] sm:text-[46px] lg:text-[56px]">
            {isEn
              ? "BUILT FOR MISSION-CRITICAL ENERGIZATION"
              : "STANDAR PRESISI TANPA KOMPROMI"}
          </h2>

          {/* 4-Column Hairline Edge Matrix */}
          <div className="mt-12 grid border-t border-l border-[#111111]/15 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                angka: "65+",
                label: isEn ? "COMPLETED PROJECTS" : "PROYEK SELESAI",
                isi: isEn
                  ? "Substations, GIS bays, industrial MV/LV switchgear, and solar plants across Indonesia."
                  : "Gardu induk, bay GIS, panel MV/LV industri, dan PLTS tersebar di berbagai pulau.",
              },
              {
                angka: "500 kV",
                label: isEn ? "HIGHEST VOLTAGE" : "TEGANGAN TERTINGGI",
                isi: isEn
                  ? "Proven testing, relay protection, and IEEE 80 grounding execution up to 500 kV EHV."
                  : "Pengalaman teruji komisioning, proteksi, dan pembumian hingga kelas GITET 500 kV.",
              },
              {
                angka: "100%",
                label: isEn ? "QR-TRACEABLE REPORTS" : "LAPORAN BER-QR",
                isi: isEn
                  ? "Every test sheet carries a verifiable QR code tied to instrument calibration dates."
                  : "Setiap lembar hasil uji memiliki QR keaslian beserta status kalibrasi instrumen.",
              },
              {
                angka: "ZERO",
                label: isEn ? "SAFETY INCIDENTS" : "KECELAKAAN KERJA",
                isi: isEn
                  ? "Certified ISO 9001, ISO 14001, ISO 45001, and SBU EL004 with strict LOTO discipline."
                  : "Tersertifikasi ISO 9001, ISO 14001, ISO 45001, & SBU EL004 dengan disiplin K3 LOTO.",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex flex-col justify-between border-r border-b border-[#111111]/15 p-6 sm:p-7"
              >
                <div>
                  <p className="ant-mono text-[10.5px] text-[#6E6E68]">{item.label}</p>
                  <p className="ant-display mt-4 text-[38px] text-[#111111] sm:text-[44px]">
                    {item.angka}
                  </p>
                </div>
                <p className="mt-5 text-[13.5px] leading-[1.55] text-[#444440]">{item.isi}</p>
              </div>
            ))}
          </div>

          {/* Split Bawah: Penjelasan Kepatuhan Audit Kiri + Widget Pratinjau QR Instan Kanan */}
          <div className="mt-14 grid items-start gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5 lg:pt-4">
              <p className="ant-mono text-[#6E6E68]">
                {isEn ? "DIGITAL TRACEABILITY" : "TRANSPARANSI HASIL UJI"}
              </p>
              <h3 className="ant-title text-[28px] text-[#111111] sm:text-[32px]">
                {isEn
                  ? "Every test sheet can be audited in seconds."
                  : "Setiap lembar hasil uji dapat diaudit dalam hitungan detik."}
              </h3>
              <p className="text-[15px] leading-[1.6] text-[#444440]">
                {isEn
                  ? "Owner engineers and PLN supervisors can scan the QR stamp on any Magflow commissioning report—or verify technician credentials on site—directly against our Cloudflare ledger."
                  : "Pengawas pemilik proyek maupun PLN dapat memindai stempel QR pada laporan komisioning Magflow—atau mengecek kartu identitas teknisi di lapangan—secara langsung."}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <AntoraBtn href="/kartu/MEP-0142" variant="outline-ink">
                  {isEn ? "Sample Engineer ID Card" : "Contoh Kartu ID Teknisi"}
                </AntoraBtn>
              </div>
            </div>

            <div className="lg:col-span-7">
              <VerifikasiLaporanPublik isEn={isEn} />
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          6. REKAM JEJAK PROYEK TERBARU (2023–2026, Perataan Gambar Presisi 0.0px)
          ================================================================= */}
      <section className="border-b border-[#111111]/14 bg-white py-20 lg:py-28">
        <div className="ant-shell">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="ant-mono text-[#6E6E68]">
                {isEn ? "05 / RECENT DEPLOYMENTS" : "05 / PELAKSANAAN PROYEK TERBARU"}
              </p>
              <h2 className="ant-display mt-3 text-[32px] text-[#111111] sm:text-[44px]">
                {isEn ? "BUILT FOR EVERY SECTOR" : "REKAM JEJAK LINTAS SEKTOR"}
              </h2>
            </div>
            <AntoraBtn href="/proyek" variant="outline-ink">
              {isEn ? "View Full Portfolio" : "Portofolio Lengkap"}
            </AntoraBtn>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {proyekSorotan.map((p) => {
              const t = isEn ? p.enText : p.idText;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProyekDipilih(p)}
                  className="group flex flex-col justify-start border border-[#111111]/15 bg-white text-left transition-colors hover:border-[#111111]"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#111111]/12 bg-[#F4F2ED]">
                    <img
                      src={p.img}
                      alt={t.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                    />
                    <span className="ant-mono absolute top-3 left-3 bg-white/95 px-2 py-0.5 text-[10px] text-[#111111]">
                      {p.year} · {p.badge}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="ant-mono text-[10px] text-[#6E6E68]">{p.client}</p>
                      <h3 className="ant-title mt-2 text-[17px] text-[#111111] group-hover:underline">
                        {t.title}
                      </h3>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#111111]/10 pt-3">
                      {p.tags.map((tag) => (
                        <span
                          key={tag}
                          className="ant-mono bg-[#F4F2ED] px-2 py-0.5 text-[10px] text-[#444440]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================
          7. KOLASE ASIMETRIS 3-FOTO OPERASI LAPANGAN (1:1 Antora Factory Collage)
             + GRID MITRA MONOKROM PRESISI (Tanpa Potongan Marquee)
          ================================================================= */}
      <section className="border-b border-[#111111]/14 bg-[#FAFAFA] py-20 lg:py-28">
        <div className="ant-shell">
          <div className="grid items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="ant-mono text-[#6E6E68]">
                {isEn ? "06 / FIELD DISCIPLINE" : "06 / DISIPLIN EKSEKUSI LAPANGAN"}
              </p>
              <h2 className="ant-display mt-3 text-[32px] text-[#111111] sm:text-[46px] lg:text-[54px]">
                {isEn ? (
                  <>
                    INSIDE OUR FIELD
                    <br />
                    COMMISSIONING OPS
                  </>
                ) : (
                  <>
                    DI DALAM OPERASI
                    <br />
                    PENGUJIAN LAPANGAN KAMI
                  </>
                )}
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="max-w-md text-[15px] leading-[1.6] text-[#444440]">
                {isEn
                  ? "Own fleet of Omicron, Kocos, and Megger diagnostic instruments operated by certified engineers across Indonesia."
                  : "Armada instrumen Omicron, Kocos, dan Megger milik sendiri yang dioperasikan langsung oleh engineer bersertifikat K3 & teknis."}
              </p>
            </div>
          </div>

          {/* Kolase 3 Foto Asimetris (8 Kolom Kiri Besar + 4 Kolom Kanan Bertumpuk) */}
          <div className="mt-12 grid gap-5 lg:grid-cols-12">
            <figure className="flex flex-col border border-[#111111]/15 bg-white lg:col-span-8">
              <div className="aspect-[16/11] w-full overflow-hidden bg-[#1F2122]">
                <img
                  src="/assets/antora/field-relay-testing.jpg"
                  alt={
                    isEn
                      ? "Protection engineers testing IEC 61850 relay panels"
                      : "Tim engineer menguji panel proteksi relay IEC 61850"
                  }
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="ant-mono flex items-center justify-between border-t border-[#111111]/12 px-5 py-3.5 text-[10.5px] text-[#444440]">
                <span>
                  {isEn
                    ? "PROTECTION ROOM · IEC 61850 & SECONDARY INJECTION"
                    : "RUANG PROTEKSI · PENGUJIAN RELAY IEC 61850 & INJEKSI SEKUNDER"}
                </span>
                <span>FIG. 01</span>
              </figcaption>
            </figure>

            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
              <figure className="flex flex-col border border-[#111111]/15 bg-white">
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#1F2122]">
                  <img
                    src="/assets/antora/field-hv-testing.jpg"
                    alt={
                      isEn
                        ? "High-voltage switchyard insulation and CT diagnostics"
                        : "Diagnostik isolasi dan CT di switchyard tegangan tinggi"
                    }
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="ant-mono flex items-center justify-between border-t border-[#111111]/12 px-4 py-3 text-[10px] text-[#444440]">
                  <span>{isEn ? "HV SWITCHYARD DIAGNOSTICS" : "DIAGNOSTIK SWITCHYARD HV"}</span>
                  <span>FIG. 02</span>
                </figcaption>
              </figure>

              <figure className="flex flex-col border border-[#111111]/15 bg-white">
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#1F2122]">
                  <img
                    src="/assets/generated/img-e58d3287bac51485.jpg"
                    alt={
                      isEn
                        ? "Energized 275 kV PLN substation switchyard"
                        : "Gardu induk 275 kV PLN yang telah beroperasi"
                    }
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="ant-mono flex items-center justify-between border-t border-[#111111]/12 px-4 py-3 text-[10px] text-[#444440]">
                  <span>{isEn ? "ENERGIZED EHV SUBSTATION" : "GARDU INDUK EHV BEROPERASI"}</span>
                  <span>FIG. 03</span>
                </figcaption>
              </figure>
            </div>
          </div>

          {/* Grid Mitra Monokrom Berbingkai Hairline (Menggantikan Marquee yang Terpotong) */}
          <div className="mt-20">
            <p className="ant-mono text-[#6E6E68]">
              {isEn
                ? "TRUSTED BY NATIONAL UTILITIES, GLOBAL EPCS & INDUSTRIAL LEADERS"
                : "DIPERCAYA UTILITAS KELISTRIKAN, EPC GLOBAL & KAWASAN INDUSTRI"}
            </p>
            <ul className="mt-5 grid grid-cols-2 border-t border-l border-[#111111]/14 bg-white sm:grid-cols-3 lg:grid-cols-6">
              {MITRA_LIST.map((m) => (
                <li
                  key={m.name}
                  className="flex h-24 items-center justify-center border-r border-b border-[#111111]/14 px-5"
                >
                  <img
                    src={m.img}
                    alt={m.name}
                    loading="lazy"
                    className="max-h-9 max-w-[132px] object-contain opacity-70 grayscale transition duration-200 hover:opacity-100 hover:grayscale-0"
                  />
                </li>
              ))}
              <li className="flex h-24 items-center justify-center border-r border-b border-[#111111]/14 bg-[#F4F2ED] px-4 text-center">
                <Link
                  href="/tentang"
                  className="ant-mono text-[10.5px] text-[#111111] hover:underline"
                >
                  {isEn ? "+ LETTERS OF RECOGNITION →" : "+ SURAT APRESIASI MITRA →"}
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* =================================================================
          8. BANNER GARDU SENJA BERLAMPU SOROT MENUJU FOOTER KARBON (1:1 Antora Pre-Footer)
          ================================================================= */}
      <section className="relative overflow-hidden bg-[#1F2122] text-white">
        <img
          src="/assets/antora/dusk-substation.jpg"
          alt={
            isEn
              ? "Floodlit high-voltage substation at dusk"
              : "Gardu induk tegangan tinggi berlampu sorot saat senja"
          }
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(22,24,25,0.88) 0%, rgba(22,24,25,0.62) 55%, rgba(22,24,25,0.38) 100%)",
          }}
        />
        <div className="ant-shell relative z-10 py-24 lg:py-32">
          <p className="ant-mono text-white/70">
            {isEn ? "READY FOR DISPATCH · NATIONWIDE INDONESIA" : "SIAP MOBILISASI · SELURUH INDONESIA"}
          </p>
          <h2 className="ant-display mt-4 max-w-2xl text-[36px] text-white sm:text-[52px] lg:text-[64px]">
            {isEn ? "HAVE AN ENERGIZATION DATE TO HIT?" : "PUNYA TARGET TANGGAL ENERGIZE?"}
          </h2>
          <p className="mt-4 max-w-lg text-[15.5px] leading-[1.6] text-white/80">
            {isEn
              ? "Share your bay scope, voltage level, and outage window. Our commissioning engineers respond via WhatsApp within one business day."
              : "Sampaikan lingkup bay, kelas tegangan, dan jadwal padam Anda. Engineer komisioning kami merespons via WhatsApp dalam 1 hari kerja."}
          </p>
          <div className="mt-8 flex flex-wrap gap-3.5">
            <AntoraBtn href={waUrl} variant="solid-light" external>
              {isEn ? "Talk to an Engineer" : "Konsultasi via WhatsApp"}
            </AntoraBtn>
            <AntoraBtn href="/kontak" variant="ghost-light">
              {isEn ? "Send Project Brief" : "Kirim Rincian Proyek"}
            </AntoraBtn>
          </div>
        </div>
      </section>

      {/* =================================================================
          MODAL DETAIL PROYEK (0px Architectural Datasheet Modal)
          ================================================================= */}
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
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#111111] bg-white shadow-2xl"
          >
            <div className="relative aspect-[16/10] bg-[#1F2122]">
              <img src={proyekDipilih.img} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setProyekDipilih(null)}
                aria-label={isEn ? "Close" : "Tutup"}
                className="absolute top-0 right-0 grid h-12 w-12 place-items-center bg-white text-xl text-[#111111] transition hover:bg-[#F4F2ED]"
              >
                ×
              </button>
            </div>
            <div className="p-6 sm:p-8">
              <p className="ant-mono text-[#6E6E68]">
                {proyekDipilih.client} · {proyekDipilih.year} · {proyekDipilih.badge}
              </p>
              <h3 className="ant-title mt-2 text-2xl text-[#111111]">
                {isEn ? proyekDipilih.enText.title : proyekDipilih.idText.title}
              </h3>
              <p className="mt-3 text-[15px] leading-[1.6] text-[#444440]">
                {isEn ? proyekDipilih.enText.desc : proyekDipilih.idText.desc}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {proyekDipilih.tags.map((tag) => (
                  <span
                    key={tag}
                    className="ant-mono border border-[#111111]/15 bg-[#F4F2ED] px-2.5 py-1 text-[10.5px] text-[#111111]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="mt-6 flex justify-end border-t border-[#111111]/14 pt-5">
                <AntoraBtn
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `Halo PT. Magflow Elektrindo Persada, saya ingin berkonsultasi untuk proyek serupa "${proyekDipilih.idText.title}".`,
                  )}`}
                  variant="solid-ink"
                  external
                >
                  {isEn ? "Discuss Similar Scope" : "Konsultasi Proyek Serupa"}
                </AntoraBtn>
              </div>
            </div>
          </div>
        </div>
      )}
    </ShellSitus>
  );
}
