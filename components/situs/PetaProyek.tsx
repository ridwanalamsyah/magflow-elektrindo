/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useBahasa } from "./BahasaContext";
import type { ProyekItem } from "./data";
import { DARATAN, PETA_L, PETA_T, TETANGGA } from "./peta-data";
import { WILAYAH } from "./wilayah";

/** Perbesaran di HP: titik terpilih digeser ke tengah peta. */
const PERBESAR = 2.7;

export function PetaProyek({ proyekList }: { proyekList: ProyekItem[] }) {
  const { isEn } = useBahasa();
  const wilayah = useMemo(
    () =>
      WILAYAH.map((w) => ({ ...w, proyek: proyekList.filter((p) => p.wilayah === w.id) }))
        .filter((w) => w.proyek.length > 0)
        .sort((a, b) => b.proyek.length - a.proyek.length || a.x - b.x),
    [proyekList],
  );
  const [pilih, setPilih] = useState<string | null>(null);
  const aktif = wilayah.find((w) => w.id === pilih) ?? wilayah[0];
  if (!aktif) return null;

  return (
    <section className="ant-section ant-mb" aria-labelledby="judul-peta">
      <div className="grid gap-4 border-t border-[#15499A]/16 pt-[24px] lg:grid-cols-12">
        <h2 id="judul-peta" data-muncul className="u-h3 text-[#0B192F] lg:col-span-6">
          {isEn ? "Where we have worked" : "Di mana kami bekerja"}
        </h2>
        <p className="text-[16px] leading-[1.5] text-[#243247] lg:col-span-4 lg:col-start-9">
          {isEn ? "Some of our projects. Pick a region to see the work." : "Sebagian proyek kami. Pilih daerahnya untuk melihat pekerjaannya."}
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:mt-14 lg:grid-cols-12 lg:gap-x-12">
        <div className="min-w-0 lg:col-span-8">
          <svg
            viewBox={`0 0 ${PETA_L} ${PETA_T}`}
            preserveAspectRatio="xMidYMid slice"
            className="mf-peta block h-[230px] w-full overflow-hidden rounded-[14px] sm:h-auto sm:rounded-none"
            style={{ "--zx": PETA_L / 2 - aktif.x * PERBESAR, "--zy": PETA_T / 2 - aktif.y * PERBESAR, "--zs": PERBESAR } as React.CSSProperties}
            aria-hidden
          >
            <g className="mf-peta-darat">
              <path d={TETANGGA} fill="#eef1f5" />
              <path d={DARATAN} fill="#cdd9ea" />
            </g>
            {wilayah.map((w) => (
              <g
                key={w.id}
                className="mf-peta-titik"
                data-aktif={w.id === aktif.id ? "" : undefined}
                style={{ "--x": w.x, "--y": w.y } as React.CSSProperties}
                onClick={() => setPilih(w.id)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setPilih(w.id)}
              >
                <circle r="16" fill="transparent" />
                <circle className="mf-peta-cincin" r="13" />
                <circle className="mf-peta-inti" r="5.5" />
              </g>
            ))}
          </svg>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-1" role="group" aria-label={isEn ? "Region" : "Daerah"}>
            {wilayah.map((w) => (
              <button
                key={w.id}
                type="button"
                aria-pressed={w.id === aktif.id}
                onClick={() => setPilih(w.id)}
                className={`min-h-[44px] border-b-2 text-[15px] font-medium transition-colors ${w.id === aktif.id ? "border-[#15499A] text-[#0B192F]" : "border-transparent text-[#4A5568] hover:text-[#0B192F]"}`}
              >
                {isEn ? w.en : w.nama} <span className="text-[13px] font-normal text-[#4A5568] tabular-nums">{w.proyek.length}</span>
              </button>
            ))}
          </div>
        </div>

        <ul key={aktif.id} className="mf-peta-daftar lg:col-span-4 lg:max-h-[420px] lg:overflow-y-auto" aria-live="polite">
          {aktif.proyek.map((p) => {
            const t = isEn ? p.enText : p.idText;
            return (
              <li key={p.id} className="border-b border-[#0B192F]/10 last:border-b-0">
                <Link href={`/proyek/${p.id}`} className="group flex items-center gap-4 py-3">
                  <img src={p.img} alt="" width={160} height={120} loading="lazy" className="h-[66px] w-[88px] shrink-0 rounded-[8px] object-cover" />
                  <span className="min-w-0">
                    <span className="block text-[15.5px] leading-[1.35] font-medium text-[#0B192F] group-hover:text-[#15499A]">{t.title}</span>
                    <span className="mt-0.5 block text-[13px] text-[#4A5568]">
                      {p.client} · {p.year}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
