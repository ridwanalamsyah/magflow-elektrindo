/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AntoraBtn, ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { LAYANAN_LIST, PERALATAN_LIST, TC_SCOPE, TC_STEPS, WA_NUMBER } from "@/components/situs/data";

import { FloatingSolarCanvas, RelayTestingCanvas } from "@/components/situs/CanvasSimulasi";

const Adegan3D = dynamic(() => import("@/components/situs/Adegan3D"), { ssr: false, loading: () => null });

export default function HalamanLayanan() {
  const { isEn } = useBahasa();
  const [activeTcStep, setActiveTcStep] = useState(0);
  const [cirataMode, setCirataMode] = useState<"simulasi" | "foto">("simulasi");

  return (
    <ShellSitus>
      {/* Seamless Full-Bleed 3D Hero (tanpa kotak, selaras dengan Kisah3D di homepage) */}
      <section className="relative overflow-hidden border-b border-white/12 bg-black py-16 text-white sm:py-24 lg:min-h-[540px] lg:py-28">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_68%_55%,#0d1a30_0%,#03050a_52%,#000_78%)]" />
        <div className="pointer-events-none absolute inset-0 lg:left-[26%]">
          <Adegan3D mode="gardu" isEn={isEn} xray polos />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/60 lg:bg-gradient-to-r lg:from-black lg:via-black/55 lg:to-transparent"
        />

        <div className="ant-shell relative z-10 flex min-h-[340px] flex-col justify-end lg:min-h-[400px] lg:justify-center">
          <div className="max-w-xl">
            <p className="ant-hero-follow mb-3 text-[11.5px] font-semibold tracking-[0.14em] text-[#8AB8FF] uppercase">
              {isEn ? "HIGH-VOLTAGE · T&C · SOLAR EPC" : "GARDU INDUK · KOMISIONING · PLTS"}
            </p>
            <h1 className="u-h3 text-white">
              <span className="ant-line-mask">
                <span className="ant-line-inner">
                  {isEn
                    ? "Substation, T&C & Solar Execution"
                    : "Instalasi Gardu, Komisioning & Alat Uji"}
                </span>
              </span>
            </h1>
            <p className="ant-hero-follow mt-5 max-w-lg text-[16px] leading-[1.55] text-white/82">
              {isEn
                ? "Certified Magflow field engineers execute 70–500 kV switchyards, protection testing, and industrial solar arrays backed by calibrated Omicron, Kocos, and Megger instruments."
                : "Insinyur lapangan bersertifikat Magflow menangani gardu induk 70–500 kV, pengujian proteksi, serta PLTS industri dengan armada alat uji Omicron, Kocos, dan Megger terkalibrasi."}
            </p>
            <div className="ant-hero-follow mt-7 flex flex-wrap items-center gap-6">
              <AntoraBtn href="/kontak" variant="white-solid">
                {isEn ? "Consult Scope" : "Konsultasi Lingkup"}
              </AntoraBtn>
              <div className="flex items-center gap-5 text-[12.5px] text-white/70">
                <span><strong className="font-semibold text-white">70–500 kV</strong> {isEn ? "GIS & AIS" : "Gardu & GIS"}</span>
                <span className="h-3.5 w-px bg-white/20" aria-hidden="true" />
                <span><strong className="font-semibold text-white">IEC / SPLN</strong> {isEn ? "QR Reports" : "Ber-QR"}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Layanan Utama */}
      <section className="border-b border-[#15499A]/12 bg-white py-16 sm:py-24 lg:py-28">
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
                  className={`group flex flex-col overflow-hidden rounded-[14px] border border-[#15499A]/14 transition-colors hover:border-[#15499A]/45 ${
                    isSolar ? "bg-[#F6F5F0]" : "bg-[#F7FAFE]"
                  }`}
                >
                  <div className="aspect-[16/10] overflow-hidden border-b border-[#15499A]/14 bg-[#0B1A33]">
                    <img
                      src={item.img}
                      alt={txt.judul}
                      width={800}
                      height={500}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <h2 className="u-pilat-20 text-[#0B192F]">{txt.judul}</h2>
                      <p className="mt-3 text-[15px] leading-[1.55] text-[#243247]">
                        {txt.deskripsi}
                      </p>
                    </div>
                    <Link
                      href={targetHref}
                      className="mt-6 inline-flex min-h-[44px] items-center justify-between border-t border-[#15499A]/15 pt-4 text-[14px] font-medium text-[#15499A]"
                    >
                      <span>{txt.cta}</span>
                      <span className="transition-transform group-hover:translate-x-1" aria-hidden="true">
                        →
                      </span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Alur 4 Tahap Testing & Commissioning */}
      <section id="tc-section" className="ant-carbon-surface border-b border-white/12 py-16 lg:py-24">
        <div className="ant-shell grid items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="u-h3 text-white">
              {isEn ? "4-Stage IEC & SPLN Workflow" : "Alur Pengujian 4 Tahap IEC & SPLN"}
            </h2>
            <p className="mt-4 text-[15.5px] leading-[1.55] text-white/80">
              {isEn
                ? "Select a stage below to inspect the field verification sequence from pre-commissioning checks to witnessed energization."
                : "Pilih tahap di bawah untuk melihat urutan verifikasi lapangan mulai dari pemeriksaan fisik hingga serah terima BAST."}
            </p>

            <div className="mt-8 divide-y divide-white/15 border-y border-white/15">
              {TC_STEPS.map((st, idx) => {
                const txt = isEn ? st.en : st.id;
                const aktif = activeTcStep === idx;
                return (
                  <button
                    key={st.no}
                    type="button"
                    aria-expanded={aktif}
                    onClick={() => setActiveTcStep(idx)}
                    className="flex min-h-[56px] w-full items-start gap-4 py-4 text-left transition-colors"
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center text-[12px] font-semibold tabular-nums transition-colors ${
                        aktif ? "bg-white text-[#0B1A33]" : "border border-white/30 text-white/75"
                      }`}
                    >
                      {st.no}
                    </span>
                    <div>
                      <h3 className={`text-[15.5px] font-semibold ${aktif ? "text-white" : "text-white/80"}`}>
                        {txt.title}
                      </h3>
                      {aktif && (
                        <p className="mt-1.5 text-[14px] leading-[1.55] text-white/75">{txt.desc}</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <RelayTestingCanvas />

            <div className="rounded-[14px] border border-white/14 bg-white/[0.04] p-6">
              <h3 className="u-pilat-15 text-[#8AB8FF]">
                {isEn ? "Standard T&C Test Scope" : "Lingkup Pengujian Standar"}
              </h3>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {TC_SCOPE.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[13.5px] text-white/85">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8AB8FF]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Cirata 145 MWac */}
      <section className="border-b border-[#15499A]/12 bg-[#F6F5F0] py-16 sm:py-24 lg:py-28">
        <div className="ant-shell grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <h2 className="u-h3 text-[#0B192F]">
              {isEn ? "Cirata 145 MWac Floating Solar" : "PLTS Terapung Cirata 145 MWac"}
            </h2>
            <p className="text-[15.5px] leading-[1.55] text-[#243247]">
              {isEn
                ? "PT. PowerChina International Indonesia entrusted our engineers with onshore and offshore predictive maintenance at Southeast Asia's largest floating solar plant."
                : "PT. PowerChina International Indonesia mempercayakan tim kami menjalankan pemeliharaan prediktif onshore dan offshore pada PLTS terapung terbesar di Asia Tenggara."}
            </p>
            <div className="pt-2">
              <AntoraBtn href="/kalkulator" variant="solid-ink">
                {isEn ? "Open Solar PV Calculator" : "Hitung Estimasi PLTS"}
              </AntoraBtn>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-[14px] border border-[#15499A]/14 bg-[#060e1a]">
              {cirataMode === "foto" ? (
                <img
                  src="/assets/generated/img-69238ca7f2343e93.jpg"
                  alt="PLTS Terapung Cirata 145 MWac"
                  width={780}
                  height={490}
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover"
                />
              ) : (
                <div className="[&>div]:rounded-none [&>div]:border-0">
                  <FloatingSolarCanvas />
                </div>
              )}
              <div className="absolute top-3 right-3 inline-flex rounded-[10px] bg-[#071326]/70 p-1 backdrop-blur-md">
                {(
                  [
                    { id: "simulasi", label: isEn ? "Simulation" : "Simulasi" },
                    { id: "foto", label: isEn ? "Site photo" : "Foto lapangan" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCirataMode(opt.id)}
                    aria-pressed={cirataMode === opt.id}
                    className={`h-8 rounded-[7px] px-3 text-[12.5px] font-medium transition-colors ${
                      cirataMode === opt.id ? "bg-white text-[#0B192F]" : "text-white/80 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Armada Alat Uji Terkalibrasi */}
      <section id="peralatan" className="bg-white py-16 lg:py-24">
        <div className="ant-shell">
          <div className="mb-12 grid items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="u-h3 text-[#0B192F]">
                {isEn
                  ? "Calibrated Fleet Ready for Dispatch"
                  : "Armada Omicron, Kocos & Megger"}
              </h2>
            </div>
            <p className="text-[15.5px] leading-[1.55] text-[#243247] lg:col-span-5">
              {isEn
                ? "Available for turnkey commissioning mobilization or project equipment dispatch with active calibration certificates."
                : "Tersedia untuk mobilisasi tim pengujian langsung maupun sewa proyek dengan sertifikat kalibrasi aktif."}
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {PERALATAN_LIST.map((eq) => {
              const txt = isEn ? eq.en : eq.id;
              const waHref = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                `Halo PT. Magflow Elektrindo Persada, saya ingin menanyakan ketersediaan sewa/mobilisasi alat uji ${eq.brand} ${txt.title}.`,
              )}`;
              return (
                <div
                  key={txt.title}
                  className="flex flex-col border border-[#15499A]/16 bg-white transition-colors hover:border-[#15499A]"
                >
                  <div className="aspect-[16/10] overflow-hidden border-b border-[#15499A]/14 bg-[#F8FAFD]">
                    <img
                      src={eq.img}
                      alt={txt.title}
                      width={600}
                      height={375}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="u-pilat-15 text-[#15499A]">{eq.brand}</p>
                    <h3 className="u-pilat-20 mt-1.5 text-[#0B192F]">{txt.title}</h3>
                    <ul className="mt-4 flex-1 space-y-2 text-[14px] leading-[1.5] text-[#243247]">
                      {txt.specs.map((sp) => (
                        <li key={sp} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-[#15499A]" />
                          <span>{sp}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 flex items-center justify-between border-t border-[#15499A]/14 pt-4">
                      <span className="text-[13px] font-medium text-[#0B192F]">{txt.avail}</span>
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center text-[13.5px] font-semibold text-[#15499A] underline underline-offset-4 sm:min-h-0"
                      >
                        {isEn ? "Request Dispatch →" : "Ajukan Mobilisasi →"}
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
