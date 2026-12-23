/* eslint-disable @next/next/no-img-element */
"use client";

import { ContohHasil } from "./layanan/ContohHasil";
import {
  AntoraBtn,
  AntoraPageHeader,
  ShellSitus,
} from "./ShellSitus";
import { useBahasa } from "./BahasaContext";
import { KartuProyek, TautanPanah } from "./Bagian";
import { Kisah3D } from "./Kisah3D";
import { TC_STEPS, WA_NUMBER, type ProyekItem } from "./data";
import { FOTO_3D, KISAH_UJI } from "./isi-layanan";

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

/** Halaman pengujian: cerita 3D panel pelindung, yang diuji, langkah, dan proyek. */
export function IsiTc({ proyek }: { proyek: ProyekItem[] }) {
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
        title={isEn ? "Proven before it goes live." : "Teruji sebelum beroperasi."}
        description={
          isEn
            ? "We test every device before switch-on, so your facility starts running without surprises."
            : "Kami uji setiap peralatan sebelum dinyalakan, agar fasilitas Anda beroperasi aman dan sesuai jadwal."
        }
        foto="/assets/judul/tc.jpg"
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
      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="ant-shell">
          <h2 className="u-h3 max-w-xl text-[#0B192F]">
            {isEn ? "What we test" : "Lingkup pengujian"}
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

      <Kisah3D isEn={isEn} mode="relay" bab={KISAH_UJI} label={["Cara kami menguji", "How we test"]} foto={FOTO_3D.relay} />

      {/* Alur */}
      <section className="bg-[#F4F6F9] py-12 sm:py-16 lg:py-20">
        <div className="ant-shell">
          <h2 className="u-h3 max-w-xl text-[#0B192F]">
            {isEn ? "Four simple steps" : "Empat langkah yang terukur"}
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

      <ContohHasil L={isEn ? 1 : 0} />

      {/* Proyek */}
      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="ant-shell">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="u-h3 max-w-xl text-[#0B192F]">
              {isEn ? "Recent work" : "Pekerjaan terbaru"}
            </h2>
            <TautanPanah href="/proyek">{isEn ? "All projects" : "Semua proyek"}</TautanPanah>
          </div>
          <div className="mt-10 lg:mt-14">
            <KartuProyek proyek={proyek} />
          </div>
        </div>
      </section>

      {/* Ajakan */}
      <section className="ant-carbon-surface py-12 sm:py-16">
        <div className="ant-shell flex flex-wrap items-center justify-between gap-8">
          <h2 className="u-h3 max-w-2xl text-white">
            {isEn
              ? "Outage window already set? We're ready."
              : "Jadwal padam sudah ditentukan? Tim kami siap."}
          </h2>
          <AntoraBtn href="/kontak" variant="white-solid">
            {isEn ? "Book a team" : "Pesan tim kami"}
          </AntoraBtn>
        </div>
      </section>
    </ShellSitus>
  );
}
