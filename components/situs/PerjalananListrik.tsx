"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useBahasa } from "./BahasaContext";
import { Ajakan, Panah } from "./Bagian";
import { useGulir } from "./Kisah3D";
import { ShellSitus } from "./ShellSitus";
import type { Dwi } from "./isi-layanan";

const TAHAP: { tegangan: Dwi; t: Dwi; d: Dwi; bantu: Dwi; href: string }[] = [
  {
    tegangan: ["Belasan ribu volt", "Tens of thousands of volts"],
    t: ["Lahir di pembangkit", "Born at the power plant"],
    d: ["Uap, air, angin, atau matahari diubah menjadi listrik. Dari sini perjalanannya bisa ratusan kilometer.", "Steam, water, wind or sunlight becomes electricity. From here it may travel hundreds of kilometres."],
    bantu: ["Memasang dan merawat pembangkit surya", "Installing and maintaining solar plants"],
    href: "/layanan/plts",
  },
  {
    tegangan: ["150.000–500.000 volt", "150,000–500,000 volts"],
    t: ["Melaju di menara tinggi", "Racing along tall towers"],
    d: ["Tegangannya dinaikkan setinggi mungkin. Semakin tinggi tegangan, semakin sedikit listrik yang hilang di jalan.", "Voltage is raised as high as practical. The higher it is, the less power is lost along the way."],
    bantu: ["Menguji pelindung jaringan sebelum dinyalakan", "Testing line protection before switch-on"],
    href: "/tc",
  },
  {
    tegangan: ["Turun ke 20.000 volt", "Down to 20,000 volts"],
    t: ["Diturunkan di gardu induk", "Stepped down at the substation"],
    d: ["Trafo besar menurunkan tegangan, dan pemutus berjaga kalau ada gangguan. Di sinilah tim kami paling sering bekerja.", "Large transformers lower the voltage while breakers stand guard. This is where our team works most."],
    bantu: ["Membangun, menguji, dan mengotomasi gardu", "Building, testing and automating substations"],
    href: "/layanan/gardu-induk",
  },
  {
    tegangan: ["20.000 volt", "20,000 volts"],
    t: ["Menyusuri jalan dan kawasan", "Along roads and estates"],
    d: ["Tiang dan kabel tanah membawa listrik ke kawasan industri. Trafo kecil di ujungnya menurunkan tegangan sekali lagi.", "Poles and underground cables carry it to industrial estates. A small transformer at the end lowers it once more."],
    bantu: ["Menarik kabel dan merawat trafo", "Laying cables and maintaining transformers"],
    href: "/layanan/pemeliharaan",
  },
  {
    tegangan: ["Sekitar 400 volt", "About 400 volts"],
    t: ["Sampai di mesin Anda", "Arriving at your machines"],
    d: ["Panel pabrik membagi listrik ke setiap mesin. Panel surya di atap bisa ikut memasok di siang hari.", "Your factory panel shares power between machines. Rooftop solar can help supply it during the day."],
    bantu: ["Memasang panel, kabel, dan PLTS atap", "Installing panels, cabling and rooftop solar"],
    href: "/layanan/instalasi-listrik",
  },
];

const T = 560;
const LEBAR = 4600;

/** Kabel melengkung di antara titik-titik gantung. */
const lengkung = (titik: [number, number][], turun: number) =>
  titik.map(([x, y], i) => (i === 0 ? `M${x} ${y}` : `Q${(titik[i - 1][0] + x) / 2} ${Math.max(titik[i - 1][1], y) + turun} ${x} ${y}`)).join(" ");

function Menara({ x, t = 380, l = 120 }: { x: number; t?: number; l?: number }) {
  const y = (f: number) => T - t * f;
  const w = (f: number) => (l / 2) * (1 - f) + 9 * f;
  const tingkat = [0, 0.18, 0.34, 0.48, 0.6, 0.7, 0.8, 0.9, 1];
  return (
    <g stroke="#8FA9CF" strokeWidth="3" fill="none" strokeLinecap="round" transform={`translate(${x} 0)`}>
      <path d={`M${-w(0)} ${T}L${-w(1)} ${y(1)}L0 ${y(1.06)}L${w(1)} ${y(1)}L${w(0)} ${T}`} strokeWidth="4" />
      {tingkat.slice(0, -1).map((f, i) => {
        const g = tingkat[i + 1];
        return <path key={f} d={`M${-w(f)} ${y(f)}L${w(g)} ${y(g)}M${w(f)} ${y(f)}L${-w(g)} ${y(g)}M${-w(g)} ${y(g)}H${w(g)}`} strokeWidth="2" />;
      })}
      {[0.7, 0.84, 0.97].map((f, i) => {
        const p = [92, 78, 64][i];
        return (
          <g key={f}>
            <path d={`M${-w(f)} ${y(f) - 12}L${-p} ${y(f)}L${p} ${y(f)}L${w(f)} ${y(f) - 12}`} />
            <path d={`M${-p} ${y(f)}v20M${p} ${y(f)}v20`} stroke="#D7E5FA" strokeWidth="5" />
          </g>
        );
      })}
    </g>
  );
}

function Isolator({ x, y, t = 54 }: { x: number; y: number; t?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-3.5" y={-t} width="7" height={t} fill="#C98A66" />
      {[0.12, 0.3, 0.48, 0.66, 0.84].map((f) => (
        <rect key={f} x="-9" y={-t * f - 5} width="18" height="5" rx="2.5" fill="#E3A985" />
      ))}
      <circle cy={-t - 4} r="5" fill="#D7E5FA" />
    </g>
  );
}

function Tiang({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="-5" y={T - 220} width="10" height="220" fill="#7C8FAE" />
      <rect x="-42" y={T - 206} width="84" height="8" fill="#9DB2D3" />
      {[-36, 0, 36].map((o) => (
        <rect key={o} x={o - 4} y={T - 222} width="8" height="16" rx="3" fill="#E3A985" />
      ))}
    </g>
  );
}

function Rumah({ x, l = 110, t = 74, lampu = true }: { x: number; l?: number; t?: number; lampu?: boolean }) {
  return (
    <g transform={`translate(${x} ${T})`}>
      <rect width={l} height={t} y={-t} fill="#1B3157" />
      <path d={`M-12 ${-t}L${l / 2} ${-t - 44}L${l + 12} ${-t}Z`} fill="#2A4675" />
      <rect x={l * 0.16} y={-t + 20} width={l * 0.24} height="24" fill={lampu ? "#FFD98A" : "#0F2040"} />
      <rect x={l * 0.58} y={-t + 20} width={l * 0.24} height="24" fill="#FFD98A" />
    </g>
  );
}

function Pemandangan() {
  const menara = [820, 1280, 1740];
  const tiang = [2780, 3010, 3240, 3470, 3700];
  // Satu jalur menyala dari pembangkit sampai pabrik
  const utama = [
    `M330 ${T - 118}L470 ${T - 118}L470 ${T - 168}`,
    lengkung([[470, T - 168], ...menara.map((x): [number, number] => [x + 92, T - 380 * 0.7 + 20]), [2085, T - 238]], 62),
    `L2085 ${T - 146}M2085 ${T - 146}L2215 ${T - 146}L2300 ${T - 152}`,
    `M2392 ${T - 134}L2520 ${T - 134}L2520 ${T - 170}`,
    lengkung([[2520, T - 170], ...tiang.map((x): [number, number] => [x + 36, T - 222])], 26),
    `L3830 ${T - 130}M3880 ${T - 96}L3990 ${T - 96}L3990 ${T - 60}L4480 ${T - 60}`,
  ].join(" ");

  return (
    <svg viewBox={`0 0 ${LEBAR} 900`} className="jalan-pita absolute top-0 left-0 block max-w-none" aria-hidden>
      <rect y={T} width={LEBAR} height="340" fill="#071021" />
      <rect y={T} width={LEBAR} height="3" fill="#33507F" />

      {/* Pembangkit */}
      <g>
        {[110, 176].map((x, i) => (
          <g key={x}>
            <path d={`M${x} ${T}L${x + 7} ${T - 290 + i * 22}h22L${x + 36} ${T}Z`} fill="#31507F" />
            <path d={`M${x + 6} ${T - 262 + i * 22}h25l1 24h-27ZM${x + 4} ${T - 214 + i * 22}h29l1 22h-31Z`} fill="#D8574F" />
            {[0, 2, 4].map((d) => (
              <circle key={d} cx={x + 18} cy={T - 300 + i * 22} r="17" fill="#8FA9CF" className="jalan-asap" style={{ animationDelay: `${-d - i}s` }} />
            ))}
          </g>
        ))}
        <rect x="60" y={T - 120} width="270" height="120" fill="#1B3157" />
        <path d={`M60 ${T - 120}l45 -34v34l45 -34v34l45 -34v34l45 -34v34l45 -34v34l45 -34v34`} fill="#2A4675" />
        {[84, 134, 184, 234, 284].map((x) => (
          <rect key={x} x={x} y={T - 78} width="26" height="34" fill="#FFD98A" />
        ))}
        <rect x="352" y={T - 92} width="86" height="92" rx="4" fill="#3C5F96" />
        {[364, 382, 400, 418].map((x) => (
          <rect key={x} x={x} y={T - 78} width="8" height="66" fill="#27426E" />
        ))}
        <Isolator x={372} y={T - 92} t={26} />
        <Isolator x={418} y={T - 92} t={26} />
        <rect x="463" y={T - 168} width="14" height="168" fill="#5B77A5" />
        {/* Kincir dan panel surya */}
        {[[596, 250], [688, 210]].map(([x, t], i) => (
          <g key={x}>
            <path d={`M${x - 6} ${T}L${x - 3} ${T - t}h6L${x + 6} ${T}Z`} fill="#D7E5FA" />
            {[0, 120, 240].map((r) => (
              <g key={r} transform={`translate(${x} ${T - t}) rotate(${r})`}>
                <g className="jalan-baling" style={{ animationDelay: `${-i * 2}s` }}>
                  <path d="M0 0C10 -20 7 -62 0 -92C-4 -60 -5 -20 0 0Z" fill="#F4F8FF" />
                </g>
              </g>
            ))}
            <circle cx={x} cy={T - t} r="7" fill="#8AB8FF" />
          </g>
        ))}
      </g>

      {/* Transmisi */}
      {menara.map((x) => (
        <Menara key={x} x={x} />
      ))}
      {[[0.7, -92, 0], [0.84, 78, 14], [0.84, -78, 14], [0.97, 64, 26], [0.97, -64, 26]].map(([f, o, b], i) => (
        <path key={i} d={lengkung([[470, T - 168 - b], ...menara.map((x): [number, number] => [x + o, T - 380 * f + 20]), [2085, T - 238 - b]], 58)} stroke="#6F8DBC" strokeWidth="2" fill="none" />
      ))}

      {/* Gardu induk */}
      <g>
        {[2070, 2520].map((x) => (
          <g key={x} stroke="#8FA9CF" strokeWidth="4" fill="none">
            <path d={`M${x} ${T}V${T - 270}M${x + 30} ${T}V${T - 270}`} />
            {[0, 45, 90, 135, 180, 225].map((y, i) => (
              <path key={y} d={i % 2 ? `M${x} ${T - y}l30 -45` : `M${x + 30} ${T - y}l-30 -45`} strokeWidth="2" />
            ))}
          </g>
        ))}
        <path d={`M2070 ${T - 270}H2550M2070 ${T - 252}H2550`} stroke="#8FA9CF" strokeWidth="4" />
        <path d={`M2070 ${T - 270}${Array.from({ length: 24 }, (_, i) => `l20 ${i % 2 ? -18 : 18}`).join("")}`} stroke="#8FA9CF" strokeWidth="2" fill="none" />
        {[2140, 2215].map((x) => (
          <g key={x}>
            <rect x={x - 13} y={T - 74} width="26" height="74" fill="#5B77A5" />
            <Isolator x={x} y={T - 74} t={66} />
          </g>
        ))}
        {/* Trafo */}
        <rect x="2268" y={T - 20} width="164" height="20" fill="#27426E" />
        <rect x="2276" y={T - 104} width="148" height="86" rx="4" fill="#2F6BFF" />
        {[2288, 2306, 2324, 2342, 2360, 2378, 2396].map((x) => (
          <rect key={x} x={x} y={T - 94} width="8" height="66" fill="#1D4FCB" />
        ))}
        <rect x="2430" y={T - 90} width="26" height="62" rx="3" fill="#5B8BFF" />
        <rect x="2244" y={T - 90} width="26" height="62" rx="3" fill="#5B8BFF" />
        <Isolator x={2300} y={T - 104} t={44} />
        <Isolator x={2392} y={T - 104} t={26} />
        <rect x="2326" y={T - 150} width="52" height="22" rx="11" fill="#8AB8FF" />
        <path d={`M2338 ${T - 128}v24M2366 ${T - 128}v24`} stroke="#8AB8FF" strokeWidth="4" />
        <rect x="2590" y={T - 86} width="120" height="86" fill="#1B3157" />
        <rect x="2582" y={T - 98} width="136" height="14" fill="#2A4675" />
        <rect x="2608" y={T - 62} width="30" height="26" fill="#FFD98A" />
        <rect x="2660" y={T - 56} width="28" height="56" fill="#0F2040" />
      </g>

      {/* Jalan dan kawasan */}
      {[-36, 0].map((o) => (
        <path key={o} d={lengkung([[2520, T - 178], ...tiang.map((x): [number, number] => [x + o, T - 222])], 24)} stroke="#6F8DBC" strokeWidth="2" fill="none" />
      ))}
      <Rumah x={2850} />
      <Rumah x={3080} l={92} t={62} lampu={false} />
      <Rumah x={3310} l={124} t={80} />
      <Rumah x={3540} l={96} t={66} />
      {[2830, 3042, 3205, 3292, 3510, 3660].map((x, i) => (
        <g key={x}>
          <rect x={x - 3} y={T - 44} width="6" height="44" fill="#27426E" />
          <ellipse cx={x} cy={T - 62} rx={17 + (i % 3) * 4} ry={30 + (i % 2) * 8} fill={i % 2 ? "#1F6B57" : "#24795F"} />
        </g>
      ))}
      {tiang.map((x) => (
        <Tiang key={x} x={x} />
      ))}

      {/* Pabrik */}
      <g>
        <rect x="3800" y={T - 104} width="80" height="104" rx="4" fill="#3C5F96" />
        <path d={`M3816 ${T - 86}h48M3816 ${T - 70}h48M3816 ${T - 54}h48`} stroke="#27426E" strokeWidth="6" />
        <Isolator x={3830} y={T - 104} t={22} />
        <rect x="3930" y={T - 170} width="600" height="170" fill="#1B3157" />
        <path d={`M3930 ${T - 170}${Array.from({ length: 5 }, () => "l120 -66v66").join("")}`} fill="#2A4675" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`translate(${3944 + i * 120} ${T - 184}) rotate(-28.8)`}>
            <rect width="104" height="9" y="-9" fill="#6DB3FF" />
            <path d="M26 -9v9M52 -9v9M78 -9v9" stroke="#1D4FCB" strokeWidth="2" />
          </g>
        ))}
        <rect x="3952" y={T - 150} width="556" height="150" fill="#0F2040" />
        {/* Panel listrik dan mesin */}
        <rect x="3970" y={T - 122} width="44" height="122" fill="#D7E5FA" />
        <path d={`M3992 ${T - 122}v122M3980 ${T - 100}h7M3998 ${T - 100}h7`} stroke="#5B77A5" strokeWidth="2" />
        {[4090, 4230, 4370].map((x, i) => (
          <g key={x}>
            <rect x={x} y={T - 44} width="92" height="44" fill="#3C5F96" />
            <path d={i % 2 ? `M${x + 24} ${T - 44}v-50l44 -14` : `M${x + 24} ${T - 44}l14 -46l46 22`} stroke="#F0943A" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx={x + 74} cy={T - 24} r="6" fill="#FFD98A" />
          </g>
        ))}
      </g>

      {/* Arus yang mengalir */}
      <path d={utama} stroke="#2F6BFF" strokeWidth="9" opacity="0.35" fill="none" strokeLinejoin="round" />
      <path d={utama} stroke="#8AB8FF" strokeWidth="3.5" fill="none" strokeLinejoin="round" />
      <path d={utama} stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" className="jalan-arus" />
    </svg>
  );
}

export function PerjalananListrik() {
  const { isEn } = useBahasa();
  const L = isEn ? 1 : 0;
  const akar = useRef<HTMLElement>(null);
  const [aktif, setAktif] = useState(0);
  useGulir(akar, (p) => setAktif(Math.round(p * (TAHAP.length - 1))));

  return (
    <ShellSitus>
      <h1 className="sr-only">{isEn ? "How electricity reaches you" : "Perjalanan listrik sampai ke tempat Anda"}</h1>
      <section ref={akar} className="kisah3d relative -mt-[60px] h-[560vh] text-white lg:-mt-[64px]">
        <div className="sticky top-0 h-[100svh] overflow-hidden bg-[linear-gradient(180deg,#0A1734_0%,#1B3C73_24%,#5F7FB6_42%,#E7A77E_56%,#F6C48E_64%)]">
          {/* Bukit jauh bergerak lebih lambat, memberi kedalaman */}
          <svg viewBox="0 0 2600 900" className="jalan-pita absolute top-0 left-0 block max-w-none" aria-hidden>
            {Array.from({ length: 70 }, (_, i) => (
              <circle key={i} cx={(i * 397) % 2600} cy={70 + ((i * 83) % 250)} r={1 + (i % 3) * 0.7} fill="#fff" opacity={0.75 - ((i * 83) % 250) / 380} />
            ))}
            <circle cx="1500" cy="470" r="74" fill="#FFE1B0" />
            {[[240, 250, 1], [760, 330, 0.7], [1180, 230, 0.9], [1820, 300, 1.1], [2320, 240, 0.8]].map(([x, y, k]) => (
              <path key={x} transform={`translate(${x} ${y}) scale(${k})`} d="M0 0h190a22 22 0 0 0 0-44h-22a44 44 0 0 0-82-18a34 34 0 0 0-58 20h-28a21 21 0 0 0 0 42Z" fill="#C9D8F2" opacity="0.28" />
            ))}
            <path d="M0 470C180 400 300 380 480 440S820 500 1010 420S1420 340 1620 430S2020 480 2210 400S2500 400 2600 440V900H0Z" fill="#2B4D82" />
            <path d="M0 520C200 470 420 520 640 490S1060 450 1290 510S1760 520 1980 480S2400 470 2600 510V900H0Z" fill="#1D3863" />
          </svg>
          <Pemandangan />
          <div aria-hidden className="absolute inset-x-0 bottom-0 top-[69%] bg-[#071021]/70 lg:top-[71%]" />
          <div className="ant-section absolute inset-x-0 top-[71%] bottom-0 lg:top-[73.5%]">
            <div className="grid" aria-live="polite">
              {TAHAP.map((x, i) => (
                <div key={x.t[0]} aria-hidden={i !== aktif} className={`kisah3d-bab grid content-start gap-x-14 [grid-area:1/1] lg:grid-cols-[minmax(0,34rem)_minmax(0,30rem)] ${i === aktif ? "kisah3d-bab--aktif" : ""}`}>
                  <div>
                    <p className="text-[16px] font-medium text-[#8AB8FF] sm:text-[18px]">{x.tegangan[L]}</p>
                    <h2 className="mt-1.5 text-[29px] leading-[1.06] font-light tracking-[-0.015em] text-balance sm:text-[44px] lg:text-[52px]">{x.t[L]}</h2>
                  </div>
                  <p className="mt-3 text-[16px] leading-[1.5] text-[#C7DCFA] sm:text-[17px] lg:mt-9">{x.d[L]}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/15" aria-hidden>
            <div className="kisah3d-garis h-full bg-[#8AB8FF]" />
          </div>
        </div>
      </section>

      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="ant-section grid gap-10 lg:grid-cols-12">
          <h2 data-muncul className="u-h3 max-w-[16ch] text-[#0B192F] lg:col-span-5">
            {isEn ? "Where we help along the way" : "Di mana kami membantu"}
          </h2>
          <ul className="lg:col-span-7">
            {TAHAP.map((x) => (
              <li key={x.href} data-muncul className="border-t border-[#0B192F]/12 last:border-b">
                <Link href={x.href} className="group flex items-center justify-between gap-6 py-6 sm:py-7">
                  <span>
                    <span className="block text-[15px] text-[#4A5568]">{x.t[L]}</span>
                    <span className="mt-1 block text-[20px] leading-[1.3] text-[#0B192F] group-hover:text-[#15499A] sm:text-[24px]">{x.bantu[L]}</span>
                  </span>
                  <Panah className="text-[#15499A] transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Ajakan
        judul={isEn ? "Look inside the part that does the hard work" : "Lihat isi bagian yang bekerja paling keras"}
        isi={isEn ? "Open a transformer in 3D and see how it works." : "Buka trafo dalam 3D dan lihat cara kerjanya."}
        href="/di-dalam-trafo"
        tombol={isEn ? "Open the transformer" : "Buka trafonya"}
        foto="/assets/judul/pemeliharaan.jpg"
      />
    </ShellSitus>
  );
}
