"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ubahState23 } from "@/lib/fase23/store";
import { OdometerAngka, PilSegmenSpring } from "@/components/ui-moments";
import { PanelSurya3D } from "./Panggung3D";
import { type Lang, WA_NUMBER, WILAYAH_PSH } from "./data";

type SystemType = "ongrid" | "hybrid" | "offgrid";

const DEFAULT_PRICES: Record<SystemType, number> = {
  ongrid: 11,
  hybrid: 15,
  offgrid: 18,
};

function formatRpCompact(n: number): string {
  const num = Number.isFinite(n) ? Math.round(n) : 0;
  const abs = Math.abs(num);
  if (abs >= 1e9) return `Rp ${(num / 1e9).toFixed(1)} M`;
  if (abs >= 1e6) return `Rp ${(num / 1e6).toFixed(1)} jt`;
  return `Rp ${num.toLocaleString("id-ID")}`;
}

export function KalkulatorPltsEnterprise({
  lang,
  tanpaHeader = false,
}: {
  lang: Lang;
  tanpaHeader?: boolean;
}) {
  const isEn = lang === "en";

  const [kwhHari, setKwhHari] = useState(60);
  const [tagihan, setTagihan] = useState("");
  const [tarifMode, setTarifMode] = useState("1441");
  const [tarifCustom, setTarifCustom] = useState(1441);
  const [luasAtap, setLuasAtap] = useState(80);
  const [wpMode, setWpMode] = useState("550");
  const [wpCustom, setWpCustom] = useState(550);
  const [psh, setPsh] = useState(4.5);
  const [sysType, setSysType] = useState<SystemType>("hybrid");
  const [showAdv, setShowAdv] = useState(false);
  const [effPct, setEffPct] = useState(85);
  const [bufferPct, setBufferPct] = useState(25);
  const [hargaKwpJuta, setHargaKwpJuta] = useState(15);
  const [eskalasiPct, setEskalasiPct] = useState(5);
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);
  const [prospekTerkirim, setProspekTerkirim] = useState(false);
  const [nomorPenawaran, setNomorPenawaran] = useState<string | null>(null);
  const [mengirimProspek, setMengirimProspek] = useState(false);

  const tarif = tarifMode === "custom" ? Math.max(tarifCustom, 1) : Number(tarifMode);
  const wp = wpMode === "custom" ? Math.max(wpCustom, 1) : Number(wpMode);

  const hasil = useMemo(() => {
    const kwh = Math.max(kwhHari, 0);
    const eff = Math.min(99, Math.max(1, effPct)) / 100;
    const buf = Math.min(100, Math.max(0, bufferPct)) / 100;
    const wpKwp = wp / 1000;
    const hargaKwp = Math.max(hargaKwpJuta, 0) * 1e6;
    const eskalasi = Math.max(eskalasiPct, 0) / 100;

    const energiKotor = kwh > 0 ? kwh / eff : 0;
    const kwpMinimum = psh > 0 ? energiKotor / psh : 0;
    const kwpTarget = kwpMinimum * (1 + buf);
    const nPanel = kwpTarget > 0 && wpKwp > 0 ? Math.ceil(kwpTarget / wpKwp) : 0;
    const kwpActual = nPanel * wpKwp;

    const produksiBersih = kwpActual * psh * eff;
    const produksiTahunan = produksiBersih * 365;
    const biayaInvestasi = kwpActual * hargaKwp;
    const hematTahun1 = produksiTahunan * tarif;
    const roi = hematTahun1 > 0 ? biayaInvestasi / hematTahun1 : null;

    let totalHemat = 0;
    let kumulatif = -biayaInvestasi;
    let breakeven: number | null = null;
    const hematPerTahun: number[] = [];

    for (let yr = 1; yr <= 10; yr++) {
      const h = produksiTahunan * tarif * Math.pow(1 + eskalasi, yr - 1);
      totalHemat += h;
      const sebelum = kumulatif;
      kumulatif += h;
      if (breakeven === null && h > 0 && kumulatif >= 0) {
        breakeven = yr - 1 + (0 - sebelum) / h;
      }
      hematPerTahun.push(h);
    }

    const netProfit10 = totalHemat - biayaInvestasi;
    const returnPct10 = biayaInvestasi > 0 ? Math.round((totalHemat / biayaInvestasi) * 100) : 0;
    const kebutuhanTahunan = kwh * 365;
    const coveragePct =
      kebutuhanTahunan > 0 ? Math.min(Math.round((produksiTahunan / kebutuhanTahunan) * 100), 100) : 0;
    const co2Ton = (produksiTahunan * 0.87) / 1000;
    const maxPanelByRoof = luasAtap > 0 ? Math.floor(luasAtap / 3.5) : 0;
    const roofWarning = luasAtap > 0 && maxPanelByRoof > 0 && nPanel > maxPanelByRoof;

    return {
      nPanel,
      kwpActual,
      produksiBersih,
      biayaInvestasi,
      hematTahun1,
      roi,
      totalHemat,
      netProfit10,
      returnPct10,
      breakeven,
      hematPerTahun,
      coveragePct,
      co2Ton,
      maxPanelByRoof,
      roofWarning,
    };
  }, [kwhHari, effPct, bufferPct, wp, psh, hargaKwpJuta, eskalasiPct, tarif, luasAtap]);

  function ubahSistem(type: SystemType) {
    setSysType(type);
    setHargaKwpJuta(DEFAULT_PRICES[type]);
    setProspekTerkirim(false);
  }

  function ubahTagihan(raw: string) {
    setTagihan(raw);
    const val = Number(raw);
    if (Number.isFinite(val) && val > 0) {
      const kwh = Math.round((val / Math.max(tarif, 1) / 30) * 10) / 10;
      setKwhHari(kwh);
      setProspekTerkirim(false);
    }
  }

  function resetSemua() {
    setKwhHari(60);
    setTagihan("");
    setTarifMode("1441");
    setTarifCustom(1441);
    setLuasAtap(80);
    setWpMode("550");
    setWpCustom(550);
    setPsh(4.5);
    setSysType("hybrid");
    setEffPct(85);
    setBufferPct(25);
    setHargaKwpJuta(15);
    setEskalasiPct(5);
    setProspekTerkirim(false);
  }

  async function kirimKePipelineKantor() {
    setMengirimProspek(true);
    const namaWilayah = WILAYAH_PSH.find((w) => w.psh === psh)?.labelId ?? `PSH ${psh}`;
    const peluang = `PLTS ${sysType.toUpperCase()} ${hasil.kwpActual.toFixed(1)} kWp (${namaWilayah})`;
    const nilai = Math.round(hasil.biayaInvestasi);
    const nilaiTeks = formatRpCompact(hasil.biayaInvestasi);
    const catatan = `Dari Kalkulator PLTS Website: ${kwhHari} kWh/hari, ${hasil.nPanel} panel ${wp} Wp, ROI ${
      hasil.roi ? `${hasil.roi.toFixed(1)} thn` : "N/A"
    }.`;

    let nomor: string | null = null;
    try {
      const res = await fetch("/api/publik/prospek", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ peluang, nilai, nilaiTeks, catatan }),
      });
      if (res.ok) {
        const body = (await res.json()) as { nomor?: string };
        if (body.nomor) nomor = body.nomor;
      }
    } catch {
      // Tetap simpan ke cache lokal bila offline
    }

    ubahState23((s) => ({
      ...s,
      pipeline: [
        {
          id: nomor ? `pl-${nomor}` : `pl-web-${Date.now()}`,
          peluang,
          nilai,
          nilaiTeks,
          tahap: "Prospek",
          status: "Baru",
          catatan: nomor ? `[${nomor}] ${catatan}` : catatan,
        },
        ...s.pipeline,
      ],
    }));
    setNomorPenawaran(nomor);
    setProspekTerkirim(true);
    setMengirimProspek(false);
  }

  const maxBar = Math.max(...hasil.hematPerTahun, 1);
  const breakYear = hasil.breakeven ? Math.ceil(hasil.breakeven) : -1;

  const waQuery = encodeURIComponent(
    isEn
      ? `Hello PT. Magflow Elektrindo Persada, I calculated a ${hasil.kwpActual.toFixed(2)} kWp (${sysType.toUpperCase()}, ${hasil.nPanel} panels × ${wp} Wp) solar PV estimate with ${formatRpCompact(hasil.biayaInvestasi)} budget. Could we schedule a consultation?`
      : `Halo PT. Magflow Elektrindo Persada, saya menghitung estimasi PLTS ${hasil.kwpActual.toFixed(2)} kWp (${sysType.toUpperCase()}, ${hasil.nPanel} panel × ${wp} Wp) dengan estimasi investasi ${formatRpCompact(hasil.biayaInvestasi)}. Mohon bantu konsultasi & survei lokasi.`,
  );

  return (
    <section id="kalkulator-plts" className="bg-white px-6 py-10 lg:px-8 lg:py-12">
      <div className="mx-auto max-w-6xl">
        {!tanpaHeader ? (
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#0B2D6B]">
                {isEn ? "Interactive Sizing Tool" : "Kalkulator Estimasi PLTS"}
              </p>
              <h2 className="mt-1.5 text-2xl leading-[1.15] font-semibold tracking-[-0.025em] text-zinc-950 sm:text-3xl">
                {isEn ? "Estimate your solar PV capacity & ROI" : "Hitung kapasitas dan balik modal PLTS Anda"}
              </h2>
              <p className="mt-2 text-sm leading-[1.5] text-zinc-600">
                {isEn
                  ? "Model daily kWh consumption, regional irradiance, and tariff escalation for a transparent 10-year financial projection."
                  : "Simulasikan konsumsi harian, radiasi surya wilayah, dan tipe sistem untuk melihat kapasitas panel, biaya investasi, serta proyeksi 10 tahun."}
              </p>
            </div>
            <button
              type="button"
              onClick={resetSemua}
              className="rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-600 transition hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900"
            >
              {isEn ? "Reset defaults" : "Reset parameter"}
            </button>
          </div>
        ) : (
          <div className="mb-5 flex justify-end">
            <button
              type="button"
              onClick={resetSemua}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 transition hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900"
            >
              {isEn ? "Reset defaults" : "Reset parameter"}
            </button>
          </div>
        )}

        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* PANEL INPUT */}
          <div className="space-y-6 rounded-2xl border border-zinc-200 bg-zinc-50/60 p-6 lg:col-span-5">
            <div>
              <label className="mb-2 block text-xs font-medium text-zinc-600">
                {isEn ? "System architecture" : "Tipe sistem PLTS"}
              </label>
              <PilSegmenSpring<SystemType>
                nilai={sysType}
                onUbah={ubahSistem}
                opsi={[
                  { id: "ongrid", label: "On-Grid" },
                  { id: "hybrid", label: "Hybrid" },
                  { id: "offgrid", label: "Off-Grid" },
                ]}
              />
              <p className="mt-2 text-xs text-zinc-500">
                {sysType === "ongrid"
                  ? isEn
                    ? "Grid-tied without battery — fastest payback (~Rp 11 jt/kWp)."
                    : "Terhubung PLN tanpa baterai — balik modal tercepat (~Rp 11 jt/kWp)."
                  : sysType === "hybrid"
                    ? isEn
                      ? "Grid + lithium storage backup (~Rp 15 jt/kWp)."
                      : "Terhubung PLN dengan cadangan baterai lithium (~Rp 15 jt/kWp)."
                    : isEn
                      ? "Standalone power for remote sites (~Rp 18 jt/kWp)."
                      : "Mandiri penuh dengan penyimpanan baterai besar (~Rp 18 jt/kWp)."}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  {isEn ? "Daily usage (kWh/day)" : "Konsumsi harian (kWh/hari)"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.5"
                  value={kwhHari}
                  onChange={(e) => {
                    setKwhHari(Math.max(0, Number(e.target.value)));
                    setProspekTerkirim(false);
                  }}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm font-medium text-zinc-900 tabular-nums outline-none transition focus:border-[#0B2D6B]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  {isEn ? "Or monthly bill (Rp)" : "Atau tagihan/bulan (Rp)"}
                </label>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={tagihan}
                  onChange={(e) => ubahTagihan(e.target.value)}
                  placeholder="mis. 2600000"
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-900 tabular-nums outline-none transition focus:border-[#0B2D6B]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  {isEn ? "Electricity tariff" : "Golongan tarif PLN"}
                </label>
                <select
                  value={tarifMode}
                  onChange={(e) => setTarifMode(e.target.value)}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-[#0B2D6B]"
                >
                  <option value="1441">Rp 1.441 / kWh (R1/B1)</option>
                  <option value="1699">Rp 1.699 / kWh (R2/R3/B2)</option>
                  <option value="1115">Rp 1.115 / kWh (Industri I3)</option>
                  <option value="custom">{isEn ? "Custom tariff..." : "Isi manual..."}</option>
                </select>
                {tarifMode === "custom" && (
                  <input
                    type="number"
                    min={100}
                    value={tarifCustom}
                    onChange={(e) => setTarifCustom(Number(e.target.value))}
                    className="mt-2 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm tabular-nums"
                  />
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  {isEn ? "Region (Peak Sun Hours)" : "Wilayah (Peak Sun Hours)"}
                </label>
                <select
                  value={psh}
                  onChange={(e) => setPsh(Number(e.target.value))}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-[#0B2D6B]"
                >
                  {WILAYAH_PSH.map((w) => (
                    <option key={w.labelId} value={w.psh}>
                      {isEn ? w.labelEn : w.labelId} ({w.psh} jam)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  {isEn ? "Available roof area (m²)" : "Luas atap tersedia (m²)"}
                </label>
                <input
                  type="number"
                  min={0}
                  value={luasAtap}
                  onChange={(e) => setLuasAtap(Math.max(0, Number(e.target.value)))}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-900 tabular-nums outline-none focus:border-[#0B2D6B]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  {isEn ? "Module capacity (Wp)" : "Kapasitas modul (Wp)"}
                </label>
                <select
                  value={wpMode}
                  onChange={(e) => setWpMode(e.target.value)}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-[#0B2D6B]"
                >
                  <option value="450">450 Wp Mono PERC</option>
                  <option value="550">550 Wp Tier-1 (Standar)</option>
                  <option value="600">600 Wp N-Type Bifacial</option>
                  <option value="custom">{isEn ? "Custom Wp..." : "Isi manual..."}</option>
                </select>
                {wpMode === "custom" && (
                  <input
                    type="number"
                    min={100}
                    value={wpCustom}
                    onChange={(e) => setWpCustom(Number(e.target.value))}
                    className="mt-2 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm tabular-nums"
                  />
                )}
              </div>
            </div>

            {/* Parameter lanjutan */}
            <div className="border-t border-zinc-200 pt-4">
              <button
                type="button"
                onClick={() => setShowAdv((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-medium text-zinc-600 transition hover:text-zinc-900"
              >
                <span>{isEn ? "Advanced engineering parameters" : "Parameter teknis lanjutan"}</span>
                <span>{showAdv ? "−" : "+"}</span>
              </button>

              {showAdv && (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-500">Efisiensi (%)</label>
                    <input
                      type="number"
                      min={60}
                      max={98}
                      value={effPct}
                      onChange={(e) => setEffPct(Number(e.target.value))}
                      className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-500">Buffer (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={bufferPct}
                      onChange={(e) => setBufferPct(Number(e.target.value))}
                      className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-500">Harga (jt/kWp)</label>
                    <input
                      type="number"
                      min={5}
                      max={40}
                      value={hargaKwpJuta}
                      onChange={(e) => setHargaKwpJuta(Number(e.target.value))}
                      className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-500">Eskalasi tarif (%/thn)</label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={eskalasiPct}
                      onChange={(e) => setEskalasiPct(Number(e.target.value))}
                      className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* PANEL HASIL */}
          <div className="space-y-6 lg:col-span-7">
            {/* Pratinjau 3D Panel Surya Dinamis */}
            <PanelSurya3D nPanel={hasil.nPanel} kwpActual={hasil.kwpActual} isEn={isEn} />

            {/* KPI Utama */}
            <div className="rounded-2xl bg-[#090F1E] p-6 text-white sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
                <div>
                  <p className="text-xs text-white/60">
                    {isEn ? "Recommended installed capacity" : "Kapasitas sistem direkomendasikan"}
                  </p>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <OdometerAngka
                      nilai={hasil.kwpActual}
                      desimal={1}
                      akhiran=" kWp"
                      className="text-4xl font-semibold tracking-tight text-white sm:text-5xl"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-white/65">
                    <OdometerAngka nilai={hasil.nPanel} className="font-medium text-white" /> panel ×{" "}
                    {wp} Wp · {hasil.produksiBersih.toFixed(1)} kWh/hari ({hasil.coveragePct}%{" "}
                    {isEn ? "load coverage" : "kebutuhan terpenuhi"})
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-xs text-white/60">
                    {isEn ? "Estimated investment" : "Estimasi investasi"}
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight text-white tabular-nums sm:text-3xl">
                    {formatRpCompact(hasil.biayaInvestasi)}
                  </p>
                  <p className="mt-1 text-xs text-emerald-400">
                    {isEn ? "Payback" : "Balik modal"}:{" "}
                    {hasil.roi ? `${hasil.roi.toFixed(1)} ${isEn ? "years" : "tahun"}` : "—"}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-white/55">{isEn ? "Year-1 savings" : "Hemat tahun ke-1"}</p>
                  <p className="mt-1 text-lg font-semibold text-white tabular-nums">
                    {formatRpCompact(hasil.hematTahun1)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-white/55">{isEn ? "10-year net profit" : "Laba bersih 10 thn"}</p>
                  <p className="mt-1 text-lg font-semibold text-emerald-400 tabular-nums">
                    {formatRpCompact(hasil.netProfit10)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-white/55">{isEn ? "CO₂ avoided / yr" : "Reduksi CO₂ / thn"}</p>
                  <p className="mt-1 text-lg font-semibold text-white tabular-nums">
                    <OdometerAngka nilai={hasil.co2Ton} desimal={1} akhiran=" ton" />
                  </p>
                </div>
              </div>

              {hasil.roofWarning && (
                <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs text-amber-200">
                  {isEn
                    ? `Roof area (${luasAtap} m²) fits ~${hasil.maxPanelByRoof} panels, while this target needs ${hasil.nPanel} panels. Consider higher-wattage modules or canopy mounting.`
                    : `Luas atap (${luasAtap} m²) muat sekitar ${hasil.maxPanelByRoof} panel, sedangkan target ini butuh ${hasil.nPanel} panel. Tim kami dapat menyesuaikan desain kanopi atau modul 600 Wp.`}
                </div>
              )}
            </div>

            {/* Grafik Proyeksi 10 Tahun */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-950">
                    {isEn ? "10-year annual savings projection" : "Proyeksi penghematan tahunan (10 tahun)"}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    {isEn
                      ? `Includes ${eskalasiPct}% annual tariff escalation · 10-yr return ${hasil.returnPct10}%`
                      : `Memperhitungkan eskalasi tarif ${eskalasiPct}%/thn · total imbal hasil ${hasil.returnPct10}%`}
                  </p>
                </div>
                {hoveredYear !== null && (
                  <span className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-900 tabular-nums">
                    Thn {hoveredYear + 1}: {formatRpCompact(hasil.hematPerTahun[hoveredYear] ?? 0)}
                  </span>
                )}
              </div>

              <div className="mt-6 flex h-36 items-end gap-2">
                {hasil.hematPerTahun.map((val, idx) => {
                  const pct = Math.max(12, Math.round((val / maxBar) * 100));
                  const isBreak = idx + 1 === breakYear;
                  return (
                    <div
                      key={idx}
                      onMouseEnter={() => setHoveredYear(idx)}
                      onMouseLeave={() => setHoveredYear(null)}
                      className="group flex flex-1 flex-col items-center gap-2"
                    >
                      <div className="relative flex h-28 w-full items-end">
                        <div
                          style={{ height: `${pct}%` }}
                          className={`w-full rounded-t-md transition-all duration-200 ${
                            isBreak
                              ? "bg-[#C0152A]"
                              : idx + 1 > breakYear && breakYear > 0
                                ? "bg-[#0B2D6B] group-hover:bg-[#15499A]"
                                : "bg-zinc-200 group-hover:bg-zinc-300"
                          }`}
                        />
                      </div>
                      <span className="text-[11px] text-zinc-500 tabular-nums">T{idx + 1}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-zinc-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-zinc-300" />
                  {isEn ? "Recovery period" : "Masa balik modal"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#C0152A]" />
                  {isEn ? "Breakeven year" : "Titik impas (BEP)"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#0B2D6B]" />
                  {isEn ? "Net savings phase" : "Fase profit bersih"}
                </span>
              </div>
            </div>

            {/* Aksi Pipeline & WhatsApp */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={mengirimProspek}
                onClick={() => void kirimKePipelineKantor()}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-[#0B2D6B] px-5 text-sm font-medium text-white transition hover:bg-[#15499A] disabled:opacity-60"
              >
                {mengirimProspek
                  ? isEn
                    ? "Saving proposal..."
                    : "Menyimpan penawaran..."
                  : prospekTerkirim
                    ? isEn
                      ? "Saved to Office Pipeline ✓"
                      : "Tercatat di Pipeline Kantor ✓"
                    : isEn
                      ? "Request Formal Proposal"
                      : "Ajukan Penawaran Resmi"}
              </button>

              <a
                href={`https://wa.me/${WA_NUMBER}?text=${waQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 text-sm font-medium text-zinc-900 transition hover:border-zinc-300 hover:bg-zinc-50"
              >
                {isEn ? "Discuss via WhatsApp →" : "Diskusi via WhatsApp →"}
              </a>

              {prospekTerkirim && (
                <Link
                  href="/portal-masuk"
                  className="text-xs font-medium text-[#0B2D6B] underline underline-offset-4"
                >
                  {nomorPenawaran ? `Ref ${nomorPenawaran} tersimpan` : "Lihat di Panel Kantor"}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
