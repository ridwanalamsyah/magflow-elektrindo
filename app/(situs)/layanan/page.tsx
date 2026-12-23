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
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 sm:gap-y-16">
            {LAYANAN_LIST.map((item) => {
              const txt = isEn ? item.en : item.id;
              return (
                <Link key={item.no} href={item.href} data-muncul className="group block">
                  <div className="overflow-hidden rounded-[14px] bg-[#0B1A33]">
                    <img src={item.img} alt="" width={1000} height={640} loading="lazy" className="ant-photo-zoom aspect-[16/10] w-full object-cover" />
                  </div>
                  <div className="mt-5 flex items-start justify-between gap-6">
                    <div>
                      <h2 className="text-[24px] leading-[1.15] font-medium tracking-[-0.015em] text-[#0B192F] group-hover:text-[#15499A] sm:text-[30px]">{txt.judul}</h2>
                      <p className="mt-2 max-w-[46ch] text-[16px] leading-[1.55] text-[#243247]">{txt.deskripsi}</p>
                    </div>
                    <Panah className="mt-2.5 text-[#15499A] transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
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
                : "PT. PowerChina International Indonesia mempercayakan tim kami menjalankan pemeliharaan prediktif onshore dan offshore pada PLTS terapung terbesar di Asia Tenggara."}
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
