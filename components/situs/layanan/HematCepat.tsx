"use client";

import Link from "next/link";
import { useState } from "react";
import { hitungPlts, PLTS_ONGRID } from "@/lib/plts";
import { Panah } from "../Bagian";

const juta = (n: number, L: 0 | 1) => {
  const besar = n >= 1e9;
  const a = (n / (besar ? 1e9 : 1e6)).toLocaleString(L ? "en-US" : "id-ID", { maximumFractionDigits: n >= 1e8 && !besar ? 0 : 1 });
  return `Rp${a} ${besar ? (L ? "billion" : "miliar") : L ? "million" : "juta"}`;
};

/** Hitungan singkat di pembuka halaman PLTS. Rumusnya sama dengan kalkulator lengkap (on-grid). */
export function HematCepat({ L }: { L: 0 | 1 }) {
  const [tagihan, setTagihan] = useState(25);
  const [siang, setSiang] = useState<number>(PLTS_ONGRID.siangPct);
  const h = hitungPlts({ ...PLTS_ONGRID, kwhHari: (tagihan * 1e6) / PLTS_ONGRID.tarif / 30, luasAtap: 0, siangPct: siang });
  const luas = Math.ceil((h.nPanel * 3.5) / 10) * 10;
  return (
    <div className="rounded-[18px] bg-white p-6 text-[#0B192F] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.5)] sm:p-8">
      <label htmlFor="hemat-tagihan" className="flex items-baseline justify-between gap-4 text-[15px] font-medium text-[#243247]">
        {L ? "Monthly power bill" : "Tagihan listrik per bulan"}
        <span className="text-[20px] font-semibold text-[#0B192F] tabular-nums">{juta(tagihan * 1e6, L)}</span>
      </label>
      <input id="hemat-tagihan" type="range" min={5} max={100} step={1} value={tagihan} onChange={(e) => setTagihan(Number(e.target.value))} aria-valuetext={juta(tagihan * 1e6, L)} className="mf-geser mt-5 w-full" style={{ ["--isi" as string]: `${((tagihan - 5) / 95) * 100}%` }} />

      <fieldset className="mt-7">
        <legend className="text-[15px] font-medium text-[#243247]">{L ? "When do you use the most power?" : "Listrik paling banyak dipakai kapan?"}</legend>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {([[80, "Siang", "Daytime"], [60, "Merata", "Evenly"], [30, "Malam", "At night"]] as const).map(([v, id, en]) => (
            <button key={v} type="button" aria-pressed={siang === v} onClick={() => setSiang(v)} className={`min-h-[46px] rounded-[10px] text-[15px] font-medium transition-colors ${siang === v ? "bg-[#15499A] text-white" : "bg-[#EEF3FA] text-[#0B192F] hover:bg-[#E0E9F6]"}`}>
              {L ? en : id}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-7 border-t border-[#0B192F]/12 pt-6">
        <p className="text-[15px] text-[#243247]">{L ? "Estimated savings" : "Perkiraan hemat"}</p>
        <p className="mt-1 text-[34px] leading-[1.05] font-semibold tracking-[-0.03em] text-[#15499A] tabular-nums sm:text-[42px]">
          {juta(h.hematTahun1 / 12, L)}
          <span className="text-[17px] font-medium tracking-normal text-[#243247]"> {L ? "a month" : "per bulan"}</span>
        </p>
        <p className="mt-4 text-[15px] leading-[1.55] text-[#243247]">
          {L
            ? `Needs about ${luas.toLocaleString("en-US")} m² of roof. Paid back in around ${h.breakeven ? h.breakeven.toLocaleString("en-US", { maximumFractionDigits: 1 }) : "over 10"} years.`
            : `Butuh atap sekitar ${luas.toLocaleString("id-ID")} m². Balik modal kira-kira ${h.breakeven ? h.breakeven.toLocaleString("id-ID", { maximumFractionDigits: 1 }) : "lebih dari 10"} tahun.`}
        </p>
      </div>
      <Link href="/kalkulator" className="group mt-4 inline-flex min-h-[44px] items-center gap-2.5 text-[16px] font-medium text-[#15499A] underline-offset-4 hover:underline">
        {L ? "Work it out in detail" : "Hitung lebih rinci"}
        <Panah className="transition-transform duration-200 group-hover:translate-x-1" />
      </Link>
      <p className="mt-2 text-[13.5px] leading-[1.5] text-[#4A5568]">{L ? "An early estimate. Final figures follow a roof survey." : "Perkiraan awal. Angka pasti menunggu survei atap."}</p>
    </div>
  );
}
