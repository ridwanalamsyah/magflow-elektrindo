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
        title={isEn ? "How much could you save?" : "Berapa yang bisa Anda hemat?"}
        description={isEn ? "Slide your monthly power bill and see your savings instantly." : "Geser tagihan listrik bulanan Anda dan lihat penghematannya langsung."}
        foto="/assets/generated/img-5272f6841272ec39.jpg"
      />

      <KalkulatorPltsEnterprise lang={lang} tanpaHeader />
    </ShellSitus>
  );
}
