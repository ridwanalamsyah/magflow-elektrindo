/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import {
  AntoraBtn,
  AntoraPageHeader,
  ShellSitus,
} from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { Panah } from "@/components/situs/Bagian";
import { IkonLayanan } from "@/components/situs/IkonLayanan";
import { ContohHasil } from "@/components/situs/layanan/ContohHasil";
import { LAYANAN_LIST, TC_STEPS } from "@/components/situs/data";

export default function HalamanLayanan() {
  const { isEn } = useBahasa();

  return (
    <ShellSitus>
      <AntoraPageHeader
        eyebrow={isEn ? "Services" : "Layanan"}
        title={
          isEn
            ? "From substations to factory rooftops."
            : "Dari gardu induk sampai atap pabrik."
        }
        description={
          isEn
            ? "One team to plan, build, test and maintain your power systems."
            : "Satu tim untuk merencanakan, membangun, menguji, dan merawat sistem kelistrikan Anda."
        }
        foto="/assets/judul/layanan.jpg"
      >
        <AntoraBtn href="/kontak" variant="white-solid">
          {isEn ? "Talk to us" : "Konsultasi gratis"}
        </AntoraBtn>
      </AntoraPageHeader>

      {/* 6 Layanan Utama */}
      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="ant-shell">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {LAYANAN_LIST.map((item) => {
              const txt = isEn ? item.en : item.id;
              return (
                <Link key={item.no} href={item.href} data-muncul className="group flex flex-col rounded-[18px] bg-[#F1F5FB] p-6 transition-colors duration-200 hover:bg-[#0B1A33] sm:p-7">
                  <IkonLayanan href={item.href} className="h-14 w-14 text-[#15499A] transition-colors duration-200 group-hover:text-white" />
                  <div className="mt-8 flex items-center justify-between gap-4 sm:mt-12">
                    <h2 className="text-[22px] leading-[1.2] font-medium tracking-[-0.015em] text-[#0B192F] transition-colors duration-200 group-hover:text-white sm:text-[24px]">{txt.judul}</h2>
                    <Panah className="shrink-0 text-[#15499A] transition-[transform,color] duration-200 group-hover:translate-x-1 group-hover:text-white" />
                  </div>
                  <p className="mt-2 text-[16px] leading-[1.55] text-[#243247] transition-colors duration-200 group-hover:text-white/75">{txt.deskripsi}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cara kami bekerja */}
      <section className="ant-carbon-surface py-12 lg:py-20">
        <div className="ant-shell">
          <h2 className="u-h3 max-w-xl text-white">
            {isEn ? "How we work" : "Cara kami bekerja"}
          </h2>
          <ol className="mt-10 grid gap-px overflow-hidden rounded-[14px] bg-white/12 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
            {TC_STEPS.map((st) => {
              const txt = isEn ? st.en : st.id;
              return (
                <li key={st.no} className="bg-[#0B1A33] p-6 sm:p-7">
                  <span className="text-[13px] font-semibold text-[#8AB8FF] tabular-nums">
                    0{st.no}
                  </span>
                  <h3 className="mt-6 text-[20px] font-medium text-white">
                    {txt.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-[1.5] text-white/70">
                    {txt.desc}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <ContohHasil L={isEn ? 1 : 0} />

      {/* Cirata 145 MWac */}
      <section className="border-b border-[#15499A]/12 bg-[#F4F7FC] py-12 sm:py-16 lg:py-20">
        <div className="ant-shell grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <h2 className="u-h3 text-[#0B192F]">
              {isEn
                ? "Cirata 145 MWac Floating Solar"
                : "PLTS Terapung Cirata 145 MWac"}
            </h2>
            <p className="text-[15.5px] leading-[1.55] text-[#243247]">
              {isEn
                ? "PT. PowerChina International Indonesia entrusted our engineers with onshore and offshore predictive maintenance at Southeast Asia's largest floating solar plant."
                : "PT. PowerChina International Indonesia mempercayakan tim kami menjalankan pemeliharaan prediktif, di darat dan di atas air, pada PLTS terapung terbesar di Asia Tenggara."}
            </p>
            <div className="pt-2">
              <AntoraBtn href="/layanan/plts" variant="solid-ink">
                {isEn ? "See our solar work" : "Lihat layanan PLTS"}
              </AntoraBtn>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-[14px] border border-[#15499A]/14 bg-white">
              <img
                src="/assets/generated/img-69238ca7f2343e93.jpg"
                alt="PLTS Terapung Cirata 145 MWac"
                width={780}
                height={490}
                loading="lazy"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </ShellSitus>
  );
}
