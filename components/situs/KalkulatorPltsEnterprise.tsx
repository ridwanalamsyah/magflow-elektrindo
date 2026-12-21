"use client";

import { useMemo, useState } from "react";
import { FormProspek } from "@/components/situs/FormProspek";
import { OdometerAngka } from "@/components/ui-moments";
import { AntoraBtn } from "./ShellSitus";
import { PanelSurya3D } from "./Panggung3D";
import { type Lang, WA_NUMBER, WILAYAH_PSH } from "./data";

type SystemType = "ongrid" | "hybrid" | "offgrid";

const DEFAULT_PRICES: Record<SystemType, number> = {
  ongrid: 11,
  hybrid: 15,
  offgrid: 18,
};

function des(n: number, d = 1): string {
  return (Number.isFinite(n) ? n : 0).toLocaleString("id-ID", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
}

/** Format Rupiah standar Indonesia tanpa spasi setelah Rp (RX-CD-02: Rp12,5 jt). */
function formatRpCompact(n: number): string {
  const num = Number.isFinite(n) ? Math.round(n) : 0;
  const abs = Math.abs(num);
  if (abs >= 1e9) return `Rp${des(num / 1e9)} M`;
  if (abs >= 1e6) return `Rp${des(num / 1e6)} jt`;
  return `Rp${num.toLocaleString("id-ID")}`;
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
  }

  function ubahTagihan(raw: string) {
    setTagihan(raw);
    const val = Number(raw);
    if (Number.isFinite(val) && val > 0) {
      const kwh = Math.round((val / Math.max(tarif, 1) / 30) * 10) / 10;
      setKwhHari(kwh);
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
  }

  const namaWilayah = WILAYAH_PSH.find((w) => w.psh === psh)?.labelId ?? `PSH ${psh}`;
  const dataProspek = {
    sumber: "kalkulator_plts" as const,
    layanan: "PLTS",
    ringkasan: `PLTS ${sysType.toUpperCase()} ${hasil.kwpActual.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kWp, ${namaWilayah}`,
    estimasiNilai: Math.round(hasil.biayaInvestasi),
    detail: {
      konsumsi_kwh_hari: kwhHari,
      sistem: sysType,
      kapasitas_kwp: Number(hasil.kwpActual.toFixed(2)),
      panel: hasil.nPanel,
      watt_panel: wp,
      wilayah: namaWilayah,
      balik_modal_tahun: hasil.roi ? Number(hasil.roi.toFixed(1)) : "belum tercapai",
    },
  };

  const maxBar = Math.max(...hasil.hematPerTahun, 1);
  const breakYear = hasil.breakeven ? Math.ceil(hasil.breakeven) : -1;

  const waQuery = encodeURIComponent(
    isEn
      ? `Hello PT. Magflow Elektrindo Persada, I calculated a ${hasil.kwpActual.toFixed(2)} kWp (${sysType.toUpperCase()}, ${hasil.nPanel} panels × ${wp} Wp) solar PV estimate with ${formatRpCompact(hasil.biayaInvestasi)} budget. Could we schedule a consultation?`
      : `Halo PT. Magflow Elektrindo Persada, saya menghitung estimasi PLTS ${des(hasil.kwpActual, 2)} kWp (${sysType.toUpperCase()}, ${hasil.nPanel} panel × ${wp} Wp) dengan estimasi investasi ${formatRpCompact(hasil.biayaInvestasi)}. Mohon bantu konsultasi & survei lokasi.`,
  );

  return (
    <section id="kalkulator-plts" className="bg-white py-12 lg:py-16">
      <div className="ant-shell">
        {!tanpaHeader ? (
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="u-h3 text-[#0B192F]">
                {isEn ? "Solar PV Capacity & Payback" : "Kapasitas & Balik Modal PLTS"}
              </h2>
              <p className="mt-3 text-[16px] leading-[1.45] text-[#243247]">
                {isEn
                  ? "Enter daily consumption, region, and system type to inspect panel count, investment estimate, and 10-year savings."
                  : "Masukkan konsumsi harian, wilayah, dan tipe sistem untuk melihat jumlah panel, estimasi investasi, serta proyeksi 10 tahun."}
              </p>
            </div>
            <button
              type="button"
              onClick={resetSemua}
              className="min-h-[44px] border border-[#15499A]/25 bg-white px-4 text-[13px] font-medium text-[#0B192F] transition-colors hover:border-[#15499A] hover:bg-[#EBF3FC] rounded-[14px] overflow-hidden"
            >
              {isEn ? "Reset parameters" : "Atur ulang parameter"}
            </button>
          </div>
        ) : (
          <div className="mb-6 flex justify-end">
            <button
              type="button"
              onClick={resetSemua}
              className="min-h-[44px] border border-[#15499A]/25 bg-white px-4 text-[13px] font-medium text-[#0B192F] transition-colors hover:border-[#15499A] hover:bg-[#EBF3FC] rounded-[14px] overflow-hidden"
            >
              {isEn ? "Reset parameters" : "Atur ulang parameter"}
            </button>
          </div>
        )}

        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* PANEL INPUT — Unified 0px Architectural Magflow Surface */}
          <div className="space-y-6 border border-[#15499A]/16 bg-[#F6F5F0] p-6 sm:p-7 lg:col-span-5 rounded-[14px] overflow-hidden">
            <div>
              <span className="mb-2 block text-[13px] font-semibold text-[#0B192F]">
                {isEn ? "System architecture" : "Tipe sistem PLTS"}
              </span>
              <div className="grid grid-cols-3 border-t border-l border-[#15499A]/25">
                {(
                  [
                    { id: "ongrid", label: "On-Grid" },
                    { id: "hybrid", label: "Hybrid" },
                    { id: "offgrid", label: "Off-Grid" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => ubahSistem(opt.id)}
                    className={`min-h-[44px] border-r border-b border-[#15499A]/25 px-3 text-[13px] font-medium transition-colors ${
                      sysType === opt.id
                        ? "bg-[#15499A] text-white"
                        : "bg-white text-[#0B192F] hover:bg-[#EBF3FC]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[12.5px] text-[#243247]">
                {sysType === "ongrid"
                  ? isEn
                    ? "Grid-tied without battery, fastest payback (~Rp11 jt/kWp)."
                    : "Terhubung PLN tanpa baterai, balik modal tercepat (~Rp11 jt/kWp)."
                  : sysType === "hybrid"
                    ? isEn
                      ? "Grid + lithium battery backup (~Rp15 jt/kWp)."
                      : "Terhubung PLN dengan cadangan baterai lithium (~Rp15 jt/kWp)."
                    : isEn
                      ? "Standalone power for remote sites (~Rp18 jt/kWp)."
                      : "Mandiri penuh dengan penyimpanan baterai besar (~Rp18 jt/kWp)."}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="plts-kwh-hari" className="mb-1.5 block text-[13px] font-medium text-[#243247]">
                  {isEn ? "Daily usage (kWh/day)" : "Konsumsi harian (kWh/hari)"}
                </label>
                <input
                  id="plts-kwh-hari"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  step="0.5"
                  value={kwhHari}
                  onChange={(e) => setKwhHari(Math.max(0, Number(e.target.value)))}
                  className="h-11 w-full border border-[#15499A]/20 bg-white px-3.5 text-base font-medium text-[#0B192F] tabular-nums focus:border-[#15499A] sm:text-sm rounded-[10px]"
                />
              </div>
              <div>
                <label htmlFor="plts-tagihan" className="mb-1.5 block text-[13px] font-medium text-[#243247]">
                  {isEn ? "Or monthly bill (Rp)" : "Atau tagihan/bulan (Rp)"}
                </label>
                <input
                  id="plts-tagihan"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={100000}
                  value={tagihan}
                  onChange={(e) => ubahTagihan(e.target.value)}
                  placeholder="2600000…"
                  className="h-11 w-full border border-[#15499A]/20 bg-white px-3.5 text-base text-[#0B192F] tabular-nums focus:border-[#15499A] sm:text-sm rounded-[10px]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="plts-tarif" className="mb-1.5 block text-[13px] font-medium text-[#243247]">
                  {isEn ? "Electricity tariff" : "Golongan tarif PLN"}
                </label>
                <select
                  id="plts-tarif"
                  value={tarifMode}
                  onChange={(e) => setTarifMode(e.target.value)}
                  className="h-11 w-full border border-[#15499A]/20 bg-white px-3 text-base text-[#0B192F] focus:border-[#15499A] sm:text-sm rounded-[10px]"
                >
                  <option value="1441">Rp1.441 / kWh (R1/B1)</option>
                  <option value="1699">Rp1.699 / kWh (R2/R3/B2)</option>
                  <option value="1115">Rp1.115 / kWh (Industri I3)</option>
                  <option value="custom">{isEn ? "Custom tariff…" : "Isi manual…"}</option>
                </select>
                {tarifMode === "custom" && (
                  <input
                    type="number"
                    inputMode="numeric"
                    min={100}
                    aria-label={isEn ? "Custom tariff per kWh" : "Tarif manual per kWh"}
                    value={tarifCustom}
                    onChange={(e) => setTarifCustom(Number(e.target.value))}
                    className="mt-2 h-11 w-full border border-[#15499A]/20 bg-white px-3 text-base tabular-nums sm:text-sm rounded-[10px]"
                  />
                )}
              </div>

              <div>
                <label htmlFor="plts-wilayah" className="mb-1.5 block text-[13px] font-medium text-[#243247]">
                  {isEn ? "Region (Peak Sun Hours)" : "Wilayah (Peak Sun Hours)"}
                </label>
                <select
                  id="plts-wilayah"
                  value={psh}
                  onChange={(e) => setPsh(Number(e.target.value))}
                  className="h-11 w-full border border-[#15499A]/20 bg-white px-3 text-base text-[#0B192F] focus:border-[#15499A] sm:text-sm rounded-[10px]"
                >
                  {WILAYAH_PSH.map((w) => (
                    <option key={w.labelId} value={w.psh}>
                      {isEn ? w.labelEn : w.labelId} ({des(w.psh)} jam)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="plts-luas-atap" className="mb-1.5 block text-[13px] font-medium text-[#243247]">
                  {isEn ? "Available roof area (m²)" : "Luas atap tersedia (m²)"}
                </label>
                <input
                  id="plts-luas-atap"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={luasAtap}
                  onChange={(e) => setLuasAtap(Math.max(0, Number(e.target.value)))}
                  className="h-11 w-full border border-[#15499A]/20 bg-white px-3.5 text-base text-[#0B192F] tabular-nums focus:border-[#15499A] sm:text-sm rounded-[10px]"
                />
              </div>
              <div>
                <label htmlFor="plts-modul-wp" className="mb-1.5 block text-[13px] font-medium text-[#243247]">
                  {isEn ? "Module capacity (Wp)" : "Kapasitas modul (Wp)"}
                </label>
                <select
                  id="plts-modul-wp"
                  value={wpMode}
                  onChange={(e) => setWpMode(e.target.value)}
                  className="h-11 w-full border border-[#15499A]/20 bg-white px-3 text-base text-[#0B192F] focus:border-[#15499A] sm:text-sm rounded-[10px]"
                >
                  <option value="450">450 Wp Mono PERC</option>
                  <option value="550">550 Wp Tier-1 (Standar)</option>
                  <option value="600">600 Wp N-Type Bifacial</option>
                  <option value="custom">{isEn ? "Custom Wp…" : "Isi manual…"}</option>
                </select>
                {wpMode === "custom" && (
                  <input
                    type="number"
                    inputMode="numeric"
                    min={100}
                    aria-label={isEn ? "Custom module wattage" : "Kapasitas modul manual"}
                    value={wpCustom}
                    onChange={(e) => setWpCustom(Number(e.target.value))}
                    className="mt-2 h-11 w-full border border-[#15499A]/20 bg-white px-3 text-base tabular-nums sm:text-sm rounded-[10px]"
                  />
                )}
              </div>
            </div>

            <div className="border-t border-[#15499A]/15 pt-4">
              <button
                type="button"
                aria-expanded={showAdv}
                onClick={() => setShowAdv((v) => !v)}
                className="flex min-h-[44px] w-full items-center justify-between text-[13px] font-medium text-[#15499A] transition-colors hover:text-[#0B192F]"
              >
                <span>{isEn ? "Advanced engineering parameters" : "Parameter teknis lanjutan"}</span>
                <span aria-hidden="true">{showAdv ? "−" : "+"}</span>
              </button>

              {showAdv && (
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="plts-eff" className="mb-1 block text-[12px] text-[#243247]">
                      Efisiensi (%)
                    </label>
                    <input
                      id="plts-eff"
                      type="number"
                      min={60}
                      max={98}
                      value={effPct}
                      onChange={(e) => setEffPct(Number(e.target.value))}
                      className="h-10 w-full border border-[#15499A]/20 bg-white px-2.5 text-base tabular-nums sm:text-xs rounded-[10px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="plts-buf" className="mb-1 block text-[12px] text-[#243247]">
                      Buffer (%)
                    </label>
                    <input
                      id="plts-buf"
                      type="number"
                      min={0}
                      max={60}
                      value={bufferPct}
                      onChange={(e) => setBufferPct(Number(e.target.value))}
                      className="h-10 w-full border border-[#15499A]/20 bg-white px-2.5 text-base tabular-nums sm:text-xs rounded-[10px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="plts-harga" className="mb-1 block text-[12px] text-[#243247]">
                      Harga (jt/kWp)
                    </label>
                    <input
                      id="plts-harga"
                      type="number"
                      min={5}
                      max={40}
                      value={hargaKwpJuta}
                      onChange={(e) => setHargaKwpJuta(Number(e.target.value))}
                      className="h-10 w-full border border-[#15499A]/20 bg-white px-2.5 text-base tabular-nums sm:text-xs rounded-[10px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="plts-eskalasi" className="mb-1 block text-[12px] text-[#243247]">
                      Eskalasi tarif (%/thn)
                    </label>
                    <input
                      id="plts-eskalasi"
                      type="number"
                      min={0}
                      max={20}
                      value={eskalasiPct}
                      onChange={(e) => setEskalasiPct(Number(e.target.value))}
                      className="h-10 w-full border border-[#15499A]/20 bg-white px-2.5 text-base tabular-nums sm:text-xs rounded-[10px]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* PANEL HASIL */}
          <div className="space-y-6 lg:col-span-7">
            <PanelSurya3D nPanel={hasil.nPanel} kwpActual={hasil.kwpActual} isEn={isEn} />

            <div className="ant-carbon-surface p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/15 pb-6">
                <div>
                  <p className="text-[13px] text-[#8AB8FF]">
                    {isEn ? "Recommended installed capacity" : "Kapasitas sistem direkomendasikan"}
                  </p>
                  <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
                    <OdometerAngka
                      nilai={hasil.kwpActual}
                      desimal={1}
                      akhiran=" kWp"
                      className="text-4xl font-semibold tracking-tight text-white sm:text-5xl"
                    />
                  </div>
                  <p className="mt-1.5 text-[13px] text-white/75 tabular-nums">
                    <OdometerAngka nilai={hasil.nPanel} className="font-medium text-white" /> panel ×{" "}
                    {wp} Wp · {des(hasil.produksiBersih)} kWh/hari ({hasil.coveragePct}%{" "}
                    {isEn ? "load coverage" : "kebutuhan terpenuhi"})
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-[13px] text-[#8AB8FF]">
                    {isEn ? "Estimated investment" : "Estimasi investasi"}
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight text-white tabular-nums sm:text-3xl">
                    {formatRpCompact(hasil.biayaInvestasi)}
                  </p>
                  <p className="mt-1 text-[13px] text-[#8AB8FF] tabular-nums">
                    {isEn ? "Payback" : "Balik modal"}:{" "}
                    {hasil.roi ? `${des(hasil.roi)} ${isEn ? "years" : "tahun"}` : "–"}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-4">
                <div>
                  <p className="text-[12.5px] text-white/65">
                    {isEn ? "Year-1 savings" : "Hemat tahun ke-1"}
                  </p>
                  <p className="mt-1 text-lg font-semibold text-white tabular-nums">
                    {formatRpCompact(hasil.hematTahun1)}
                  </p>
                </div>
                <div>
                  <p className="text-[12.5px] text-white/65">
                    {isEn ? "10-year net profit" : "Laba bersih 10 thn"}
                  </p>
                  <p className="mt-1 text-lg font-semibold text-[#8AB8FF] tabular-nums">
                    {formatRpCompact(hasil.netProfit10)}
                  </p>
                </div>
                <div>
                  <p className="text-[12.5px] text-white/65">
                    {isEn ? "CO₂ avoided / yr" : "Reduksi CO₂ / thn"}
                  </p>
                  <p className="mt-1 text-lg font-semibold text-white tabular-nums">
                    <OdometerAngka nilai={hasil.co2Ton} desimal={1} akhiran=" ton" />
                  </p>
                </div>
              </div>

              {hasil.roofWarning && (
                <div className="mt-5 border border-amber-300/35 bg-amber-400/10 px-4 py-3 text-[13px] text-amber-100">
                  {isEn
                    ? `Roof area (${luasAtap} m²) fits ~${hasil.maxPanelByRoof} panels, while this target needs ${hasil.nPanel} panels. Consider 600 Wp modules or canopy mounting.`
                    : `Luas atap (${luasAtap} m²) memuat sekitar ${hasil.maxPanelByRoof} panel, sedangkan target ini membutuhkan ${hasil.nPanel} panel. Pertimbangkan modul 600 Wp atau struktur kanopi.`}
                </div>
              )}
            </div>

            <div className="border border-[#15499A]/16 bg-white p-6 rounded-[14px] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="u-pilat-20 text-[#0B192F]">
                    {isEn ? "10-Year Annual Savings" : "Proyeksi Penghematan 10 Tahun"}
                  </h3>
                  <p className="mt-1 text-[13px] text-[#243247] tabular-nums">
                    {isEn
                      ? `Includes ${eskalasiPct}% annual tariff escalation · 10-yr return ${hasil.returnPct10}%`
                      : `Memperhitungkan eskalasi tarif ${eskalasiPct}%/thn · total imbal hasil ${hasil.returnPct10}%`}
                  </p>
                </div>
                {hoveredYear !== null && (
                  <span className="bg-[#EBF3FC] px-3 py-1 text-[13px] font-medium text-[#15499A] tabular-nums">
                    Thn {hoveredYear + 1}: {formatRpCompact(hasil.hematPerTahun[hoveredYear] ?? 0)}
                  </span>
                )}
              </div>

              <div className="mt-6 flex h-36 items-end gap-2">
                {hasil.hematPerTahun.map((val, idx) => {
                  const pct = Math.max(12, Math.round((val / maxBar) * 100));
                  const isBreak = idx + 1 === breakYear;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onMouseEnter={() => setHoveredYear(idx)}
                      onMouseLeave={() => setHoveredYear(null)}
                      onFocus={() => setHoveredYear(idx)}
                      onClick={() => setHoveredYear(idx)}
                      aria-label={`Tahun ${idx + 1}: ${formatRpCompact(val)}`}
                      className="group flex flex-1 flex-col items-center gap-2"
                    >
                      <span className="relative flex h-28 w-full items-end">
                        <span
                          style={{ height: `${pct}%` }}
                          className={`w-full transition-[height,background-color] duration-200 ${
                            isBreak
                              ? "bg-[#0549A4]"
                              : idx + 1 > breakYear && breakYear > 0
                                ? "bg-[#15499A] group-hover:bg-[#0D3677]"
                                : "bg-[#D6E7FB] group-hover:bg-[#B4D2F7]"
                          }`}
                        />
                      </span>
                      <span className="text-[11px] text-[#243247] tabular-nums">T{idx + 1}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap gap-5 text-[12px] text-[#243247]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 bg-[#D6E7FB]" />
                  {isEn ? "Recovery period" : "Masa balik modal"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 bg-[#15499A]" />
                  {isEn ? "Breakeven & net savings" : "Titik impas & profit bersih"}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <FormProspek
                data={dataProspek}
                isEn={isEn}
                labelTombol={isEn ? "Request Formal Proposal" : "Minta Penawaran Resmi"}
              />
              <AntoraBtn href={`https://wa.me/${WA_NUMBER}?text=${waQuery}`} variant="black-outline" external>
                {isEn ? "Consult on WhatsApp" : "Konsultasi di WhatsApp"}
              </AntoraBtn>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
