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
        eyebrow={isEn ? "COMPANY · EST. 2020 · BANDUNG" : "PROFIL PERUSAHAAN · BERDIRI 2020 · BANDUNG"}
        title={
          isEn
            ? "BUILT ON FIELD DISCIPLINE & CALIBRATED PRECISION"
            : "DISIPLIN REKAYASA, TRIPLE ISO & APRESIASI MITRA"
        }
        description={
          isEn
            ? "Founded in 2020 in Bandung, West Java, PT. Magflow Elektrindo Persada specializes in 70–500 kV substations, Testing & Commissioning, solar PV, and preventive maintenance across Indonesia."
            : "Berdiri sejak 2020 di Bandung, Jawa Barat, PT. Magflow Elektrindo Persada berfokus pada gardu induk 70–500 kV, Testing & Commissioning, energi surya PLTS, dan pemeliharaan preventif di seluruh Indonesia."
        }
      />

      {/* Profil & Tab Interaktif */}
      <section className="border-b border-[#111111]/14 bg-white py-16 lg:py-24">
        <div className="ant-shell grid items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden border border-[#111111]/16 bg-[#1F2122]">
              <img
                src="/assets/antora/field-relay-testing.jpg"
                alt="Tim PT. Magflow Elektrindo Persada di ruang proteksi gardu induk"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <div className="ant-mono flex items-center justify-between border-x border-b border-[#111111]/16 bg-[#F4F2ED] px-4 py-3 text-[10.5px] text-[#444440]">
              <span className="text-[#111111]">PT. MAGFLOW ELEKTRINDO PERSADA</span>
              <span>BANDUNG · EST. 2020</span>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex flex-wrap border-t border-l border-[#111111]/20">
              {(
                [
                  { id: "visi", label: isEn ? "VISION & MISSION" : "VISI & MISI" },
                  { id: "nilai", label: isEn ? "CORE VALUES" : "NILAI KERJA" },
                  { id: "legal", label: isEn ? "CERTIFICATIONS" : "SERTIFIKASI & ISO" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`ant-mono border-r border-b border-[#111111]/20 px-5 py-3 text-[10.5px] transition ${
                    tab === t.id
                      ? "bg-[#111111] text-white"
                      : "bg-white text-[#444440] hover:bg-[#EFF5FA] hover:text-[#111111]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === "visi" && (
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="border border-[#111111]/16 bg-[#EFF5FA] p-6">
                  <p className="ant-mono text-[10px] text-[#6E6E68]">01</p>
                  <h2 className="ant-title mt-2 text-[20px] text-[#111111]">
                    {isEn ? "Vision" : "Visi"}
                  </h2>
                  <p className="mt-2.5 text-[14px] leading-[1.6] text-[#444440]">
                    {isEn
                      ? "To be Indonesia's most reliable, innovative, and cooperative engineering partner in electrical power and renewable energy."
                      : "Menjadi mitra rekayasa kelistrikan, komisioning, dan energi terbarukan yang paling andal, inovatif, serta kooperatif di Indonesia."}
                  </p>
                </div>
                <div className="border border-[#111111]/16 bg-[#F4F2ED] p-6">
                  <p className="ant-mono text-[10px] text-[#6E6E68]">02</p>
                  <h2 className="ant-title mt-2 text-[20px] text-[#111111]">
                    {isEn ? "Mission" : "Misi"}
                  </h2>
                  <p className="mt-2.5 text-[14px] leading-[1.6] text-[#444440]">
                    {isEn
                      ? "Execute every project with zero-accident safety discipline, calibrated diagnostic equipment, transparent digital reporting, and on-time handover."
                      : "Menjalankan setiap proyek dengan standar keselamatan kerja zero-accident, alat uji terkalibrasi, pelaporan lapangan transparan, dan serah terima tepat waktu."}
                  </p>
                </div>
              </div>
            )}

            {tab === "nilai" && (
              <div className="grid border-t border-l border-[#111111]/15 sm:grid-cols-2">
                {[
                  {
                    j: isEn ? "Zero-Accident Safety" : "Keselamatan K3 Utama",
                    d: isEn
                      ? "Strict TBM, JSA, LOTO, and PPE compliance on every switchyard."
                      : "Kepatuhan ketat TBM, JSA, LOTO, dan APD lengkap di setiap lokasi kerja.",
                  },
                  {
                    j: isEn ? "Calibrated Precision" : "Presisi Terkalibrasi",
                    d: isEn
                      ? "Omicron, Kocos, and Megger instruments verified before dispatch."
                      : "Instrumen Omicron, Kocos, dan Megger terkalibrasi sebelum mobilisasi.",
                  },
                  {
                    j: isEn ? "Cooperative Execution" : "Kooperatif & Responsif",
                    d: isEn
                      ? "Direct coordination with PLN, EPC engineers, and site owners."
                      : "Koordinasi langsung dengan pengawas PLN, kontraktor EPC, dan pemilik aset.",
                  },
                  {
                    j: isEn ? "Digital Traceability" : "Jejak Uji Terverifikasi",
                    d: isEn
                      ? "Witnessed T&C reports backed by QR verification and photo logs."
                      : "Laporan uji disaksikan klien dengan kode verifikasi QR dan dokumentasi foto.",
                  },
                ].map((v) => (
                  <div key={v.j} className="border-r border-b border-[#111111]/15 bg-white p-6">
                    <h3 className="ant-title text-[18px] text-[#111111]">{v.j}</h3>
                    <p className="mt-2 text-[13.5px] leading-[1.55] text-[#444440]">{v.d}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === "legal" && (
              <div className="grid border-t border-l border-[#111111]/15 sm:grid-cols-2">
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
                      ? "Power Transmission & Electrical"
                      : "Transmisi Tenaga Listrik & Konstruksi",
                  },
                ].map((c) => (
                  <div key={c.k} className="border-r border-b border-[#111111]/15 bg-[#FAFAFA] p-5">
                    <p className="ant-mono text-[12px] font-semibold text-[#111111]">{c.k}</p>
                    <p className="mt-1.5 text-[13px] text-[#444440]">{c.v}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <AntoraBtn
                href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                variant="solid-ink"
              >
                {isEn ? "Company Profile (PDF)" : "Unduh Profil Perusahaan (PDF)"}
              </AntoraBtn>
              <AntoraBtn href="/karier" variant="outline-ink">
                {isEn ? "Join Our Team" : "Karier Engineer"}
              </AntoraBtn>
            </div>
          </div>
        </div>
      </section>

      {/* Sektor Industri */}
      <section className="border-b border-[#111111]/14 bg-[#F4F2ED] py-16 lg:py-24">
        <div className="ant-shell">
          <p className="ant-mono text-[#6E6E68]">INDUSTRIES SERVED</p>
          <h2 className="ant-display mt-3 max-w-2xl text-[30px] text-[#111111] sm:text-[40px]">
            {isEn ? "CRITICAL NATIONAL INFRASTRUCTURE" : "SEKTOR INFRASTRUKTUR YANG KAMI LAYANI"}
          </h2>

          <div className="mt-10 grid border-t border-l border-[#111111]/15 bg-white sm:grid-cols-2 lg:grid-cols-5">
            {SEKTOR_LIST.map((s, idx) => {
              const txt = isEn ? s.en : s.id;
              return (
                <div key={txt.title} className="border-r border-b border-[#111111]/15 p-6">
                  <span className="ant-mono text-[10px] text-[#6E6E68]">0{idx + 1}</span>
                  <h3 className="ant-title mt-3 text-[17px] text-[#111111]">{txt.title}</h3>
                  <p className="mt-2 text-[13px] leading-[1.55] text-[#444440]">{txt.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Surat Penghargaan Resmi Mitra */}
      <section className="bg-white py-16 lg:py-24">
        <div className="ant-shell">
          <p className="ant-mono text-[#6E6E68]">PARTNER ENDORSEMENTS</p>
          <h2 className="ant-display mt-3 max-w-2xl text-[30px] text-[#111111] sm:text-[40px]">
            {isEn
              ? "OFFICIAL LETTERS OF RECOGNITION"
              : "SURAT PENGHARGAAN RESMI MITRA STRATEGIS"}
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between border border-[#111111]/16 bg-[#EFF5FA] p-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111111]/12 pb-4">
                  <span className="ant-title text-lg text-[#111111]">PT. Siemens Indonesia</span>
                  <span className="ant-mono bg-white px-2.5 py-1 text-[10px] text-[#444440]">
                    20 SEP 2018 · KDL HSM#2
                  </span>
                </div>
                <blockquote className="mt-5 text-[14.5px] leading-[1.65] text-[#111111]">
                  &ldquo;Through this letter, we express our appreciation for the success in
                  completing the KDL HSM#2 project. We hereby give appreciation to PT. Magflow
                  Elektrindo Persada, for achieving the project on time and well received.&rdquo;
                </blockquote>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-[#111111]/14 pt-4">
                <div>
                  <p className="text-sm font-semibold text-[#111111]">Gelar Caesar</p>
                  <p className="text-xs text-[#6E6E68]">Project Manager — PT. Siemens Indonesia</p>
                </div>
                <span className="ant-mono bg-[#111111] px-2.5 py-1 text-[10px] text-white">
                  ✓ ON-TIME DELIVERY
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between border border-[#111111]/16 bg-[#F4F2ED] p-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111111]/12 pb-4">
                  <span className="ant-title text-lg text-[#111111]">
                    PT. Multi Fabrindo Gemilang
                  </span>
                  <span className="ant-mono bg-white px-2.5 py-1 text-[10px] text-[#444440]">
                    22 JAN 2024 · GI 150 KV KENTUNGAN II
                  </span>
                </div>
                <blockquote className="mt-5 text-[14.5px] leading-[1.65] text-[#111111]">
                  &ldquo;Through this letter we express our appreciation for the successful
                  completion of the GI 150 kV Kentungan II (Kalasan) project. We hereby give our
                  appreciation to PT. Magflow Elektrindo Persada, for achieving the project on time
                  and being well received.&rdquo;
                </blockquote>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-[#111111]/14 pt-4">
                <div>
                  <p className="text-sm font-semibold text-[#111111]">Widyanto Puji Raharjo</p>
                  <p className="text-xs text-[#6E6E68]">
                    Project Manager — PT. Multi Fabrindo Gemilang
                  </p>
                </div>
                <span className="ant-mono bg-[#111111] px-2.5 py-1 text-[10px] text-white">
                  ✓ GI 150 KV VERIFIED
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </ShellSitus>
  );
}
