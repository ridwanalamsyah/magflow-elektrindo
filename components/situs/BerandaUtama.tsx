/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { ShellSitus } from "./ShellSitus";
import { useBahasa } from "./BahasaContext";
import { Gardu3DInteraktif, Kartu3D } from "./Panggung3D";
import { APK_DOWNLOAD_URL, MITRA_LIST } from "./data";
import { OdometerAngka } from "@/components/ui-moments";

/**
 * Beranda eksekutif ringkas (tidak menumpuk konten halaman lain):
 * Hero 3D interaktif + Marquee mitra + 4 pintasan langsung ke halaman khusus.
 */
export function BerandaUtama() {
  const { isEn } = useBahasa();

  const pintuHalaman = [
    {
      href: "/tc",
      label: isEn ? "Core Specialty" : "Spesialisasi Utama",
      judul: isEn ? "T&C Estimator, ITP & QR Check" : "Estimator T&C, ITP & Cek QR",
      ket: isEn ? "20–500 kV scope estimator, IEC/SPLN matrix & QR report verification." : "Estimator durasi T&C 20–500 kV, matriks IEC/SPLN & verifikasi QR.",
    },
    {
      href: "/layanan",
      label: isEn ? "Engineering" : "Layanan",
      judul: isEn ? "Services & Calibrated Fleet" : "Layanan & Armada Alat Uji",
      ket: isEn ? "Substations, relay lab, Cirata 145 MWac & Omicron/Kocos units." : "Gardu induk, lab relay, Cirata 145 MWac & instrumen Omicron/Kocos.",
    },
    {
      href: "/proyek",
      label: isEn ? "Portfolio" : "Rekam Jejak",
      judul: isEn ? "65+ Completed Projects" : "65+ Proyek Selesai",
      ket: isEn ? "Filter documented substations, solar PV & maintenance." : "Telusuri dokumentasi gardu induk, PLTS & pemeliharaan.",
    },
    {
      href: "/kalkulator",
      label: isEn ? "Interactive 3D" : "Simulasi 3D",
      judul: isEn ? "Solar PV 3D Calculator" : "Kalkulator PLTS 3D",
      ket: isEn ? "Live rooftop 3D array, sun angle & 10-year ROI." : "Pratinjau 3D panel atap, sudut matahari & ROI 10 tahun.",
    },
  ];

  return (
    <ShellSitus heroGelap>
      {/* 1. HERO 3D INTERAKTIF */}
      <section className="relative overflow-hidden bg-[#090F1E] pt-24 pb-12 text-white lg:pt-28 lg:pb-14">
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
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/85 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C0152A]" />
                <span>ISO 9001 · ISO 14001 · ISO 45001 · SBU EL004</span>
              </div>

              <h1 className="mt-5 text-3xl leading-[1.08] font-semibold tracking-[-0.03em] text-white sm:text-5xl lg:text-[52px]">
                {isEn
                  ? "High-voltage power engineering & solar PV, built for reliability."
                  : "Rekayasa kelistrikan tegangan tinggi & PLTS yang presisi."}
              </h1>

              <p className="mt-3.5 max-w-xl text-[15px] leading-[1.52] text-white/70">
                {isEn
                  ? "From 500 kV extra-high-voltage substations to 145 MWac floating solar — delivered on site by BNSP-certified engineers to IEC & IEEE standards."
                  : "Dari gardu induk 500 kV hingga PLTS terapung 145 MWac — dikerjakan langsung oleh insinyur bersertifikat BNSP dengan standar internasional IEC & IEEE."}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/tc"
                  className="inline-flex h-11 items-center rounded-xl bg-white px-5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-100"
                >
                  {isEn ? "T&C Scope Estimator" : "Estimator & Hub T&C"}
                </Link>
                <Link
                  href="/kontak"
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-5 text-sm font-medium text-white backdrop-blur transition hover:bg-white/10"
                >
                  <span>{isEn ? "Consult a Project" : "Konsultasi Proyek"}</span>
                  <span>→</span>
                </Link>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-white/65">
                <a
                  href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                  download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                  className="transition hover:text-white"
                >
                  ↓ Company Profile 2026 (PDF)
                </a>
                <a href={APK_DOWNLOAD_URL} className="transition hover:text-white">
                  ↓ {isEn ? "Field Android App (APK)" : "Aplikasi Android Teknisi (APK)"}
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <Gardu3DInteraktif isEn={isEn} />
            </div>
          </div>

          {/* KPI Bar */}
          <div className="mt-10 grid grid-cols-2 gap-6 border-t border-white/10 pt-7 sm:grid-cols-4">
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">
                <OdometerAngka nilai={65} akhiran="+" />
              </p>
              <p className="mt-0.5 text-xs text-white/55">
                {isEn ? "Completed projects" : "Proyek terselesaikan"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">
                <OdometerAngka nilai={500} akhiran=" kV" />
              </p>
              <p className="mt-0.5 text-xs text-white/55">
                {isEn ? "Max voltage handled" : "Tegangan maksimal"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">
                <OdometerAngka nilai={145} akhiran=" MWac" />
              </p>
              <p className="mt-0.5 text-xs text-white/55">
                {isEn ? "Cirata Floating Solar" : "PdM PLTS Cirata"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white sm:text-3xl">Zero</p>
              <p className="mt-0.5 text-xs text-white/55">
                {isEn ? "K3 safety incident record" : "Rekor keselamatan K3"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. MITRA & KLIEN MARQUEE */}
      <section className="overflow-hidden border-b border-zinc-200 bg-white py-7">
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
                    className="h-8 max-w-[105px] shrink-0 object-contain opacity-55 grayscale mix-blend-multiply transition duration-300 hover:opacity-100 hover:grayscale-0"
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. PINTASAN RINGKAS KE HALAMAN MASING-MASING */}
      <section className="bg-zinc-50/70 px-6 py-12 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pintuHalaman.map((item) => (
              <Kartu3D
                key={item.href}
                className="rounded-2xl border border-zinc-200 bg-white transition hover:border-zinc-300"
              >
                <Link href={item.href} className="flex h-full flex-col justify-between p-5">
                  <div>
                    <p className="text-[11px] font-semibold text-[#0B2D6B]">{item.label}</p>
                    <h2 className="mt-1 text-base leading-[1.25] font-semibold text-zinc-950">
                      {item.judul}
                    </h2>
                    <p className="mt-1.5 text-xs leading-[1.45] text-zinc-600">{item.ket}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0B2D6B]">
                    {isEn ? "Open page →" : "Buka halaman →"}
                  </span>
                </Link>
              </Kartu3D>
            ))}
          </div>
        </div>
      </section>
    </ShellSitus>
  );
}
