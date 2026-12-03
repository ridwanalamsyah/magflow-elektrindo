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
import { Kartu3D } from "@/components/situs/Panggung3D";
import { PilSegmenSpring } from "@/components/ui-moments";

const STUDI_KASUS_TC = [
  {
    judul: "GIS 150 kV PLN Gandaria — 7 Bay",
    klien: "PT. Siemens Indonesia · Jakarta Timur",
    img: "/assets/generated/img-659dbd39553eb0e8.jpg",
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
    img: "/assets/generated/img-05ba4fef9b197a50.jpg",
    tantangan: "Verifikasi sistem pembumian grid EHV 500 kV sesuai ambang tahanan ≤ 1 Ω dan tegangan sentuh IEEE 80.",
    alat: "Earth Tester 4-Pole, Megger DLRO 200, CPC 100",
    hasil: "Tahanan grid terukur 0,42 Ω, seluruh sambungan rangka terverifikasi dan diterima pengawas PLN.",
  },
  {
    judul: "GI 150 kV Tanjung Sauh — Batam",
    klien: "PT. Siemens Energy Indonesia · Proyek 2026",
    img: "/assets/generated/img-90a3ead39b922445.jpg",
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
      {/* Header Halaman Khusus T&C */}
      <section className="border-b border-zinc-200 bg-zinc-50/70 px-6 pt-24 pb-9 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold text-[#0B2D6B]">
            {isEn ? "Core Specialty · 20 kV – 500 kV" : "Spesialisasi Utama · 20 kV – 500 kV"}
          </p>
          <h1 className="mt-1.5 max-w-3xl text-3xl leading-[1.12] font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
            {isEn
              ? "Testing & Commissioning Hub"
              : "Pusat Testing & Commissioning Gardu Induk"}
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-[1.5] text-zinc-600 sm:text-[15px]">
            {isEn
              ? "Estimate substation commissioning scope, inspect IEC/SPLN test matrices, verify QR test certificates, or book calibrated Omicron & Kocos dispatch."
              : "Hitung estimasi durasi & kebutuhan tim T&C, pelajari matriks uji standar IEC/SPLN, cek keaslian QR laporan uji, hingga pesan mobilisasi alat uji terkalibrasi."}
          </p>

          <div className="mt-6 max-w-2xl">
            <PilSegmenSpring<"estimator" | "standar" | "sewa" | "kasus">
              nilai={tab}
              onUbah={setTab}
              opsi={[
                { id: "estimator", label: isEn ? "Scope Estimator" : "Estimator T&C" },
                { id: "standar", label: isEn ? "IEC/SPLN Matrix" : "Standar ITP" },
                { id: "sewa", label: isEn ? "QR & Tool Rental" : "Cek QR & Sewa" },
                { id: "kasus", label: isEn ? "Case Studies" : "Studi Kasus" },
              ]}
            />
          </div>
        </div>
      </section>

      {/* Konten Utama Berdasarkan Tab */}
      <section className="bg-white px-6 py-12 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-6xl">
          {tab === "estimator" && (
            <div className="space-y-8">
              <EstimatorTc isEn={isEn} />
            </div>
          )}

          {tab === "standar" && (
            <div className="space-y-8">
              <div>
                <h2 className="text-2xl leading-[1.16] font-semibold tracking-[-0.025em] text-zinc-950">
                  {isEn ? "Interactive IEC / IEEE / SPLN ITP Matrix" : "Matriks Standar Pengujian & ITP"}
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm leading-[1.5] text-zinc-600">
                  {isEn
                    ? "Select primary substation equipment to inspect mandatory tests, acceptance thresholds, hold points, and test instruments."
                    : "Pilih peralatan utama gardu induk untuk melihat item uji wajib, standar acuan, batas lulus, titik saksi PLN, serta alat uji yang digunakan."}
                </p>
              </div>

              <MatriksStandarItp isEn={isEn} />

              {/* Checklist Kesiapan Pra-Energize Interaktif */}
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-zinc-950">
                      {isEn ? "Pre-Energize Readiness Checklist" : "Daftar Kesiapan Pra-Energize"}
                    </h3>
                    <p className="text-xs text-zinc-500">
                      {isEn
                        ? "Interactive engineering checklist before PLN witnessing & energization."
                        : "Centang kesiapan dokumen dan pengujian sebelum jadwal energize bersama pengawas PLN."}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#0B2D6B] px-3 py-1 text-xs font-semibold text-white tabular-nums">
                    {centang.length} / {CHECKLIST_PRA_ENERGIZE.length} siap
                  </span>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {CHECKLIST_PRA_ENERGIZE.map((teks, idx) => {
                    const ok = centang.includes(idx);
                    return (
                      <button
                        key={teks}
                        type="button"
                        onClick={() => toggleChecklist(idx)}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-left text-xs leading-[1.45] transition ${
                          ok
                            ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                            : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold ${
                            ok ? "border-emerald-600 bg-emerald-600 text-white" : "border-zinc-300 bg-white"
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
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl leading-[1.16] font-semibold tracking-[-0.025em] text-zinc-950">
                  {isEn ? "T&C Engineering Case Studies" : "Studi Kasus Teknis Testing & Commissioning"}
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm leading-[1.5] text-zinc-600">
                  {isEn
                    ? "Selected 150 kV to 500 kV substation projects executed with Siemens Indonesia and PLN."
                    : "Ringkasan tantangan teknis, instrumen uji, dan hasil pelaksanaan proyek gardu induk 150–500 kV."}
                </p>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                {STUDI_KASUS_TC.map((sk) => (
                  <Kartu3D
                    key={sk.judul}
                    className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white"
                  >
                    <div className="aspect-[16/9] overflow-hidden bg-zinc-100">
                      <img src={sk.img} alt={sk.judul} loading="lazy" className="h-full w-full object-cover" />
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs font-semibold text-[#0B2D6B]">{sk.klien}</p>
                      <h3 className="mt-1 text-base font-semibold text-zinc-950">{sk.judul}</h3>
                      <dl className="mt-3 space-y-2 text-xs leading-[1.45]">
                        <div>
                          <dt className="font-semibold text-zinc-900">Tantangan:</dt>
                          <dd className="text-zinc-600">{sk.tantangan}</dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-zinc-900">Instrumen Uji:</dt>
                          <dd className="text-zinc-600">{sk.alat}</dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-emerald-700">Hasil:</dt>
                          <dd className="text-zinc-700">{sk.hasil}</dd>
                        </div>
                      </dl>
                    </div>
                  </Kartu3D>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </ShellSitus>
  );
}
