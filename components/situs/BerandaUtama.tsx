/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { ShellSitus } from "./ShellSitus";
import { useBahasa } from "./BahasaContext";
import { Gardu3DInteraktif, Kartu3D } from "./Panggung3D";
import { APK_DOWNLOAD_URL, MITRA_LIST, PROYEK_LIST } from "./data";
import { OdometerAngka } from "@/components/ui-moments";

export function BerandaUtama() {
  const { isEn } = useBahasa();
  const proyekUnggulan = PROYEK_LIST.slice(0, 3);

  return (
    <ShellSitus heroGelap>
      {/* 1. HERO 3D INTERAKTIF */}
      <section className="relative overflow-hidden bg-[#090F1E] pt-24 pb-12 text-white lg:pt-28 lg:pb-14">
        {/* Background subtle photo + radial atmosphere */}
        <div className="pointer-events-none absolute inset-0 z-0">
          <img
            src="/assets/generated/img-13f06096ee3641a2.jpg"
            alt=""
            className="h-full w-full object-cover opacity-20"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 75% 35%, rgba(21,73,154,0.34), transparent 55%), linear-gradient(180deg, rgba(9,15,30,0.82) 0%, rgba(9,15,30,0.98) 100%)",
            }}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-6 lg:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-medium text-white/85 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C0152A]" />
                <span>ISO 9001 · ISO 14001 · ISO 45001 · SBU EL004</span>
              </div>

              <h1 className="mt-6 text-4xl leading-[1.08] font-semibold tracking-[-0.035em] text-white sm:text-5xl lg:text-[56px]">
                {isEn
                  ? "High-voltage power engineering & solar PV, built for reliability."
                  : "Rekayasa kelistrikan tegangan tinggi & PLTS yang presisi."}
              </h1>

              <p className="mt-3.5 max-w-xl text-[15px] leading-[1.55] text-white/70">
                {isEn
                  ? "From 500 kV extra-high-voltage substations to 145 MWac floating solar — delivered on site by BNSP-certified engineers to IEC & IEEE standards."
                  : "Dari gardu induk 500 kV hingga PLTS terapung 145 MWac — dikerjakan langsung oleh insinyur bersertifikat BNSP dengan standar internasional IEC & IEEE."}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/kontak"
                  className="inline-flex h-12 items-center rounded-xl bg-white px-6 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-100"
                >
                  {isEn ? "Consult a Project" : "Konsultasi Proyek"}
                </Link>
                <Link
                  href="/kalkulator"
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 text-sm font-medium text-white backdrop-blur transition hover:bg-white/10"
                >
                  <span>{isEn ? "3D Solar Calculator" : "Kalkulator PLTS 3D"}</span>
                  <span>→</span>
                </Link>
              </div>

              <div className="mt-6">
                <a
                  href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                  download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-white/65 transition hover:text-white"
                >
                  <span>↓ {isEn ? "Download Company Profile 2026 (PDF)" : "Unduh Company Profile 2026 (PDF)"}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <Gardu3DInteraktif isEn={isEn} />
            </div>
          </div>

          {/* KPI Bar */}
          <div className="mt-10 grid grid-cols-2 gap-6 border-t border-white/10 pt-8 sm:grid-cols-4">
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">
                <OdometerAngka nilai={65} akhiran="+" />
              </p>
              <p className="mt-1 text-xs text-white/55">
                {isEn ? "Completed projects" : "Proyek terselesaikan"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">
                <OdometerAngka nilai={500} akhiran=" kV" />
              </p>
              <p className="mt-1 text-xs text-white/55">
                {isEn ? "Max voltage handled" : "Tegangan maksimal"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">
                <OdometerAngka nilai={145} akhiran=" MWac" />
              </p>
              <p className="mt-1 text-xs text-white/55">
                {isEn ? "Cirata Floating Solar" : "PdM PLTS Cirata"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">Zero</p>
              <p className="mt-1 text-xs text-white/55">
                {isEn ? "K3 safety incident record" : "Rekor keselamatan K3"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. MITRA & KLIEN MARQUEE */}
      <section className="overflow-hidden border-b border-zinc-200 bg-white py-10">
        <div className="mx-auto max-w-6xl px-6 lg:px-8">
          <p className="mb-6 text-center text-xs font-medium text-zinc-500">
            {isEn
              ? "Trusted by national utilities, EPC leaders, and industrial operators"
              : "Dipercaya oleh utilitas nasional, kontraktor EPC global, dan operator industri"}
          </p>
        </div>
        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-white to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-white to-transparent" />
          <div className="mf-partner-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-12 px-6" aria-hidden={dup === 1}>
                {MITRA_LIST.map((m) => (
                  <img
                    key={`${dup}-${m.name}`}
                    src={m.img}
                    alt={m.name}
                    title={m.name}
                    loading="lazy"
                    className="h-9 max-w-[110px] shrink-0 object-contain opacity-55 grayscale mix-blend-multiply transition duration-300 hover:opacity-100 hover:grayscale-0"
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. BENTO 3D — JELAJAHI KEAHLIAN (LINK KE HALAMAN DEDIKASI) */}
      <section className="bg-white px-6 py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-[#0B2D6B]">
                {isEn ? "Core Capabilities" : "Keahlian Utama"}
              </p>
              <h2 className="mt-1.5 text-2xl leading-[1.16] font-semibold tracking-[-0.025em] text-zinc-950 sm:text-3xl">
                {isEn ? "Explore our engineering disciplines" : "Jelajahi layanan & perangkat rekayasa kami"}
              </h2>
            </div>
            <Link href="/layanan" className="text-sm font-medium text-[#0B2D6B] hover:underline">
              {isEn ? "All services & equipment →" : "Semua layanan & alat uji →"}
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-12">
            <Kartu3D className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 md:col-span-7">
              <Link href="/layanan" className="group flex h-full flex-col">
                <div className="aspect-[16/9] overflow-hidden bg-zinc-100">
                  <img
                    src="/assets/generated/img-234512407d2ac9d8.jpg"
                    alt="Testing & Commissioning GI 150-500 kV"
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <span className="text-xs font-semibold text-[#0B2D6B]">Testing &amp; Commissioning</span>
                    <h3 className="mt-1.5 text-xl font-semibold text-zinc-950">
                      {isEn ? "Substations 70 kV up to 500 kV EHV" : "Gardu Induk 70 kV hingga GITET 500 kV"}
                    </h3>
                    <p className="mt-2 text-sm text-zinc-600">
                      {isEn
                        ? "Relay protection testing, primary/secondary injection, CT/PT analysis, and witnessed energization with calibrated Omicron & Kocos units."
                        : "Pengujian relay proteksi, primary/secondary injection, uji trafo, hingga energize bersama pengawas PLN memakai Omicron, Kocos, & Megger."}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2D6B]">
                    {isEn ? "Open interactive T&C lab →" : "Buka simulasi & lingkup T&C →"}
                  </span>
                </div>
              </Link>
            </Kartu3D>

            <div className="grid gap-6 md:col-span-5">
              <Kartu3D className="overflow-hidden rounded-2xl bg-[#090F1E] p-6 text-white">
                <Link href="/kalkulator" className="flex h-full flex-col justify-between">
                  <div>
                    <span className="inline-flex rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium text-sky-400">
                      {isEn ? "Interactive 3D Tool" : "Simulasi 3D Interaktif"}
                    </span>
                    <h3 className="mt-4 text-xl font-semibold text-white">
                      {isEn ? "Solar PV Capacity & ROI Calculator" : "Kalkulator PLTS & Pratinjau Atap 3D"}
                    </h3>
                    <p className="mt-2 text-sm leading-[1.5] text-white/65">
                      {isEn
                        ? "Model daily kWh, sun angle, panel count, and 10-year financial payback in real time."
                        : "Simulasikan jumlah modul surya 3D, sudut matahari, estimasi biaya, dan proyeksi balik modal 10 tahun."}
                    </p>
                  </div>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                    {isEn ? "Launch 3D Calculator →" : "Buka Kalkulator PLTS 3D →"}
                  </span>
                </Link>
              </Kartu3D>

              <Kartu3D className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 p-6">
                <Link href="/tentang" className="flex h-full flex-col justify-between">
                  <div>
                    <span className="text-xs font-semibold text-[#0B2D6B]">
                      {isEn ? "Certified Since 2020" : "Tersertifikasi Sejak 2020"}
                    </span>
                    <h3 className="mt-2 text-xl font-semibold text-zinc-950">
                      ISO 9001 · 14001 · 45001 &amp; SBU EL004
                    </h3>
                    <p className="mt-2 text-sm text-zinc-600">
                      {isEn
                        ? "Backed by official signed letters of appreciation from Siemens Indonesia and Multi Fabrindo Gemilang."
                        : "Didukung surat penghargaan resmi bertanda tangan dari PT. Siemens Indonesia dan PT. Multi Fabrindo Gemilang."}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2D6B]">
                    {isEn ? "Read company profile →" : "Lihat profil & legalitas →"}
                  </span>
                </Link>
              </Kartu3D>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CUPLIKAN PROYEK UNGGULAN */}
      <section className="border-t border-zinc-200 bg-zinc-50/70 px-6 py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0B2D6B]">
                {isEn ? "Featured Track Record" : "Proyek Unggulan"}
              </p>
              <h2 className="mt-1.5 text-2xl leading-[1.16] font-semibold tracking-[-0.025em] text-zinc-950 sm:text-3xl">
                {isEn ? "Proven execution across Indonesia" : "Rekam jejak nyata di seluruh Indonesia"}
              </h2>
            </div>
            <Link href="/proyek" className="text-sm font-medium text-[#0B2D6B] hover:underline">
              {isEn ? "Explore all 17 projects →" : "Lihat semua 17 dokumentasi proyek →"}
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {proyekUnggulan.map((p) => {
              const txt = isEn ? p.enText : p.idText;
              return (
                <Kartu3D
                  key={p.id}
                  className="overflow-hidden rounded-2xl border border-zinc-200 bg-white"
                >
                  <Link href="/proyek" className="group flex h-full flex-col">
                    <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100">
                      <img
                        src={p.img}
                        alt={txt.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                      />
                      <span className="absolute top-3 left-3 rounded-md bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-zinc-900 backdrop-blur">
                        {p.badge}
                      </span>
                      <span className="absolute top-3 right-3 rounded-md bg-zinc-950/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
                        {p.year}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs font-medium text-[#0B2D6B]">{p.client}</p>
                      <h3 className="mt-1 text-base font-semibold text-zinc-950">{txt.title}</h3>
                      <p className="mt-1.5 text-xs leading-[1.45] text-zinc-600">{txt.desc}</p>
                    </div>
                  </Link>
                </Kartu3D>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. EKOSISTEM MAGFLOW FIELDOPS */}
      <section className="border-t border-zinc-200 bg-white px-6 py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#0B2D6B]">Magflow FieldOps</p>
              <h2 className="mt-1.5 text-2xl leading-[1.16] font-semibold tracking-[-0.025em] text-zinc-950 sm:text-3xl">
                {isEn
                  ? "Connected transparency from site to client"
                  : "Transparansi penuh dari lapangan ke kantor dan klien"}
              </h2>
            </div>
            <Link href="/karier" className="text-sm font-medium text-[#0B2D6B] hover:underline">
              {isEn ? "Open field careers →" : "Lowongan & tenaga harian →"}
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <Kartu3D className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6">
              <div>
                <span className="inline-flex rounded-md bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 ring-1 ring-zinc-200">
                  Internal Kantor
                </span>
                <h3 className="mt-4 text-lg font-semibold text-zinc-950">Panel Kantor</h3>
                <p className="mt-2 text-sm leading-[1.5] text-zinc-600">
                  {isEn
                    ? "Monitor field attendance, S-curves, ITP quality checklists, payroll, invoicing, and calibrated tools in real time."
                    : "Pantau absensi lapangan, Kurva S, ITP uji, payroll, penagihan termin, dan kalibrasi alat uji secara terpusat."}
                </p>
              </div>
              <Link
                href="/portal-masuk"
                className="mt-6 inline-flex h-10 w-fit items-center rounded-xl bg-zinc-950 px-4 text-xs font-medium text-white transition hover:bg-zinc-800"
              >
                Masuk Panel Kantor →
              </Link>
            </Kartu3D>

            <Kartu3D className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6">
              <div>
                <span className="inline-flex rounded-md bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 ring-1 ring-zinc-200">
                  Akses Klien
                </span>
                <h3 className="mt-4 text-lg font-semibold text-zinc-950">Portal Klien</h3>
                <p className="mt-2 text-sm leading-[1.5] text-zinc-600">
                  {isEn
                    ? "Inspect live site photos, verify QR-authenticated test reports, and sign digital BAST handovers."
                    : "Pantau foto progres lapangan, verifikasi QR hasil pengujian T&C, dan tanda tangan BAST digital."}
                </p>
              </div>
              <Link
                href="/portal-masuk"
                className="mt-6 inline-flex h-10 w-fit items-center rounded-xl border border-zinc-300 bg-white px-4 text-xs font-medium text-zinc-900 transition hover:bg-zinc-100"
              >
                Masuk Portal Klien →
              </Link>
            </Kartu3D>

            <Kartu3D className="flex flex-col justify-between rounded-2xl bg-[#090F1E] p-6 text-white">
              <div>
                <span className="inline-flex rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-white/85">
                  Android · v1.0.0
                </span>
                <h3 className="mt-4 text-lg font-semibold text-white">Aplikasi Android Teknisi</h3>
                <p className="mt-2 text-sm leading-[1.5] text-white/65">
                  {isEn
                    ? "Dedicated Android app for GPS attendance, field photo logs, LOTO safety, and digital T&C testing even without signal."
                    : "Aplikasi Android khusus tim lapangan untuk absen GPS, laporan harian berfoto, K3/LOTO, dan form uji digital tanpa sinyal."}
                </p>
              </div>
              <a
                href={APK_DOWNLOAD_URL}
                className="mt-6 inline-flex h-10 w-fit items-center rounded-xl bg-white px-4 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-100"
              >
                ↓ Unduh APK Android (3 MB)
              </a>
            </Kartu3D>
          </div>
        </div>
      </section>
    </ShellSitus>
  );
}
