"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { Mode3D } from "./Adegan3D";

/**
 * Kartu3D: Kartu interaktif dengan elevasi halus 2px saat hover sesuai taste-skill & anti-slop
 * (tanpa perspective tilt berlebihan).
 */
export function Kartu3D({
 children,
 className = "",
 onClick,
}: {
 children: React.ReactNode;
 className?: string;
 onClick?: () => void;
}) {
 return (
 <div
 onClick={onClick}
 className={`relative transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-zinc-300 ${className}`}
 >
 {children}
 </div>
 );
}

export type { Mode3D } from "./Adegan3D";

const AtapSurya3D = dynamic(() => import("./AtapSurya3D"), {
 ssr: false,
 loading: () => <div className="h-full w-full animate-pulse bg-white/[0.03]" />,
});

const Adegan3D = dynamic(() => import("./Adegan3D"), {
 ssr: false,
 loading: () => <div className="h-full w-full animate-pulse rounded-2xl bg-white/[0.03]" />,
});

const KETERANGAN: Record<Mode3D, { id: string; en: string }> = {
 gardu: { id: "Bay trafo 150 kV", en: "150 kV transformer bay" },
 plts: { id: "PLTS terapung", en: "Floating solar PV" },
 relay: { id: "Uji proteksi relay", en: "Relay protection testing" },
};

/**
 * Gardu3DInteraktif: adegan WebGL (Three.js) yang dapat diputar, diperbesar, dan punya titik keterangan.
 * Dimuat malas agar tidak membebani muat awal halaman.
 */
export function Gardu3DInteraktif({ isEn = false, modeAwal = "gardu" }: { isEn?: boolean; modeAwal?: Mode3D }) {
 const [mode, setMode] = useState<Mode3D>(modeAwal);
 return (
 <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-3 sm:p-4">
 <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
 <div role="tablist" aria-label={isEn ? "3D scene" : "Pilih adegan 3D"} className="inline-flex max-w-full overflow-x-auto rounded-xl border border-white/10 bg-black/30 p-1 text-[12px] font-medium">
 {(Object.keys(KETERANGAN) as Mode3D[]).map((m) => (
 <button
 key={m}
 type="button"
 role="tab"
 aria-selected={mode === m}
 onClick={() => setMode(m)}
 className={`shrink-0 rounded-lg px-2.5 py-1.5 whitespace-nowrap transition ${mode === m ? "bg-white text-zinc-950" : "text-white/70 hover:text-white"}`}
 >
 {isEn ? KETERANGAN[m].en : KETERANGAN[m].id}
 </button>
 ))}
 </div>
 </div>
 <div className="h-[320px] overflow-hidden rounded-2xl bg-[#0E1A33] sm:h-[380px]">
 <Adegan3D mode={mode} isEn={isEn} />
 </div>
 </div>
 );
}

/**
 * PanelSurya3D: Visualisasi 3D susunan panel surya atap dinamis yang bereaksi langsung
 * terhadap jumlah panel, kapasitas kWp, dan sudut matahari (07.00 - 17.00).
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

 const faktorSurya = Math.max(0.08, Math.sin(((jam - 6) / 12) * Math.PI));
 const dayaSeketika = kwpActual * 0.85 * faktorSurya;

 return (
 <div className="rounded-2xl bg-[#0E1A33] p-5 text-white">
 <div className="flex flex-wrap items-center justify-between gap-2">
 <div>
 <p className="text-xs font-medium text-white/75">
 {isEn ? "Interactive 3D Rooftop Preview" : "Pratinjau 3D Susunan Panel Atap"}
 </p>
 <p className="text-xs text-white/60">
 {nPanel} modul · {kwpActual.toLocaleString(isEn ? "en-US" : "id-ID", { maximumFractionDigits: 1 })} kWp ·{" "}
 <strong className="text-emerald-400">{dayaSeketika.toLocaleString(isEn ? "en-US" : "id-ID", { maximumFractionDigits: 1 })} kW</strong>{" "}
 {isEn ? `at ${jam}:00` : `pada pukul ${String(jam).padStart(2, "0")}.00 WIB`}
 </p>
 </div>
 <div className="flex items-center gap-2 text-xs text-white/75">
 <label htmlFor="slider-jam">{isEn ? "Sun time" : "Matahari"}</label>
 <input
 id="slider-jam"
 type="range"
 min={7}
 max={17}
 step={1}
 value={jam}
 onChange={(e) => setJam(Number(e.target.value))}
 className="w-24 accent-amber-400"
 />
 <span className="w-10 text-right tabular-nums">{String(jam).padStart(2, "0")}.00</span>
 </div>
 </div>

 <div className="mt-3 h-[260px] overflow-hidden rounded-xl sm:h-[300px]" role="img" aria-label={isEn ? `3D view of ${nPanel} rooftop solar modules` : `Tampilan 3D ${nPanel} modul surya di atap`}>
 <AtapSurya3D nPanel={nPanel} jam={jam} />
 </div>
 {nPanel > 160 && (
 <p className="mt-2 text-[11px] text-white/50">
 {isEn ? "Layout shows a representative section of the array." : "Gambar menampilkan sebagian susunan sebagai contoh."}
 </p>
 )}
 </div>
 );
}
