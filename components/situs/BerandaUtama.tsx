/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ShellSitus } from "./ShellSitus";
import { useBahasa } from "./BahasaContext";
import { Gardu3DInteraktif, Kartu3D } from "./Panggung3D";
import { FloatingSolarCanvas } from "./CanvasSimulasi";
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
 judulId: "Inspeksi sebelum komisioning",
 judulEn: "Pre-commissioning inspection",
 subId: "Cek fisik, kabel, dan komponen terhadap SLD",
 subEn: "Physical, wiring, and component check against SLD",
 ketId: "Instalasi dicocokkan dengan single line diagram dan dokumen teknis sebelum alat uji dipasang.",
 ketEn: "Installation is verified against the single line diagram and approved drawings prior to test connection.",
 aktif: ["busbar", "trafo"],
 },
 {
 no: 2,
 judulId: "Pengujian dan pengukuran",
 judulEn: "Primary & secondary injection testing",
 subId: "Tahanan isolasi, pentanahan, rasio CT/VT, kontak, kualitas daya",
 subEn: "Insulation resistance, grounding, CT/VT ratio, contact timing, power quality",
 ketId: "Pengujian parameter primer dan sekunder menggunakan Omicron CPC 100, CMC 356, CT Analyzer, Kocos, dan Megger.",
 ketEn: "Primary and secondary tests conducted with calibrated Omicron CPC 100, CMC 356, CT Analyzer, Kocos, and Megger.",
 aktif: ["pmt150", "trafo", "pmt20"],
 },
 {
 no: 3,
 judulId: "Energize dan uji fungsi",
 judulEn: "Energization & functional interlock",
 subId: "Pengaliran daya bertahap, uji relai proteksi & trip circuit",
 subEn: "Phased energization, protection relay trip & interlock check",
 ketId: "Cek dua orang sebelum energize, uji proteksi 87T/50/51/21, sinkronisasi SCADA/IEC 61850, dan saksi PLN.",
 ketEn: "Two-person pre-energize verification, 87T/50/51/21 protection trip tests, IEC 61850 SCADA check, and utility witness.",
 aktif: ["busbar", "pmt150", "trafo", "pmt20"],
 },
 {
 no: 4,
 judulId: "Serah terima",
 judulEn: "Handover & commissioning dossier",
 subId: "Berita acara, as-built, laporan T&C ber-QR, pelatihan operator",
 subEn: "Handover BAST, as-built drawings, QR-verified T&C report, operator training",
 ketId: "Seluruh hasil pengujian diterbitkan sebagai laporan PDF resmi dengan QR verifikasi publik dan BAST digital.",
 ketEn: "All test sheets are issued as signed PDF reports with public QR verification and digital BAST handover.",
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
 <span className="font-semibold text-[#18181B]">Bay trafo 150 kV</span>
 <span className="text-[#71717A]">
 {isEn ? `Stage ${tahap.no} of 4` : `Tahap ${tahap.no} dari 4`}
 </span>
 </div>

 <svg
 viewBox="0 0 420 220"
 className="mt-4 w-full"
 role="img"
 aria-label="Single Line Diagram Bay Trafo 150 kV"
 >
 <text x="16" y="20" fontSize="10" fill="#71717A" fontFamily="Inter, sans-serif">
 Busbar 150 kV
 </text>
 <line
 x1="16"
 y1="30"
 x2="404"
 y2="30"
 stroke={stroke("busbar")}
 strokeWidth={on("busbar") ? 2.6 : 1.6}
 />

 {/* Bay 1 */}
 <line x1="90" y1="30" x2="90" y2="56" stroke="#D4D4D8" strokeWidth="1.4" />
 <rect x="66" y="56" width="48" height="22" rx="4" fill="#FAFAFA" stroke="#E4E4E7" />
 <text x="90" y="70" textAnchor="middle" fontSize="9.5" fill="#71717A">
 Bay 1
 </text>

 {/* Bay 3 */}
 <line x1="330" y1="30" x2="330" y2="56" stroke="#D4D4D8" strokeWidth="1.4" />
 <rect x="306" y="56" width="48" height="22" rx="4" fill="#FAFAFA" stroke="#E4E4E7" />
 <text x="330" y="70" textAnchor="middle" fontSize="9.5" fill="#71717A">
 Bay 3
 </text>

 {/* Bay 2 Utama (Aktif) */}
 <line
 x1="210"
 y1="30"
 x2="210"
 y2="54"
 stroke={stroke("pmt150")}
 strokeWidth={on("pmt150") ? 2.2 : 1.5}
 />
 <rect
 x="198"
 y="54"
 width="24"
 height="24"
 rx="3"
 fill={on("pmt150") ? "#EFF6FF" : "#FFFFFF"}
 stroke={stroke("pmt150")}
 strokeWidth={on("pmt150") ? 2 : 1.4}
 />
 <text x="232" y="70" fontSize="10.5" fill="#18181B" fontWeight="500">
 PMT 150 kV
 </text>

 <line
 x1="210"
 y1="78"
 x2="210"
 y2="98"
 stroke={stroke("trafo")}
 strokeWidth={on("trafo") ? 2.2 : 1.5}
 />

 {/* Simbol Trafo Dua Belitan */}
 <circle
 cx="210"
 cy="114"
 r="16"
 fill={on("trafo") ? "#EFF6FF" : "#FFFFFF"}
 stroke={stroke("trafo")}
 strokeWidth={on("trafo") ? 2 : 1.5}
 />
 <circle
 cx="210"
 cy="136"
 r="16"
 fill="none"
 stroke={stroke("trafo")}
 strokeWidth={on("trafo") ? 2 : 1.5}
 />
 <text x="236" y="128" fontSize="10.5" fill="#18181B" fontWeight="500">
 Trafo 60 MVA
 </text>

 <line
 x1="210"
 y1="152"
 x2="210"
 y2="172"
 stroke={stroke("pmt20")}
 strokeWidth={on("pmt20") ? 2.2 : 1.5}
 />
 <rect
 x="200"
 y="172"
 width="20"
 height="20"
 rx="3"
 fill={on("pmt20") ? "#EFF6FF" : "#FFFFFF"}
 stroke={stroke("pmt20")}
 strokeWidth={on("pmt20") ? 2 : 1.4}
 />
 <text x="232" y="186" fontSize="10.5" fill="#18181B" fontWeight="500">
 PMT 20 kV
 </text>

 <line
 x1="210"
 y1="192"
 x2="210"
 y2="212"
 stroke={stroke("pmt20")}
 strokeWidth={on("pmt20") ? 2 : 1.4}
 />
 </svg>

 <p className="mt-3 border-t border-[#E4E4E7] pt-3 text-[13px] leading-normal text-[#52525B]">
 {isEn ? tahap.ketEn : tahap.ketId}
 </p>
 </div>
 );
}

export function BerandaUtama() {
 const { isEn } = useBahasa();
 const [tahapAktif, setTahapAktif] = useState<number>(1);
 const [cirataMode, setCirataMode] = useState<"foto" | "simulasi">("foto");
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

 const proyekTersaring = useMemo(() => {
 if (filterProyek === "all") return PROYEK_LIST.slice(0, 8);
 return PROYEK_LIST.filter((p) => p.cat === filterProyek).slice(0, 8);
 }, [filterProyek]);

 const proyekFotoUnggulan = PROYEK_LIST.slice(0, 6);
 const alatUnggulan = PERALATAN_LIST.slice(0, 3);

 const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
 isEn
 ? "Hello PT. Magflow Elektrindo Persada, I would like to discuss a Testing & Commissioning, Substation, or Solar PV project."
 : "Halo PT. Magflow Elektrindo Persada, saya ingin berkonsultasi mengenai kebutuhan proyek Testing & Commissioning, gardu induk, atau PLTS.",
 )}`;

 return (
 <ShellSitus heroGelap>
 {/* 1. HERO PENUH GARDU INDUK 500 kV + MOTIF 31 DERAJAT + PANGGUNG 3D INTERAKTIF */}
 <section className="relative flex min-h-[90svh] flex-col justify-between overflow-hidden bg-[#0E1A33] pt-24 pb-10 text-white lg:pt-28 lg:pb-12">
 <div className="pointer-events-none absolute inset-0 z-0">
 <img
 src="/assets/generated/img-13f06096ee3641a2.jpg"
 alt="Gardu Induk Tegangan Tinggi PT. Magflow Elektrindo Persada"
 fetchPriority="high"
 className="h-full w-full object-cover object-center opacity-55"
 />
 <div
 className="absolute inset-0"
 style={{
 background:
 "linear-gradient(106deg, rgba(14,26,51,0.95) 0%, rgba(14,26,51,0.82) 52%, rgba(14,26,51,0.62) 100%)",
 }}
 />
 {/* Motif garis miring 31 derajat khas identitas logo Magflow */}
 <svg
 aria-hidden="true"
 className="absolute top-0 right-1/4 h-full w-64 opacity-[0.08]"
 viewBox="0 0 260 600"
 preserveAspectRatio="none"
 >
 <polygon points="90,0 132,0 42,600 0,600" fill="#FFFFFF" />
 <polygon points="154,0 196,0 106,600 64,600" fill="#FFFFFF" />
 <polygon points="218,0 260,0 170,600 128,600" fill="#FFFFFF" />
 </svg>
 </div>

 <div className="relative z-10 mx-auto my-auto w-full max-w-6xl px-6 py-8 lg:px-8">
 <div className="grid items-center gap-10 lg:grid-cols-12">
 <div className="lg:col-span-6">
 <h1 className="text-4xl leading-[1.08] font-semibold tracking-[-0.03em] text-white sm:text-5xl lg:text-[52px]">
 {isEn
 ? "Electrical engineering, 500 kV testing, and solar energy"
 : "Solusi teknik kelistrikan, pengujian 500 kV, dan energi surya"}
 </h1>

 <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/80">
 {isEn
 ? "From 70 to 500 kV high-voltage substations to 145 MWac floating solar — executed directly in the field by our own BNSP-certified engineers using calibrated Omicron, Kocos, and Megger instruments."
 : "Dari gardu induk 70 sampai 500 kV hingga PLTS terapung 145 MWac. Dikerjakan langsung di lapangan oleh tim bersertifikat BNSP dengan instrumen Omicron, Kocos, dan Megger terkalibrasi."}
 </p>

 <div className="mt-8 flex flex-wrap items-center gap-3">
 <a
 href={waUrl}
 target="_blank"
 rel="noopener noreferrer"
 className="inline-flex h-12 items-center rounded-[10px] bg-white px-6 text-[15px] font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
 >
 {isEn ? "Free consultation" : "Konsultasi gratis"}
 </a>
 <Link
 href="/tc"
 className="inline-flex h-12 items-center rounded-[10px] border border-white/30 bg-[#15499A] px-6 text-[15px] font-medium text-white transition-colors hover:bg-[#0F3A7D]"
 >
 {isEn ? "Testing & Commissioning Hub" : "Hub Testing & Commissioning"}
 </Link>
 <a
 href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
 download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
 className="inline-flex h-12 items-center px-2 text-[13px] font-medium text-white/75 transition-colors hover:text-white"
 >
 Profil perusahaan 2026 (PDF)
 </a>
 </div>
 </div>

 <div className="lg:col-span-6">
 <Gardu3DInteraktif isEn={isEn} />
 </div>
 </div>
 </div>

 {/* Baris KPI Bawah Hero (selaras kanvas P-Beranda) */}
 <div className="relative z-10 mx-auto w-full max-w-6xl px-6 lg:px-8">
 <div className="grid grid-cols-2 gap-6 border-t border-white/15 pt-6 sm:grid-cols-4">
 <div>
 <p className="text-2xl font-semibold text-white sm:text-3xl">
 <OdometerAngka nilai={65} akhiran="+" />
 </p>
 <p className="mt-1 text-[13px] text-white/65">
 {isEn ? "completed projects" : "proyek selesai"}
 </p>
 </div>
 <div>
 <p className="text-2xl font-semibold text-white sm:text-3xl">
 <OdometerAngka nilai={500} akhiran=" kV" />
 </p>
 <p className="mt-1 text-[13px] text-white/65">
 {isEn ? "highest voltage class" : "tegangan tertinggi"}
 </p>
 </div>
 <div>
 <p className="text-2xl font-semibold text-white sm:text-3xl">
 <OdometerAngka nilai={145} akhiran=" MWac" />
 </p>
 <p className="mt-1 text-[13px] text-white/65">
 {isEn ? "Cirata Floating Solar" : "PLTS Terapung Cirata"}
 </p>
 </div>
 <div>
 <p className="text-2xl font-semibold text-white sm:text-3xl">3 ISO</p>
 <p className="mt-1 text-[13px] text-white/65">9001, 14001, 45001 · SBU EL004</p>
 </div>
 </div>
 </div>
 </section>

 {/* 2. MITRA STRATEGIS (GRID STATIS SEIMBANG — TANPA CAROUSEL) */}
 <section className="border-b border-[#E4E4E7] bg-white px-6 py-10 lg:px-8">
 <div className="mx-auto max-w-6xl">
 <p className="text-[13px] text-[#71717A]">
 {isEn
 ? "Trusted by national utilities, global EPC contractors, and industrial operators"
 : "Dipercaya utilitas nasional, kontraktor EPC global, dan operator industri"}
 </p>
 <div className="mt-6 grid grid-cols-3 items-center gap-x-8 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
 {MITRA_LIST.map((m) => (
 <div key={m.name} className="flex h-10 items-center justify-start">
 <img
 src={m.img}
 alt={m.name}
 title={m.name}
 loading="lazy"
 className="max-h-8 max-w-[116px] object-contain opacity-70 grayscale transition-opacity duration-200 hover:opacity-100 hover:grayscale-0"
 />
 </div>
 ))}
 </div>
 </div>
 </section>

 {/* 3. SELURUH SIKLUS PROYEK LISTRIK (6 LAYANAN DENGAN FOTO ASLI) */}
 <section className="bg-white px-6 py-16 lg:px-8 lg:py-20">
 <div className="mx-auto max-w-6xl">
 <div className="flex flex-wrap items-end justify-between gap-4">
 <div className="max-w-xl">
 <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B] sm:text-[34px]">
 {isEn ? "Full lifecycle of electrical projects" : "Seluruh siklus proyek listrik"}
 </h2>
 <p className="mt-2.5 text-[15px] text-[#52525B]">
 {isEn
 ? "From installation and primary testing to commissioning handover, handled by one integrated field team."
 : "Dari instalasi, pengujian primer-sekunder, hingga serah terima — satu tim lapangan yang sama."}
 </p>
 </div>
 <Link
 href="/layanan"
 className="text-[14px] font-medium text-[#15499A] transition-colors hover:underline"
 >
 {isEn ? "See all services and test fleet →" : "Lihat seluruh layanan dan alat uji →"}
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
 <p className="mt-2 flex-1 text-[14px] leading-normal text-[#52525B]">
 {txt.deskripsi}
 </p>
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

 {/* 4. DIUJI DULU, BARU DIALIRI (4 TAHAP KOMISIONING + SLD BAY TRAFO 150 kV + VERIFIKASI QR) */}
 <section className="border-y border-[#E4E4E7] bg-[#F4F4F5] px-6 py-16 lg:px-8 lg:py-20">
 <div className="mx-auto max-w-6xl space-y-10">
 <div className="grid items-start gap-10 lg:grid-cols-12">
 <div className="lg:col-span-6">
 <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B] sm:text-[34px]">
 {isEn ? "Tested first, then energized" : "Diuji dulu, baru dialiri"}
 </h2>
 <p className="mt-2.5 text-[15px] text-[#52525B]">
 {isEn
 ? "Commissioning follows IEC 60364, IEEE, SNI PUIL, and PLN technical procedures. Select a stage to inspect the scope on the 150 kV transformer bay."
 : "Pengujian mengacu IEC 60364, IEEE, SNI PUIL, dan prosedur teknis PLN. Pilih tahapnya untuk melihat cakupan pada bay trafo 150 kV."}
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
 <p
 className={`text-[15px] font-medium ${
 dipilih ? "text-[#18181B]" : "text-[#52525B]"
 }`}
 >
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

 <p className="mt-4 text-[13px] text-[#71717A]">
 Alat uji: Omicron CPC 100, CMC 356, CT Analyzer, Kocos ACTAS P260, dan Megger MIT525.
 </p>
 </div>

 <div className="space-y-5 lg:col-span-6">
 <DiagramBayTrafo150 tahap={tahapObj} isEn={isEn} />
 <VerifikasiLaporanPublik isEn={isEn} />
 </div>
 </div>

 <div className="grid gap-4 sm:grid-cols-3">
 {[
 {
 href: "/tc",
 judul: isEn ? "T&C Scope Estimator" : "Estimator Cakupan T&C",
 ket: isEn
 ? "Estimate days, crew size, and test instruments for 20–500 kV"
 : "Hitung estimasi durasi, personel, dan alat uji untuk gardu 20–500 kV",
 },
 {
 href: "/tc",
 judul: isEn ? "IEC & SPLN ITP Matrix" : "Matriks ITP IEC & SPLN",
 ket: isEn
 ? "Hold & witness criteria for transformer, CB, CT/VT, relay, and GIS"
 : "Kriteria lulus dan titik saksi PLN untuk trafo, PMT, CT/VT, relay, dan GIS",
 },
 {
 href: "/tc",
 judul: isEn ? "Calibrated Fleet Dispatch" : "Sewa Alat Uji & Operator",
 ket: isEn
 ? "Omicron, Kocos, and Megger mobilized directly with certified operators"
 : "Mobilisasi Omicron, Kocos, dan Megger bersama operator bersertifikat",
 },
 ].map((item) => (
 <Kartu3D
 key={item.judul}
 className="rounded-[14px] border border-[#E4E4E7] bg-white"
 >
 <Link href={item.href} className="block p-5">
 <p className="text-[15px] font-semibold text-[#15499A]">{item.judul}</p>
 <p className="mt-1.5 text-[13px] leading-normal text-[#52525B]">{item.ket}</p>
 </Link>
 </Kartu3D>
 ))}
 </div>
 </div>
 </section>

 {/* 5. PROYEK UNGGULAN ENERGI SURYA — CIRATA 145 MWac + KALKULATOR PLTS */}
 <section className="bg-[#0E1A33] px-6 py-16 text-white lg:px-8 lg:py-20">
 <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-12">
 <div className="space-y-4 lg:col-span-5">
 <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-white sm:text-[34px]">
 PLTS Terapung Cirata 145 MWac
 </h2>
 <p className="text-[15px] leading-relaxed text-white/75">
 {isEn
 ? "Entrusted by PT. PowerChina International Indonesia for Onshore and Offshore Predictive Maintenance at Southeast Asia's largest floating solar power plant, alongside industrial rooftop PV up to 500 kWp."
 : "Dipercaya PT. PowerChina International Indonesia untuk Predictive Maintenance Onshore & Offshore pada PLTS terapung terbesar di Asia Tenggara, serta instalasi PLTS atap industri hingga 500 kWp."}
 </p>

 <div className="grid grid-cols-2 gap-3 pt-2">
 <div className="rounded-[12px] border border-white/15 bg-white/[0.04] p-4">
 <p className="text-[12px] text-white/55">{isEn ? "Capacity" : "Kapasitas"}</p>
 <p className="mt-1 text-[16px] font-semibold text-white">145 MWac</p>
 </div>
 <div className="rounded-[12px] border border-white/15 bg-white/[0.04] p-4">
 <p className="text-[12px] text-white/55">{isEn ? "EPC Partner" : "Mitra Utama"}</p>
 <p className="mt-1 text-[16px] font-semibold text-white">PowerChina</p>
 </div>
 </div>

 <div className="pt-3">
 <Link
 href="/kalkulator"
 className="inline-flex h-12 items-center rounded-[10px] bg-white px-6 text-[14px] font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
 >
 {isEn ? "Open 3D Solar PV Calculator →" : "Hitung estimasi PLTS 3D →"}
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
 { id: "foto", label: isEn ? "Site photo" : "Foto lapangan" },
 { id: "simulasi", label: isEn ? "Live diagram" : "Simulasi daya" },
 ]}
 />
 </div>
 </div>

 {cirataMode === "foto" ? (
 <div className="overflow-hidden rounded-[14px] border border-white/15">
 <img
 src="/assets/generated/img-69238ca7f2343e93.jpg"
 alt="PLTS Terapung Cirata 145 MWac"
 loading="lazy"
 className="aspect-[16/10] w-full object-cover"
 />
 </div>
 ) : (
 <div className="overflow-hidden rounded-[14px] border border-white/15 bg-[#091224] p-2">
 <FloatingSolarCanvas />
 </div>
 )}
 </div>
 </div>
 </section>

 {/* 6. REKAM JEJAK PROYEK (TABEL RINGKAS SELARAS KANVAS + GALERI FOTO) */}
 <section className="border-b border-[#E4E4E7] bg-white px-6 py-16 lg:px-8 lg:py-20">
 <div className="mx-auto max-w-6xl">
 <div className="flex flex-wrap items-end justify-between gap-4">
 <div>
 <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B] sm:text-[34px]">
 {isEn ? "Project track record" : "Rekam jejak"}
 </h2>
 <p className="mt-1.5 text-[15px] text-[#52525B]">
 {isEn
 ? "65+ projects completed nationwide. Representative assignments below."
 : "65+ proyek selesai di seluruh Indonesia. Sebagian di bawah ini."}
 </p>
 </div>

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
 className={`h-9 rounded-lg px-3.5 text-[13px] font-medium transition-colors ${
 filterProyek === tab.id
 ? "bg-[#15499A] text-white"
 : "border border-[#E4E4E7] bg-white text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
 }`}
 >
 {tab.label}
 </button>
 ))}
 </div>
 </div>

 <div className="mt-8 overflow-x-auto rounded-[14px] border border-[#E4E4E7]">
 <table className="w-full min-w-[640px] text-left text-[14px]">
 <tbody className="divide-y divide-[#E4E4E7]">
 {proyekTersaring.map((p) => {
 const txt = isEn ? p.enText : p.idText;
 return (
 <tr
 key={p.id}
 onClick={() => setSelectedProject(p)}
 className="cursor-pointer transition-colors hover:bg-[#F4F4F5]/70"
 >
 <td className="w-20 px-5 py-3.5 text-[13px] text-[#71717A]">{p.year}</td>
 <td className="px-5 py-3.5 font-medium text-[#18181B]">{txt.title}</td>
 <td className="px-5 py-3.5 text-[#52525B]">{p.client}</td>
 <td className="px-5 py-3.5 text-right text-[13px] text-[#71717A]">{p.badge}</td>
 </tr>
 );
 })}
 </tbody>
 </table>
 </div>

 <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
 {proyekFotoUnggulan.map((p) => {
 const txt = isEn ? p.enText : p.idText;
 return (
 <Kartu3D
 key={p.id}
 onClick={() => setSelectedProject(p)}
 className="group flex cursor-pointer flex-col overflow-hidden rounded-[14px] border border-[#E4E4E7] bg-white"
 >
 <div className="aspect-[4/3] overflow-hidden bg-[#F4F4F5]">
 <img
 src={p.img}
 alt={txt.title}
 loading="lazy"
 className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
 />
 </div>
 <div className="flex flex-1 flex-col p-5">
 <div className="flex items-center justify-between gap-2 text-[13px] text-[#71717A]">
 <span className="font-medium text-[#15499A]">{p.client}</span>
 <span>{p.year}</span>
 </div>
 <h3 className="mt-1.5 text-[16px] leading-snug font-semibold text-[#18181B]">
 {txt.title}
 </h3>
 <p className="mt-1.5 flex-1 text-[13px] leading-normal text-[#52525B]">
 {txt.desc}
 </p>
 </div>
 </Kartu3D>
 );
 })}
 </div>

 <div className="mt-8 flex justify-end">
 <Link href="/proyek" className="text-[14px] font-medium text-[#15499A] hover:underline">
 {isEn ? "View all 17 documented projects →" : "Lihat seluruh 17 dokumentasi proyek →"}
 </Link>
 </div>
 </div>
 </section>

 {/* 7. APRESIASI RESMI MITRA + ARMADA ALAT UJI TERKALIBRASI */}
 <section className="bg-[#F4F4F5] px-6 py-16 lg:px-8 lg:py-20">
 <div className="mx-auto max-w-6xl space-y-14">
 <div>
 <div className="flex flex-wrap items-end justify-between gap-4">
 <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B] sm:text-[34px]">
 {isEn ? "Signed appreciation from partners" : "Apresiasi resmi dari mitra proyek"}
 </h2>
 <Link href="/tentang" className="text-[14px] font-medium text-[#15499A] hover:underline">
 {isEn ? "Company profile & ISO →" : "Profil perusahaan & sertifikasi ISO →"}
 </Link>
 </div>

 <div className="mt-8 grid gap-6 md:grid-cols-2">
 <div className="flex flex-col justify-between rounded-[14px] border border-[#E4E4E7] bg-white p-6">
 <div>
 <div className="flex items-center justify-between gap-2">
 <span className="text-[16px] font-semibold text-[#18181B]">PT. Siemens Indonesia</span>
 <span className="text-[13px] text-[#71717A]">20 Sep 2018 · KDL HSM#2</span>
 </div>
 <blockquote className="mt-4 text-[15px] leading-relaxed text-[#52525B]">
 &ldquo;Through this letter, we express our appreciation for the success in completing the KDL
 HSM#2 project on time and well received.&rdquo;
 </blockquote>
 </div>
 <div className="mt-5 flex items-center justify-between border-t border-[#E4E4E7] pt-3.5 text-[13px]">
 <span className="font-medium text-[#18181B]">Gelar Caesar</span>
 <span className="font-medium text-[#15803D]">Selesai tepat waktu</span>
 </div>
 </div>

 <div className="flex flex-col justify-between rounded-[14px] border border-[#E4E4E7] bg-white p-6">
 <div>
 <div className="flex items-center justify-between gap-2">
 <span className="text-[16px] font-semibold text-[#18181B]">PT. Multi Fabrindo</span>
 <span className="text-[13px] text-[#71717A]">22 Jan 2024 · GI 150 kV Kentungan II</span>
 </div>
 <blockquote className="mt-4 text-[15px] leading-relaxed text-[#52525B]">
 &ldquo;Through this letter we express our appreciation for the successful completion of the
 GI 150 kV Kentungan II (Kalasan) project on time and well received.&rdquo;
 </blockquote>
 </div>
 <div className="mt-5 flex items-center justify-between border-t border-[#E4E4E7] pt-3.5 text-[13px]">
 <span className="font-medium text-[#18181B]">Widyanto P. Raharjo</span>
 <span className="font-medium text-[#15803D]">GI 150 kV terverifikasi</span>
 </div>
 </div>
 </div>
 </div>

 <div>
 <div className="flex flex-wrap items-end justify-between gap-4">
 <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B] sm:text-[34px]">
 {isEn ? "Calibrated test fleet ready to mobilize" : "Armada alat uji terkalibrasi siap mobilisasi"}
 </h2>
 <Link href="/layanan#peralatan" className="text-[14px] font-medium text-[#15499A] hover:underline">
 {isEn ? "View all 6 instruments →" : "Lihat seluruh 6 unit alat uji →"}
 </Link>
 </div>

 <div className="mt-8 grid gap-6 md:grid-cols-3">
 {alatUnggulan.map((eq) => {
 const txt = isEn ? eq.en : eq.id;
 return (
 <Kartu3D
 key={txt.title}
 className="group overflow-hidden rounded-[14px] border border-[#E4E4E7] bg-white"
 >
 <div className="aspect-[16/10] overflow-hidden bg-[#F4F4F5]">
 <img
 src={eq.img}
 alt={txt.title}
 loading="lazy"
 className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
 />
 </div>
 <div className="p-5">
 <p className="text-[13px] font-medium text-[#15499A]">{eq.brand}</p>
 <h3 className="mt-1 text-[15px] font-semibold text-[#18181B]">{txt.title}</h3>
 <p className="mt-1.5 text-[13px] text-[#15803D]">{txt.avail}</p>
 </div>
 </Kartu3D>
 );
 })}
 </div>
 </div>
 </div>
 </section>

 {/* 8. KLIEN MELIHAT PEKERJAAN SETIAP HARI + EKOSISTEM FIELDOPS + PENUTUP */}
 <section className="bg-white px-6 py-16 lg:px-8 lg:py-20">
 <div className="mx-auto max-w-6xl space-y-12">
 <div className="grid items-center gap-10 lg:grid-cols-12">
 <div className="lg:col-span-5">
 <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B] sm:text-[34px]">
 {isEn ? "Clients see daily field progress" : "Klien melihat pekerjaan setiap hari"}
 </h2>
 <p className="mt-3 text-[15px] leading-relaxed text-[#52525B]">
 {isEn
 ? "Daily reports with watermarked site photos, witnessed T&C test results with public QR verification, and digital BAST handover directly inside the client portal."
 : "Laporan harian dengan foto berwatermark, hasil uji yang sudah disaksikan PLN, dan berita acara serah terima yang dapat ditandatangani langsung di portal klien."}
 </p>
 <Link
 href="/portal-masuk"
 className="mt-5 inline-flex items-center text-[14px] font-medium text-[#15499A] hover:underline"
 >
 {isEn ? "Sign in to client portal →" : "Masuk ke portal klien →"}
 </Link>
 </div>

 <div className="lg:col-span-7">
 <div className="divide-y divide-[#E4E4E7] rounded-[14px] border border-[#E4E4E7] bg-white">
 {[
 {
 judul: "Laporan harian lapangan",
 sub: "Foto sebelum, progres, dan sesudah lengkap koordinat & jam",
 status: "Terbaru",
 warna: "text-[#15499A]",
 },
 {
 judul: "Uji trafo 60 MVA & relai proteksi",
 sub: "Disaksikan pengawas PLN, PDF resmi ber-QR keaslian",
 status: "Lulus",
 warna: "text-[#15803D]",
 },
 {
 judul: "Berita acara serah terima (BAST)",
 sub: "Tanda tangan digital langsung terhubung ke termin proyek",
 status: "Siap tanda tangan",
 warna: "text-[#15499A]",
 },
 {
 judul: "Progres kurva S & K3 harian",
 sub: "Ringkasan jam kerja, izin padam, dan status Zero Accident",
 status: "Sesuai jadwal",
 warna: "text-[#15803D]",
 },
 ].map((r) => (
 <div key={r.judul} className="flex items-center justify-between gap-4 px-5 py-4">
 <div>
 <p className="text-[14px] font-medium text-[#18181B]">{r.judul}</p>
 <p className="mt-0.5 text-[13px] text-[#71717A]">{r.sub}</p>
 </div>
 <span className={`shrink-0 text-[13px] font-medium ${r.warna}`}>{r.status}</span>
 </div>
 ))}
 </div>
 </div>
 </div>

 <div className="grid gap-5 md:grid-cols-3">
 <div className="flex flex-col justify-between rounded-[14px] border border-[#E4E4E7] bg-[#F4F4F5] p-6">
 <div>
 <h3 className="text-[16px] font-semibold text-[#18181B]">Panel Kantor</h3>
 <p className="mt-2 text-[14px] leading-normal text-[#52525B]">
 Pantau absensi lapangan, kurva S, ITP uji, payroll, tagihan termin, dan jadwal kalibrasi alat uji.
 </p>
 </div>
 <Link
 href="/portal-masuk"
 className="mt-6 inline-flex h-11 w-fit items-center rounded-[10px] bg-[#15499A] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[#0F3A7D]"
 >
 Masuk Panel Kantor
 </Link>
 </div>

 <div className="flex flex-col justify-between rounded-[14px] border border-[#E4E4E7] bg-[#F4F4F5] p-6">
 <div>
 <h3 className="text-[16px] font-semibold text-[#18181B]">Portal Klien</h3>
 <p className="mt-2 text-[14px] leading-normal text-[#52525B]">
 Lihat progres foto harian, unduh PDF laporan pengujian ber-QR, dan tanda tangani BAST proyek Anda.
 </p>
 </div>
 <Link
 href="/portal-masuk"
 className="mt-6 inline-flex h-11 w-fit items-center rounded-[10px] border border-[#E4E4E7] bg-white px-5 text-[14px] font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
 >
 Masuk Portal Klien
 </Link>
 </div>

 <div className="flex flex-col justify-between rounded-[14px] bg-[#0E1A33] p-6 text-white">
 <div>
 <h3 className="text-[16px] font-semibold text-white">Aplikasi Android Native (v2.0)</h3>
 <p className="mt-2 text-[14px] leading-normal text-white/75">
 Aplikasi Kotlin native dengan kamera + ML Kit deteksi wajah, GPS anti-mock, dan antrean offline untuk teknisi lapangan.
 </p>
 </div>
 <a
 href={APK_DOWNLOAD_URL}
 className="mt-6 inline-flex h-11 w-fit items-center rounded-[10px] bg-white px-5 text-[14px] font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
 >
 Unduh APK Android Native
 </a>
 </div>
 </div>

 <div className="flex flex-wrap items-center justify-between gap-6 rounded-[14px] bg-[#0E1A33] p-8 text-white">
 <div className="max-w-xl">
 <h2 className="text-2xl leading-snug font-semibold text-white sm:text-[28px]">
 {isEn
 ? "Have a substation, panel, or industrial roof ready to work on?"
 : "Punya gardu, panel, atau atap yang perlu dikerjakan?"}
 </h2>
 <p className="mt-1.5 text-[14px] text-white/70">
 {isEn
 ? "Direct response from our engineering team · Cangkuang, Bandung, Indonesia"
 : "Respons langsung dari tim teknik kami · Cangkuang, Kab. Bandung, Jawa Barat"}
 </p>
 </div>
 <div className="flex flex-wrap gap-3">
 <a
 href={waUrl}
 target="_blank"
 rel="noopener noreferrer"
 className="inline-flex h-12 items-center rounded-[10px] bg-white px-6 text-[14px] font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
 >
 {isEn ? "Chat via WhatsApp" : "Chat lewat WhatsApp"}
 </a>
 <Link
 href="/kontak"
 className="inline-flex h-12 items-center rounded-[10px] border border-white/25 px-5 text-[14px] font-medium text-white transition-colors hover:bg-white/10"
 >
 {isEn ? "Contact form" : "Formulir proyek"}
 </Link>
 </div>
 </div>
 </div>
 </section>

 {/* MODAL DETAIL PROYEK */}
 {selectedProject && (
 <div
 onClick={() => setSelectedProject(null)}
 className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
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
 <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#71717A]">
 <span className="font-medium text-[#15499A]">{selectedProject.client}</span>
 <span>·</span>
 <span>{selectedProject.year}</span>
 <span>·</span>
 <span>{selectedProject.badge}</span>
 </div>
 <h3 className="mt-1.5 text-xl font-semibold text-[#18181B]">
 {isEn ? selectedProject.enText.title : selectedProject.idText.title}
 </h3>
 <p className="mt-2 text-[15px] leading-relaxed text-[#52525B]">
 {isEn ? selectedProject.enText.desc : selectedProject.idText.desc}
 </p>
 <div className="mt-4 flex flex-wrap gap-1.5">
 {selectedProject.tags.map((tag) => (
 <span
 key={tag}
 className="rounded-md bg-[#F4F4F5] px-2.5 py-1 text-xs font-medium text-[#52525B]"
 >
 {tag}
 </span>
 ))}
 </div>
 <div className="mt-6 flex justify-end gap-2.5 border-t border-[#E4E4E7] pt-4">
 <button
 type="button"
 onClick={() => setSelectedProject(null)}
 className="h-11 rounded-[10px] border border-[#E4E4E7] px-4 text-sm font-medium text-[#52525B]"
 >
 {isEn ? "Close" : "Tutup"}
 </button>
 <a
 href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
 `Halo PT. Magflow Elektrindo Persada, saya tertarik berkonsultasi mengenai proyek serupa "${selectedProject.idText.title}".`,
 )}`}
 target="_blank"
 rel="noopener noreferrer"
 className="inline-flex h-11 items-center rounded-[10px] bg-[#15499A] px-5 text-sm font-medium text-white hover:bg-[#0F3A7D]"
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
