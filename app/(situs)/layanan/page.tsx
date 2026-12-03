/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import Link from "next/link";
import { ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { Kartu3D } from "@/components/situs/Panggung3D";
import { FloatingSolarCanvas, RelayTestingCanvas } from "@/components/situs/CanvasSimulasi";
import { LAYANAN_LIST, PERALATAN_LIST, TC_SCOPE, TC_STEPS, WA_NUMBER } from "@/components/situs/data";
import { PilSegmenSpring } from "@/components/ui-moments";

export default function HalamanLayanan() {
  const { isEn } = useBahasa();
  const [activeTcStep, setActiveTcStep] = useState(0);
  const [cirataMode, setCirataMode] = useState<"foto" | "simulasi">("foto");

  return (
    <ShellSitus>
      {/* Header */}
      <section className="border-b border-zinc-200 bg-zinc-50/70 px-6 pt-24 pb-10 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold text-[#0B2D6B]">
            {isEn ? "Services & Calibrated Fleet" : "Layanan & Peralatan Uji"}
          </p>
          <h1 className="mt-1.5 max-w-3xl text-3xl leading-[1.12] font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
            {isEn
              ? "End-to-end electrical engineering, T&C, and solar execution."
              : "Solusi terpadu dari instalasi, pengujian, hingga pemeliharaan."}
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] leading-[1.55] text-zinc-600">
            {isEn
              ? "Every scope is executed by certified field engineers backed by Omicron, Kocos, and Megger calibration-verified instrumentation."
              : "Setiap pekerjaan ditangani insinyur lapangan bersertifikat dengan peralatan uji Omicron, Kocos, dan Megger terkalibrasi."}
          </p>
        </div>
      </section>

      {/* 6 Layanan Utama dengan Kartu 3D */}
      <section className="bg-white px-6 py-12 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {LAYANAN_LIST.map((item) => {
              const txt = isEn ? item.en : item.id;
              const targetHref =
                item.href === "#kalkulator-plts"
                  ? "/kalkulator"
                  : item.href === "#tc-section"
                    ? "#tc-section"
                    : "/kontak";
              return (
                <Kartu3D
                  key={item.no}
                  className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-zinc-100">
                    <img
                      src={item.img}
                      alt={txt.judul}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-3 left-3 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-zinc-900 backdrop-blur">
                      {item.no}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="text-base font-semibold text-zinc-950">{txt.judul}</h2>
                    <p className="mt-2 flex-1 text-sm leading-[1.5] text-zinc-600">{txt.deskripsi}</p>
                    <Link
                      href={targetHref}
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2D6B] hover:underline"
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

      {/* Laboratorium Interaktif Testing & Commissioning */}
      <section id="tc-section" className="bg-[#090F1E] px-6 py-14 text-white lg:px-8 lg:py-16">
        <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold text-sky-400">
              Testing &amp; Commissioning · LV – EHV 500 kV
            </p>
            <h2 className="mt-1.5 text-2xl leading-[1.16] font-semibold tracking-[-0.025em] text-white sm:text-3xl">
              {isEn ? "4-stage IEC & IEEE commissioning workflow" : "Alur pengujian 4 tahap berstandar IEC & IEEE"}
            </h2>
            <p className="mt-3 text-sm leading-[1.5] text-white/65">
              {isEn
                ? "Click each stage to inspect the field verification procedure from pre-commissioning to witnessed energization."
                : "Klik setiap tahap untuk melihat prosedur verifikasi lapangan mulai dari pra-komisioning hingga serah terima BAST."}
            </p>

            <div className="mt-8 divide-y divide-white/10 border-t border-white/10">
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
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition ${
                        aktif ? "bg-white text-zinc-950" : "border border-white/20 text-white/70"
                      }`}
                    >
                      {st.no}
                    </span>
                    <div>
                      <h3 className={`text-sm font-semibold ${aktif ? "text-white" : "text-white/75"}`}>
                        {txt.title}
                      </h3>
                      {aktif && <p className="mt-1.5 text-xs leading-[1.45] text-white/65">{txt.desc}</p>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-white/12 bg-white/5 p-2">
              <RelayTestingCanvas />
            </div>

            <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-6">
              <h3 className="text-sm font-semibold text-white">
                {isEn ? "Standard T&C test scope" : "Lingkup pengujian standar"}
              </h3>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {TC_SCOPE.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs text-white/75">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Cirata 145 MWac Interactive Toggle */}
      <section className="border-b border-zinc-200 bg-zinc-50/70 px-6 py-14 lg:px-8 lg:py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <p className="text-xs font-semibold text-[#0B2D6B]">
              {isEn ? "Utility-Scale Solar" : "Energi Surya Skala Utilitas"}
            </p>
            <h2 className="text-2xl leading-[1.16] font-semibold tracking-[-0.025em] text-zinc-950 sm:text-3xl">
              Cirata 145 MWac Floating Solar
            </h2>
            <p className="text-sm leading-[1.5] text-zinc-600">
              {isEn
                ? "Entrusted by PT. PowerChina International Indonesia for Onshore & Offshore Predictive Maintenance at Southeast Asia's largest floating solar plant."
                : "Dipercaya PT. PowerChina International Indonesia untuk pelaksanaan Predictive Maintenance Onshore & Offshore pada PLTS terapung terbesar di Asia Tenggara."}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/kalkulator"
                className="inline-flex h-10 items-center rounded-xl bg-[#0B2D6B] px-4 text-xs font-semibold text-white transition hover:bg-[#15499A]"
              >
                {isEn ? "Estimate Your Solar PV →" : "Hitung Estimasi PLTS Anda →"}
              </Link>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div className="flex justify-end">
              <div className="w-full max-w-xs">
                <PilSegmenSpring<"foto" | "simulasi">
                  nilai={cirataMode}
                  onUbah={setCirataMode}
                  opsi={[
                    { id: "foto", label: isEn ? "Site Photo" : "Foto Lapangan" },
                    { id: "simulasi", label: isEn ? "Live Simulation" : "Simulasi Live" },
                  ]}
                />
              </div>
            </div>

            {cirataMode === "foto" ? (
              <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
                <img
                  src="/assets/generated/img-69238ca7f2343e93.jpg"
                  alt="PLTS Terapung Cirata 145 MWac"
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-[#090F1E] p-2">
                <FloatingSolarCanvas />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Armada Alat Uji Terkalibrasi */}
      <section id="peralatan" className="bg-white px-6 py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-[#0B2D6B]">
                {isEn ? "Calibrated Test Equipment" : "Peralatan Uji Terkalibrasi"}
              </p>
              <h2 className="mt-1.5 text-2xl leading-[1.16] font-semibold tracking-[-0.025em] text-zinc-950 sm:text-3xl">
                {isEn ? "World-class instrumentation ready for dispatch" : "Armada alat uji Omicron, Kocos, & Megger"}
              </h2>
            </div>
            <p className="max-w-sm text-sm text-zinc-600">
              {isEn
                ? "Available for turnkey commissioning mobilization or short-term project rental."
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
                <Kartu3D
                  key={txt.title}
                  className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-zinc-100">
                    <img
                      src={eq.img}
                      alt={txt.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-[11px] font-semibold tracking-[0.04em] text-[#0B2D6B]">{eq.brand}</p>
                    <h3 className="mt-1 text-base font-semibold text-zinc-950">{txt.title}</h3>
                    <ul className="mt-3 flex-1 space-y-1.5 text-xs text-zinc-600">
                      {txt.specs.map((sp) => (
                        <li key={sp} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-zinc-400" />
                          <span>{sp}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {txt.avail}
                      </span>
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[#0B2D6B] hover:underline"
                      >
                        {isEn ? "Request →" : "Ajukan →"}
                      </a>
                    </div>
                  </div>
                </Kartu3D>
              );
            })}
          </div>
        </div>
      </section>
    </ShellSitus>
  );
}
