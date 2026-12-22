/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { useBahasa } from "./BahasaContext";

/** Dua foto ditumpuk; garis tengahnya digeser untuk membandingkan. Bisa dengan jari, tetikus, atau tombol panah. */
export function SebelumSesudah({ sebelum, sesudah, judul }: { sebelum: string; sesudah: string; judul: string }) {
  const { isEn } = useBahasa();
  const [x, setX] = useState(50);
  const tanda = "absolute top-3 rounded-[6px] bg-[#0B1A33]/80 px-2.5 py-1 text-[13px] font-medium text-white transition-opacity";
  return (
    <div className="mf-banding relative aspect-[4/3] overflow-hidden rounded-[14px] bg-[#0B1A33] select-none sm:aspect-[16/9]">
      <img src={sesudah} alt={`${isEn ? "After" : "Sesudah"}: ${judul}`} className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      <img src={sebelum} alt={`${isEn ? "Before" : "Sebelum"}: ${judul}`} className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }} draggable={false} />
      <span className={`${tanda} left-3`} style={{ opacity: x > 18 ? 1 : 0 }}>
        {isEn ? "Before" : "Sebelum"}
      </span>
      <span className={`${tanda} right-3`} style={{ opacity: x < 82 ? 1 : 0 }}>
        {isEn ? "After" : "Sesudah"}
      </span>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-white" style={{ left: `${x}%` }}>
        <span className="absolute top-1/2 left-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#0B192F] shadow-[0_6px_18px_-6px_rgba(0,0,0,0.5)]">
          <svg width="20" height="12" viewBox="0 0 20 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 1 1 6l5 5M14 1l5 5-5 5" />
          </svg>
        </span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={x}
        onChange={(e) => setX(Number(e.target.value))}
        aria-label={isEn ? "Compare before and after" : "Bandingkan sebelum dan sesudah"}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        style={{ touchAction: "pan-y" }}
      />
    </div>
  );
}
