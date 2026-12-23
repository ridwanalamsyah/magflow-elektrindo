"use client";

import { AntoraPageHeader, ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { KalkulatorPltsEnterprise } from "@/components/situs/KalkulatorPltsEnterprise";

export default function HalamanKalkulator() {
  const { lang, isEn } = useBahasa();

  return (
    <ShellSitus>
      <AntoraPageHeader
        eyebrow={isEn ? "Solar power" : "Tenaga surya"}
        title={isEn ? "Calculate your energy savings." : "Hitung penghematan listrik Anda."}
        description={isEn ? "Slide your monthly power bill and see your savings instantly." : "Masukkan tagihan bulanan, lalu lihat perkiraan penghematan, investasi, dan waktu balik modalnya."}
        foto="/assets/judul/kalkulator.jpg"
      />

      <KalkulatorPltsEnterprise lang={lang} tanpaHeader />
    </ShellSitus>
  );
}
