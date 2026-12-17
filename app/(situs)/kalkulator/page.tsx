"use client";

import { AntoraPageHeader, ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { KalkulatorPltsEnterprise } from "@/components/situs/KalkulatorPltsEnterprise";

export default function HalamanKalkulator() {
  const { lang, isEn } = useBahasa();

  return (
    <ShellSitus>
      <AntoraPageHeader
        eyebrow={isEn ? "Solar Engineering · 3D Simulation" : "Rekayasa Energi Surya · Simulasi 3D"}
        title={
          isEn
            ? "Solar PV Calculator & Live 3D Rooftop"
            : "Kalkulator PLTS & Tampilan 3D Panel Atap"
        }
        description={
          isEn
            ? "Adjust daily consumption, roof area, and sun elevation angle to inspect live 3D panel layout, investment cost, and 10-year payback."
            : "Ubah konsumsi listrik harian, luas atap, dan sudut matahari (07.00–17.00) untuk memutar visual 3D susunan panel beserta proyeksi balik modal 10 tahun."
        }
      />

      <KalkulatorPltsEnterprise lang={lang} tanpaHeader />
    </ShellSitus>
  );
}
