"use client";

import { useEffect, useState } from "react";

/* Bagian footer yang bergerak: kabel transmisi beraliran arus dan jam Bandung. */

const MENARA = [170, 720, 1270];
const LENGAN = [
  { dx: 36, y: 44 },
  { dx: 28, y: 70 },
];

function lengkung(x1: number, y1: number, x2: number, y2: number, kendur = 26) {
  const mx = (x1 + x2) / 2;
  return `M${x1} ${y1} Q${mx} ${Math.max(y1, y2) + kendur} ${x2} ${y2}`;
}

function Menara({ cx }: { cx: number }) {
  const kaki = 150;
  const garis: string[] = [
    `M${cx - 24} ${kaki} L${cx - 7} 30 L${cx} 14 L${cx + 7} 30 L${cx + 24} ${kaki}`,
    `M${cx - 38} 44 L${cx + 38} 44`,
    `M${cx - 30} 70 L${cx + 30} 70`,
    `M${cx - 38} 44 L${cx - 9} 34 M${cx + 38} 44 L${cx + 9} 34`,
    `M${cx - 30} 70 L${cx - 11} 60 M${cx + 30} 70 L${cx + 11} 60`,
  ];
  // Rangka zig-zag badan menara
  const tingkat = [30, 44, 70, 98, 124, 150];
  for (let i = 0; i < tingkat.length - 1; i++) {
    const ya = tingkat[i];
    const yb = tingkat[i + 1];
    const lebar = (y: number) => 7 + ((y - 30) / (kaki - 30)) * 17;
    garis.push(`M${cx - lebar(ya)} ${ya} L${cx + lebar(yb)} ${yb} M${cx + lebar(ya)} ${ya} L${cx - lebar(yb)} ${yb}`);
  }
  return (
    <g className="mf-menara">
      <path d={garis.join(" ")} />
      {LENGAN.flatMap((l) => [
        <circle key={`${l.y}-k`} cx={cx - l.dx} cy={l.y + 5} r="2.4" />,
        <circle key={`${l.y}-n`} cx={cx + l.dx} cy={l.y + 5} r="2.4" />,
      ])}
    </g>
  );
}

export function KabelListrik() {
  const kabel: string[] = [];
  for (const l of LENGAN) {
    for (const sisi of [-1, 1]) {
      const titik = MENARA.map((cx) => cx + sisi * l.dx);
      const y = l.y + 5;
      kabel.push(lengkung(-40, y + 6, titik[0], y, 14));
      for (let i = 0; i < titik.length - 1; i++) kabel.push(lengkung(titik[i], y, titik[i + 1], y));
      kabel.push(lengkung(titik[titik.length - 1], y, 1480, y + 6, 14));
    }
  }
  return (
    <div aria-hidden className="mf-kabel">
      <svg viewBox="0 0 1440 150" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
        <g className="mf-kabel-garis">
          {kabel.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        {MENARA.map((cx) => (
          <Menara key={cx} cx={cx} />
        ))}
        <g className="mf-kabel-arus">
          {kabel.map((d, i) => (
            <path
              key={i}
              d={d}
              pathLength={100}
              style={{ animationDelay: `${-((i * 0.53) % 2.4)}s`, animationDuration: `${1.8 + (i % 3) * 0.35}s` }}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}

export function JamBandung() {
  const [jam, setJam] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
    const tik = () => setJam(fmt.format(new Date()).replace(".", ":"));
    tik();
    const t = window.setInterval(tik, 15000);
    return () => window.clearInterval(t);
  }, []);
  return (
    <span className="inline-flex items-center gap-2">
      <span className="mf-titik-hidup" aria-hidden />
      Bandung {jam && <span className="tabular-nums">{jam} WIB</span>}
    </span>
  );
}
