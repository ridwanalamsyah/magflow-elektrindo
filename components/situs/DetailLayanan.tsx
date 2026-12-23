/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useBahasa } from "./BahasaContext";
import { DaftarTanya, KartuProyek, Panah, TautanPanah } from "./Bagian";
import { FormProspek } from "./FormProspek";
import { Kisah3D } from "./Kisah3D";
import { AntoraBtn, AntoraPageHeader, ShellSitus } from "./ShellSitus";
import type { ProyekItem } from "./data";
import { FOTO_3D, LAYANAN } from "./isi-layanan";

/** Satu halaman per layanan: cerita 3D, cocok untuk siapa, lingkup, langkah, proyek terkait, tanya jawab, dan formulir. */
export function DetailLayanan({ slug, proyek }: { slug: string; proyek: ProyekItem[] }) {
  const { isEn } = useBahasa();
  const L = isEn ? 1 : 0;
  const x = LAYANAN.find((l) => l.slug === slug)!;
  const lain = LAYANAN.filter((l) => l.slug !== slug);

  return (
    <ShellSitus>
      <AntoraPageHeader eyebrow={x.nama[L]} title={x.judul[L]} description={x.ringkas[L]} foto={x.foto}>
        <div className="flex flex-wrap gap-4">
          <AntoraBtn href="#tanya-kami" variant="white-solid" direction="down">
            {isEn ? "Talk to us" : "Konsultasi gratis"}
          </AntoraBtn>
          {slug === "plts" && (
            <AntoraBtn href="/kalkulator" variant="white-outline">
              {isEn ? "Estimate savings" : "Hitung penghematan"}
            </AntoraBtn>
          )}
        </div>
      </AntoraPageHeader>

      <Kisah3D isEn={isEn} mode={x.mode} bab={x.bab} label={x.nama} foto={FOTO_3D[x.mode]} />

      <section className="bg-white py-16 sm:py-24 lg:py-28">
        <div className="ant-section grid gap-8 lg:grid-cols-12">
          <h2 data-muncul className="u-h3 text-[#0B192F] lg:col-span-5">
            {isEn ? "Is this for you?" : "Cocok untuk Anda bila"}
          </h2>
          <ul className="lg:col-span-7">
            {x.cocok.map((c) => (
              <li key={c[0]} data-muncul className="border-t border-[#0B192F]/12 py-6 text-[20px] leading-[1.4] text-[#0B192F] last:border-b sm:text-[24px]">
                {c[L]}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-[#F4F6F9] py-16 sm:py-24 lg:py-28">
        <div className="ant-section">
          <h2 data-muncul className="u-h3 max-w-[18ch] text-[#0B192F]">
            {isEn ? "What we take care of" : "Yang kami kerjakan"}
          </h2>
          <div className="mt-10 grid gap-10 sm:mt-14 lg:grid-cols-12 lg:gap-14">
            <img data-muncul src={x.kartu} alt="" loading="lazy" width={900} height={1000} className="aspect-[4/3] w-full rounded-[14px] object-cover lg:col-span-5 lg:aspect-[4/5]" />
            <div className="grid content-center gap-x-10 gap-y-9 sm:grid-cols-2 lg:col-span-7">
              {x.lingkup.map((b) => (
                <div key={b.t[0]} data-muncul>
                  <h3 className="u-pilat-20 text-[#0B192F]">{b.t[L]}</h3>
                  <p className="mt-2 text-[16px] leading-[1.55] text-[#243247]">{b.d[L]}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="ant-carbon-surface py-16 sm:py-24">
        <div className="ant-section">
          <h2 data-muncul className="u-h3 text-white">
            {isEn ? "How it goes" : "Begini jalannya"}
          </h2>
          <ol className="mf-langkah mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {x.langkah.map((b, i) => (
              <li key={b.t[0]} data-muncul className="relative">
                <span className="grid size-10 place-items-center rounded-[10px] bg-[#2F6BFF] text-[16px] font-semibold tabular-nums">{i + 1}</span>
                <h3 className="mt-5 text-[20px] font-medium">{b.t[L]}</h3>
                <p className="mt-2 text-[16px] leading-[1.5] text-white/75">{b.d[L]}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {proyek.length > 0 && (
        <section className="bg-white py-16 sm:py-24 lg:py-28">
          <div className="ant-section">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4 sm:mb-14">
              <h2 data-muncul className="u-h3 text-[#0B192F]">
                {isEn ? "Work we have done" : "Pernah kami kerjakan"}
              </h2>
              <TautanPanah href="/proyek">{isEn ? "All projects" : "Semua proyek"}</TautanPanah>
            </div>
            <KartuProyek proyek={proyek} />
          </div>
        </section>
      )}

      <section className="bg-white pb-16 sm:pb-24 lg:pb-28">
        <div className="ant-section grid gap-8 lg:grid-cols-12">
          <h2 data-muncul className="u-h3 text-[#0B192F] lg:col-span-4">
            {isEn ? "Often asked" : "Sering ditanyakan"}
          </h2>
          <div className="lg:col-span-8">
            <DaftarTanya isi={x.tanya} />
          </div>
        </div>
      </section>

      <section id="tanya-kami" className="scroll-mt-20 bg-[#F4F6F9] py-16 sm:py-24">
        <div className="ant-section grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="u-h3 text-[#0B192F]">{isEn ? "Tell us what you need" : "Ceritakan kebutuhan Anda"}</h2>
            <p className="mt-4 max-w-[42ch] text-[17px] leading-[1.55] text-[#243247]">{isEn ? "Leave your number and our team will call you. The first consultation is free." : "Tinggalkan nomor Anda, tim kami akan menghubungi. Konsultasi awal gratis."}</p>
          </div>
          <div className="lg:col-span-7">
            <FormProspek data={{ sumber: "kontak", layanan: x.prospek, ringkasan: `Dari halaman layanan: ${x.nama[0]}` }} isEn={isEn} labelTombol={isEn ? "Ask us to call you" : "Minta kami menghubungi"} />
          </div>
        </div>
      </section>

      <nav aria-label={isEn ? "Other services" : "Layanan lain"} className="bg-white py-14 sm:py-20">
        <div className="ant-section">
          <h2 className="u-pilat-20 text-[#0B192F]">{isEn ? "Other services" : "Layanan lain"}</h2>
          <ul className="mt-5 grid gap-x-10 sm:grid-cols-2">
            {[...lain.map((l) => ({ href: `/layanan/${l.slug}`, n: l.nama[L] })), { href: "/tc", n: isEn ? "Testing & commissioning" : "Pengujian & komisioning" }].map((l) => (
              <li key={l.href} className="border-t border-[#0B192F]/12">
                <Link href={l.href} className="group flex min-h-[64px] items-center justify-between text-[18px] text-[#0B192F] hover:text-[#15499A]">
                  {l.n}
                  <Panah className="text-[#15499A] transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </ShellSitus>
  );
}
