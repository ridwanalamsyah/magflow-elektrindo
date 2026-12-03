"use client";

import { ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { KalkulatorPltsEnterprise } from "@/components/situs/KalkulatorPltsEnterprise";

export default function HalamanKalkulator() {
  const { lang, isEn } = useBahasa();

  return (
    <ShellSitus>
      <section className="border-b border-zinc-200 bg-zinc-50/70 px-6 pt-24 pb-9 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold text-[#0B2D6B]">
            {isEn ? "Interactive 3D Solar Sizing" : "Simulasi PLTS 3D Interaktif"}
          </p>
          <h1 className="mt-1.5 max-w-3xl text-3xl leading-[1.12] font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
            {isEn
              ? "Solar PV calculator & live 3D rooftop preview."
              : "Kalkulator PLTS & visualisasi 3D susunan panel atap."}
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-[1.5] text-zinc-600 sm:text-[15px]">
            {isEn
              ? "Adjust daily consumption, roof area, and sun elevation angle to inspect live 3D panel layout, investment cost, and 10-year payback."
              : "Ubah konsumsi listrik harian, luas atap, dan posisi matahari untuk melihat susunan panel 3D secara langsung beserta proyeksi penghematan 10 tahun."}
          </p>
        </div>
      </section>

      <KalkulatorPltsEnterprise lang={lang} tanpaHeader />
    </ShellSitus>
  );
}
