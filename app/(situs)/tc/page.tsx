/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import {
  AntoraBtn,
  AntoraPageHeader,
  ShellSitus,
} from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { TC_STEPS, WA_NUMBER } from "@/components/situs/data";

const YANG_DIUJI = [
  {
    img: "/assets/generated/img-13f06096ee3641a2.jpg",
    id: [
      "Trafo & gardu induk",
      "Dari gardu distribusi pabrik sampai gardu induk jaringan nasional.",
    ],
    en: [
      "Transformers & substations",
      "From factory distribution to national-grid substations.",
    ],
  },
  {
    img: "/assets/generated/img-c5772c64764fdec8.jpg",
    id: [
      "Panel & kabel",
      "Panel tegangan menengah dan rendah, kabel, serta sambungannya.",
    ],
    en: [
      "Panels & cables",
      "Medium and low-voltage panels, cables and their joints.",
    ],
  },
  {
    img: "/assets/generated/img-347402af3b67d3ea.jpg",
    id: [
      "Sistem proteksi",
      "Memastikan listrik langsung terputus saat terjadi gangguan.",
    ],
    en: [
      "Protection systems",
      "Making sure power cuts off instantly when a fault occurs.",
    ],
  },
];

const PROYEK_TC = [
  {
    img: "/assets/generated/img-e58d3287bac51485.jpg",
    judul: "GITET 500 kV Deltamas",
    klien: "Siemens · Jawa Barat",
  },
  {
    img: "/assets/generated/img-32ae3cdc287f6d2e.jpg",
    judul: "GITET 275 kV Payakumbuh",
    klien: "Siemens · Sumatera Barat",
  },
  {
    img: "/assets/generated/img-1442c51ec5df0d6a.jpg",
    judul: "GI 150 kV Tanjung Sauh",
    klien: "Siemens Energy · Batam",
  },
];

export default function HalamanTc() {
  const { isEn } = useBahasa();
  const wa = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    isEn
      ? "Hello Magflow, I'd like to discuss a testing & commissioning job."
      : "Halo Magflow, saya ingin konsultasi pekerjaan pengujian & komisioning.",
  )}`;

  return (
    <ShellSitus>
      <AntoraPageHeader
        eyebrow={isEn ? "Testing & commissioning" : "Pengujian & komisioning"}
        title={isEn ? "Safe before it goes live." : "Aman sebelum menyala."}
        description={
          isEn
            ? "We test every device before switch-on, so your facility starts running without surprises."
            : "Kami uji setiap peralatan sebelum dinyalakan, agar fasilitas Anda langsung beroperasi tanpa kejutan."
        }
        foto="/assets/generated/img-0814ae070b6a2ae6.jpg"
      >
        <div className="flex flex-wrap items-center gap-4">
          <AntoraBtn href="/kontak" variant="white-solid">
            {isEn ? "Talk to us" : "Konsultasi gratis"}
          </AntoraBtn>
          <AntoraBtn href={wa} variant="white-outline" external>
            WhatsApp
          </AntoraBtn>
        </div>
      </AntoraPageHeader>

      {/* Yang kami uji */}
      <section className="bg-white py-16 sm:py-24">
        <div className="ant-shell">
          <h2 className="u-h3 max-w-xl text-[#0B192F]">
            {isEn ? "What we test" : "Yang kami uji"}
          </h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-3 lg:mt-14">
            {YANG_DIUJI.map((x) => {
              const [j, d] = isEn ? x.en : x.id;
              return (
                <div key={j}>
                  <div className="aspect-[4/3] overflow-hidden rounded-[14px] bg-[#0B1A33]">
                    <img
                      src={x.img}
                      alt={j}
                      width={600}
                      height={450}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <h3 className="mt-5 text-[20px] font-medium text-[#0B192F]">
                    {j}
                  </h3>
                  <p className="mt-2 text-[15.5px] leading-[1.5] text-[#243247]">
                    {d}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Alur */}
      <section className="bg-[#F4F6F9] py-16 sm:py-24">
        <div className="ant-shell">
          <h2 className="u-h3 max-w-xl text-[#0B192F]">
            {isEn ? "Four simple steps" : "Empat langkah sederhana"}
          </h2>
          <ol className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
            {TC_STEPS.map((st) => {
              const t = isEn ? st.en : st.id;
              return (
                <li key={st.no} className="border-t-2 border-[#15499A] pt-5">
                  <span className="text-[13px] font-semibold text-[#15499A] tabular-nums">
                    0{st.no}
                  </span>
                  <h3 className="mt-3 text-[20px] font-medium text-[#0B192F]">
                    {t.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-[1.5] text-[#243247]">
                    {t.desc}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Proyek */}
      <section className="bg-white py-16 sm:py-24">
        <div className="ant-shell">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="u-h3 max-w-xl text-[#0B192F]">
              {isEn ? "Recent work" : "Pekerjaan terbaru"}
            </h2>
            <Link
              href="/proyek"
              className="text-[15px] font-medium text-[#15499A] hover:underline"
            >
              {isEn ? "All projects →" : "Semua proyek →"}
            </Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-3 lg:mt-14">
            {PROYEK_TC.map((p) => (
              <Link
                key={p.judul}
                href="/proyek"
                className="group relative block aspect-[4/5] overflow-hidden rounded-[14px] bg-[#0B1A33]"
              >
                <img
                  src={p.img}
                  alt={p.judul}
                  width={600}
                  height={750}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0B1A33] via-[#0B1A33]/20 to-transparent"
                />
                <span className="absolute inset-x-0 bottom-0 p-6 text-white">
                  <span className="block text-[13px] text-white/70">
                    {p.klien}
                  </span>
                  <span className="mt-1 block text-[20px] font-medium">
                    {p.judul}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Ajakan */}
      <section className="ant-carbon-surface py-16 sm:py-20">
        <div className="ant-shell flex flex-wrap items-center justify-between gap-8">
          <h2 className="u-h3 max-w-2xl text-white">
            {isEn
              ? "Outage window already set? We're ready."
              : "Jadwal padam sudah ditentukan? Kami siap."}
          </h2>
          <AntoraBtn href="/kontak" variant="white-solid">
            {isEn ? "Book a team" : "Pesan tim kami"}
          </AntoraBtn>
        </div>
      </section>
    </ShellSitus>
  );
}
