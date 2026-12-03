/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import Link from "next/link";
import { ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { Kartu3D } from "@/components/situs/Panggung3D";
import { SEKTOR_LIST } from "@/components/situs/data";
import { PilSegmenSpring } from "@/components/ui-moments";

export default function HalamanTentang() {
  const { isEn } = useBahasa();
  const [tab, setTab] = useState<"visi" | "nilai" | "legal">("visi");

  return (
    <ShellSitus>
      {/* Header Halaman */}
      <section className="border-b border-zinc-200 bg-zinc-50/70 px-6 pt-32 pb-16 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold tracking-wider text-[#0B2D6B]">
            {isEn ? "About Company" : "Tentang Perusahaan"}
          </p>
          <h1 className="mt-2 max-w-3xl text-4xl font-semibold tracking-[-0.035em] text-zinc-950 sm:text-5xl">
            {isEn
              ? "Built on engineering discipline and proven field reliability."
              : "Dibangun di atas disiplin teknik dan keandalan lapangan."}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-600">
            {isEn
              ? "Founded in 2020 in Bandung, West Java, PT. Magflow Elektrindo Persada is a certified electrical contractor specializing in 70–500 kV substations, Testing & Commissioning, solar PV, and preventive maintenance across Indonesia."
              : "Berdiri sejak 2020 di Bandung, Jawa Barat, PT. Magflow Elektrindo Persada merupakan kontraktor kelistrikan tersertifikasi yang berfokus pada gardu induk 70–500 kV, Testing & Commissioning, energi surya PLTS, dan pemeliharaan preventif di seluruh Indonesia."}
          </p>
        </div>
      </section>

      {/* Profil & Tab Interaktif */}
      <section className="bg-white px-6 py-20 lg:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Kartu3D className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100">
              <img
                src="/assets/generated/img-234512407d2ac9d8.jpg"
                alt="Tim PT. Magflow Elektrindo Persada di lokasi proyek gardu induk"
                className="aspect-[4/3] w-full object-cover"
              />
            </Kartu3D>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs">
              <span className="font-semibold text-zinc-900">PT. Magflow Elektrindo Persada</span>
              <span className="text-zinc-500">Cangkuang, Bandung · Est. 2020</span>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <PilSegmenSpring<"visi" | "nilai" | "legal">
              nilai={tab}
              onUbah={setTab}
              opsi={[
                { id: "visi", label: isEn ? "Vision & Mission" : "Visi & Misi" },
                { id: "nilai", label: isEn ? "Core Values" : "Nilai Kerja" },
                { id: "legal", label: isEn ? "Certifications" : "Sertifikasi & ISO" },
              ]}
            />

            {tab === "visi" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-zinc-200 p-6">
                  <h2 className="text-base font-semibold text-zinc-950">{isEn ? "Vision" : "Visi"}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    {isEn
                      ? "To be Indonesia's most reliable, innovative, and cooperative engineering partner in electrical power and renewable energy."
                      : "Menjadi mitra rekayasa kelistrikan, komisioning, dan energi terbarukan yang paling andal, inovatif, serta kooperatif di Indonesia."}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200 p-6">
                  <h2 className="text-base font-semibold text-zinc-950">{isEn ? "Mission" : "Misi"}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    {isEn
                      ? "Execute every project with zero-accident safety discipline, calibrated diagnostic equipment, transparent digital reporting, and on-time handover."
                      : "Menjalankan setiap proyek dengan standar keselamatan kerja zero-accident, alat uji terkalibrasi, pelaporan lapangan transparan, dan serah terima tepat waktu."}
                  </p>
                </div>
              </div>
            )}

            {tab === "nilai" && (
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  {
                    j: isEn ? "Zero-Accident Safety" : "Keselamatan K3 Utama",
                    d: isEn ? "Strict TBM, JSA, LOTO, and PPE compliance on every switchyard." : "Kepatuhan ketat TBM, JSA, LOTO, dan APD lengkap di setiap lokasi kerja.",
                  },
                  {
                    j: isEn ? "Calibrated Precision" : "Presisi Terkalibrasi",
                    d: isEn ? "Omicron, Kocos, and Megger instruments verified before dispatch." : "Instrumen Omicron, Kocos, dan Megger terkalibrasi sebelum mobilisasi.",
                  },
                  {
                    j: isEn ? "Cooperative Execution" : "Kooperatif & Responsif",
                    d: isEn ? "Direct coordination with PLN, EPC engineers, and site owners." : "Koordinasi langsung dengan pengawas PLN, kontraktor EPC, dan pemilik aset.",
                  },
                  {
                    j: isEn ? "Digital Traceability" : "Jejak Uji Terverifikasi",
                    d: isEn ? "Witnessed T&C reports backed by QR verification and photo logs." : "Laporan uji disaksikan klien dengan kode verifikasi QR dan dokumentasi foto.",
                  },
                ].map((v) => (
                  <div key={v.j} className="rounded-2xl border border-zinc-200 p-5">
                    <h3 className="text-sm font-semibold text-zinc-950">{v.j}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">{v.d}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === "legal" && (
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { k: "ISO 9001:2015", v: isEn ? "Quality Management System" : "Sistem Manajemen Mutu" },
                  { k: "ISO 14001:2015", v: isEn ? "Environmental Management" : "Sistem Manajemen Lingkungan" },
                  { k: "ISO 45001:2018", v: isEn ? "Occupational Health & Safety" : "Keselamatan & Kesehatan Kerja" },
                  { k: "SBU EL004 & IUJK", v: isEn ? "Power Transmission & Electrical" : "Transmisi Tenaga Listrik & Konstruksi" },
                ].map((c) => (
                  <div key={c.k} className="rounded-2xl border border-zinc-200 px-5 py-4">
                    <p className="text-sm font-semibold text-[#0B2D6B]">{c.k}</p>
                    <p className="mt-1 text-xs text-zinc-600">{c.v}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                className="inline-flex h-11 items-center rounded-xl bg-[#0B2D6B] px-5 text-xs font-semibold text-white transition hover:bg-[#15499A]"
              >
                ↓ Download Company Profile 2026 (PDF)
              </a>
              <Link
                href="/karier"
                className="inline-flex h-11 items-center rounded-xl border border-zinc-200 px-5 text-xs font-medium text-zinc-900 transition hover:bg-zinc-50"
              >
                {isEn ? "Join our engineering team →" : "Bergabung bersama tim kami →"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Sektor Industri */}
      <section className="border-t border-zinc-200 bg-zinc-50/70 px-6 py-20 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 max-w-xl">
            <p className="text-xs font-semibold tracking-wider text-[#0B2D6B]">
              {isEn ? "Target Industries" : "Sektor yang Kami Layani"}
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-zinc-950 sm:text-3xl">
              {isEn ? "Powering critical national infrastructure" : "Mendukung infrastruktur energi strategis"}
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {SEKTOR_LIST.map((s, idx) => {
              const txt = isEn ? s.en : s.id;
              return (
                <Kartu3D key={txt.title} className="rounded-2xl border border-zinc-200 bg-white p-5">
                  <span className="text-xs font-semibold text-[#0B2D6B]">0{idx + 1}</span>
                  <h3 className="mt-2 text-sm font-semibold text-zinc-950">{txt.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">{txt.desc}</p>
                </Kartu3D>
              );
            })}
          </div>
        </div>
      </section>

      {/* Surat Penghargaan Resmi Mitra */}
      <section className="border-t border-zinc-200 bg-white px-6 py-20 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#0B2D6B]">
              {isEn ? "Partner Appreciation" : "Apresiasi Resmi Mitra"}
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-zinc-950 sm:text-3xl">
              {isEn ? "Official signed letters of recognition" : "Surat penghargaan bertanda tangan dari mitra strategis"}
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Kartu3D className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50/50 p-7">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold tracking-widest text-zinc-950">SIEMENS</span>
                  <span className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-medium text-zinc-600">
                    20 Sep 2018 · Proyek KDL HSM#2
                  </span>
                </div>
                <blockquote className="mt-5 text-sm leading-relaxed text-zinc-700">
                  &ldquo;Through this letter, we express our appreciation for the success in completing the KDL
                  HSM#2 project. We hereby give appreciation to PT. Magflow Elektrindo Persada, for achieving
                  the project on time and well received.&rdquo;
                </blockquote>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-zinc-200 pt-4">
                <div>
                  <p className="text-sm font-semibold text-zinc-950">Gelar Caesar</p>
                  <p className="text-xs text-zinc-500">Project Manager — PT. Siemens Indonesia</p>
                </div>
                <span className="text-xs font-medium text-emerald-700">On-Time Delivery</span>
              </div>
            </Kartu3D>

            <Kartu3D className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50/50 p-7">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold tracking-tight text-zinc-950">MULTIFAB</span>
                  <span className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-medium text-zinc-600">
                    22 Jan 2024 · GI 150 kV Kentungan II
                  </span>
                </div>
                <blockquote className="mt-5 text-sm leading-relaxed text-zinc-700">
                  &ldquo;Through this letter we express our appreciation for the successful completion of the
                  GI 150 kV Kentungan II (Kalasan) project. We hereby give our appreciation to PT. Magflow
                  Elektrindo Persada, for achieving the project on time and being well received.&rdquo;
                </blockquote>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-zinc-200 pt-4">
                <div>
                  <p className="text-sm font-semibold text-zinc-950">Widyanto Puji Raharjo</p>
                  <p className="text-xs text-zinc-500">Project Manager — PT. Multi Fabrindo Gemilang</p>
                </div>
                <span className="text-xs font-medium text-emerald-700">GI 150 kV Verified</span>
              </div>
            </Kartu3D>
          </div>
        </div>
      </section>
    </ShellSitus>
  );
}
