/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useBahasa } from "./BahasaContext";
import type { ProyekItem } from "./data";
import { DARATAN, PETA_L, PETA_T, TETANGGA } from "./peta-data";
import { WILAYAH } from "./wilayah";

/** Perbesaran saat sebuah daerah dipilih, dan batas zoom (1 = seluruh Indonesia pas di bingkai). */
const ZOOM_DAERAH = 3.6;
const ZOOM_MAKS = 7;
type Pandangan = { cx: number; cy: number; z: number };
const UTUH: Pandangan = { cx: PETA_L / 2, cy: PETA_T / 2, z: 1 };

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
  const [lihat, setLihat] = useState<Pandangan>(UTUH);
  const [ukuran, setUkuran] = useState({ w: PETA_L, h: PETA_T });
  const [diseret, setDiseret] = useState(false);
  const wadah = useRef<SVGSVGElement>(null);
  const jari = useRef(new Map<number, { x: number; y: number }>());
  const bergeser = useRef(false);
  const awalSentuh = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    const ukur = () => el.clientWidth && setUkuran({ w: el.clientWidth, h: el.clientHeight });
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pas = Math.min(ukuran.w / PETA_L, ukuran.h / PETA_T);
  /** Jaga agar peta tidak bisa hilang dari bingkai. */
  const batasi = (v: Pandangan): Pandangan => {
    const z = Math.min(ZOOM_MAKS, Math.max(1, v.z));
    const sumbu = (c: number, panjang: number, bingkai: number) => {
      const separuh = bingkai / (pas * z) / 2;
      return separuh * 2 >= panjang ? panjang / 2 : Math.min(panjang - separuh, Math.max(separuh, c));
    };
    return { cx: sumbu(v.cx, PETA_L, ukuran.w), cy: sumbu(v.cy, PETA_T, ukuran.h), z };
  };
  const v = batasi(lihat);
  const k = pas * v.z;
  const tx = ukuran.w / 2 - v.cx * k;
  const ty = ukuran.h / 2 - v.cy * k;

  const pilihDaerah = (id: string) => {
    const w = wilayah.find((x) => x.id === id);
    if (!w) return;
    setPilih(id);
    setLihat({ cx: w.x, cy: w.y, z: ZOOM_DAERAH });
  };
  const utuh = () => {
    setPilih(null);
    setLihat(UTUH);
  };
  /** Zoom dengan titik di bawah kursor atau jari tetap di tempatnya. */
  const zoomDi = (asal: Pandangan, faktor: number, px: number, py: number): Pandangan => {
    const a = batasi(asal);
    const z = Math.min(ZOOM_MAKS, Math.max(1, a.z * faktor));
    const dx = px - ukuran.w / 2;
    const dy = py - ukuran.h / 2;
    return batasi({ cx: a.cx + dx / (pas * a.z) - dx / (pas * z), cy: a.cy + dy / (pas * a.z) - dy / (pas * z), z });
  };
  const tombolZoom = (faktor: number) => setLihat((l) => zoomDi(l, faktor, ukuran.w / 2, ukuran.h / 2));

  const turun = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    jari.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (jari.current.size === 1) {
      bergeser.current = false;
      awalSentuh.current = { x: e.clientX, y: e.clientY };
    }
  };
  const gerak = (e: React.PointerEvent<SVGSVGElement>) => {
    const lama = jari.current.get(e.pointerId);
    if (!lama) return;
    const kini = { x: e.clientX, y: e.clientY };
    if (!bergeser.current && jari.current.size === 1) {
      // Gerakan kecil dianggap ketukan, bukan geseran.
      if (Math.hypot(kini.x - awalSentuh.current.x, kini.y - awalSentuh.current.y) < 5) return;
    }
    if (!bergeser.current) {
      bergeser.current = true;
      setDiseret(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (jari.current.size === 1) {
      const dx = kini.x - lama.x;
      const dy = kini.y - lama.y;
      setLihat((l) => {
        const a = batasi(l);
        return batasi({ ...a, cx: a.cx - dx / (pas * a.z), cy: a.cy - dy / (pas * a.z) });
      });
    } else {
      const lain = [...jari.current].find(([id]) => id !== e.pointerId)?.[1];
      if (lain) {
        const r = e.currentTarget.getBoundingClientRect();
        const faktor = Math.hypot(kini.x - lain.x, kini.y - lain.y) / Math.max(1, Math.hypot(lama.x - lain.x, lama.y - lain.y));
        setLihat((l) => zoomDi(l, faktor, (kini.x + lain.x) / 2 - r.left, (kini.y + lain.y) / 2 - r.top));
      }
    }
    jari.current.set(e.pointerId, kini);
  };
  const lepas = (e: React.PointerEvent<SVGSVGElement>) => {
    jari.current.delete(e.pointerId);
    if (jari.current.size === 0) setDiseret(false);
  };

  if (!aktif) return null;

  return (
    <section className="ant-section ant-mb" aria-labelledby="judul-peta">
      <div className="grid gap-4 border-t border-[#15499A]/16 pt-[24px] lg:grid-cols-12">
        <h2 id="judul-peta" data-muncul className="u-h3 text-[#0B192F] lg:col-span-6">
          {isEn ? "Where we have worked" : "Jangkauan proyek kami"}
        </h2>
        <p className="text-[16px] leading-[1.5] text-[#243247] lg:col-span-4 lg:col-start-9">
          {isEn ? "Some of our projects. Drag the map or pick a region." : "Sebagian proyek kami di seluruh Indonesia. Geser peta atau pilih daerah."}
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:mt-14 lg:grid-cols-12 lg:gap-x-12">
        <div className="min-w-0 lg:col-span-8">
          <div className="relative">
            <svg
              ref={wadah}
              viewBox={`0 0 ${ukuran.w} ${ukuran.h}`}
              className="mf-peta block h-[300px] w-full overflow-hidden rounded-[14px] sm:h-[380px] lg:h-[440px]"
              data-seret={diseret ? "" : undefined}
              onPointerDown={turun}
              onPointerMove={gerak}
              onPointerUp={lepas}
              onPointerCancel={lepas}
              onPointerLeave={(e) => !bergeser.current && lepas(e)}
              onDoubleClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                const px = e.clientX - r.left;
                const py = e.clientY - r.top;
                setLihat((l) => zoomDi(l, 1.8, px, py));
              }}
              aria-hidden
            >
              <g className="mf-peta-darat" style={{ transform: `translate(${tx}px, ${ty}px) scale(${k})` }}>
                <path d={TETANGGA} fill="#e6eaf0" />
                <path d={DARATAN} fill="#c3d2e8" />
              </g>
              {wilayah.map((w) => {
                const terpilih = w.id === pilih;
                return (
                  <g
                    key={w.id}
                    className="mf-peta-titik"
                    data-aktif={terpilih ? "" : undefined}
                    style={{ transform: `translate(${w.x * k + tx}px, ${w.y * k + ty}px)` }}
                    onClick={() => !bergeser.current && pilihDaerah(w.id)}
                  >
                    <circle r="18" fill="transparent" />
                    <circle className="mf-peta-cincin" r="15" />
                    <circle className="mf-peta-inti" r="6.5" />
                    {(terpilih || v.z >= 5) && (
                      <text className="mf-peta-nama" y="-16" textAnchor="middle">
                        {isEn ? w.en : w.nama}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
            <div className="absolute right-3 bottom-3 flex overflow-hidden rounded-[10px] bg-white text-[#0B192F] shadow-[0_2px_10px_rgba(11,25,47,0.16)]">
              {v.z > 1.01 && (
                <button type="button" onClick={utuh} className="h-11 border-r border-[#0B192F]/10 px-3.5 text-[14px] font-medium hover:bg-[#f1f5fb]">
                  {isEn ? "All of Indonesia" : "Seluruh Indonesia"}
                </button>
              )}
              <button type="button" onClick={() => tombolZoom(1 / 1.7)} disabled={v.z <= 1.01} aria-label={isEn ? "Zoom out" : "Perkecil peta"} className="h-11 w-11 border-r border-[#0B192F]/10 text-[20px] hover:bg-[#f1f5fb] disabled:text-[#0B192F]/30">
                −
              </button>
              <button type="button" onClick={() => tombolZoom(1.7)} disabled={v.z >= ZOOM_MAKS - 0.01} aria-label={isEn ? "Zoom in" : "Perbesar peta"} className="h-11 w-11 text-[20px] hover:bg-[#f1f5fb] disabled:text-[#0B192F]/30">
                +
              </button>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-1" role="group" aria-label={isEn ? "Region" : "Daerah"}>
            {wilayah.map((w) => (
              <button
                key={w.id}
                type="button"
                aria-pressed={w.id === aktif.id}
                onClick={() => pilihDaerah(w.id)}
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
