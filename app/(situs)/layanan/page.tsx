/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import Link from "next/link";
import { AntoraBtn, ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { Gardu3DInteraktif } from "@/components/situs/Panggung3D";
import { FloatingSolarCanvas, RelayTestingCanvas } from "@/components/situs/CanvasSimulasi";
import { LAYANAN_LIST, PERALATAN_LIST, TC_SCOPE, TC_STEPS, WA_NUMBER } from "@/components/situs/data";

export default function HalamanLayanan() {
  const { isEn } = useBahasa();
  const [activeTcStep, setActiveTcStep] = useState(0);
  const [cirataMode, setCirataMode] = useState<"foto" | "simulasi">("foto");

  return (
    <ShellSitus>
      {/* Header Arsitektural Layanan + Visual 3D */}
      <section className="ant-carbon-surface border-b border-white/12 py-14 lg:py-20">
        <div className="ant-shell grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="ant-mono text-white/60">
              {isEn ? "CAPABILITIES · 70–500 KV & SOLAR" : "KAPABILITAS · GARDU 70–500 KV & PLTS"}
            </p>
            <h1 className="ant-display mt-4 text-[34px] text-white sm:text-[46px] lg:text-[54px]">
              {isEn
                ? "SUBSTATION, T&C & SOLAR EXECUTION"
                : "INSTALASI GARDU, KOMISIONING & ALAT UJI"}
            </h1>
            <p className="mt-4 max-w-lg text-[15px] leading-[1.6] text-white/75">
              {isEn
                ? "Every scope is executed by certified field engineers backed by Omicron, Kocos, and Megger calibration-verified instrumentation."
                : "Setiap pekerjaan ditangani langsung oleh insinyur lapangan bersertifikat dengan dukungan armada alat uji Omicron, Kocos, dan Megger terkalibrasi."}
            </p>
          </div>
          <div className="lg:col-span-6">
            <Gardu3DInteraktif isEn={isEn} modeAwal="plts" />
          </div>
        </div>
      </section>

      {/* 6 Layanan Utama (0px Architectural Cards) */}
      <section className="border-b border-[#15499A]/15 bg-white py-16 lg:py-24">
        <div className="ant-shell">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {LAYANAN_LIST.map((item) => {
              const txt = isEn ? item.en : item.id;
              const targetHref =
                item.href === "#kalkulator-plts"
                  ? "/kalkulator"
                  : item.href === "#tc-section"
                    ? "#tc-section"
                    : "/kontak";
              const isSolar = item.no === "04";
              return (
                <div
                  key={item.no}
                  className={`group flex flex-col border border-[#15499A]/16 transition-colors hover:border-[#15499A] ${
                    isSolar ? "bg-[#F4F2ED]" : "bg-[#EBF3FC]/55"
                  }`}
                >
                  <div className="aspect-[16/10] overflow-hidden border-b border-[#15499A]/14 bg-[#0B1A33]">
                    <img
                      src={item.img}
                      alt={txt.judul}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <span className="ant-mono text-[10px] text-[#15499A]/80">SCOPE {item.no}</span>
                      <h2 className="ant-title mt-2 text-[20px] text-[#0B192F]">{txt.judul}</h2>
                      <p className="mt-2.5 text-[14px] leading-[1.6] text-[#243247]">
                        {txt.deskripsi}
                      </p>
                    </div>
                    <Link
                      href={targetHref}
                      className="ant-mono mt-6 inline-flex items-center justify-between border-t border-[#15499A]/15 pt-4 text-[11px] text-[#0B192F]"
                    >
                      <span>{txt.cta}</span>
                      <span className="transition-transform group-hover:translate-x-1">→</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Laboratorium Interaktif Testing & Commissioning */}
      <section id="tc-section" className="ant-carbon-surface border-b border-white/12 py-16 lg:py-24">
        <div className="ant-shell grid items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="ant-mono text-white/60">TESTING &amp; COMMISSIONING · LV – EHV 500 KV</p>
            <h2 className="ant-display mt-3 text-[30px] text-white sm:text-[40px]">
              {isEn ? "4-STAGE IEC & IEEE WORKFLOW" : "ALUR PENGUJIAN 4 TAHAP IEC & IEEE"}
            </h2>
            <p className="mt-3 text-[14.5px] leading-[1.6] text-white/70">
              {isEn
                ? "Click each stage to inspect the field verification procedure from pre-commissioning to witnessed energization."
                : "Klik setiap tahap untuk melihat prosedur verifikasi lapangan mulai dari pra-komisioning hingga serah terima BAST."}
            </p>

            <div className="mt-8 divide-y divide-white/12 border-y border-white/12">
              {TC_STEPS.map((st, idx) => {
                const txt = isEn ? st.en : st.id;
                const aktif = activeTcStep === idx;
                return (
                  <button
                    key={st.no}
                    type="button"
                    onClick={() => setActiveTcStep(idx)}
                    className="flex w-full items-start gap-4 py-4 text-left transition"
                  >
                    <span
                      className={`ant-mono mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center text-[11px] transition ${
                        aktif ? "bg-white text-[#0B1A33]" : "border border-white/25 text-white/70"
                      }`}
                    >
                      0{st.no}
                    </span>
                    <div>
                      <h3 className={`text-[15px] font-semibold ${aktif ? "text-white" : "text-white/75"}`}>
                        {txt.title}
                      </h3>
                      {aktif && (
                        <p className="mt-1.5 text-[13px] leading-[1.55] text-white/70">{txt.desc}</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="overflow-hidden border border-white/16 bg-white/5 p-2">
              <RelayTestingCanvas />
            </div>

            <div className="border border-white/16 bg-white/[0.03] p-6">
              <p className="ant-mono text-white/60">
                {isEn ? "STANDARD T&C TEST SCOPE" : "LINGKUP PENGUJIAN STANDAR"}
              </p>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {TC_SCOPE.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[13px] text-white/80">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-white" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Cirata 145 MWac Interactive Toggle */}
      <section className="border-b border-[#15499A]/15 bg-[#F4F2ED] py-16 lg:py-24">
        <div className="ant-shell grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <p className="ant-mono text-[#15499A]/80">
              {isEn ? "UTILITY-SCALE SOLAR" : "ENERGI SURYA SKALA UTILITAS"}
            </p>
            <h2 className="ant-display text-[32px] text-[#0B192F] sm:text-[42px]">
              CIRATA 145 MWAC FLOATING SOLAR
            </h2>
            <p className="text-[14.5px] leading-[1.6] text-[#243247]">
              {isEn
                ? "Entrusted by PT. PowerChina International Indonesia for Onshore & Offshore Predictive Maintenance at Southeast Asia's largest floating solar plant."
                : "Dipercaya PT. PowerChina International Indonesia untuk pelaksanaan Predictive Maintenance Onshore & Offshore pada PLTS terapung terbesar di Asia Tenggara."}
            </p>
            <div className="pt-2">
              <AntoraBtn href="/kalkulator" variant="solid-ink">
                {isEn ? "Estimate Your Solar PV" : "Hitung Estimasi PLTS Anda"}
              </AntoraBtn>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div className="flex justify-end">
              <div className="inline-flex border border-[#15499A]/25 bg-white">
                {(
                  [
                    { id: "foto", label: isEn ? "SITE PHOTO" : "FOTO LAPANGAN" },
                    { id: "simulasi", label: isEn ? "SIMULATION" : "SIMULASI" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCirataMode(opt.id)}
                    className={`ant-mono px-4 py-2 text-[10.5px] transition ${
                      cirataMode === opt.id
                        ? "bg-[#15499A] text-white"
                        : "text-[#243247] hover:text-[#0B192F]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {cirataMode === "foto" ? (
              <div className="overflow-hidden border border-[#15499A]/16 bg-white">
                <img
                  src="/assets/generated/img-69238ca7f2343e93.jpg"
                  alt="PLTS Terapung Cirata 145 MWac"
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            ) : (
              <div className="overflow-hidden border border-[#15499A]/16 bg-[#0B1A33] p-2">
                <FloatingSolarCanvas />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Armada Alat Uji Terkalibrasi */}
      <section id="peralatan" className="bg-white py-16 lg:py-24">
        <div className="ant-shell">
          <div className="mb-12 grid items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="ant-mono text-[#15499A]/80">
                {isEn ? "CALIBRATED INSTRUMENT FLEET" : "ARMADA PERALATAN UJI TERKALIBRASI"}
              </p>
              <h2 className="ant-display mt-3 text-[32px] text-[#0B192F] sm:text-[44px]">
                {isEn ? "READY FOR NATIONWIDE DISPATCH" : "OMICRON, KOCOS & MEGGER SIAP MOBILISASI"}
              </h2>
            </div>
            <p className="text-[14.5px] leading-[1.6] text-[#243247] lg:col-span-5">
              {isEn
                ? "Available for turnkey commissioning mobilization or short-term project rental with active calibration certificates."
                : "Tersedia untuk mobilisasi tim pengujian langsung maupun sewa proyek dengan sertifikat kalibrasi aktif."}
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {PERALATAN_LIST.map((eq) => {
              const txt = isEn ? eq.en : eq.id;
              const waHref = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                `Halo PT. Magflow, saya ingin menanyakan ketersediaan sewa/mobilisasi alat uji ${eq.brand} ${txt.title}.`,
              )}`;
              return (
                <div
                  key={txt.title}
                  className="flex flex-col border border-[#15499A]/16 bg-white transition-colors hover:border-[#15499A]"
                >
                  <div className="aspect-[16/10] overflow-hidden border-b border-[#15499A]/14 bg-[#FAFAFA]">
                    <img
                      src={eq.img}
                      alt={txt.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="ant-mono text-[10.5px] text-[#15499A]/80">{eq.brand}</p>
                    <h3 className="ant-title mt-1.5 text-[18px] text-[#0B192F]">{txt.title}</h3>
                    <ul className="mt-4 flex-1 space-y-2 text-[13px] text-[#243247]">
                      {txt.specs.map((sp) => (
                        <li key={sp} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1 w-1 shrink-0 bg-[#15499A]" />
                          <span>{sp}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 flex items-center justify-between border-t border-[#15499A]/14 pt-4">
                      <span className="ant-mono text-[10px] text-[#0B192F]">● {txt.avail}</span>
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ant-mono text-[10.5px] font-semibold text-[#0B192F] underline underline-offset-4"
                      >
                        {isEn ? "REQUEST →" : "AJUKAN →"}
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </ShellSitus>
  );
}
