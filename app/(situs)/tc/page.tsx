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
import { Gardu3DInteraktif } from "@/components/situs/Panggung3D";

const STUDI_KASUS_TC = [
  {
    judul: "GIS 150 kV PLN Gandaria — 7 Bay",
    klien: "PT. Siemens Indonesia · Jakarta Timur",
    img: "/assets/generated/img-c5772c64764fdec8.jpg",
    tantangan: "Komisioning 7 bay GIS padat di area perkotaan dengan jendela padam bertahap yang ketat.",
    alat: "Omicron CMC 356, CPC 100, Kocos ACTAS P260, SF6 Analyzer",
    hasil: "100% uji interlock, proteksi diferensial & timing CB lulus saksi PLN tanpa deviasi jadwal.",
  },
  {
    judul: "GITET 275 kV PLN Payakumbuh",
    klien: "PT. Siemens Indonesia · Sumatera Barat",
    img: "/assets/generated/img-e58d3287bac51485.jpg",
    tantangan: "Pengujian relay proteksi jarak (21) dan teleproteksi tegangan ekstra tinggi 275 kV antar-GITET.",
    alat: "Omicron CMC 356 (IEC 61850), Megger DLRO 200",
    hasil: "Seluruh zona proteksi dan teleproteksi lulus uji fungsi real-time dengan rekor zero-accident.",
  },
  {
    judul: "GITET 500 kV Deltamas",
    klien: "PT. Siemens Indonesia · Jawa Barat",
    img: "/assets/generated/img-32ae3cdc287f6d2e.jpg",
    tantangan: "Verifikasi sistem pembumian grid EHV 500 kV sesuai ambang tahanan ≤ 1 Ω dan tegangan sentuh IEEE 80.",
    alat: "Earth Tester 4-Pole, Megger DLRO 200, CPC 100",
    hasil: "Tahanan grid terukur 0,42 Ω, seluruh sambungan rangka terverifikasi dan diterima pengawas PLN.",
  },
  {
    judul: "GI 150 kV Tanjung Sauh — Batam",
    klien: "PT. Siemens Energy Indonesia · Proyek 2026",
    img: "/assets/generated/img-13f06096ee3641a2.jpg",
    tantangan: "Instalasi & komisioning terpadu bay tegangan tinggi untuk kawasan industri strategis Batam.",
    alat: "Omicron CPC 100 + TD1, CMC 356, Kocos ACTAS P260",
    hasil: "Pelaksanaan aktif 2026 dengan pelaporan harian digital & verifikasi QR laporan uji per bay.",
  },
];

const CHECKLIST_PRA_ENERGIZE = [
  "Dokumen SLD, skematik proteksi, dan setting relay resmi UP2B/PLN tersedia di site",
  "Izin kerja (PTW), jadwal padam UP2B, dan sistem kunci LOTO + pembumian aktif",
  "Seluruh uji primer (IR/PI, TTR, Tan Delta, DLRO 200, Timing PMT) lulus batas IEC",
  "Seluruh uji sekunder (OCR, Diferensial, Distance, Interlock & Trip Matrix) lulus",
  "Sertifikat kalibrasi alat uji (Omicron, Kocos, Megger) aktif dan terlampir di laporan",
  "Saksi PLN / pemilik aset hadir pada seluruh titik Hold Point (H) sebelum energize",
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
      {/* Header Arsitektural T&C + Panggung 3D Relay & Gardu */}
      <section className="ant-carbon-surface border-b border-white/12 py-14 lg:py-20">
        <div className="ant-shell grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="ant-mono text-white/60">DIAGNOSTIC ENGINEERING · 20–500 KV</p>
            <h1 className="ant-display mt-4 text-[34px] text-white sm:text-[46px] lg:text-[54px]">
              {isEn ? "TESTING & COMMISSIONING HUB" : "PUSAT TESTING & COMMISSIONING"}
            </h1>
            <p className="mt-4 text-[15px] leading-[1.6] text-white/75">
              {isEn
                ? "Estimate substation commissioning scope, inspect IEC/SPLN test matrices, verify QR test certificates, or book calibrated Omicron & Kocos dispatch."
                : "Hitung estimasi durasi & tim T&C, pelajari matriks uji standar IEC/SPLN, verifikasi QR sertifikat hasil uji, hingga mobilisasi alat uji terkalibrasi."}
            </p>

            <div className="mt-8 grid grid-cols-2 border-t border-l border-white/20 sm:grid-cols-4">
              {(
                [
                  { id: "estimator", label: isEn ? "ESTIMATOR" : "ESTIMATOR" },
                  { id: "standar", label: isEn ? "ITP MATRIX" : "STANDAR ITP" },
                  { id: "sewa", label: isEn ? "QR & RENTAL" : "QR & SEWA" },
                  { id: "kasus", label: isEn ? "CASE STUDIES" : "STUDI KASUS" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`ant-mono border-r border-b border-white/20 px-3 py-3 text-[10.5px] transition ${
                    tab === t.id
                      ? "bg-white text-[#0B1A33]"
                      : "bg-white/[0.03] text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <Gardu3DInteraktif isEn={isEn} modeAwal="relay" />
          </div>
        </div>
      </section>

      {/* Konten Utama Berdasarkan Tab */}
      <section className="bg-white py-14 lg:py-20">
        <div className="ant-shell">
          {tab === "estimator" && (
            <div className="space-y-8">
              <EstimatorTc isEn={isEn} />
            </div>
          )}

          {tab === "standar" && (
            <div className="space-y-10">
              <div>
                <p className="ant-mono text-[#15499A]/80">IEC · IEEE · SPLN</p>
                <h2 className="ant-display mt-2 text-[28px] text-[#0B192F] sm:text-[36px]">
                  {isEn ? "INTERACTIVE ITP MATRIX" : "MATRIKS STANDAR PENGUJIAN & ITP"}
                </h2>
                <p className="mt-2 max-w-2xl text-[14.5px] leading-[1.6] text-[#243247]">
                  {isEn
                    ? "Select primary substation equipment to inspect mandatory tests, acceptance thresholds, hold points, and test instruments."
                    : "Pilih peralatan utama gardu induk untuk melihat item uji wajib, standar acuan, batas lulus, titik saksi PLN, serta alat uji yang digunakan."}
                </p>
              </div>

              <MatriksStandarItp isEn={isEn} />

              <div className="border border-[#15499A]/16 bg-[#F4F2ED] p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#15499A]/15 pb-4">
                  <div>
                    <h3 className="ant-title text-[20px] text-[#0B192F]">
                      {isEn ? "Pre-Energize Readiness Checklist" : "Daftar Kesiapan Pra-Energize"}
                    </h3>
                    <p className="mt-1 text-xs text-[#15499A]/80">
                      {isEn
                        ? "Interactive engineering checklist before PLN witnessing & energization."
                        : "Centang kesiapan dokumen dan pengujian sebelum jadwal energize bersama pengawas PLN."}
                    </p>
                  </div>
                  <span className="ant-mono bg-[#15499A] px-3 py-1.5 text-[11px] text-white tabular-nums">
                    {centang.length} / {CHECKLIST_PRA_ENERGIZE.length} READY
                  </span>
                </div>
                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {CHECKLIST_PRA_ENERGIZE.map((teks, idx) => {
                    const ok = centang.includes(idx);
                    return (
                      <button
                        key={teks}
                        type="button"
                        onClick={() => toggleChecklist(idx)}
                        className={`flex items-start gap-3 border p-3.5 text-left text-[13px] leading-[1.5] transition ${
                          ok
                            ? "border-[#15499A] bg-[#EBF3FC] text-[#0B192F]"
                            : "border-[#15499A]/18 bg-white text-[#243247] hover:border-[#15499A]/50"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border text-[10px] font-semibold ${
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
              <div>
                <p className="ant-mono text-[#15499A]/80">FIELD EXECUTION RECORDS</p>
                <h2 className="ant-display mt-2 text-[28px] text-[#0B192F] sm:text-[36px]">
                  {isEn ? "T&C ENGINEERING CASE STUDIES" : "STUDI KASUS TESTING & COMMISSIONING"}
                </h2>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                {STUDI_KASUS_TC.map((sk) => (
                  <div
                    key={sk.judul}
                    className="flex flex-col border border-[#15499A]/16 bg-white"
                  >
                    <div className="aspect-[16/9] overflow-hidden border-b border-[#15499A]/14 bg-[#0B1A33]">
                      <img src={sk.img} alt={sk.judul} loading="lazy" className="h-full w-full object-cover" />
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <p className="ant-mono text-[10.5px] text-[#15499A]/80">{sk.klien}</p>
                      <h3 className="ant-title mt-1.5 text-[20px] text-[#0B192F]">{sk.judul}</h3>
                      <dl className="mt-4 space-y-2.5 border-t border-[#15499A]/14 pt-4 text-[13px] leading-[1.55]">
                        <div>
                          <dt className="ant-mono text-[10px] text-[#15499A]/80">TANTANGAN</dt>
                          <dd className="text-[#243247]">{sk.tantangan}</dd>
                        </div>
                        <div>
                          <dt className="ant-mono text-[10px] text-[#15499A]/80">INSTRUMEN UJI</dt>
                          <dd className="font-medium text-[#0B192F]">{sk.alat}</dd>
                        </div>
                        <div>
                          <dt className="ant-mono text-[10px] text-[#15499A]/80">HASIL VERIFIKASI</dt>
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
