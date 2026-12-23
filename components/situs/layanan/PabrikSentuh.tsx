"use client";

import { useState } from "react";
import type { Dwi } from "../isi-layanan";

type Bagian = { id: string; x: number; y: number; t: Dwi; d: Dwi; kami: Dwi };

/** x dan y dalam satuan gambar 1200 x 640. */
const BAGIAN: Bagian[] = [
  { id: "masuk", x: 104, y: 150, t: ["Listrik masuk", "Power comes in"], d: ["Pabrik besar menerima listrik tegangan menengah dari jaringan PLN.", "Larger factories take medium-voltage power from the PLN grid."], kami: ["Kabel masuk di sisi Anda, ujung kabel, dan pengujiannya.", "The incoming cable on your side, its terminations and testing."] },
  { id: "trafo", x: 262, y: 408, t: ["Trafo", "Transformer"], d: ["Menurunkan tegangan sampai aman dipakai mesin.", "Steps the voltage down so your machines can use it."], kami: ["Pemasangan, penyambungan, dan pemeriksaan sebelum dinyalakan.", "Placement, connection and checks before switch-on."] },
  { id: "panel", x: 474, y: 356, t: ["Panel utama", "Main panel"], d: ["Membagi listrik ke tiap jalur dan memutusnya kalau ada gangguan.", "Shares power between circuits and cuts it when there is a fault."], kami: ["Panel baru atau penggantian panel lama, lengkap dengan label dan gambar.", "New panels or replacement of old ones, with labels and drawings."] },
  { id: "jalur", x: 742, y: 256, t: ["Jalur kabel dan bus duct", "Cable routes and bus duct"], d: ["Mengantar arus besar ke seluruh area produksi.", "Carries heavy current across the production area."], kami: ["Rak kabel, penarikan kabel, dan jalur bus duct di atas mesin.", "Cable trays, cable pulling and bus duct above the machines."] },
  { id: "mesin", x: 896, y: 424, t: ["Sambungan mesin", "Machine connections"], d: ["Setiap mesin punya jalur sendiri supaya satu gangguan tidak menghentikan semuanya.", "Each machine has its own circuit, so one fault doesn't stop everything."], kami: ["Panel kecil per lini, sambungan mesin, dan uji arah putar motor.", "Local panels per line, machine connections and motor rotation checks."] },
  { id: "aman", x: 618, y: 566, t: ["Pembumian dan penangkal petir", "Earthing and lightning protection"], d: ["Membuang arus gangguan dan petir ke tanah, bukan lewat orang atau mesin.", "Sends fault and lightning current to ground, not through people or machines."], kami: ["Penangkal petir, batang pembumian, dan pengukuran tahanannya.", "Lightning rods, earth rods and resistance measurement."] },
];

function Gambar({ pilih }: { pilih: string }) {
  const g = (id: string) => ({ "data-on": pilih === id, className: "mf-pabrik-bagian" });
  return (
    <svg viewBox="0 0 1200 640" className="block h-auto w-full" aria-hidden="true">
      <rect width="1200" height="640" fill="#E6EEF9" />
      <path d="M0 330 130 270l120 40 170-90 190 80 160-60 210 80 220-70v240H0Z" fill="#D8E4F4" />
      <rect y="496" width="1200" height="144" fill="#C3D1E5" />
      <rect y="496" width="1200" height="8" fill="#A9BCD6" />
      {/* bangunan */}
      <path d="M384 226 560 160l176 66 176-66 176 66v270H384Z" fill="#FFFFFF" />
      <path d="M372 230 560 158l176 66 176-66 188 72" fill="none" stroke="#5F7696" strokeWidth="12" strokeLinejoin="round" />
      <path d="M390 226v270M1082 226v270M560 240v256" stroke="#B9C8DC" strokeWidth="8" />
      <path d="M384 488h704v12H384z" fill="#8FA3BF" />
      <path d="M606 270h74v48h-74zM700 0" fill="#EAF1FA" />
      {/* 1 listrik masuk */}
      <g {...g("masuk")} stroke="currentColor" fill="none" strokeWidth="7" strokeLinecap="round">
        <path d="M104 496V92M58 122h92M70 156h68" />
        <path d="M64 122v-14M104 92V80M144 122v-14M76 156v-12M132 156v-12" strokeWidth="9" />
        <path d="M64 106C40 100 20 98 0 98M104 78C64 70 30 66 0 66M144 106c30 60 62 170 92 226" strokeWidth="4" />
        <path d="M132 144c26 70 62 150 124 190" strokeWidth="4" />
      </g>
      {/* 2 trafo */}
      <g {...g("trafo")} fill="currentColor">
        <rect x="196" y="484" width="132" height="14" rx="2" opacity=".55" />
        <rect x="214" y="392" width="96" height="92" rx="5" />
        <path d="M200 402h10v72h-10zM186 402h10v72h-10zM314 402h10v72h-10zM328 402h10v72h-10z" opacity=".7" />
        <path d="M231 392v-34h8v34zM258 392v-34h8v34zM285 392v-34h8v34z" />
        <path d="M225 364h20v6h-20zM225 376h20v6h-20zM252 364h20v6h-20zM252 376h20v6h-20zM279 364h20v6h-20zM279 376h20v6h-20z" opacity=".75" />
        <rect x="226" y="408" width="72" height="8" fill="#fff" opacity=".35" />
        <path d="M338 462h70v-40h26" fill="none" stroke="currentColor" strokeWidth="7" />
      </g>
      {/* 3 panel */}
      <g {...g("panel")}>
        <rect x="426" y="344" width="104" height="144" rx="4" fill="currentColor" />
        <path d="M461 350v132M496 350v132" stroke="#fff" strokeOpacity=".45" strokeWidth="2.5" />
        <path d="M434 358h19v12h-19zM469 358h19v12h-19zM504 358h19v12h-19z" fill="#fff" opacity=".85" />
        <path d="M441 384h5v5h-5zM476 384h5v5h-5zM511 384h5v5h-5z" fill="#fff" />
        <path d="M454 416v24M489 416v24M524 416v24" stroke="#fff" strokeOpacity=".8" strokeWidth="3" />
      </g>
      {/* 4 jalur */}
      <g {...g("jalur")} stroke="currentColor" fill="none">
        <path d="M478 344v-60h540" strokeWidth="13" strokeLinejoin="round" />
        <path d="M600 284v-52M742 284v-58M884 284v-52M1010 284v-40" strokeWidth="3" />
        <path d="M676 290v88M836 290v88M990 290v88" strokeWidth="7" />
      </g>
      {/* 5 mesin */}
      <g {...g("mesin")} fill="currentColor">
        <path d="M620 488v-66h34v-34h52v34h40v66zM660 398" />
        <path d="M780 488v-46h24v-52h64v52h24v46z" />
        <path d="M930 488v-60h32v-40h58v40h34v60z" />
        <path d="M662 396h36v20h-36zM812 400h48v26h-48zM970 396h42v22h-42z" fill="#fff" opacity=".8" />
        <path d="M632 446h28v8h-28zM792 456h28v8h-28zM942 446h28v8h-28z" fill="#fff" opacity=".6" />
        <circle cx="722" cy="456" r="13" fill="#fff" opacity=".55" />
        <circle cx="868" cy="464" r="12" fill="#fff" opacity=".55" />
        <circle cx="1030" cy="456" r="13" fill="#fff" opacity=".55" />
      </g>
      {/* 6 pembumian */}
      <g {...g("aman")} stroke="currentColor" fill="none" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M560 156v-62M912 156v-62M1106 232v334H262v-66" />
        <path d="M560 100h352l194 132" strokeWidth="3" />
        <path d="M400 566v44M618 566v44M836 566v44M1054 566v44" />
        <path d="M478 500v66" />
      </g>
    </svg>
  );
}

/** Potongan pabrik yang bisa disentuh. Di layar kecil gambarnya diperbesar dan bergeser ke bagian yang dipilih. */
export function PabrikSentuh({ L }: { L: 0 | 1 }) {
  const [i, setI] = useState(0);
  const b = BAGIAN[i];
  const pindah = (n: number) => setI((n + BAGIAN.length) % BAGIAN.length);
  return (
    <div>
      <div className="mf-pabrik rounded-[18px]">
        <div className="mf-pabrik-dalam" style={{ ["--x" as string]: b.x / 1200, ["--y" as string]: b.y / 640 }}>
          <Gambar pilih={b.id} />
          {BAGIAN.map((x, n) => (
            <button key={x.id} type="button" aria-pressed={n === i} aria-label={x.t[L]} onClick={() => setI(n)} className="mf-pabrik-titik" style={{ left: `${(x.x / 1200) * 100}%`, top: `${(x.y / 640) * 100}%` }}>
              <span>{n + 1}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:gap-12">
        <div aria-live="polite" className="min-h-[210px] lg:col-span-7 lg:min-h-[170px]">
          <h3 className="text-[24px] leading-[1.15] font-medium tracking-[-0.015em] text-[#0B192F] sm:text-[28px]">{b.t[L]}</h3>
          <p className="mt-3 max-w-[56ch] text-[16.5px] leading-[1.55] text-[#243247]">{b.d[L]}</p>
          <p className="mt-3 max-w-[56ch] text-[16.5px] leading-[1.55] text-[#243247]">
            <span className="font-medium text-[#0B192F]">{L ? "What we do: " : "Yang kami kerjakan: "}</span>
            {b.kami[L]}
          </p>
        </div>
        <div className="flex items-center justify-between gap-4 lg:col-span-5 lg:items-start lg:justify-end">
          <p className="text-[15px] text-[#4A5568] tabular-nums lg:hidden">
            {i + 1} {L ? "of" : "dari"} {BAGIAN.length}
          </p>
          <div className="flex gap-2">
            {[-1, 1].map((a) => (
              <button key={a} type="button" onClick={() => pindah(i + a)} aria-label={a < 0 ? (L ? "Previous part" : "Bagian sebelumnya") : L ? "Next part" : "Bagian berikutnya"} className="grid size-12 place-items-center rounded-[10px] border border-[#0B192F]/18 text-[#0B192F] transition-colors hover:border-[#15499A] hover:text-[#15499A]">
                <svg width="15" height="12" viewBox="0 0 12 10" fill="none" aria-hidden className={a < 0 ? "rotate-180" : ""}>
                  <path d="M0.75 5H10.5M10.5 5L6.5 1M10.5 5L6.5 9" stroke="currentColor" strokeWidth="1.3" />
                </svg>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
