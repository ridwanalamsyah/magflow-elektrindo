/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import {
  AntoraBtn,
  AntoraPageHeader,
  ShellSitus,
} from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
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
        foto="/assets/generated/img-1442c51ec5df0d6a.jpg"
      >
        <AntoraBtn href="/kontak" variant="white-solid">
          {isEn ? "Talk to us" : "Konsultasi gratis"}
        </AntoraBtn>
      </AntoraPageHeader>

      {/* 6 Layanan Utama */}
      <section className="border-b border-[#15499A]/12 bg-white py-16 sm:py-24 lg:py-28">
        <div className="ant-shell">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {LAYANAN_LIST.map((item) => {
              const txt = isEn ? item.en : item.id;
              const targetHref =
                item.href === "#kalkulator-plts"
                  ? "/kalkulator"
                  : item.href.startsWith("/")
                    ? item.href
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
                      <span
                        className="transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      >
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

      {/* Cara kami bekerja */}
      <section className="ant-carbon-surface py-16 lg:py-24">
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

      {/* Cirata 145 MWac */}
      <section className="border-b border-[#15499A]/12 bg-[#F6F5F0] py-16 sm:py-24 lg:py-28">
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
              <AntoraBtn href="/kalkulator" variant="solid-ink">
                {isEn ? "Calculate your savings" : "Hitung penghematan Anda"}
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
