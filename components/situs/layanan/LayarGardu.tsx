"use client";

import { useState } from "react";

const CATATAN = [
  ["20.00", "58°", "412 A"],
  ["22.00", "59°", "405 A"],
  ["00.00", "61°", "398 A"],
  ["02.00", "", ""],
  ["04.00", "", ""],
];

function Kertas({ L }: { L: 0 | 1 }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[#CDBFA6]">
      <div className="grid h-[90%] w-[92%] grid-rows-[1.5fr_1fr] rounded-[4px] bg-[#FBF8EF] text-[#2B3A55] shadow-[0_24px_50px_-24px_rgba(60,40,10,0.6)] sm:grid-cols-2 sm:grid-rows-1">
        <div className="flex flex-col p-4 sm:p-[8%]">
          <p className="text-[16px] font-semibold sm:text-[20px]">{L ? "Substation log" : "Catatan jaga gardu"}</p>
          <p className="mt-0.5 text-[13px] text-[#5A6478] sm:text-[15px]">{L ? "Filled in every 2 hours" : "Diisi setiap 2 jam"}</p>
          <table className="mt-2 w-full max-w-[300px] flex-1 table-fixed border-collapse text-left text-[14px] sm:mt-4 sm:max-w-none sm:text-[17px]">
            <thead>
              <tr className="border-b-2 border-[#2B3A55]/40">
                {(L ? ["Time", "Oil", "Load"] : ["Jam", "Suhu", "Beban"]).map((x) => (
                  <th key={x} className="font-medium">{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CATATAN.map((b) => (
                <tr key={b[0]} className="border-b border-[#2B3A55]/20">
                  <td className="tabular-nums">{b[0]}</td>
                  <td className="text-[#1F4FA8] italic">{b[1]}</td>
                  <td className="text-[#1F4FA8] italic">{b[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-[#2B3A55]/20 p-4 sm:border-t-0 sm:border-l sm:p-[8%]">
          <p className="text-[15px] font-semibold sm:text-[18px]">{L ? "Notes" : "Kejadian"}</p>
          <p className="mt-1.5 text-[14px] leading-[1.6] text-[#1F4FA8] italic sm:mt-4 sm:text-[17px]">{L ? "05.40, found unit 2 off. Cause not known yet." : "05.40, trafo 2 ditemukan padam. Sebab belum diketahui."}</p>
        </div>
      </div>
    </div>
  );
}

function LayarKecil({ L }: { L: 0 | 1 }) {
  return (
    <svg viewBox="0 0 360 450" className="h-full w-full sm:hidden" aria-hidden="true" fontSize="15" fill="#B9CBE6">
      <text x="20" y="38" fill="#fff" fontSize="18" fontWeight="600">{L ? "Main substation" : "Gardu utama"}</text>
      <rect x="216" y="18" width="126" height="30" rx="6" fill="#C8301F" />
      <text x="279" y="38" fill="#fff" fontSize="14" fontWeight="600" textAnchor="middle">{L ? "1 new fault" : "1 gangguan"}</text>
      <g fill="none" strokeWidth="5">
        <path d="M24 82h312" stroke="#6FA6FF" strokeWidth="7" />
        <path d="M60 82v32M60 136v24M60 212v32M216 82v32" stroke="#6FA6FF" />
        <path d="M216 136v24M216 212v32" stroke="#50617E" />
        <circle cx="60" cy="175" r="15" stroke="#6FA6FF" /><circle cx="60" cy="197" r="15" stroke="#6FA6FF" />
        <circle cx="216" cy="175" r="15" stroke="#50617E" /><circle cx="216" cy="197" r="15" stroke="#50617E" />
      </g>
      <rect x="49" y="114" width="22" height="22" rx="2" fill="#6FA6FF" />
      <rect x="205" y="114" width="22" height="22" rx="2" fill="#0A1830" stroke="#FF7A66" strokeWidth="4" />
      <text x="88" y="184" fill="#fff" fontWeight="600">{L ? "Unit 1" : "Trafo 1"}</text>
      <text x="88" y="204">61°C</text>
      <text x="240" y="131" fill="#FF9C8C" fontWeight="600">{L ? "Tripped 02.14" : "Lepas 02.14"}</text>
      <text x="244" y="184" fill="#fff" fontWeight="600">{L ? "Unit 2" : "Trafo 2"}</text>
      <text x="244" y="204" fill="#FF9C8C">{L ? "Off" : "Padam"}</text>
      <path d="M20 284h320" stroke="#fff" strokeOpacity=".16" />
      <text x="150" y="312" fill="#FF9C8C" fontWeight="600">02.14</text>
      <text x="198" y="312" fill="#fff">{L ? "Breaker 2 open" : "Pemutus 2 lepas"}</text>
      <text x="150" y="342">02.14</text>
      <text x="198" y="342">{L ? "Operator alerted" : "Petugas tahu"}</text>
      <text x="150" y="372">02.12</text>
      <text x="198" y="372">{L ? "Load rising" : "Beban naik"}</text>
    </svg>
  );
}

function Layar({ L }: { L: 0 | 1 }) {
  const T = (x: number, y: number, s: string, o: { b?: boolean; w?: string; u?: number; a?: "middle" | "start" } = {}) => (
    <text x={x} y={y} fill={o.w ?? "#B9CBE6"} fontSize={o.u ?? 17} fontWeight={o.b ? 600 : 400} textAnchor={o.a ?? "start"}>
      {s}
    </text>
  );
  return (
    <div className="absolute inset-0 bg-[#0A1830]">
      <LayarKecil L={L} />
      <svg viewBox="0 0 900 560" preserveAspectRatio="xMidYMid meet" className="hidden h-full w-full sm:block" aria-hidden="true">
        {T(48, 62, L ? "Main substation" : "Gardu utama", { b: true, w: "#fff", u: 24 })}
        <rect x="636" y="34" width="216" height="42" rx="8" fill="#C8301F" />
        {T(744, 61, L ? "1 new fault" : "1 gangguan baru", { b: true, w: "#fff", a: "middle", u: 18 })}
        <g fill="none" strokeWidth="6">
          <path d="M96 132h456" stroke="#6FA6FF" strokeWidth="9" />
          <path d="M186 132v58M186 222v44M186 338v92" stroke="#6FA6FF" />
          <path d="M456 132v58" stroke="#6FA6FF" />
          <path d="M456 222v44M456 338v92" stroke="#50617E" />
          <path d="M96 430h196" stroke="#6FA6FF" strokeWidth="9" />
          <path d="M360 430h192" stroke="#50617E" strokeWidth="9" />
          <circle cx="186" cy="286" r="21" stroke="#6FA6FF" /><circle cx="186" cy="318" r="21" stroke="#6FA6FF" />
          <circle cx="456" cy="286" r="21" stroke="#50617E" /><circle cx="456" cy="318" r="21" stroke="#50617E" />
        </g>
        <rect x="170" y="190" width="32" height="32" rx="3" fill="#6FA6FF" />
        <rect x="438" y="188" width="36" height="36" rx="3" fill="#0A1830" stroke="#FF7A66" strokeWidth="5" />
        {T(224, 296, L ? "Unit 1" : "Trafo 1", { b: true, w: "#fff" })}
        {T(224, 322, "61°C")}
        {T(494, 212, L ? "Tripped 02.14" : "Lepas 02.14", { b: true, w: "#FF9C8C", u: 18 })}
        {T(494, 296, L ? "Unit 2" : "Trafo 2", { b: true, w: "#fff" })}
        {T(494, 322, L ? "Off" : "Padam", { w: "#FF9C8C" })}
        <path d="M640 250h212" stroke="#fff" strokeOpacity=".14" />
        {T(640, 236, L ? "Events" : "Kejadian", { b: true, w: "#fff", u: 18 })}
        {T(640, 284, "02.14", { b: true, w: "#FF9C8C" })}
        {T(700, 284, L ? "Breaker 2 open" : "Pemutus 2 lepas", { w: "#fff" })}
        {T(640, 320, "02.14", {})}
        {T(700, 320, L ? "Operator alerted" : "Petugas diberi tahu", {})}
        {T(640, 356, "02.12", {})}
        {T(700, 356, L ? "Load rising" : "Beban naik", {})}
        {T(96, 482, L ? "Load, last 6 hours" : "Beban 6 jam terakhir", { u: 16 })}
        <path d="M96 528l60-8 60 4 60-12 60 6 60-10 60-14 52-20" fill="none" stroke="#6FA6FF" strokeWidth="4" strokeLinejoin="round" />
        <path d="M508 474v54h344" fill="none" stroke="#FF7A66" strokeWidth="4" />
      </svg>
    </div>
  );
}

/** Kejadian yang sama, dua cara mengetahuinya. Garis tengahnya digeser. */
export function LayarGardu({ L }: { L: 0 | 1 }) {
  const [x, setX] = useState(50);
  const beda: [string, string, string][] = L
    ? [
        ["When is it noticed?", "When the operator makes the next round.", "At that moment, wherever the operator is."],
        ["Which part?", "Checked one by one on site.", "The exact breaker is shown on screen."],
        ["What happened before?", "Only what was written in the book.", "Every change is recorded in order."],
      ]
    : [
        ["Kapan diketahui?", "Saat petugas berkeliling berikutnya.", "Saat itu juga, di mana pun petugasnya."],
        ["Di mana letaknya?", "Dicari satu per satu di lokasi.", "Pemutus yang lepas langsung terlihat."],
        ["Apa yang terjadi sebelumnya?", "Hanya yang sempat ditulis di buku.", "Setiap perubahan tercatat berurutan."],
      ];
  const label = "absolute bottom-3 rounded-[6px] bg-[#0B1A33]/85 px-3 py-1.5 text-[14px] font-medium text-white transition-opacity duration-200 sm:bottom-4";
  return (
    <section className="bg-[#EEF3FA] py-12 sm:py-16 lg:py-20">
      <div className="ant-section">
        <h2 className="u-h3 max-w-[20ch] text-[#0B192F]">{L ? "A breaker trips at 2.14 in the morning." : "Pukul 02.14, satu pemutus lepas."}</h2>
        <p className="mt-4 max-w-[52ch] text-[17px] leading-[1.55] text-[#243247]">{L ? "Drag the line to compare how you would find out." : "Geser garisnya untuk melihat bedanya."}</p>
        <div className="mf-banding relative mt-8 aspect-[4/5] overflow-hidden rounded-[18px] select-none sm:aspect-[900/520]">
          <Layar L={L} />
          <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}>
            <Kertas L={L} />
          </div>
          <span className={`${label} left-3 sm:left-4`} style={{ opacity: x > 30 ? 1 : 0 }}>{L ? "Logged by hand" : "Dicatat manual"}</span>
          <span className={`${label} right-3 sm:right-4`} style={{ opacity: x < 68 ? 1 : 0 }}>{L ? "On screen" : "Dari layar"}</span>
          <span aria-hidden className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white" style={{ left: `${x}%` }}>
            <span className="absolute top-1/2 left-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#0B192F] shadow-[0_6px_18px_-6px_rgba(0,0,0,0.5)]">
              <svg width="20" height="12" viewBox="0 0 20 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 1 1 6l5 5M14 1l5 5-5 5" />
              </svg>
            </span>
          </span>
          <input type="range" min={0} max={100} value={x} onChange={(e) => setX(Number(e.target.value))} aria-label={L ? "Compare handwritten log and monitoring screen" : "Bandingkan catatan manual dan layar pemantauan"} className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" style={{ touchAction: "pan-y" }} />
        </div>
        <p className="mt-3 text-[14px] text-[#4A5568]">{L ? "Illustration with example data." : "Ilustrasi dengan data contoh."}</p>
        <dl className="mt-10 grid gap-8 md:grid-cols-3 lg:gap-12">
          {beda.map((b) => (
            <div key={b[0]}>
              <dt className="text-[20px] font-medium text-[#0B192F]">{b[0]}</dt>
              <dd className="mt-3 text-[16px] leading-[1.5] text-[#4A5568]">{L ? "By hand: " : "Manual: "}{b[1]}</dd>
              <dd className="mt-2 text-[16px] leading-[1.5] font-medium text-[#15499A]">{L ? "On screen: " : "Dari layar: "}{b[2]}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
