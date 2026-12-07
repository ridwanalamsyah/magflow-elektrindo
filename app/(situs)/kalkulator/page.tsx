"use client";

import { ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { KalkulatorPltsEnterprise } from "@/components/situs/KalkulatorPltsEnterprise";

export default function HalamanKalkulator() {
 const { lang, isEn } = useBahasa();

 return (
 <ShellSitus>
 <section className="border-b border-[#E4E4E7] bg-[#0E1A33] px-6 py-12 text-white lg:px-8 lg:py-14">
 <div className="mx-auto max-w-6xl">
 <h1 className="max-w-3xl text-3xl leading-[1.12] font-semibold tracking-[-0.03em] text-white sm:text-4xl">
 {isEn
 ? "Solar PV calculator & live 3D rooftop preview"
 : "Kalkulator PLTS & simulasi 3D susunan panel atap"}
 </h1>
 <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-[15px]">
 {isEn
 ? "Adjust daily consumption, roof area, and sun elevation angle to inspect live 3D panel layout, investment cost, and 10-year payback."
 : "Ubah konsumsi listrik harian, luas atap, dan sudut matahari (07.00–17.00) untuk memutar visual 3D susunan panel beserta proyeksi balik modal 10 tahun."}
 </p>
 </div>
 </section>

 <KalkulatorPltsEnterprise lang={lang} tanpaHeader />
 </ShellSitus>
 );
}
