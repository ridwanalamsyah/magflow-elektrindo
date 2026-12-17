/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { AntoraBtn, AntoraPageHeader, ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { SEKTOR_LIST } from "@/components/situs/data";

export default function HalamanTentang() {
  const { isEn } = useBahasa();
  const [tab, setTab] = useState<"visi" | "nilai" | "legal">("visi");

  return (
    <ShellSitus>
      <AntoraPageHeader
        title={
          isEn
            ? "FIELD DISCIPLINE, TRIPLE ISO & PARTNER TRUST"
            : "DISIPLIN REKAYASA, TRIPLE ISO & APRESIASI MITRA"
        }
        description={
          isEn
            ? "Founded in 2020 in Bandung, West Java, PT. Magflow Elektrindo Persada executes 70–500 kV substations, Testing & Commissioning, solar PV, and preventive maintenance across Indonesia."
            : "Berdiri sejak 2020 di Bandung, Jawa Barat, PT. Magflow Elektrindo Persada menangani gardu induk 70–500 kV, Testing & Commissioning, PLTS industri, dan pemeliharaan preventif di seluruh Indonesia."
        }
      />

      {/* Profil & Tab Interaktif */}
      <section className="border-b border-[#15499A]/15 bg-white py-16 lg:py-24">
        <div className="ant-shell grid items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden border border-[#15499A]/16 bg-[#0B1A33]">
              <img
                src="/assets/generated/img-1442c51ec5df0d6a.jpg"
                alt="Gardu Induk 150 kV yang ditangani PT. Magflow Elektrindo Persada"
                width={1200}
                height={800}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div
              role="tablist"
              aria-label={isEn ? "Company sections" : "Bagian profil perusahaan"}
              className="grid w-full grid-cols-3 border-t border-l border-[#15499A]/20 sm:inline-flex sm:w-auto"
            >
              {(
                [
                  { id: "visi", label: isEn ? "Vision & Mission" : "Visi & Misi" },
                  { id: "nilai", label: isEn ? "Core Values" : "Nilai Kerja" },
                  { id: "legal", label: isEn ? "Certifications" : "Sertifikasi & ISO" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`min-h-[44px] border-r border-b border-[#15499A]/20 px-2.5 text-[12.5px] font-medium transition-colors sm:px-5 sm:text-[13.5px] ${
                    tab === t.id
                      ? "bg-[#15499A] text-white"
                      : "bg-white text-[#243247] hover:bg-[#EBF3FC] hover:text-[#0B192F]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === "visi" && (
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="border border-[#15499A]/16 bg-[#EBF3FC] p-6">
                  <h2 className="u-pilat-20 text-[#0B192F]">{isEn ? "Vision" : "Visi"}</h2>
                  <p className="mt-3 text-[15px] leading-[1.55] text-[#243247]">
                    {isEn
                      ? "To be Indonesia's most reliable and cooperative engineering partner across high-voltage power systems, commissioning, and solar energy."
                      : "Menjadi mitra rekayasa kelistrikan, komisioning, dan energi surya yang paling andal serta kooperatif bagi utilitas dan industri di Indonesia."}
                  </p>
                </div>
                <div className="border border-[#15499A]/16 bg-[#F6F5F0] p-6">
                  <h2 className="u-pilat-20 text-[#0B192F]">{isEn ? "Mission" : "Misi"}</h2>
                  <p className="mt-3 text-[15px] leading-[1.55] text-[#243247]">
                    {isEn
                      ? "Execute every switchyard and solar project with zero-accident HSE discipline, calibrated instruments, QR-verified reporting, and on-time handover."
                      : "Menjalankan setiap proyek dengan keselamatan kerja zero-accident, alat uji terkalibrasi, pelaporan lapangan ber-QR, dan serah terima tepat jadwal."}
                  </p>
                </div>
              </div>
            )}

            {tab === "nilai" && (
              <div className="grid border-t border-l border-[#15499A]/16 sm:grid-cols-2">
                {[
                  {
                    j: isEn ? "Zero-Accident Safety" : "Keselamatan K3 Utama",
                    d: isEn
                      ? "Mandatory TBM, JSA, LOTO, and full PPE verification before work starts on any switchyard."
                      : "Pelaksanaan ketat TBM, JSA, LOTO, dan kelengkapan APD sebelum pekerjaan dimulai di setiap gardu.",
                  },
                  {
                    j: isEn ? "Calibrated Precision" : "Presisi Terkalibrasi",
                    d: isEn
                      ? "Omicron, Kocos, and Megger instruments carry active calibration certificates prior to dispatch."
                      : "Instrumen Omicron, Kocos, dan Megger bersertifikat kalibrasi aktif sebelum dimobilisasi.",
                  },
                  {
                    j: isEn ? "Cooperative Execution" : "Kooperatif di Lapangan",
                    d: isEn
                      ? "Direct coordination with PLN supervisors, EPC engineers, and plant asset owners."
                      : "Koordinasi langsung dengan pengawas PLN, tim kontraktor EPC, dan pemilik fasilitas industri.",
                  },
                  {
                    j: isEn ? "QR Traceability" : "Jejak Uji Berstempel QR",
                    d: isEn
                      ? "Witnessed T&C sheets linked to online QR verification and client portal archives."
                      : "Lembar uji disaksikan klien dengan kode verifikasi QR daring serta arsip Portal Klien.",
                  },
                ].map((v) => (
                  <div key={v.j} className="border-r border-b border-[#15499A]/16 bg-white p-6">
                    <h3 className="u-pilat-20 text-[#0B192F]">{v.j}</h3>
                    <p className="mt-2 text-[14.5px] leading-[1.55] text-[#243247]">{v.d}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === "legal" && (
              <div className="grid border-t border-l border-[#15499A]/16 sm:grid-cols-2">
                {[
                  {
                    k: "ISO 9001:2015",
                    v: isEn ? "Quality Management System" : "Sistem Manajemen Mutu",
                  },
                  {
                    k: "ISO 14001:2015",
                    v: isEn ? "Environmental Management" : "Sistem Manajemen Lingkungan",
                  },
                  {
                    k: "ISO 45001:2018",
                    v: isEn ? "Occupational Health & Safety" : "Keselamatan & Kesehatan Kerja",
                  },
                  {
                    k: "SBU EL004 & IUJK",
                    v: isEn
                      ? "Power Transmission & Electrical Construction"
                      : "Transmisi Tenaga Listrik & Konstruksi Elektrikal",
                  },
                ].map((c) => (
                  <div key={c.k} className="border-r border-b border-[#15499A]/16 bg-[#F8FAFD] p-5">
                    <p className="u-pilat-15 text-[#15499A]">{c.k}</p>
                    <p className="mt-1.5 text-[14px] text-[#0B192F]">{c.v}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <AntoraBtn
                href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                variant="solid-ink"
              >
                {isEn ? "Download Company Profile (PDF)" : "Unduh Profil Perusahaan (PDF)"}
              </AntoraBtn>
              <AntoraBtn href="/karier" variant="outline-ink">
                {isEn ? "View Open Roles" : "Lihat Lowongan Tim"}
              </AntoraBtn>
            </div>
          </div>
        </div>
      </section>

      {/* Sektor Industri */}
      <section className="border-b border-[#15499A]/15 bg-[#F6F5F0] py-16 lg:py-24">
        <div className="ant-shell">
          <h2 className="u-h3 max-w-2xl text-[#0B192F]">
            {isEn ? "CRITICAL SECTORS WE SERVE" : "SEKTOR INFRASTRUKTUR YANG KAMI LAYANI"}
          </h2>

          <div className="mt-10 grid border-t border-l border-[#15499A]/16 bg-white sm:grid-cols-2 lg:grid-cols-5">
            {SEKTOR_LIST.map((s) => {
              const txt = isEn ? s.en : s.id;
              return (
                <div key={txt.title} className="border-r border-b border-[#15499A]/16 p-6">
                  <h3 className="u-pilat-20 text-[#0B192F]">{txt.title}</h3>
                  <p className="mt-2.5 text-[14px] leading-[1.55] text-[#243247]">{txt.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Surat Penghargaan Resmi Mitra */}
      <section className="bg-white py-16 lg:py-24">
        <div className="ant-shell">
          <h2 className="u-h3 max-w-2xl text-[#0B192F]">
            {isEn
              ? "OFFICIAL LETTERS OF RECOGNITION"
              : "SURAT PENGHARGAAN RESMI MITRA STRATEGIS"}
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between border border-[#15499A]/16 bg-[#EBF3FC] p-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#15499A]/14 pb-4">
                  <span className="u-pilat-20 text-[#0B192F]">PT. Siemens Indonesia</span>
                  <span className="bg-white px-2.5 py-1 text-[12px] font-medium text-[#15499A] tabular-nums">
                    20 Sep 2018 · KDL HSM#2
                  </span>
                </div>
                <blockquote className="mt-5 text-[15px] leading-[1.65] text-[#0B192F]">
                  “Through this letter, we express our appreciation for the success in completing
                  the KDL HSM#2 project. We hereby give appreciation to PT. Magflow Elektrindo
                  Persada, for achieving the project on time and well received.”
                </blockquote>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-[#15499A]/15 pt-4">
                <div>
                  <p className="text-[14.5px] font-semibold text-[#0B192F]">Gelar Caesar</p>
                  <p className="text-[13px] text-[#243247]">Project Manager · PT. Siemens Indonesia</p>
                </div>
                <span className="bg-[#15499A] px-2.5 py-1 text-[11.5px] font-medium text-white">
                  ✓ On-Time Delivery
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between border border-[#15499A]/16 bg-[#F6F5F0] p-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#15499A]/14 pb-4">
                  <span className="u-pilat-20 text-[#0B192F]">PT. Multi Fabrindo Gemilang</span>
                  <span className="bg-white px-2.5 py-1 text-[12px] font-medium text-[#15499A] tabular-nums">
                    22 Jan 2024 · GI 150 kV Kentungan II
                  </span>
                </div>
                <blockquote className="mt-5 text-[15px] leading-[1.65] text-[#0B192F]">
                  “Through this letter we express our appreciation for the successful completion of
                  the GI 150 kV Kentungan II (Kalasan) project. We hereby give our appreciation to
                  PT. Magflow Elektrindo Persada, for achieving the project on time and being well
                  received.”
                </blockquote>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-[#15499A]/15 pt-4">
                <div>
                  <p className="text-[14.5px] font-semibold text-[#0B192F]">Widyanto Puji Raharjo</p>
                  <p className="text-[13px] text-[#243247]">
                    Project Manager · PT. Multi Fabrindo Gemilang
                  </p>
                </div>
                <span className="bg-[#15499A] px-2.5 py-1 text-[11.5px] font-medium text-white">
                  ✓ GI 150 kV Verified
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </ShellSitus>
  );
}
