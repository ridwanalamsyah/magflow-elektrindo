"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { LABEL_MODE_3D, TITIK_3D, type Mode3D } from "./data3d";

/**
 * Kartu3D: Kartu interaktif dengan elevasi halus 2px saat hover/sentuh sesuai taste-skill & anti-slop.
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
      className={`relative transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-[#15499A]/40 active:-translate-y-0.5 ${className}`}
    >
      {children}
    </div>
  );
}

export type { Mode3D } from "./data3d";

const AtapSurya3D = dynamic(() => import("./AtapSurya3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-transparent">
      <span className="h-5 w-5 animate-spin border-2 border-[#8AB8FF]/30 border-t-[#8AB8FF]" />
    </div>
  ),
});

const Adegan3D = dynamic(() => import("./Adegan3D"), {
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
 * Gardu3DInteraktif:
 * Panggung WebGL X-Ray bergaya ON.Energy yang menyatu mulus ke permukaan halaman tanpa kotak berlapis:
 * - `varian="panggung"`: Panggung lebar penuh (Beranda) dengan kartu telemetri sudut melayang di desktop (`lg:`) & bertumpuk rapi di HP.
 * - `varian="hero"`: Panggung menyatu di kolom hero (`/layanan`, `/tc`) atau modul Cirata (`hanyaMode="plts"`).
 */
export function Gardu3DInteraktif({
  isEn = false,
  modeAwal = "gardu",
  hanyaMode,
  varian = "hero",
}: {
  isEn?: boolean;
  modeAwal?: Mode3D;
  hanyaMode?: Mode3D;
  varian?: "panggung" | "hero";
}) {
  const modeTerkunci = hanyaMode ?? null;
  const [modeInternal, setModeInternal] = useState<Mode3D>(modeTerkunci ?? modeAwal);
  const mode: Mode3D = modeTerkunci ?? modeInternal;

  const daftar = TITIK_3D[mode];
  const [fokusKameraId, setFokusKameraId] = useState<string | null>(null);
  const [spekId, setSpekId] = useState<string>(daftar[0]?.id ?? "");
  const [xray, setXray] = useState(true);
  const [orbitSentuh, setOrbitSentuh] = useState(false);

  useEffect(() => {
    setFokusKameraId(null);
    setSpekId(TITIK_3D[mode][0]?.id ?? "");
  }, [mode]);

  const L = isEn ? 1 : 0;
  const indeksSpek = Math.max(
    0,
    daftar.findIndex((x) => x.id === spekId),
  );
  const spekAktif = daftar[indeksSpek] ?? daftar[0];

  function pilihTitik(idBaru: string | null) {
    if (!idBaru) {
      setFokusKameraId(null);
      return;
    }
    setSpekId(idBaru);
    setFokusKameraId((prev) => (prev === idBaru ? null : idBaru));
  }

  function geserSpek(arah: -1 | 1) {
    const nextIdx = (indeksSpek + arah + daftar.length) % daftar.length;
    const item = daftar[nextIdx];
    if (!item) return;
    setSpekId(item.id);
    setFokusKameraId(item.id);
  }

  const panggungLebar = varian === "panggung";

  return (
    <div className="relative text-white">
      {/* Bilah Kendali CAD Atas — Menyatu dengan permukaan tanpa bingkai ganda */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/14 pb-3">
        {!modeTerkunci ? (
          <div
            role="tablist"
            aria-label={isEn ? "3D engineering stage" : "Panggung rekayasa 3D"}
            className="ant-no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto"
          >
            {(Object.keys(LABEL_MODE_3D) as Mode3D[]).map((m) => {
              const aktif = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={aktif}
                  onClick={() => setModeInternal(m)}
                  className={`min-h-[40px] shrink-0 border px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                    aktif
                      ? "border-[#8AB8FF]/70 bg-[#15499A] text-white"
                      : "border-white/14 bg-white/[0.03] text-white/72 hover:border-white/30 hover:text-white"
                  }`}
                >
                  {isEn ? LABEL_MODE_3D[m].en : LABEL_MODE_3D[m].id}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2 w-2 animate-pulse bg-[#8AB8FF]" aria-hidden="true" />
            <span className="text-[11.5px] font-semibold tracking-[0.12em] text-[#8AB8FF] uppercase">
              {LABEL_MODE_3D[mode].kode}
            </span>
            <span className="hidden text-[12.5px] text-white/70 sm:inline">
              · {LABEL_MODE_3D[mode].sub[L]}
            </span>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-pressed={xray}
            onClick={() => setXray((v) => !v)}
            className={`min-h-[40px] border px-3 text-[11.5px] font-semibold tracking-[0.08em] uppercase transition-colors ${
              xray
                ? "border-[#8AB8FF]/75 bg-[#8AB8FF]/18 text-[#CFE3FF]"
                : "border-white/16 bg-white/[0.03] text-white/68 hover:text-white"
            }`}
          >
            {xray ? "X-Ray: ON" : "X-Ray: OFF"}
          </button>

          <button
            type="button"
            aria-pressed={orbitSentuh}
            onClick={() => setOrbitSentuh((v) => !v)}
            className={`min-h-[40px] border px-2.5 text-[11.5px] font-medium transition-colors md:hidden ${
              orbitSentuh
                ? "border-white bg-white text-[#0B1A33]"
                : "border-white/16 bg-white/[0.03] text-white/75"
            }`}
          >
            {orbitSentuh ? (isEn ? "Lock Scroll" : "Kunci Putar") : "360°"}
          </button>
        </div>
      </div>

      {/* Panggung Utama WebGL Transparan + Kisi CAD Radial ON.Energy */}
      <div
        className={`on-3d-stage relative w-full overflow-hidden ${
          panggungLebar
            ? "h-[320px] sm:h-[430px] lg:h-[520px]"
            : "h-[300px] sm:h-[360px] lg:h-[400px]"
        }`}
      >
        <div aria-hidden="true" className="on-cad-grid pointer-events-none absolute inset-0" />
        <PenandaSudutCad />

        {/* Label Koordinat Teknis Kiri Atas */}
        <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2 text-[11px] tracking-[0.1em] text-white/62 uppercase">
          <span className="inline-block h-1.5 w-1.5 bg-[#8AB8FF]" />
          <span>{LABEL_MODE_3D[mode].kode} · CAD LIVE</span>
        </div>

        <Adegan3D
          mode={mode}
          isEn={isEn}
          xray={xray}
          orbitSentuh={orbitSentuh}
          aktifId={fokusKameraId}
          onPilih={pilihTitik}
        />

        {/* Kartu Telemetri Sudut Melayang (Khusus Desktop Panggung Lebar Beranda — 1:1 ON.Energy) */}
        {panggungLebar && spekAktif && (
          <div className="hidden lg:absolute lg:right-4 lg:bottom-4 lg:z-20 lg:block lg:w-[352px] lg:border lg:border-[#8AB8FF]/35 lg:bg-[#071326]/92 lg:p-4 lg:backdrop-blur-md">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-[0.1em] text-[#8AB8FF] uppercase">
              <span>{spekAktif.kode}</span>
              <span className="text-white/55 tabular-nums">
                {String(indeksSpek + 1).padStart(2, "0")} / {String(daftar.length).padStart(2, "0")}
              </span>
            </div>
            <p className="mt-1.5 text-[15.5px] leading-snug font-semibold text-white">
              {spekAktif.judul[L]}
            </p>
            <div className="mt-2 inline-flex items-center gap-2 border border-[#8AB8FF]/28 bg-[#15499A]/28 px-2.5 py-1 text-[12px] font-medium text-[#CFE3FF] tabular-nums rounded-[6px]">
              <span>{spekAktif.metrik[L]}</span>
            </div>
            <p className="mt-2.5 text-[12.5px] leading-[1.5] text-white/76">{spekAktif.isi[L]}</p>
            <div className="mt-3 flex items-center justify-between border-t border-white/12 pt-2.5 text-[11.5px] text-white/62">
              <span className="truncate pr-2">{spekAktif.alat}</span>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => geserSpek(-1)}
                  aria-label={isEn ? "Previous subsystem" : "Subsistem sebelumnya"}
                  className="rounded-[14px] overflow-hidden grid size-7 place-items-center border border-white/18 text-white/80 transition-colors hover:border-white hover:bg-[#15499A] hover:text-white"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => geserSpek(1)}
                  aria-label={isEn ? "Next subsystem" : "Subsistem berikutnya"}
                  className="rounded-[14px] overflow-hidden grid size-7 place-items-center border border-white/18 text-white/80 transition-colors hover:border-white hover:bg-[#15499A] hover:text-white"
                >
                  →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bilah Pemilih Subsistem 01–04 (Sinkron 2 Arah dengan Pin 3D) */}
      <div className="grid grid-cols-2 border-t border-l border-white/14 sm:grid-cols-4">
        {daftar.map((t, idx) => {
          const dipilih = spekAktif?.id === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSpekId(t.id);
                setFokusKameraId((prev) => (prev === t.id ? null : t.id));
              }}
              className={`flex min-h-[46px] items-center gap-2.5 border-r border-b border-white/14 px-3 py-2 text-left transition-colors ${
                dipilih
                  ? "bg-[#15499A]/38 text-white"
                  : "bg-white/[0.02] text-white/70 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              <span
                className={`grid size-5 shrink-0 place-items-center text-[10.5px] font-semibold tabular-nums ${
                  dipilih ? "bg-white text-[#0B1A33]" : "border border-white/25 text-white/75"
                }`}
              >
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span className="truncate text-[12px] font-medium">{t.judul[L]}</span>
            </button>
          );
        })}
      </div>

      {/* Panel Telemetri Terpadu di Bawah Kanvas (Selalu tampil di HP/Tablet & pada Varian Hero agar 3D tidak tertutup) */}
      {spekAktif && (
        <div
          className={`border-x border-b border-white/14 bg-[#071326]/85 p-4 ${
            panggungLebar ? "lg:hidden" : ""
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.1em] text-[#8AB8FF] uppercase">
              <span>{spekAktif.kode}</span>
              <span className="text-white/40">·</span>
              <span className="text-white/70">{spekAktif.alat}</span>
            </div>
            <span className="border border-[#8AB8FF]/30 bg-[#15499A]/28 px-2 py-0.5 text-[11.5px] font-medium text-[#CFE3FF] tabular-nums rounded-[6px]">
              {spekAktif.metrik[L]}
            </span>
          </div>
          <div className="mt-2 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[14.5px] font-semibold text-white">{spekAktif.judul[L]}</p>
              <p className="mt-1 text-[13px] leading-[1.5] text-white/76">{spekAktif.isi[L]}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1 pt-0.5">
              <button
                type="button"
                onClick={() => geserSpek(-1)}
                aria-label={isEn ? "Previous subsystem" : "Subsistem sebelumnya"}
                className="rounded-[14px] overflow-hidden grid size-9 place-items-center border border-white/18 text-white/85 active:bg-[#15499A]"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => geserSpek(1)}
                aria-label={isEn ? "Next subsystem" : "Subsistem berikutnya"}
                className="rounded-[14px] overflow-hidden grid size-9 place-items-center border border-white/18 text-white/85 active:bg-[#15499A]"
              >
                →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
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
            <span className="inline-block h-1.5 w-1.5 animate-pulse bg-[#8AB8FF]" />
            <span>{isEn ? "X-RAY ROOFTOP DIGITAL TWIN" : "DIGITAL TWIN 3D ATAP INDUSTRI"}</span>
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
