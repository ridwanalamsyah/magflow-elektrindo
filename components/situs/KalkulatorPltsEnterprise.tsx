"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ubahState23 } from "@/lib/fase23/store";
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

export function KalkulatorPltsEnterprise({ lang }: { lang: Lang }) {
  const isEn = lang === "en";

  const [kwhHari, setKwhHari] = useState(60);
  const [tagihan, setTagihan] = useState("");
  const [tarifHelper, setTarifHelper] = useState(1441);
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
    const coveragePct = kebutuhanTahunan > 0 ? Math.min(Math.round((produksiTahunan / kebutuhanTahunan) * 100), 100) : 0;
    const co2Ton = (produksiTahunan * 0.87) / 1000;
    const maxPanelByRoof = luasAtap > 0 ? Math.floor(luasAtap / 3.5) : 0;
    const roofWarning = luasAtap > 0 && maxPanelByRoof > 0 && nPanel > maxPanelByRoof;

    return {
      energiKotor,
      kwpMinimum,
      kwpTarget,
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

  function ubahTagihan(raw: string, helperTarif = tarifHelper) {
    setTagihan(raw);
    const val = Number(raw);
    if (Number.isFinite(val) && val > 0) {
      const kwh = Math.round((val / Math.max(helperTarif, 1) / 30) * 10) / 10;
      setKwhHari(kwh);
      setProspekTerkirim(false);
    }
  }

  function resetSemua() {
    setKwhHari(60);
    setTagihan("");
    setTarifHelper(1441);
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
    <section
      id="kalkulator-plts"
      className="border-y border-[#E2E8F0] bg-gradient-to-b from-[#F8FAFC] to-[#EEF3F8] px-[5vw] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-5xl">
        <div className="mb-10">
          <div className="mb-3 flex items-center gap-2.5 text-[11px] font-extrabold tracking-[3px] text-[#C0152A] uppercase">
            <span className="h-[2px] w-6 bg-[#C0152A]" />
            {isEn ? "Estimation Calculator" : "Kalkulator Estimasi"}
          </div>
          <h2 className="font-display-mf text-3xl leading-[1.03] font-black tracking-wide text-[#0B2D6B] uppercase sm:text-5xl">
            {isEn ? "ESTIMATE YOUR" : "ESTIMASI KEBUTUHAN"}
            <br />
            <span className="text-[#C0152A]">{isEn ? "SOLAR PV SYSTEM" : "SOLAR PV ANDA"}</span>
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#6B7A93] sm:text-base">
            {isEn
              ? "Enter your daily consumption and site conditions for system sizing, investment estimate, and 10-year financial projection."
              : "Masukkan konsumsi harian dan kondisi lokasi untuk estimasi kapasitas panel, biaya investasi, dan proyeksi keuntungan 10 tahun."}
          </p>
        </div>

        <div className="grid items-start gap-7 lg:grid-cols-12">
          {/* PANEL INPUT */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm lg:col-span-5">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-[11px] font-black tracking-[2.5px] text-[#0B2D6B] uppercase">
                {isEn ? "Input Parameters" : "Parameter Input"}
              </span>
              <button
                type="button"
                onClick={resetSemua}
                className="text-xs font-semibold text-[#6B7A93] underline-offset-4 hover:text-[#C0152A] hover:underline"
              >
                {isEn ? "Reset Defaults" : "Reset Kalkulator"}
              </button>
            </div>

            <div className="space-y-4">
              {/* Konsumsi Harian */}
              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <label htmlFor="plts-kwh" className="font-bold text-[#1A2235]">
                    {isEn ? "Daily Consumption" : "Konsumsi Harian"}
                  </label>
                  <span className="text-[#6B7A93]">{isEn ? "kWh/day" : "kWh/hari"}</span>
                </div>
                <input
                  id="plts-kwh"
                  type="number"
                  min={1}
                  step={1}
                  value={kwhHari}
                  onChange={(e) => {
                    setKwhHari(Number(e.target.value));
                    setTagihan("");
                    setProspekTerkirim(false);
                  }}
                  className="w-full rounded-md border-[1.5px] border-[#0B2D6B] bg-white px-3 py-2 text-sm font-semibold text-[#1A2235] outline-none focus:ring-4 focus:ring-[#0B2D6B]/10"
                />
              </div>

              {/* Estimasi dari tagihan */}
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] p-3">
                <p className="mb-2 text-[11px] font-semibold text-[#6B7A93]">
                  {isEn ? "Or estimate from monthly PLN bill" : "Atau estimasi dari tagihan PLN/bulan"}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={50000}
                    step={50000}
                    placeholder={isEn ? "Rp monthly bill" : "Rp tagihan/bln"}
                    value={tagihan}
                    onChange={(e) => ubahTagihan(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#1A2235] outline-none focus:border-[#0B2D6B]"
                  />
                  <select
                    value={tarifHelper}
                    onChange={(e) => {
                      const t = Number(e.target.value);
                      setTarifHelper(t);
                      if (tagihan) ubahTagihan(tagihan, t);
                    }}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-2 py-1.5 text-xs text-[#1A2235] outline-none"
                  >
                    <option value={1115}>Rp 1.115 (R-1)</option>
                    <option value={1352}>Rp 1.352 (R-2)</option>
                    <option value={1441}>Rp 1.441 (B-2)</option>
                    <option value={1699}>Rp 1.699 (B-3)</option>
                  </select>
                </div>
                {tagihan && Number(tagihan) > 0 && (
                  <p className="mt-1.5 text-[11px] font-semibold text-[#0B2D6B]">
                    → {kwhHari} {isEn ? "kWh/day (rough estimate excl. PPJ/fixed fees)" : "kWh/hari (estimasi kasar di luar PPJ & abonemen)"}
                  </p>
                )}
              </div>

              {/* Tarif PLN */}
              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <label htmlFor="plts-tarif" className="font-bold text-[#1A2235]">
                    {isEn ? "PLN Tariff" : "Tarif PLN"}
                  </label>
                  <span className="text-[#6B7A93]">{tarif.toLocaleString("id-ID")} Rp/kWh</span>
                </div>
                <select
                  id="plts-tarif"
                  value={tarifMode}
                  onChange={(e) => setTarifMode(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#1A2235] outline-none focus:border-[#0B2D6B]"
                >
                  <option value="1115">Rp 1.115 — R-1 Rumah Tangga 900VA</option>
                  <option value="1352">Rp 1.352 — R-1/R-2 Rumah Tangga</option>
                  <option value="1441">Rp 1.441 — B-2/I-2 Bisnis &amp; Industri</option>
                  <option value="1699">Rp 1.699 — B-3 Bisnis Besar</option>
                  <option value="1036">Rp 1.036 — S-2 Sosial</option>
                  <option value="custom">Custom…</option>
                </select>
                {tarifMode === "custom" && (
                  <input
                    type="number"
                    min={100}
                    value={tarifCustom}
                    onChange={(e) => setTarifCustom(Number(e.target.value))}
                    placeholder="Rp/kWh"
                    className="mt-2 w-full rounded-md border border-[#0B2D6B] px-3 py-1.5 text-xs text-[#1A2235]"
                  />
                )}
              </div>

              {/* Luas Atap + Panel Wp */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <label htmlFor="plts-luas" className="font-bold text-[#1A2235]">
                      {isEn ? "Roof Area" : "Luas Atap"}
                    </label>
                    <span className="text-[#6B7A93]">m²</span>
                  </div>
                  <input
                    id="plts-luas"
                    type="number"
                    min={0}
                    step={5}
                    value={luasAtap}
                    onChange={(e) => setLuasAtap(Number(e.target.value))}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#1A2235] outline-none focus:border-[#0B2D6B]"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <label htmlFor="plts-wp" className="font-bold text-[#1A2235]">
                      Panel
                    </label>
                    <span className="text-[#6B7A93]">{wp} Wp</span>
                  </div>
                  <select
                    id="plts-wp"
                    value={wpMode}
                    onChange={(e) => setWpMode(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#1A2235] outline-none focus:border-[#0B2D6B]"
                  >
                    <option value="400">400 Wp</option>
                    <option value="450">450 Wp</option>
                    <option value="500">500 Wp</option>
                    <option value="550">550 Wp</option>
                    <option value="600">600 Wp</option>
                    <option value="custom">Custom…</option>
                  </select>
                  {wpMode === "custom" && (
                    <input
                      type="number"
                      min={100}
                      value={wpCustom}
                      onChange={(e) => setWpCustom(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-md border border-[#0B2D6B] px-2.5 py-1 text-xs"
                    />
                  )}
                </div>
              </div>

              {/* Wilayah + Jenis Sistem */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <label htmlFor="plts-wil" className="font-bold text-[#1A2235]">
                      {isEn ? "Region" : "Wilayah"}
                    </label>
                    <span className="text-[#6B7A93]">PSH {psh.toFixed(1)}</span>
                  </div>
                  <select
                    id="plts-wil"
                    value={psh}
                    onChange={(e) => setPsh(Number(e.target.value))}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs font-medium text-[#1A2235] outline-none focus:border-[#0B2D6B]"
                  >
                    {WILAYAH_PSH.map((w) => (
                      <option key={w.labelId} value={w.psh}>
                        {isEn ? w.labelEn : w.labelId}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-1 text-xs font-bold text-[#1A2235]">
                    {isEn ? "System Type" : "Jenis Sistem"}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { k: "ongrid", l: "On-Grid" },
                        { k: "hybrid", l: "Hybrid" },
                        { k: "offgrid", l: "Off-Grid" },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.k}
                        type="button"
                        onClick={() => ubahSistem(item.k)}
                        className={`rounded-md border py-2 text-[11px] font-bold transition ${
                          sysType === item.k
                            ? "border-[#0B2D6B] bg-[#0B2D6B] text-white"
                            : "border-[#CBD5E1] bg-white text-[#6B7A93] hover:border-[#0B2D6B]"
                        }`}
                      >
                        {item.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-md border border-[#0B2D6B]/15 bg-[#0B2D6B]/5 px-3 py-2 text-[11px] leading-relaxed text-[#475569]">
                {isEn
                  ? `System type affects investment & ROI, not panel count. Default price Rp ${DEFAULT_PRICES[sysType]} M/kWp.`
                  : `Jenis sistem memengaruhi biaya & ROI, bukan jumlah panel. Harga default Rp ${DEFAULT_PRICES[sysType]} jt/kWp.`}
              </div>

              {/* Parameter Lanjutan */}
              <button
                type="button"
                onClick={() => setShowAdv((v) => !v)}
                className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-[#CBD5E1] py-2 text-xs font-semibold text-[#6B7A93] transition hover:border-[#0B2D6B] hover:text-[#0B2D6B]"
              >
                <span>{showAdv ? "▲" : "▼"}</span>
                {isEn ? "Advanced Engineering Parameters" : "Parameter Lanjutan"}
              </button>

              {showAdv && (
                <div className="grid grid-cols-2 gap-3 border-t border-[#E2E8F0] pt-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#6B7A93]">
                      {isEn ? "Efficiency (%)" : "Efisiensi (%)"}
                    </label>
                    <input
                      type="number"
                      min={60}
                      max={99}
                      value={effPct}
                      onChange={(e) => setEffPct(Number(e.target.value))}
                      className="w-full rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#6B7A93]">
                      Buffer (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={bufferPct}
                      onChange={(e) => setBufferPct(Number(e.target.value))}
                      className="w-full rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#6B7A93]">
                      {isEn ? "Price/kWp (M IDR)" : "Harga/kWp (Rp jt)"}
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={50}
                      step={0.5}
                      value={hargaKwpJuta}
                      onChange={(e) => setHargaKwpJuta(Number(e.target.value))}
                      className="w-full rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#6B7A93]">
                      {isEn ? "Tariff Escalation %/yr" : "Eskalasi Tarif %/thn"}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      step={0.5}
                      value={eskalasiPct}
                      onChange={(e) => setEskalasiPct(Number(e.target.value))}
                      className="w-full rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* PANEL HASIL */}
          <div className="space-y-4 lg:col-span-7">
            {/* Kapasitas Utama */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-end justify-between gap-4 border-l-4 border-[#0B2D6B] pl-4">
                <div>
                  <p className="text-[11px] font-black tracking-[2.5px] text-[#6B7A93] uppercase">
                    {isEn ? "Recommended System Size" : "Kapasitas Sistem"}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display-mf text-5xl leading-none font-black text-[#0B2D6B] sm:text-6xl">
                      {hasil.kwpActual.toFixed(2)}
                    </span>
                    <span className="font-display-mf text-2xl font-bold text-[#6B7A93]">kWp</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#6B7A93]">
                    {hasil.nPanel} {isEn ? "solar panels" : "panel surya"} × {wp} Wp · {sysType.toUpperCase()}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-right sm:grid-cols-2">
                  <div className="rounded-lg bg-[#F5F7FA] px-3.5 py-2">
                    <p className="text-[10px] font-bold tracking-wider text-[#6B7A93] uppercase">
                      {isEn ? "Investment" : "Investasi"}
                    </p>
                    <p className="font-display-mf text-xl font-black text-[#1A2235]">
                      {formatRpCompact(hasil.biayaInvestasi)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#ECFDF5] px-3.5 py-2">
                    <p className="text-[10px] font-bold tracking-wider text-[#15803D] uppercase">
                      {isEn ? "Savings / Year" : "Hemat / Tahun"}
                    </p>
                    <p className="font-display-mf text-xl font-black text-[#16A34A]">
                      {formatRpCompact(hasil.hematTahun1)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-[#E2E8F0] pt-4 text-center">
                <div>
                  <p className="text-[10px] font-bold tracking-wider text-[#6B7A93] uppercase">
                    {isEn ? "Payback (ROI)" : "Balik Modal"}
                  </p>
                  <p className="font-display-mf mt-0.5 text-xl font-black text-[#D97706]">
                    {!hasil.roi
                      ? "N/A"
                      : hasil.roi > 30
                        ? `> 30 ${isEn ? "yr" : "thn"}`
                        : `${hasil.roi.toFixed(1)} ${isEn ? "yr" : "thn"}`}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold tracking-wider text-[#6B7A93] uppercase">
                    {isEn ? "Monthly Avg." : "Hemat / Bulan"}
                  </p>
                  <p className="font-display-mf mt-0.5 text-xl font-black text-[#16A34A]">
                    {formatRpCompact(hasil.hematTahun1 / 12)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold tracking-wider text-[#6B7A93] uppercase">
                    {isEn ? "CO₂ Reduced" : "Reduksi CO₂"}
                  </p>
                  <p className="font-display-mf mt-0.5 text-xl font-black text-[#0891B2]">
                    {hasil.co2Ton.toFixed(1)} ton/{isEn ? "yr" : "thn"}
                  </p>
                </div>
              </div>

              {/* Coverage Bar */}
              <div className="mt-4">
                <div className="mb-1.5 flex items-baseline justify-between text-xs">
                  <span className="font-bold text-[#6B7A93]">
                    {isEn ? "Demand Coverage" : "Cakupan Kebutuhan Listrik"}
                  </span>
                  <span className="font-display-mf text-base font-black text-[#0B2D6B]">
                    {hasil.coveragePct}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#E2E8F0]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0B2D6B] to-[#C0152A] transition-all duration-500"
                    style={{ width: `${hasil.coveragePct}%` }}
                  />
                </div>
                {hasil.roofWarning && (
                  <p className="mt-2 rounded bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
                    {isEn
                      ? `Roof note: ${luasAtap} m² fits approx. ±${hasil.maxPanelByRoof} panels (system requires ${hasil.nPanel} panels).`
                      : `Catatan atap: luas ${luasAtap} m² diperkirakan muat ±${hasil.maxPanelByRoof} panel (kebutuhan ${hasil.nPanel} panel).`}
                  </p>
                )}
              </div>
            </div>

            {/* Proyeksi 10 Tahun (Navy Card + Interactive Bar Chart) */}
            <div className="rounded-xl bg-[#0B2D6B] p-5 text-white shadow-lg">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[10px] font-black tracking-[2.5px] text-white/55 uppercase">
                  {isEn ? "10-Year Financial Projection" : "Proyeksi 10 Tahun"}
                </span>
                <span className="text-[11px] text-white/55">
                  {isEn ? `escalation ${eskalasiPct}%/yr` : `eskalasi ${eskalasiPct}%/thn`}
                </span>
              </div>

              <div className="mb-4 grid grid-cols-3 gap-3">
                <div>
                  <p className="text-[10px] text-white/55">{isEn ? "Total Savings" : "Total Hemat"}</p>
                  <p className="font-display-mf text-xl font-black text-[#4ADE80]">
                    {formatRpCompact(hasil.totalHemat)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-white/55">Net Profit</p>
                  <p className="font-display-mf text-xl font-black text-[#FBBF24]">
                    {hasil.netProfit10 >= 0 ? "+" : ""}
                    {formatRpCompact(hasil.netProfit10)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-white/55">Return (10Y)</p>
                  <p className="font-display-mf text-xl font-black text-white">{hasil.returnPct10}%</p>
                </div>
              </div>

              <div className="flex h-16 items-end gap-1.5">
                {hasil.hematPerTahun.map((h, i) => {
                  const yr = i + 1;
                  const pct = Math.max(12, Math.round((h / maxBar) * 100));
                  const isBep = yr === breakYear;
                  return (
                    <div
                      key={yr}
                      onMouseEnter={() => setHoveredYear(yr)}
                      onMouseLeave={() => setHoveredYear(null)}
                      className="group relative flex h-full flex-1 flex-col justify-end"
                    >
                      <div
                        className="w-full rounded-t transition-all duration-300"
                        style={{
                          height: `${pct}%`,
                          background: isBep
                            ? "#FBBF24"
                            : hoveredYear === yr
                              ? "#E8192F"
                              : `rgba(255,255,255,${0.22 + i * 0.075})`,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span className="text-white/45">{isEn ? "Yr 1" : "Thn 1"}</span>
                <span className="font-semibold text-[#FBBF24]">
                  {hoveredYear
                    ? `${isEn ? "Year" : "Tahun"} ${hoveredYear}: ${formatRpCompact(hasil.hematPerTahun[hoveredYear - 1])}`
                    : hasil.breakeven
                      ? `BEP ${isEn ? "Year" : "Thn"} ${hasil.breakeven.toFixed(1)}`
                      : ""}
                </span>
                <span className="text-white/45">{isEn ? "Yr 10" : "Thn 10"}</span>
              </div>
            </div>

            {/* Langkah Kalkulasi Teknis */}
            <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
              <div className="border-b border-[#E2E8F0] bg-[#F5F7FA] px-4 py-2 text-[10px] font-black tracking-[2px] text-[#6B7A93] uppercase">
                {isEn ? "Engineering Calculation Steps" : "Langkah Kalkulasi Teknis"}
              </div>
              <div className="grid divide-y divide-[#F1F5F9] text-xs sm:grid-cols-2 sm:divide-x">
                <div className="flex justify-between px-4 py-2">
                  <span className="text-[#6B7A93]">{isEn ? "Gross energy (÷ eff)" : "Energi kotor (÷ eff)"}</span>
                  <strong className="text-[#1A2235]">{hasil.energiKotor.toFixed(2)} kWh/hr</strong>
                </div>
                <div className="flex justify-between px-4 py-2">
                  <span className="text-[#6B7A93]">kWp min (÷ PSH)</span>
                  <strong className="text-[#1A2235]">{hasil.kwpMinimum.toFixed(3)} kWp</strong>
                </div>
                <div className="flex justify-between px-4 py-2">
                  <span className="text-[#6B7A93]">kWp + buffer {bufferPct}%</span>
                  <strong className="text-[#1A2235]">{hasil.kwpTarget.toFixed(3)} kWp</strong>
                </div>
                <div className="flex justify-between px-4 py-2">
                  <span className="text-[#6B7A93]">{isEn ? "Net daily yield" : "Produksi bersih/hari"}</span>
                  <strong className="text-[#16A34A]">{hasil.produksiBersih.toFixed(2)} kWh/hr</strong>
                </div>
              </div>
            </div>

            {/* CTAs: WhatsApp + Simpan ke Pipeline FieldOps */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <a
                href={`https://wa.me/${WA_NUMBER}?text=${waQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-lg bg-[#25D366] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#1da851]"
              >
                <span>{isEn ? "Consult via WhatsApp" : "Konsultasi via WhatsApp"}</span>
                <span>→</span>
              </a>

              {prospekTerkirim ? (
                <Link
                  href="/portal-masuk?tab=karyawan"
                  className="flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  {isEn
                    ? `Saved to Supabase (${nomorPenawaran ?? "OK"}) — Open Office →`
                    : `Tersimpan di Supabase (${nomorPenawaran ?? "OK"}) — Buka Panel Kantor →`}
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={mengirimProspek}
                  onClick={kirimKePipelineKantor}
                  className="flex items-center justify-center gap-2 rounded-lg bg-[#0B2D6B] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#1140A0] disabled:opacity-60"
                >
                  {mengirimProspek
                    ? isEn
                      ? "Saving to Supabase..."
                      : "Menyimpan ke Supabase..."
                    : isEn
                      ? `Request ${hasil.kwpActual.toFixed(1)} kWp Quote`
                      : `Ajukan Penawaran ${hasil.kwpActual.toFixed(1)} kWp`}
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="mt-6 text-[11px] leading-relaxed text-[#6B7A93]">
          {isEn
            ? "* Panel sizing depends purely on daily kWh, efficiency, and regional PSH. PLN tariff determines savings & payback. Figures are engineering estimates; contact PT. Magflow Elektrindo Persada for an official site survey and quotation."
            : "* Sizing panel murni dari kWh/hari, efisiensi, dan PSH wilayah. Tarif PLN menentukan nilai penghematan & balik modal. Angka bersifat estimasi teknis; hubungi tim PT. Magflow Elektrindo Persada untuk survei dan penawaran resmi."}
        </p>
      </div>
    </section>
  );
}
