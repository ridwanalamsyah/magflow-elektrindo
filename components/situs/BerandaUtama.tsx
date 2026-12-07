/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ShellSitus } from "./ShellSitus";
import { useBahasa } from "./BahasaContext";
import { Gardu3DInteraktif, Kartu3D } from "./Panggung3D";
import { VerifikasiLaporanPublik } from "./FiturTc";
import {
  LAYANAN_LIST,
  MITRA_LIST,
  PROYEK_LIST,
  WA_NUMBER,
  type ProyekItem,
} from "./data";
import { OdometerAngka } from "@/components/ui-moments";

interface TahapKomisioning {
  no: number;
  judulId: string;
  judulEn: string;
  subId: string;
  subEn: string;
  ketId: string;
  ketEn: string;
  aktif: ("busbar" | "pmt150" | "trafo" | "pmt20")[];
}

const TAHAP_TC: TahapKomisioning[] = [
  {
    no: 1,
    judulId: "Verifikasi pra-komisioning & SLD",
    judulEn: "Pre-commissioning & SLD verification",
    subId: "Pemeriksaan fisik, pengawatan kontrol, dan kontinuitas mekanis",
    subEn: "Physical inspection, control wiring, and mechanical continuity",
    ketId: "Seluruh terminasi primer-sekunder diverifikasi terhadap gambar kerja yang disetujui sebelum injeksi alat uji.",
    ketEn: "All primary and secondary terminations are verified against approved drawings prior to test injection.",
    aktif: ["busbar", "trafo"],
  },
  {
    no: 2,
    judulId: "Injeksi primer & sekunder terkalibrasi",
    judulEn: "Calibrated primary & secondary injection",
    subId: "IR/PI, TTR, Tan Delta, tahanan kontak, timing PMT, kurva CT/VT",
    subEn: "IR/PI, TTR, Tan Delta, contact resistance, CB timing, CT/VT curves",
    ketId: "Pengukuran dilakukan menggunakan Omicron CPC 100, CMC 356, CT Analyzer, Kocos ACTAS P260, dan Megger MIT525.",
    ketEn: "Measurements executed using calibrated Omicron CPC 100, CMC 356, CT Analyzer, Kocos ACTAS P260, and Megger MIT525.",
    aktif: ["pmt150", "trafo", "pmt20"],
  },
  {
    no: 3,
    judulId: "Uji proteksi, interlock & saksi energize",
    judulEn: "Protection trip, interlock & witnessed energization",
    subId: "Simulasi gangguan 87T/50/51/21, IEC 61850 GOOSE, dan cek dua orang",
    subEn: "87T/50/51/21 fault simulation, IEC 61850 GOOSE, and dual check",
    ketId: "Pengujian trip matriks end-to-end dan interlock SCADA bersama pengawas PLN sebelum pemberian tegangan.",
    ketEn: "End-to-end trip matrix and SCADA interlock testing witnessed by utility engineers prior to energization.",
    aktif: ["busbar", "pmt150", "trafo", "pmt20"],
  },
  {
    no: 4,
    judulId: "Dossier sertifikat PDF ber-QR & BAST",
    judulEn: "QR-verified PDF test dossier & handover",
    subId: "Penerbitan laporan resmi, rekaman as-built, dan serah terima digital",
    subEn: "Official test report issuance, as-built records, and digital BAST",
    ketId: "Setiap lembar hasil uji dilengkapi kode QR yang dapat diverifikasi keasliannya secara publik kapan saja.",
    ketEn: "Every test certificate carries a unique QR code verifiable online by asset owners and auditors.",
    aktif: ["busbar", "pmt150", "trafo", "pmt20"],
  },
];

type FilterKategori = "all" | "hv" | "solar" | "maint";

function DiagramBayTrafo150({ tahap, isEn }: { tahap: TahapKomisioning; isEn: boolean }) {
  const on = (k: "busbar" | "pmt150" | "trafo" | "pmt20") => tahap.aktif.includes(k);
  const stroke = (k: "busbar" | "pmt150" | "trafo" | "pmt20") => (on(k) ? "#15499A" : "#A1A1AA");

  return (
    <div className="rounded-[14px] border border-[#E4E4E7] bg-white p-6">
      <div className="flex items-center justify-between gap-2 text-[13px]">
        <span className="font-semibold text-[#18181B]">Skematik Uji Bay Trafo 150/20 kV</span>
        <span className="rounded-md bg-[#F4F4F5] px-2.5 py-0.5 text-[12px] font-medium text-[#52525B]">
          {isEn ? `Stage ${tahap.no} / 4` : `Tahap ${tahap.no} / 4`}
        </span>
      </div>

      <svg
        viewBox="0 0 420 214"
        className="mt-4 w-full"
        role="img"
        aria-label="Single Line Diagram Bay Trafo 150 kV"
      >
        <text x="16" y="18" fontSize="10" fill="#71717A" fontFamily="Inter, sans-serif">
          Busbar 150 kV
        </text>
        <line x1="16" y1="28" x2="404" y2="28" stroke={stroke("busbar")} strokeWidth={on("busbar") ? 2.5 : 1.5} />

        <line x1="72" y1="28" x2="72" y2="54" stroke="#D4D4D8" strokeWidth="1.4" />
        <rect x="22" y="54" width="100" height="22" rx="4" fill="#FAFAFA" stroke="#E4E4E7" />
        <text x="72" y="68.5" textAnchor="middle" fontSize="10" fill="#71717A">Bay Penghantar 1</text>

        <line x1="372" y1="28" x2="372" y2="54" stroke="#D4D4D8" strokeWidth="1.4" />
        <rect x="340" y="54" width="64" height="22" rx="4" fill="#FAFAFA" stroke="#E4E4E7" />
        <text x="372" y="68.5" textAnchor="middle" fontSize="10" fill="#71717A">Bay Kopel</text>

        <line x1="210" y1="28" x2="210" y2="52" stroke={stroke("pmt150")} strokeWidth={on("pmt150") ? 2.2 : 1.4} />
        <rect
          x="198"
          y="52"
          width="24"
          height="24"
          rx="3"
          fill={on("pmt150") ? "#EFF6FF" : "#FFFFFF"}
          stroke={stroke("pmt150")}
          strokeWidth={on("pmt150") ? 2 : 1.4}
        />
        <text x="232" y="68" fontSize="10.5" fill="#18181B" fontWeight="500">PMT 150 kV + CT</text>

        <line x1="210" y1="76" x2="210" y2="96" stroke={stroke("trafo")} strokeWidth={on("trafo") ? 2.2 : 1.4} />
        <circle cx="210" cy="112" r="16" fill={on("trafo") ? "#EFF6FF" : "#FFFFFF"} stroke={stroke("trafo")} strokeWidth={on("trafo") ? 2 : 1.4} />
        <circle cx="210" cy="134" r="16" fill="none" stroke={stroke("trafo")} strokeWidth={on("trafo") ? 2 : 1.4} />
        <text x="236" y="126" fontSize="10.5" fill="#18181B" fontWeight="500">Trafo Daya 60 MVA</text>

        <line x1="210" y1="150" x2="210" y2="170" stroke={stroke("pmt20")} strokeWidth={on("pmt20") ? 2.2 : 1.4} />
        <rect
          x="200"
          y="170"
          width="20"
          height="20"
          rx="3"
          fill={on("pmt20") ? "#EFF6FF" : "#FFFFFF"}
          stroke={stroke("pmt20")}
          strokeWidth={on("pmt20") ? 2 : 1.4}
        />
        <text x="232" y="184" fontSize="10.5" fill="#18181B" fontWeight="500">Kubikel Incoming 20 kV</text>
        <line x1="210" y1="190" x2="210" y2="208" stroke={stroke("pmt20")} strokeWidth={on("pmt20") ? 2 : 1.4} />
      </svg>

      <p className="mt-3 border-t border-[#E4E4E7] pt-3 text-[13px] leading-relaxed text-[#52525B]">
        {isEn ? tahap.ketEn : tahap.ketId}
      </p>
    </div>
  );
}

export function BerandaUtama() {
  const { isEn } = useBahasa();
  const [tahapAktif, setTahapAktif] = useState<number>(1);
  const [filterProyek, setFilterProyek] = useState<FilterKategori>("all");
  const [selectedProject, setSelectedProject] = useState<ProyekItem | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedProject(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const tahapObj = TAHAP_TC.find((t) => t.no === tahapAktif) ?? TAHAP_TC[0];
  const proyekSorotan = PROYEK_LIST.slice(0, 3);

  const proyekTabel = useMemo(() => {
    if (filterProyek === "all") return PROYEK_LIST.slice(0, 7);
    return PROYEK_LIST.filter((p) => p.cat === filterProyek).slice(0, 7);
  }, [filterProyek]);

  const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    isEn
      ? "Hello PT. Magflow Elektrindo Persada, I would like to consult on a substation, Testing & Commissioning, or solar PV project."
      : "Halo PT. Magflow Elektrindo Persada, saya ingin berkonsultasi mengenai proyek gardu induk, Testing & Commissioning, atau PLTS.",
  )}`;

  return (
    <ShellSitus>
      {/* 1. HERO ARSITEKTURAL GELAP + PANGGUNG 3D INTERAKTIF 360° */}
      <section className="relative overflow-hidden bg-[#0E1A33] text-white">
        <div className="pointer-events-none absolute inset-0">
          <img
            src="/assets/generated/img-13f06096ee3641a2.jpg"
            alt="Switchyard Tegangan Ekstra Tinggi PT. Magflow Elektrindo Persada"
            fetchPriority="high"
            className="h-full w-full object-cover object-center opacity-35"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(108deg, rgba(14,26,51,0.96) 0%, rgba(14,26,51,0.86) 52%, rgba(14,26,51,0.72) 100%)",
            }}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-6 pt-14 pb-12 lg:px-8 lg:pt-20 lg:pb-14">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h1 className="text-4xl leading-[1.08] font-semibold tracking-[-0.03em] text-white sm:text-5xl lg:text-[50px]">
                {isEn
                  ? "High-voltage commissioning, substation engineering, and solar power"
                  : "Rekayasa gardu induk 500 kV, komisioning, dan energi surya"}
              </h1>

              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/78">
                {isEn
                  ? "PT. Magflow Elektrindo Persada executes 70–500 kV substation installation, IEC/SPLN Testing & Commissioning, and utility-scale solar maintenance with calibrated Omicron, Kocos, and Megger instruments."
                  : "PT. Magflow Elektrindo Persada menangani instalasi gardu induk 70–500 kV, Testing & Commissioning berstandar IEC/SPLN, serta pemeliharaan PLTS skala utilitas dengan instrumen Omicron, Kocos, dan Megger terkalibrasi."}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/tc"
                  className="inline-flex h-12 items-center rounded-[10px] bg-[#15499A] px-6 text-[15px] font-medium text-white transition-colors hover:bg-[#0F3A7D]"
                >
                  {isEn ? "Explore T&C Hub & Estimator" : "Buka Hub T&C & Estimator"}
                </Link>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center rounded-[10px] border border-white/25 bg-white/8 px-5 text-[15px] font-medium text-white transition-colors hover:bg-white/15"
                >
                  {isEn ? "Consult Engineering Team" : "Konsultasi Proyek"}
                </a>
              </div>
            </div>

            {/* Panggung 3D Interaktif (putar 360°: Gardu 500 kV / PLTS 145 MWac / Relay IEC 61850) */}
            <div className="lg:col-span-6">
              <Gardu3DInteraktif isEn={isEn} modeAwal="gardu" />
            </div>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-white/15 pt-7 sm:grid-cols-4">
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">
                <OdometerAngka nilai={65} akhiran="+" />
              </p>
              <p className="mt-1 text-[13px] text-white/65">
                {isEn ? "Completed national projects" : "Proyek nasional tuntas"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">
                <OdometerAngka nilai={500} akhiran=" kV" />
              </p>
              <p className="mt-1 text-[13px] text-white/65">
                {isEn ? "Extra-high voltage capability" : "Kapabilitas GITET tertinggi"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">
                <OdometerAngka nilai={145} akhiran=" MWac" />
              </p>
              <p className="mt-1 text-[13px] text-white/65">
                {isEn ? "Cirata Floating Solar PdM" : "PdM PLTS Terapung Cirata"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">ISO × 3</p>
              <p className="mt-1 text-[13px] text-white/65">9001 · 14001 · 45001 · SBU EL004</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. MITRA INDUSTRI & EPC GLOBAL */}
      <section className="border-b border-[#E4E4E7] bg-white px-6 py-9 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-[13px] text-[#71717A]">
              {isEn
                ? "Trusted across Indonesia by utilities, global EPCs, and industrial asset owners"
                : "Dipercaya oleh utilitas kelistrikan nasional, EPC global, dan pemilik kawasan industri"}
            </p>
            <Link href="/tentang" className="text-[13px] font-medium text-[#15499A] hover:underline">
              {isEn ? "Certifications & partner letters →" : "Sertifikasi & surat apresiasi mitra →"}
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 items-center gap-x-8 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
            {MITRA_LIST.slice(0, 6).map((m) => (
              <div key={m.name} className="flex h-9 items-center">
                <img
                  src={m.img}
                  alt={m.name}
                  title={m.name}
                  loading="lazy"
                  className="max-h-8 max-w-[128px] object-contain opacity-70 grayscale transition-opacity duration-200 hover:opacity-100 hover:grayscale-0"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. KAPABILITAS REKAYASA & PENGUJIAN (6 KARTU FOTO BERSIH) */}
      <section className="bg-white px-6 py-18 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B] sm:text-[32px]">
                {isEn ? "Core engineering & testing capabilities" : "Layanan teknik kelistrikan & komisioning"}
              </h2>
              <p className="mt-2 text-[15px] text-[#52525B]">
                {isEn
                  ? "Integrated execution from installation and primary testing to long-term preventive maintenance."
                  : "Eksekusi terpadu dari konstruksi gardu, pengujian primer-sekunder, PLTS, hingga pemeliharaan preventif."}
              </p>
            </div>
            <Link href="/layanan" className="text-[14px] font-medium text-[#15499A] hover:underline">
              {isEn ? "Inspect full services & 6 test units →" : "Lihat detail layanan & armada alat uji →"}
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
                  className="group flex flex-col overflow-hidden rounded-[14px] border border-[#E4E4E7] bg-white"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-[#F4F4F5]">
                    <img
                      src={item.img}
                      alt={txt.judul}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-[16px] font-semibold text-[#18181B]">{txt.judul}</h3>
                    <p className="mt-2 flex-1 text-[14px] leading-relaxed text-[#52525B]">{txt.deskripsi}</p>
                    <Link
                      href={href}
                      className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-[#15499A] hover:underline"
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

      {/* 4. WORKBENCH KOMISIONING INTERAKTIF + VERIFIKASI QR SERTIFIKAT */}
      <section className="border-y border-[#E4E4E7] bg-[#F4F4F5] px-6 py-18 lg:px-8 lg:py-20">
        <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B] sm:text-[32px]">
              {isEn
                ? "Four-stage commissioning & public QR verification"
                : "Tahapan komisioning terukur & verifikasi QR publik"}
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#52525B]">
              {isEn
                ? "Select each stage to inspect the active test circuit on a 150/20 kV transformer bay, or verify an issued test certificate directly."
                : "Pilih setiap tahapan untuk melihat titik pengujian pada bay trafo 150/20 kV, atau periksa langsung nomor sertifikat hasil uji resmi kami."}
            </p>

            <div className="mt-6 space-y-2">
              {TAHAP_TC.map((t) => {
                const dipilih = t.no === tahapAktif;
                return (
                  <button
                    key={t.no}
                    type="button"
                    onClick={() => setTahapAktif(t.no)}
                    className={`flex w-full items-start gap-3.5 rounded-[12px] border p-4 text-left transition-colors ${
                      dipilih
                        ? "border-[#15499A] bg-white"
                        : "border-transparent bg-transparent hover:bg-white/70"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold ${
                        dipilih
                          ? "bg-[#15499A] text-white"
                          : "border border-[#E4E4E7] bg-white text-[#71717A]"
                      }`}
                    >
                      {t.no}
                    </span>
                    <div>
                      <p className={`text-[15px] font-medium ${dipilih ? "text-[#18181B]" : "text-[#52525B]"}`}>
                        {isEn ? t.judulEn : t.judulId}
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#71717A]">
                        {isEn ? t.subEn : t.subId}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-5 lg:col-span-6">
            <DiagramBayTrafo150 tahap={tahapObj} isEn={isEn} />
            <VerifikasiLaporanPublik isEn={isEn} />
          </div>
        </div>
      </section>

      {/* 5. SOROTAN 3 PROYEK UTAMA + INDEKS REKAM JEJAK TERFILTER */}
      <section className="bg-white px-6 py-18 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B] sm:text-[32px]">
                {isEn ? "Selected flagship projects" : "Sorotan proyek strategis"}
              </h2>
              <p className="mt-1.5 text-[15px] text-[#52525B]">
                {isEn
                  ? "Documented execution across 150–500 kV substations and utility/industrial solar PV."
                  : "Dokumentasi pelaksanaan di gardu induk 150–500 kV serta pembangkit surya terapung dan industri."}
              </p>
            </div>
            <Link href="/proyek" className="text-[14px] font-medium text-[#15499A] hover:underline">
              {isEn ? "Open full 17-project gallery →" : "Buka seluruh 17 galeri proyek →"}
            </Link>
          </div>

          <div className="mt-9 grid gap-6 md:grid-cols-3">
            {proyekSorotan.map((p) => {
              const txt = isEn ? p.enText : p.idText;
              return (
                <Kartu3D
                  key={p.id}
                  onClick={() => setSelectedProject(p)}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-[14px] border border-[#E4E4E7] bg-white"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-[#F4F4F5]">
                    <img
                      src={p.img}
                      alt={txt.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between text-[12px] text-[#71717A]">
                      <span className="font-medium text-[#15499A]">{p.client}</span>
                      <span>{p.year}</span>
                    </div>
                    <h3 className="mt-1.5 text-[16px] leading-snug font-semibold text-[#18181B]">{txt.title}</h3>
                    <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-[#52525B]">{txt.desc}</p>
                  </div>
                </Kartu3D>
              );
            })}
          </div>

          <div className="mt-12">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
              <p className="text-[14px] font-semibold text-[#18181B]">
                {isEn ? "Quick project index" : "Indeks rekam jejak pilihan"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: isEn ? "All" : "Semua" },
                    { id: "hv", label: isEn ? "High voltage" : "Tegangan tinggi" },
                    { id: "solar", label: "PLTS" },
                    { id: "maint", label: isEn ? "Maintenance" : "Pemeliharaan" },
                  ] as { id: FilterKategori; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterProyek(tab.id)}
                    className={`h-8 rounded-lg px-3 text-[12px] font-medium transition-colors ${
                      filterProyek === tab.id
                        ? "bg-[#15499A] text-white"
                        : "border border-[#E4E4E7] bg-white text-[#52525B] hover:bg-[#F4F4F5]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-[14px] border border-[#E4E4E7]">
              <table className="w-full text-left text-[14px] sm:min-w-[620px]">
                <tbody className="divide-y divide-[#E4E4E7]">
                  {proyekTabel.map((p) => {
                    const txt = isEn ? p.enText : p.idText;
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedProject(p)}
                        className="cursor-pointer transition-colors hover:bg-[#F4F4F5]/70"
                      >
                        <td className="w-16 px-4 py-3 align-top text-[13px] text-[#71717A] sm:w-20 sm:px-5">{p.year}</td>
                        <td className="px-4 py-3 font-medium text-[#18181B] sm:px-5">
                          {txt.title}
                          <span className="mt-0.5 block text-[13px] font-normal text-[#71717A] sm:hidden">
                            {p.client} · {p.badge}
                          </span>
                        </td>
                        <td className="hidden px-5 py-3 text-[#52525B] sm:table-cell">{p.client}</td>
                        <td className="hidden px-5 py-3 text-right text-[13px] text-[#71717A] sm:table-cell">{p.badge}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 6. EKOSISTEM DIGITAL MAGFLOW FIELDOPS & CTA KONSULTASI */}
      <section className="border-t border-[#E4E4E7] bg-[#F4F4F5] px-6 py-18 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-6xl space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B] sm:text-[32px]">
                {isEn
                  ? "Connected field operations & client transparency"
                  : "Operasional lapangan & pelaporan klien terintegrasi"}
              </h2>
              <p className="mt-2 text-[15px] text-[#52525B]">
                {isEn
                  ? "Every project runs on Magflow FieldOps: native Android app for site engineers, web panel for management, and live handover portal for clients."
                  : "Setiap proyek berjalan di satu sistem: aplikasi Android untuk teknisi, panel kantor untuk manajemen, dan portal progres untuk klien."}
              </p>
            </div>
            <Link href="/kalkulator" className="text-[14px] font-medium text-[#15499A] hover:underline">
              {isEn ? "Try 3D Solar Rooftop Calculator →" : "Coba Kalkulator PLTS 3D →"}
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <div className="flex flex-col justify-between rounded-[14px] border border-[#E4E4E7] bg-white p-6">
              <div>
                <h3 className="text-[16px] font-semibold text-[#18181B]">Panel Admin &amp; Kantor</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#52525B]">
                  Untuk direktur, PM, HR, K3, dan keuangan: keputusan harian, progres proyek, absensi, payroll, dan tagihan termin dalam satu tempat.
                </p>
              </div>
              <Link
                href="/masuk"
                className="mt-6 inline-flex h-11 w-fit items-center rounded-[10px] bg-[#15499A] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[#0F3A7D]"
              >
                Masuk Panel Kantor
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-[14px] border border-[#E4E4E7] bg-white p-6">
              <div>
                <h3 className="text-[16px] font-semibold text-[#18181B]">Portal Klien Proyek</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#52525B]">
                  Untuk pemilik pekerjaan: progres dan foto dari lapangan, dokumen uji ber-QR, tagihan, dan tanda tangan BAST langsung dari browser.
                </p>
              </div>
              <Link
                href="/masuk"
                className="mt-6 inline-flex h-11 w-fit items-center rounded-[10px] border border-[#E4E4E7] bg-white px-5 text-[14px] font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
              >
                Masuk Portal Klien
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-[14px] bg-[#0E1A33] p-6 text-white">
              <div>
                <h3 className="text-[16px] font-semibold text-white">Aplikasi lapangan Android</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-white/75">
                  Untuk teknisi di site: absen dengan wajah dan lokasi, laporan harian berfoto, form uji, serah terima alat lewat QR. Tetap bekerja saat sinyal hilang.
                </p>
              </div>
              <Link
                href="/aplikasi"
                className="mt-6 inline-flex h-11 w-fit items-center rounded-[10px] bg-white px-5 text-[14px] font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
              >
                Unduh aplikasi
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-6 rounded-[14px] bg-[#0E1A33] p-8 text-white">
            <div className="max-w-xl">
              <h3 className="text-2xl leading-snug font-semibold text-white">
                {isEn
                  ? "Ready to schedule commissioning, substation work, or a solar survey?"
                  : "Siap menjadwalkan pengujian gardu induk atau survei PLTS?"}
              </h3>
              <p className="mt-1.5 text-[14px] text-white/70">
                {isEn
                  ? "Direct engineering consultation · Cangkuang, Bandung, West Java"
                  : "Konsultasi teknis langsung · Cangkuang, Kab. Bandung, Jawa Barat"}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center rounded-[10px] bg-white px-6 text-[14px] font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
              >
                {isEn ? "Chat via WhatsApp" : "Hubungi via WhatsApp"}
              </a>
              <Link
                href="/kontak"
                className="inline-flex h-12 items-center rounded-[10px] border border-white/25 px-5 text-[14px] font-medium text-white transition-colors hover:bg-white/10"
              >
                {isEn ? "Project inquiry form" : "Kirim rincian proyek"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* MODAL DETAIL PROYEK */}
      {selectedProject && (
        <div
          onClick={() => setSelectedProject(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[14px] bg-white shadow-xl"
          >
            <div className="relative aspect-[16/10] bg-[#18181B]">
              <img
                src={selectedProject.img}
                alt={isEn ? selectedProject.enText.title : selectedProject.idText.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Tutup modal"
                className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-lg font-medium text-[#18181B]"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <p className="text-[13px] text-[#71717A]">
                <span className="font-medium text-[#15499A]">{selectedProject.client}</span> · {selectedProject.year} · {selectedProject.badge}
              </p>
              <h3 className="mt-1.5 text-xl font-semibold text-[#18181B]">
                {isEn ? selectedProject.enText.title : selectedProject.idText.title}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#52525B]">
                {isEn ? selectedProject.enText.desc : selectedProject.idText.desc}
              </p>
              <div className="mt-6 flex justify-end gap-2.5 border-t border-[#E4E4E7] pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="h-11 rounded-[10px] border border-[#E4E4E7] px-4 text-sm font-medium text-[#52525B]"
                >
                  Tutup
                </button>
                <a
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `Halo PT. Magflow Elektrindo Persada, saya tertarik berkonsultasi mengenai proyek serupa "${selectedProject.idText.title}".`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center rounded-[10px] bg-[#15499A] px-5 text-sm font-medium text-white hover:bg-[#0F3A7D]"
                >
                  Konsultasi proyek serupa →
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </ShellSitus>
  );
}
