/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { EstimatorTc } from "@/components/situs/EstimatorTc";
import {
  EstimatorSewaAlat,
  MatriksStandarItp,
  VerifikasiLaporanPublik,
} from "@/components/situs/FiturTc";

const STUDI_KASUS_TC = [
  {
    judul: "GIS 150 kV PLN Gandaria · 7 Bay",
    klien: "PT. Siemens Indonesia · Jakarta Timur",
    img: "/assets/generated/img-c5772c64764fdec8.jpg",
    tantangan:
      "Komisioning 7 bay GIS padat di area perkotaan dengan jendela padam bertahap yang ketat.",
    alat: "Omicron CMC 356, CPC 100, Kocos ACTAS P260, SF6 Analyzer",
    hasil:
      "Seluruh uji interlock, proteksi diferensial, dan timing PMT lulus saksi PLN tepat jadwal.",
  },
  {
    judul: "GITET 275 kV PLN Payakumbuh",
    klien: "PT. Siemens Indonesia · Sumatera Barat",
    img: "/assets/generated/img-e58d3287bac51485.jpg",
    tantangan:
      "Pengujian relay proteksi jarak (21) dan teleproteksi tegangan ekstra tinggi 275 kV antar-GITET.",
    alat: "Omicron CMC 356 (IEC 61850), Megger DLRO 200",
    hasil:
      "Seluruh zona proteksi dan teleproteksi lulus uji fungsi bersama PLN dengan rekor zero-accident.",
  },
  {
    judul: "GITET 500 kV Deltamas",
    klien: "PT. Siemens Indonesia · Jawa Barat",
    img: "/assets/generated/img-32ae3cdc287f6d2e.jpg",
    tantangan:
      "Verifikasi sistem pembumian grid EHV 500 kV sesuai ambang tahanan ≤ 1 Ω dan tegangan sentuh IEEE 80.",
    alat: "Earth Tester 4-Pole, Megger DLRO 200, CPC 100",
    hasil:
      "Tahanan grid terukur 0,42 Ω, seluruh sambungan rangka terverifikasi dan diterima pengawas PLN.",
  },
  {
    judul: "GI 150 kV Tanjung Sauh · Batam",
    klien: "PT. Siemens Energy Indonesia · Proyek 2026",
    img: "/assets/generated/img-13f06096ee3641a2.jpg",
    tantangan:
      "Instalasi dan komisioning terpadu bay tegangan tinggi untuk kawasan industri Batam.",
    alat: "Omicron CPC 100 + TD1, CMC 356, Kocos ACTAS P260",
    hasil:
      "Pelaksanaan aktif 2026 dengan pelaporan harian digital dan verifikasi QR laporan uji per bay.",
  },
];

const CHECKLIST_PRA_ENERGIZE = [
  "Gambar SLD, skematik proteksi, dan setting relay resmi UP2B/PLN tersedia di lokasi",
  "Izin kerja (PTW), jadwal padam UP2B, dan sistem kunci LOTO beserta pembumian aktif",
  "Seluruh uji primer (IR/PI, TTR, Tan Delta, DLRO 200, Timing PMT) lulus batas IEC",
  "Seluruh uji sekunder (OCR, Diferensial, Distance, Interlock & Trip Matrix) lulus",
  "Sertifikat kalibrasi alat uji (Omicron, Kocos, Megger) aktif dan terlampir pada laporan",
  "Saksi PLN atau pemilik aset hadir pada seluruh titik Hold Point (H) sebelum energize",
];

export default function HalamanTc() {
  const { isEn } = useBahasa();
  const [tab, setTab] = useState<"estimator" | "standar" | "sewa" | "kasus">("estimator");
  const [centang, setCentang] = useState<number[]>([0, 1]);

  function toggleChecklist(idx: number) {
    setCentang((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  }

  return (
    <ShellSitus>
      <section className="ant-carbon-surface border-b border-white/12 py-12 sm:py-14 lg:py-20">
        <div className="ant-shell grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <p className="ant-hero-follow mb-3 text-[11.5px] font-semibold tracking-[0.14em] text-[#8AB8FF] uppercase">
              {isEn ? "IEC 61850 · OMICRON · KOCOS" : "IEC 61850 · OMICRON · KOCOS"}
            </p>
            <h1 className="u-h3 text-white">
              <span className="ant-line-mask">
                <span className="ant-line-inner">
                  {isEn ? "Testing & Commissioning Hub" : "Pusat Testing & Commissioning"}
                </span>
              </span>
            </h1>
            <p className="ant-hero-follow mt-5 text-[16px] leading-[1.5] text-white/85">
              {isEn
                ? "Estimate substation commissioning duration, inspect IEC and SPLN test matrices, verify QR test certificates, or book calibrated Omicron and Kocos dispatch."
                : "Hitung estimasi durasi dan tim T&C, pelajari matriks uji standar IEC dan SPLN, cek QR sertifikat hasil uji, hingga mobilisasi alat uji terkalibrasi."}
            </p>

            <div
              role="tablist"
              aria-label={isEn ? "Testing tools" : "Fitur pengujian"}
              className="ant-hero-follow mt-8 flex flex-wrap gap-2"
            >
              {(
                [
                  { id: "estimator", label: isEn ? "Estimator" : "Estimator" },
                  { id: "standar", label: isEn ? "ITP Matrix" : "Standar ITP" },
                  { id: "sewa", label: isEn ? "QR & Dispatch" : "QR & Sewa" },
                  { id: "kasus", label: isEn ? "Case Studies" : "Studi Kasus" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`min-h-[42px] rounded-full border px-4 text-[13px] font-medium transition-colors duration-150 active:scale-[0.98] ${
                    tab === t.id
                      ? "border-white bg-white text-[#0B1A33]"
                      : "border-white/22 bg-white/[0.06] text-white/85 hover:bg-white/14 hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ant-hero-follow lg:col-span-7">
            <div className="overflow-hidden rounded-[20px] border border-white/14 bg-[#071326]">
              <img
                src="/assets/generated/img-e58d3287bac51485.jpg"
                alt={isEn ? "Testing and commissioning field engineer" : "Tim pengujian dan komisioning lapangan Magflow"}
                width={1200}
                height={750}
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="grid grid-cols-3 divide-x divide-white/12 border-t border-white/12 bg-[#0B1A33]/90 px-4 py-3.5 text-center sm:px-6">
                <div>
                  <p className="text-[14px] font-semibold text-white sm:text-[16px]">Omicron &amp; Kocos</p>
                  <p className="mt-0.5 text-[11.5px] text-white/65">{isEn ? "Calibrated Fleet" : "Armada Terkalibrasi"}</p>
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-white sm:text-[16px]">IEC 61850</p>
                  <p className="mt-0.5 text-[11.5px] text-white/65">{isEn ? "Relay & Protection" : "Proteksi & Relay"}</p>
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-white sm:text-[16px]">QR Verified</p>
                  <p className="mt-0.5 text-[11.5px] text-white/65">{isEn ? "Digital Certificate" : "Sertifikat Digital"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-14 lg:py-20">
        <div key={tab} className="ant-shell ant-tab-panel">
          {tab === "estimator" && <EstimatorTc isEn={isEn} />}

          {tab === "standar" && (
            <div className="space-y-10">
              <div>
                <h2 className="u-h3 text-[#0B192F]">
                  {isEn ? "ITP & Acceptance Matrix" : "Matriks Standar Pengujian & ITP"}
                </h2>
                <p className="mt-3 max-w-2xl text-[15.5px] leading-[1.55] text-[#243247]">
                  {isEn
                    ? "Select primary substation equipment to inspect mandatory test items, IEC/SPLN thresholds, PLN hold points, and test instruments."
                    : "Pilih peralatan utama gardu induk untuk melihat item uji wajib, standar acuan IEC/SPLN, batas lulus, titik saksi PLN, dan alat uji."}
                </p>
              </div>

              <MatriksStandarItp isEn={isEn} />

              <div className="border border-[#15499A]/16 bg-[#F6F5F0] p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#15499A]/15 pb-4">
                  <div>
                    <h3 className="u-pilat-20 text-[#0B192F]">
                      {isEn ? "Pre-Energize Readiness Checklist" : "Daftar Kesiapan Pra-Energize"}
                    </h3>
                    <p className="mt-1 text-[13.5px] text-[#243247]">
                      {isEn
                        ? "Verify documentation and test completion before PLN witnessing and energization."
                        : "Centang kesiapan dokumen dan pengujian sebelum jadwal energize bersama pengawas PLN."}
                    </p>
                  </div>
                  <span className="bg-[#15499A] px-3.5 py-1.5 text-[12.5px] font-semibold text-white tabular-nums">
                    {centang.length} / {CHECKLIST_PRA_ENERGIZE.length}{" "}
                    {isEn ? "Verified" : "Siap"}
                  </span>
                </div>
                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {CHECKLIST_PRA_ENERGIZE.map((teks, idx) => {
                    const ok = centang.includes(idx);
                    return (
                      <button
                        key={teks}
                        type="button"
                        aria-pressed={ok}
                        onClick={() => toggleChecklist(idx)}
                        className={`flex min-h-[48px] items-start gap-3 border p-3.5 text-left text-[13.5px] leading-[1.5] transition-[background-color,border-color,transform] duration-150 active:scale-[0.99] ${
                          ok
                            ? "border-[#15499A] bg-[#EBF3FC] text-[#0B192F]"
                            : "border-[#15499A]/18 bg-white text-[#243247] hover:border-[#15499A]/50"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border text-[10px] font-semibold transition-colors ${
                            ok
                              ? "border-[#15499A] bg-[#15499A] text-white"
                              : "border-[#15499A]/35 bg-white"
                          }`}
                        >
                          {ok ? "✓" : ""}
                        </span>
                        <span>{teks}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === "sewa" && (
            <div className="grid items-start gap-7 lg:grid-cols-2">
              <VerifikasiLaporanPublik isEn={isEn} />
              <EstimatorSewaAlat isEn={isEn} />
            </div>
          )}

          {tab === "kasus" && (
            <div className="space-y-8">
              <h2 className="u-h3 text-[#0B192F]">
                {isEn ? "T&C Engineering Case Studies" : "Studi Kasus Testing & Commissioning"}
              </h2>

              <div className="grid gap-6 md:grid-cols-2">
                {STUDI_KASUS_TC.map((sk) => (
                  <div
                    key={sk.judul}
                    className="group flex flex-col border border-[#15499A]/16 bg-white transition-colors duration-200 hover:border-[#15499A]/45"
                  >
                    <div className="aspect-[16/9] overflow-hidden border-b border-[#15499A]/14 bg-[#0B1A33]">
                      <img
                        src={sk.img}
                        alt={sk.judul}
                        width={800}
                        height={450}
                        loading="lazy"
                        className="ant-photo-zoom h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <p className="text-[13px] font-medium text-[#15499A]">{sk.klien}</p>
                      <h3 className="u-pilat-20 mt-1.5 text-[#0B192F]">{sk.judul}</h3>
                      <dl className="mt-4 space-y-3 border-t border-[#15499A]/14 pt-4 text-[14px] leading-[1.55]">
                        <div>
                          <dt className="text-[12px] font-semibold tracking-wide text-[#15499A] uppercase">
                            {isEn ? "Challenge" : "Tantangan"}
                          </dt>
                          <dd className="text-[#243247]">{sk.tantangan}</dd>
                        </div>
                        <div>
                          <dt className="text-[12px] font-semibold tracking-wide text-[#15499A] uppercase">
                            {isEn ? "Test Instruments" : "Instrumen Uji"}
                          </dt>
                          <dd className="font-medium text-[#0B192F]">{sk.alat}</dd>
                        </div>
                        <div>
                          <dt className="text-[12px] font-semibold tracking-wide text-[#15499A] uppercase">
                            {isEn ? "Verified Outcome" : "Hasil Verifikasi"}
                          </dt>
                          <dd className="text-[#0B192F]">{sk.hasil}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </ShellSitus>
  );
}
