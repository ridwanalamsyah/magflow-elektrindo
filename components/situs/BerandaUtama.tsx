/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ShellSitus } from "./ShellSitus";
import { useBahasa } from "./BahasaContext";
import {
  APK_DOWNLOAD_URL,
  LAYANAN_LIST,
  PROYEK_LIST,
  WA_NUMBER,
  type ProyekItem,
} from "./data";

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
    ketEn: "Installation is matched against the single line diagram and drawings before connecting test instruments.",
    aktif: ["busbar", "trafo"],
  },
  {
    no: 2,
    judulId: "Pengujian dan pengukuran",
    judulEn: "Testing and measurement",
    subId: "Tahanan isolasi, pentanahan, kontak, kualitas daya",
    subEn: "Insulation resistance, grounding, contact timing, power quality",
    ketId: "Pengujian primer dan sekunder dilakukan dengan Omicron CPC 100, CMC 356, CT Analyzer, Kocos, dan Megger.",
    ketEn: "Primary and secondary tests using calibrated Omicron CPC 100, CMC 356, CT Analyzer, Kocos, and Megger.",
    aktif: ["pmt150", "trafo", "pmt20"],
  },
  {
    no: 3,
    judulId: "Energize dan uji fungsi",
    judulEn: "Energization and functional testing",
    subId: "Pengaliran daya bertahap, uji relai proteksi",
    subEn: "Phased energization and protection relay verification",
    ketId: "Pengaliran daya bertahap setelah pemeriksaan dua orang, uji trip relai proteksi, dan verifikasi SCADA.",
    ketEn: "Phased energization after two-person checklist, protection trip verification, and SCADA interlock checks.",
    aktif: ["busbar", "pmt150", "trafo", "pmt20"],
  },
  {
    no: 4,
    judulId: "Serah terima",
    judulEn: "Handover",
    subId: "Berita acara, as-built, laporan T&C, pelatihan operator",
    subEn: "Handover BAST, as-built drawings, T&C report, operator training",
    ketId: "Seluruh hasil pengujian diterbitkan sebagai laporan PDF ber-QR verifikasi publik beserta BAST digital.",
    ketEn: "All results are issued as QR-verified PDF test dossiers together with signed digital handover.",
    aktif: ["busbar", "pmt150", "trafo", "pmt20"],
  },
];

type FilterKategori = "all" | "hv" | "solar" | "maint";
type WilayahPlts = "jabar" | "jatim" | "sumatera";

const WILAYAH_PSH: Record<WilayahPlts, { label: string; psh: number }> = {
  jabar: { label: "Jawa Barat", psh: 4.15 },
  jatim: { label: "Jawa Timur", psh: 4.55 },
  sumatera: { label: "Sumatera", psh: 4.05 },
};

function DiagramBayTrafo150({ tahap, isEn }: { tahap: TahapKomisioning; isEn: boolean }) {
  const on = (k: "busbar" | "pmt150" | "trafo" | "pmt20") => tahap.aktif.includes(k);
  const stroke = (k: "busbar" | "pmt150" | "trafo" | "pmt20") => (on(k) ? "#15499A" : "#A1A1AA");

  return (
    <div className="rounded-[14px] border border-[#E4E4E7] bg-white p-7">
      <div className="flex items-center justify-between gap-2 text-[13px]">
        <span className="font-semibold text-[#18181B]">Bay trafo 150 kV</span>
        <span className="text-[#71717A]">
          {isEn ? `Stage ${tahap.no} of 4` : `Tahap ${tahap.no} dari 4`}
        </span>
      </div>

      <svg
        viewBox="0 0 420 220"
        className="mt-5 w-full"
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
          strokeWidth={on("busbar") ? 2.4 : 1.5}
        />

        <line x1="90" y1="30" x2="90" y2="56" stroke="#D4D4D8" strokeWidth="1.4" />
        <rect x="66" y="56" width="48" height="22" rx="4" fill="#FAFAFA" stroke="#E4E4E7" />
        <text x="90" y="70" textAnchor="middle" fontSize="9.5" fill="#71717A">Bay 1</text>

        <line x1="330" y1="30" x2="330" y2="56" stroke="#D4D4D8" strokeWidth="1.4" />
        <rect x="306" y="56" width="48" height="22" rx="4" fill="#FAFAFA" stroke="#E4E4E7" />
        <text x="330" y="70" textAnchor="middle" fontSize="9.5" fill="#71717A">Bay 3</text>

        <line x1="210" y1="30" x2="210" y2="54" stroke={stroke("pmt150")} strokeWidth={on("pmt150") ? 2.2 : 1.4} />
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
        <text x="232" y="70" fontSize="10.5" fill="#18181B" fontWeight="500">PMT</text>

        <line x1="210" y1="78" x2="210" y2="98" stroke={stroke("trafo")} strokeWidth={on("trafo") ? 2.2 : 1.4} />
        <circle cx="210" cy="114" r="16" fill={on("trafo") ? "#EFF6FF" : "#FFFFFF"} stroke={stroke("trafo")} strokeWidth={on("trafo") ? 2 : 1.4} />
        <circle cx="210" cy="136" r="16" fill="none" stroke={stroke("trafo")} strokeWidth={on("trafo") ? 2 : 1.4} />
        <text x="236" y="128" fontSize="10.5" fill="#18181B" fontWeight="500">Trafo</text>

        <line x1="210" y1="152" x2="210" y2="172" stroke={stroke("pmt20")} strokeWidth={on("pmt20") ? 2.2 : 1.4} />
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
        <text x="232" y="186" fontSize="10.5" fill="#18181B" fontWeight="500">PMT 20 kV</text>
        <line x1="210" y1="192" x2="210" y2="212" stroke={stroke("pmt20")} strokeWidth={on("pmt20") ? 2 : 1.4} />
      </svg>

      <p className="mt-4 border-t border-[#E4E4E7] pt-3.5 text-[13px] leading-relaxed text-[#52525B]">
        {isEn ? tahap.ketEn : tahap.ketId}
      </p>
    </div>
  );
}

/**
 * Halaman utama (P-Beranda) disusun tenang, proporsional, dan selaras kanvas hal-42.png.
 * Seluruh alat interaktif mendalam berada di halaman masing-masing (/tc, /layanan, /kalkulator, /proyek, /tentang, /kontak).
 */
export function BerandaUtama() {
  const { isEn } = useBahasa();
  const [tahapAktif, setTahapAktif] = useState<number>(1);
  const [filterProyek, setFilterProyek] = useState<FilterKategori>("all");
  const [kwhPerHari, setKwhPerHari] = useState<number>(400);
  const [wilayah, setWilayah] = useState<WilayahPlts>("jabar");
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
    if (filterProyek === "all") return PROYEK_LIST.slice(0, 10);
    return PROYEK_LIST.filter((p) => p.cat === filterProyek).slice(0, 10);
  }, [filterProyek]);

  const plts = useMemo(() => {
    const psh = WILAYAH_PSH[wilayah].psh;
    const kwp = kwhPerHari / (psh * 0.78);
    const panel = Math.ceil((kwp * 1000) / 550);
    const investasiM = (kwp * 13_600_000) / 1_000_000_000;
    const hematTahun = kwhPerHari * 365 * 1441;
    const balikModal = (kwp * 13_600_000) / hematTahun;
    return {
      kwpTeks: kwp.toFixed(1).replace(".", ","),
      panel,
      investasiTeks: `Rp${investasiM.toFixed(1).replace(".", ",")} M`,
      balikModalTeks: `${balikModal.toFixed(1).replace(".", ",")} tahun`,
    };
  }, [kwhPerHari, wilayah]);

  const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    isEn
      ? "Hello PT. Magflow Elektrindo Persada, I would like to discuss an electrical or solar PV project."
      : "Halo PT. Magflow Elektrindo Persada, saya ingin berkonsultasi mengenai kebutuhan proyek kelistrikan atau PLTS.",
  )}`;

  return (
    <ShellSitus>
      {/* 1. HERO PENUH BERSIH SELARAS KANVAS P-BERANDA (hal-42.png) */}
      <section className="relative overflow-hidden bg-[#0E1A33] text-white">
        <div className="pointer-events-none absolute inset-0">
          <img
            src="/assets/generated/img-13f06096ee3641a2.jpg"
            alt="Gardu Induk Tegangan Tinggi PT. Magflow Elektrindo Persada"
            fetchPriority="high"
            className="h-full w-full object-cover object-center opacity-50"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(100deg, rgba(14,26,51,0.92) 0%, rgba(14,26,51,0.72) 55%, rgba(14,26,51,0.45) 100%)",
            }}
          />
          {/* Motif garis miring 31 derajat dari logo Magflow */}
          <svg
            aria-hidden="true"
            className="absolute top-0 right-[18%] h-full w-72 opacity-[0.1]"
            viewBox="0 0 280 600"
            preserveAspectRatio="none"
          >
            <polygon points="96,0 140,0 44,600 0,600" fill="#FFFFFF" />
            <polygon points="164,0 208,0 112,600 68,600" fill="#FFFFFF" />
            <polygon points="232,0 276,0 180,600 136,600" fill="#FFFFFF" />
          </svg>
        </div>

        <div className="relative z-10 mx-auto flex min-h-[76svh] max-w-6xl flex-col justify-between px-6 pt-20 pb-10 lg:px-8 lg:pt-28 lg:pb-12">
          <div className="max-w-2xl">
            <h1 className="text-4xl leading-[1.08] font-semibold tracking-[-0.03em] text-white sm:text-5xl lg:text-[54px]">
              {isEn
                ? "Electrical engineering and solar energy solutions"
                : "Solusi teknik kelistrikan dan energi surya"}
            </h1>

            <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-white/80">
              {isEn
                ? "From 500 kV substations to floating solar power plants. Executed directly on site by our own engineering team since 2020."
                : "Dari gardu induk 500 kV sampai PLTS terapung. Dikerjakan langsung di lapangan oleh tim sendiri sejak 2020."}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center rounded-[10px] bg-white px-6 text-[15px] font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
              >
                {isEn ? "Free consultation" : "Konsultasi gratis"}
              </a>
              <Link
                href="/proyek"
                className="inline-flex h-12 items-center px-2 text-[15px] font-medium text-white/90 transition-colors hover:text-white"
              >
                {isEn ? "View projects" : "Lihat proyek"}
              </Link>
            </div>
          </div>

          <div className="mt-16 grid grid-cols-2 gap-6 border-t border-white/15 pt-6 sm:grid-cols-4">
            <div>
              <p className="text-2xl font-semibold text-white sm:text-[28px]">65+</p>
              <p className="mt-0.5 text-[13px] text-white/65">{isEn ? "projects completed" : "proyek selesai"}</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-[28px]">500 kV</p>
              <p className="mt-0.5 text-[13px] text-white/65">{isEn ? "max voltage" : "tegangan tertinggi"}</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-[28px]">2020</p>
              <p className="mt-0.5 text-[13px] text-white/65">{isEn ? "established" : "mulai berdiri"}</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-[28px]">3 ISO</p>
              <p className="mt-0.5 text-[13px] text-white/65">9001, 14001, 45001</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SELURUH SIKLUS PROYEK LISTRIK (LAYOUT TIPOGRAFIS TENANG HAL-42) */}
      <section className="bg-white px-6 py-20 lg:px-8 lg:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B]">
              {isEn ? "Full lifecycle of electrical projects" : "Seluruh siklus proyek listrik"}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#52525B]">
              {isEn
                ? "From installation to commissioning handover, one integrated team."
                : "Dari instalasi sampai serah terima, satu tim yang sama."}
            </p>
            <Link
              href="/layanan"
              className="mt-5 inline-flex text-[14px] font-medium text-[#15499A] hover:underline"
            >
              {isEn ? "See services and equipment →" : "Lihat rincian layanan & alat uji →"}
            </Link>
          </div>

          <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:col-span-8">
            {LAYANAN_LIST.map((item) => {
              const txt = isEn ? item.en : item.id;
              return (
                <div key={item.no} className="space-y-1.5">
                  <h3 className="text-[16px] font-semibold text-[#18181B]">{txt.judul}</h3>
                  <p className="text-[14px] leading-relaxed text-[#52525B]">{txt.deskripsi}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. DIUJI DULU, BARU DIALIRI (4 TAHAP + SLD BAY TRAFO 150 kV) */}
      <section className="border-y border-[#E4E4E7] bg-[#F4F4F5] px-6 py-20 lg:px-8 lg:py-24">
        <div className="mx-auto grid max-w-6xl items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B]">
              {isEn ? "Tested first, then energized" : "Diuji dulu, baru dialiri"}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#52525B]">
              {isEn
                ? "Testing follows IEC 60364, IEEE, SNI PUIL, and PLN technical procedures. Select a stage to inspect the scope."
                : "Pengujian mengacu IEC 60364, IEEE, SNI PUIL, dan prosedur teknis PLN. Pilih tahapnya untuk melihat apa yang dikerjakan."}
            </p>

            <div className="mt-7 space-y-1.5">
              {TAHAP_TC.map((t) => {
                const dipilih = t.no === tahapAktif;
                return (
                  <button
                    key={t.no}
                    type="button"
                    onClick={() => setTahapAktif(t.no)}
                    className={`flex w-full items-start gap-3.5 rounded-[12px] px-3.5 py-3 text-left transition-colors ${
                      dipilih ? "bg-white" : "hover:bg-white/60"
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

            <p className="mt-5 text-[13px] text-[#71717A]">
              Alat uji: Omicron CPC 100, CMC 356, CT Analyzer, Kocos, dan Megger.
            </p>
            <Link
              href="/tc"
              className="mt-3 inline-flex text-[14px] font-medium text-[#15499A] hover:underline"
            >
              {isEn ? "Open Testing Hub, Estimator & QR Verification →" : "Buka Hub Pengujian, Estimator & Cek QR →"}
            </Link>
          </div>

          <div className="lg:col-span-7">
            <DiagramBayTrafo150 tahap={tahapObj} isEn={isEn} />
          </div>
        </div>
      </section>

      {/* 4. SOROTAN PROYEK SURYA FULL-BLEED (TENANG, SATU FOTO BESAR) */}
      <section className="relative overflow-hidden bg-[#0E1A33]">
        <img
          src="/assets/generated/img-69238ca7f2343e93.jpg"
          alt="PLTS Terapung Cirata 145 MWac"
          loading="lazy"
          className="h-[380px] w-full object-cover opacity-80 sm:h-[440px]"
        />
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(180deg, rgba(14,26,51,0.12) 0%, rgba(14,26,51,0.86) 100%)",
          }}
        />
        <div className="absolute inset-x-0 bottom-0 px-6 py-10 lg:px-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 text-white">
            <div className="max-w-xl">
              <p className="text-[13px] text-white/75">PLTS Terapung · PowerChina International Indonesia</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-[-0.025em] sm:text-[32px]">
                145 MWac di Waduk Cirata
              </h2>
              <p className="mt-1.5 text-[15px] text-white/80">
                Predictive maintenance onshore dan offshore pada pembangkit listrik tenaga surya terapung terbesar di Asia Tenggara.
              </p>
            </div>
            <span className="text-[13px] text-white/75">Jawa Barat</span>
          </div>
        </div>
      </section>

      {/* 5. REKAM JEJAK (TABEL BERSIH PERSIS HAL-42, GALERI FOTO LENGKAP DI /PROYEK) */}
      <section className="bg-white px-6 py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B]">
                {isEn ? "Track record" : "Rekam jejak"}
              </h2>
              <p className="mt-1.5 text-[15px] text-[#52525B]">
                {isEn
                  ? "65+ projects completed. Selected assignments below."
                  : "65+ proyek selesai. Sebagian di bawah ini."}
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
                      ? "bg-[#18181B] text-white"
                      : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 overflow-x-auto border-t border-[#E4E4E7]">
            <table className="w-full min-w-[620px] text-left text-[14px]">
              <tbody className="divide-y divide-[#E4E4E7]">
                {proyekTersaring.map((p) => {
                  const txt = isEn ? p.enText : p.idText;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedProject(p)}
                      className="cursor-pointer transition-colors hover:bg-[#F4F4F5]/70"
                    >
                      <td className="w-20 py-3.5 pr-4 text-[13px] text-[#71717A]">{p.year}</td>
                      <td className="py-3.5 pr-4 font-medium text-[#18181B]">{txt.title}</td>
                      <td className="py-3.5 pr-4 text-[#52525B]">{p.client}</td>
                      <td className="py-3.5 text-right text-[13px] text-[#71717A]">{p.badge}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-6">
            <Link href="/proyek" className="text-[14px] font-medium text-[#15499A] hover:underline">
              {isEn ? "See full portfolio & project photos →" : "Lihat galeri foto semua proyek →"}
            </Link>
          </div>
        </div>
      </section>

      {/* 6. KALKULATOR PLTS RINGKAS (PERSIS HAL-42, VERSI 3D LENGKAP DI /KALKULATOR) */}
      <section className="border-y border-[#E4E4E7] bg-[#F4F4F5] px-6 py-20 lg:px-8 lg:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B]">
              {isEn ? "How much solar capacity do you need?" : "Berapa PLTS yang Anda butuhkan?"}
            </h2>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-[14px]">
                <span className="text-[#52525B]">Pemakaian listrik per hari</span>
                <span className="font-semibold text-[#18181B]">{kwhPerHari.toLocaleString("id-ID")} kWh</span>
              </div>
              <input
                type="range"
                min={50}
                max={2000}
                step={25}
                value={kwhPerHari}
                onChange={(e) => setKwhPerHari(Number(e.target.value))}
                aria-label="Pemakaian listrik per hari dalam kWh"
                className="h-2 w-full cursor-pointer accent-[#15499A]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-[10px] bg-white p-1 border border-[#E4E4E7]">
              {(Object.keys(WILAYAH_PSH) as WilayahPlts[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setWilayah(k)}
                  className={`h-9 rounded-[8px] text-[13px] font-medium transition-colors ${
                    wilayah === k ? "bg-[#F4F4F5] text-[#18181B]" : "text-[#71717A] hover:text-[#18181B]"
                  }`}
                >
                  {WILAYAH_PSH[k].label}
                </button>
              ))}
            </div>

            <p className="text-[13px] text-[#71717A]">
              Estimasi kasar untuk sistem on-grid, panel 550 Wp, tarif PLN Rp1.441 per kWh. Penawaran resmi setelah survei lokasi.
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[14px] border border-[#E4E4E7] bg-white p-7">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-[13px] text-[#71717A]">Kapasitas</p>
                  <p className="mt-1 text-2xl font-semibold text-[#18181B]">{plts.kwpTeks} kWp</p>
                </div>
                <div>
                  <p className="text-[13px] text-[#71717A]">Jumlah panel</p>
                  <p className="mt-1 text-2xl font-semibold text-[#18181B]">{plts.panel}</p>
                </div>
                <div>
                  <p className="text-[13px] text-[#71717A]">Investasi</p>
                  <p className="mt-1 text-2xl font-semibold text-[#18181B]">{plts.investasiTeks}</p>
                </div>
                <div>
                  <p className="text-[13px] text-[#71717A]">Balik modal</p>
                  <p className="mt-1 text-2xl font-semibold text-[#18181B]">{plts.balikModalTeks}</p>
                </div>
              </div>

              <div className="mt-7 flex flex-col gap-2.5">
                <a
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `Halo PT. Magflow Elektrindo Persada, saya ingin penawaran PLTS sekitar ${plts.kwpTeks} kWp (${kwhPerHari} kWh/hari di ${WILAYAH_PSH[wilayah].label}).`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 w-full items-center justify-center rounded-[10px] bg-[#15499A] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[#0F3A7D]"
                >
                  Minta penawaran untuk {plts.kwpTeks} kWp
                </a>
                <Link
                  href="/kalkulator"
                  className="text-center text-[13px] font-medium text-[#15499A] hover:underline pt-1"
                >
                  Buka simulasi atap 3D lengkap →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. KLIEN MELIHAT PEKERJAAN SETIAP HARI (PERSIS HAL-42) */}
      <section className="bg-white px-6 py-20 lg:px-8 lg:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <h2 className="text-[28px] leading-[1.18] font-semibold tracking-[-0.025em] text-[#18181B]">
              {isEn ? "Clients see work every day" : "Klien melihat pekerjaan setiap hari"}
            </h2>
            <p className="text-[15px] leading-relaxed text-[#52525B]">
              {isEn
                ? "Daily reports with photos, witnessed test results, and digital BAST handover signed inside the portal."
                : "Laporan harian dengan foto, hasil uji yang sudah disaksikan, dan BAST yang bisa ditandatangani di portal."}
            </p>
            <div className="flex flex-col gap-2 pt-1 text-[14px] font-medium">
              <Link href="/masuk" className="w-fit text-[#15499A] hover:underline">
                Masuk Panel Kantor &amp; Portal Klien →
              </Link>
              <a href={APK_DOWNLOAD_URL} className="w-fit text-[#52525B] hover:text-[#18181B] hover:underline">
                Unduh Aplikasi Android Teknisi (v2.0 · 40 MB) →
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="divide-y divide-[#E4E4E7] rounded-[14px] border border-[#E4E4E7] bg-white">
              {[
                { judul: "Laporan harian lapangan", sub: "Uji rasio belitan selesai, foto berwatermark", kanan: "Hari ini", warna: "text-[#71717A]" },
                { judul: "Uji trafo 60 MVA", sub: "Disaksikan pengawas PLN, sertifikat PDF QR", kanan: "Lulus", warna: "text-[#15803D]" },
                { judul: "BAST tahap 2", sub: "Menunggu tanda tangan pengawas klien", kanan: "Tanda tangani", warna: "text-[#15499A]" },
                { judul: "Progres proyek", sub: "Kurva S dan ringkasan K3 harian", kanan: "Sesuai jadwal", warna: "text-[#71717A]" },
              ].map((row) => (
                <div key={row.judul} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <p className="text-[14px] font-medium text-[#18181B]">{row.judul}</p>
                    <p className="mt-0.5 text-[13px] text-[#71717A]">{row.sub}</p>
                  </div>
                  <span className={`shrink-0 text-[13px] font-medium ${row.warna}`}>{row.kanan}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. PITA PENUTUP BIRU GELAP (PERSIS HAL-42) */}
      <section className="bg-[#0E1A33] px-6 py-14 text-white lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6">
          <h2 className="max-w-lg text-2xl leading-snug font-semibold sm:text-[28px]">
            {isEn
              ? "Have a substation, panel, or roof that needs work?"
              : "Punya gardu, panel, atau atap yang perlu dikerjakan?"}
          </h2>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center rounded-[10px] bg-white px-6 text-[14px] font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
          >
            {isEn ? "Chat via WhatsApp" : "Chat lewat WhatsApp"}
          </a>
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
