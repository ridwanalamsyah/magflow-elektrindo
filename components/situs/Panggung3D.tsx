"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

const AtapSurya3D = dynamic(() => import("./AtapSurya3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-transparent">
      <span className="h-5 w-5 animate-spin border-2 border-[#8AB8FF]/30 border-t-[#8AB8FF]" />
    </div>
  ),
});

function PenandaSudutCad() {
  return (
    <>
      <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 border-t border-l border-[#8AB8FF]/55" />
      <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 h-2.5 w-2.5 border-t border-r border-[#8AB8FF]/55" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-2.5 w-2.5 border-b border-l border-[#8AB8FF]/55" />
      <span aria-hidden="true" className="pointer-events-none absolute right-0 bottom-0 h-2.5 w-2.5 border-r border-b border-[#8AB8FF]/55" />
    </>
  );
}

/**
 * PanelSurya3D: Digital Twin X-Ray PLTS Atap Industri bergaya ON.Energy yang menyatu mulus
 * dan bereaksi langsung terhadap jumlah modul, kapasitas kWp, serta jam matahari (07.00–17.00 WIB).
 */
export function PanelSurya3D({
  nPanel,
  kwpActual,
  isEn = false,
}: {
  nPanel: number;
  kwpActual: number;
  isEn?: boolean;
}) {
  const [jam, setJam] = useState(12);
  const [orbitSentuh, setOrbitSentuh] = useState(false);

  const faktorSurya = Math.max(0.08, Math.sin(((jam - 6) / 12) * Math.PI));
  const dayaSeketika = kwpActual * 0.85 * faktorSurya;

  return (
    <div className="border border-[#15499A]/30 bg-[#08152B] text-white rounded-[14px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/14 px-4 py-3.5 sm:px-5">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#8AB8FF] uppercase">
            <span>{isEn ? "Your rooftop, simulated" : "Simulasi atap Anda"}</span>
          </div>
          <p className="mt-1 text-[13px] text-white/75 tabular-nums">
            {nPanel} modul ·{" "}
            {kwpActual.toLocaleString(isEn ? "en-US" : "id-ID", { maximumFractionDigits: 1 })} kWp ·{" "}
            <strong className="text-[#8AB8FF]">
              {dayaSeketika.toLocaleString(isEn ? "en-US" : "id-ID", { maximumFractionDigits: 1 })} kW
            </strong>{" "}
            {isEn ? `at ${jam}:00` : `pukul ${String(jam).padStart(2, "0")}.00 WIB`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs text-white/85">
          <label htmlFor="slider-jam" className="text-[12px] text-white/70">
            {isEn ? "Sun angle" : "Jam surya"}
          </label>
          <input
            id="slider-jam"
            type="range"
            min={7}
            max={17}
            step={1}
            value={jam}
            onChange={(e) => setJam(Number(e.target.value))}
            className="h-6 w-24 accent-[#8AB8FF] sm:w-28"
          />
          <span className="w-11 text-right font-medium text-[#CFE3FF] tabular-nums">
            {String(jam).padStart(2, "0")}.00
          </span>
          <button
            type="button"
            aria-pressed={orbitSentuh}
            onClick={() => setOrbitSentuh((v) => !v)}
            className={`min-h-[36px] border px-2.5 text-[11px] font-medium transition-colors md:hidden ${
              orbitSentuh
                ? "border-white bg-white text-[#0B1A33]"
                : "border-white/18 bg-white/[0.04] text-white/80"
            }`}
          >
            {orbitSentuh ? (isEn ? "Lock" : "Kunci") : "360°"}
          </button>
        </div>
      </div>

      <div
        className="on-3d-stage relative h-[280px] w-full overflow-hidden sm:h-[340px]"
        role="img"
        aria-label={
          isEn
            ? `3D X-Ray view of ${nPanel} industrial rooftop solar modules`
            : `Tampilan 3D X-Ray ${nPanel} modul surya atap industri`
        }
      >
        <div aria-hidden="true" className="on-cad-grid pointer-events-none absolute inset-0" />
        <PenandaSudutCad />
        <AtapSurya3D nPanel={nPanel} jam={jam} orbitSentuh={orbitSentuh} />
      </div>

      {nPanel > 160 && (
        <p className="border-t border-white/12 px-4 py-2 text-[11.5px] text-white/60 sm:px-5">
          {isEn
            ? "3D stage renders a representative 160-module bay scaled proportionally to your roof."
            : "Panggung 3D menampilkan bay representatif 160 modul dengan skala proporsional terhadap atap Anda."}
        </p>
      )}
    </div>
  );
}
