"use client";

import { useMemo, useState } from "react";
import { FormProspek } from "@/components/situs/FormProspek";
import { OdometerAngka } from "@/components/ui-moments";
import { AntoraBtn } from "./ShellSitus";
import { hitungPlts, PLTS_ONGRID } from "@/lib/plts";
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
  const [tarifMode, setTarifMode] = useState("1441");
  const [tarifCustom, setTarifCustom] = useState(1441);
  const [luasAtap, setLuasAtap] = useState(80);
  const [wpMode, setWpMode] = useState("550");
  const [wpCustom, setWpCustom] = useState(550);
  const [psh, setPsh] = useState(4.5);
  const [sysType, setSysType] = useState<SystemType>("hybrid");
  const [siang, setSiang] = useState(PLTS_ONGRID.siangPct);
  const [showAdv, setShowAdv] = useState(false);
  const [effPct, setEffPct] = useState(85);
  const [bufferPct, setBufferPct] = useState(10);
  const [hargaKwpJuta, setHargaKwpJuta] = useState(15);
  const [eskalasiPct, setEskalasiPct] = useState(5);
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);

  const tarif = tarifMode === "custom" ? Math.max(tarifCustom, 1) : Number(tarifMode);
  const wp = wpMode === "custom" ? Math.max(wpCustom, 1) : Number(wpMode);

  // Baterai menyimpan listrik untuk malam; tanpa baterai hanya pemakaian siang yang bisa dihemat.
  const siangPct = sysType === "ongrid" ? siang : 100;
  const hasil = useMemo(
    () => hitungPlts({ kwhHari, tarif, luasAtap, wp, psh, effPct, bufferPct, hargaKwpJuta, eskalasiPct, siangPct }),
    [siangPct, kwhHari, effPct, bufferPct, wp, psh, hargaKwpJuta, eskalasiPct, tarif, luasAtap],
  );

  function ubahSistem(type: SystemType) {
    setSysType(type);
    setHargaKwpJuta(DEFAULT_PRICES[type]);
  }

  function ubahTagihan(raw: string) {
    const val = Number(raw);
    if (Number.isFinite(val) && val > 0) {
      const kwh = Math.round((val / Math.max(tarif, 1) / 30) * 10) / 10;
      setKwhHari(kwh);
    }
  }

  function resetSemua() {
    setKwhHari(60);
    setTarifMode("1441");
    setTarifCustom(1441);
    setLuasAtap(80);
    setWpMode("550");
    setWpCustom(550);
    setPsh(4.5);
    setSysType("hybrid");
    setEffPct(85);
    setBufferPct(10);
    setHargaKwpJuta(15);
    setEskalasiPct(5);
    setSiang(PLTS_ONGRID.siangPct);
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
      dipakai_siang_persen: siangPct,
      kapasitas_kwp: Number(hasil.kwpActual.toFixed(2)),
      panel: hasil.nPanel,
      watt_panel: wp,
      wilayah: namaWilayah,
      balik_modal_tahun: hasil.breakeven ? Number(hasil.breakeven.toFixed(1)) : "lebih dari 10",
    },
  };

  const urlPdf = `/api/pdf/plts?${new URLSearchParams({ kwh: String(kwhHari), tarif: String(tarif), atap: String(luasAtap), wp: String(wp), psh: String(psh), eff: String(effPct), buffer: String(bufferPct), harga: String(hargaKwpJuta), eskalasi: String(eskalasiPct), siang: String(siangPct), sistem: sysType })}`;

  const maxBar = Math.max(...hasil.hematPerTahun, 1);
  const breakYear = hasil.breakeven ? Math.ceil(hasil.breakeven) : -1;

  const waQuery = encodeURIComponent(
    isEn
      ? `Hello PT. Magflow Elektrindo Persada, I calculated a ${hasil.kwpActual.toFixed(2)} kWp (${sysType.toUpperCase()}, ${hasil.nPanel} panels × ${wp} Wp) solar PV estimate with ${formatRpCompact(hasil.biayaInvestasi)} budget. Could we schedule a consultation?`
      : `Halo PT. Magflow Elektrindo Persada, saya menghitung estimasi PLTS ${des(hasil.kwpActual, 2)} kWp (${sysType.toUpperCase()}, ${hasil.nPanel} panel × ${wp} Wp) dengan estimasi investasi ${formatRpCompact(hasil.biayaInvestasi)}. Mohon bantu konsultasi & survei lokasi.`,
  );

  const tagihanBulan = Math.round(kwhHari * tarif * 30);
  const hematBulan = hasil.hematTahun1 / 12;
  const persenGeser = Math.min(100, Math.max(0, ((tagihanBulan - 500_000) / (100_000_000 - 500_000)) * 100));

  const sistemOpsi = [
    { id: "ongrid", label: "On-Grid", ket: isEn ? "No battery, fastest payback" : "Tanpa baterai, balik modal tercepat" },
    { id: "hybrid", label: "Hybrid", ket: isEn ? "With battery backup" : "Dengan cadangan baterai" },
    { id: "offgrid", label: "Off-Grid", ket: isEn ? "Fully independent from PLN" : "Mandiri penuh tanpa PLN" },
  ] as const;

  const isianKecil =
    "h-11 w-full rounded-[10px] border border-[#0B192F]/12 bg-white px-3.5 text-[15px] text-[#0B192F] tabular-nums transition focus:border-[#15499A] focus:ring-4 focus:ring-[#15499A]/10 focus:outline-none";

  return (
    <section id="kalkulator-plts" className="bg-[#F4F6F9] py-12 lg:py-16">
      <div className="ant-shell">
        {!tanpaHeader && (
          <div className="mb-10 max-w-2xl">
            <h2 className="u-h3 text-[#0B192F]">{isEn ? "Calculate your energy savings." : "Hitung penghematan listrik Anda."}</h2>
            <p className="mt-3 text-[16px] leading-[1.5] text-[#243247]">
              {isEn ? "Slide your monthly electricity bill and see the estimate instantly." : "Masukkan tagihan bulanan Anda dan lihat perkiraannya langsung."}
            </p>
          </div>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Masukan */}
          <div className="rounded-[18px] bg-white p-6 shadow-[0_1px_0_rgba(11,25,47,0.04),0_20px_50px_-30px_rgba(11,25,47,0.25)] sm:p-8 lg:sticky lg:top-24 lg:col-span-5">
            <label htmlFor="plts-geser" className="block text-[14px] font-medium text-[#243247]">
              {isEn ? "Monthly electricity bill" : "Tagihan listrik per bulan"}
            </label>
            <p className="mt-2 text-[40px] leading-none font-semibold tracking-[-0.03em] text-[#0B192F] tabular-nums sm:text-[48px]">
              {formatRpCompact(tagihanBulan)}
            </p>
            <input
              id="plts-geser"
              type="range"
              min={500_000}
              max={100_000_000}
              step={100_000}
              value={Math.min(100_000_000, Math.max(500_000, tagihanBulan))}
              onChange={(e) => ubahTagihan(e.target.value)}
              className="mf-geser mt-6 w-full"
              style={{ ["--isi" as string]: `${persenGeser}%` }}
            />
            <div className="mt-2 flex justify-between text-[12px] text-[#243247]/60 tabular-nums">
              <span>Rp500 rb</span>
              <span>Rp100 jt</span>
            </div>

            <div className="mt-8">
              <span className="block text-[14px] font-medium text-[#243247]">{isEn ? "System type" : "Jenis sistem"}</span>
              <div role="tablist" className="mt-2 flex gap-6 border-b border-[#0B192F]/10">
                {sistemOpsi.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={sysType === opt.id}
                    onClick={() => ubahSistem(opt.id)}
                    className={`-mb-px border-b-2 pb-2.5 text-[15px] font-medium transition-colors ${
                      sysType === opt.id ? "border-[#15499A] text-[#0B192F]" : "border-transparent text-[#243247]/55 hover:text-[#0B192F]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-[13px] text-[#243247]/75">{sistemOpsi.find((o) => o.id === sysType)?.ket}</p>
              {sysType === "ongrid" && (
                <div className="mt-5">
                  <label htmlFor="plts-siang" className="flex justify-between text-[14px] font-medium text-[#243247]">
                    {isEn ? "Power used in the daytime" : "Listrik yang dipakai siang hari"}
                    <span className="text-[#0B192F] tabular-nums">{siang}%</span>
                  </label>
                  <input id="plts-siang" type="range" min={20} max={100} step={5} value={siang} onChange={(e) => setSiang(Number(e.target.value))} className="mf-geser mt-4 w-full" style={{ ["--isi" as string]: `${((siang - 20) / 80) * 100}%` }} />
                  <p className="mt-2.5 text-[13px] leading-[1.5] text-[#243247]/80">
                    {isEn ? "Without a battery, only daytime use lowers the bill." : "Tanpa baterai, hanya pemakaian siang yang mengurangi tagihan."}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="plts-wilayah" className="mb-1.5 block text-[13px] font-medium text-[#243247]">
                  {isEn ? "Location" : "Lokasi"}
                </label>
                <select id="plts-wilayah" value={psh} onChange={(e) => setPsh(Number(e.target.value))} className={isianKecil}>
                  {WILAYAH_PSH.map((w) => (
                    <option key={w.labelId} value={w.psh}>
                      {isEn ? w.labelEn : w.labelId}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="plts-luas-atap" className="mb-1.5 block text-[13px] font-medium text-[#243247]">
                  {isEn ? "Roof area (m²)" : "Luas atap (m²)"}
                </label>
                <input
                  id="plts-luas-atap"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={luasAtap}
                  onChange={(e) => setLuasAtap(Math.max(0, Number(e.target.value)))}
                  className={isianKecil}
                />
              </div>
            </div>

            <div className="mt-6 border-t border-[#0B192F]/8 pt-4">
              <button
                type="button"
                aria-expanded={showAdv}
                onClick={() => setShowAdv((v) => !v)}
                className="flex min-h-[40px] w-full items-center justify-between text-[13.5px] font-medium text-[#15499A] transition-colors hover:text-[#0B192F]"
              >
                <span>{isEn ? "More settings" : "Pengaturan lainnya"}</span>
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={`transition-transform ${showAdv ? "rotate-180" : ""}`}>
                  <path d="M2 4.5 6 8.5l4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </button>

              {showAdv && (
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="plts-kwh-hari" className="mb-1 block text-[12px] text-[#243247]">
                      {isEn ? "Usage (kWh/day)" : "Pemakaian (kWh/hari)"}
                    </label>
                    <input id="plts-kwh-hari" type="number" inputMode="decimal" min={1} step="0.5" value={kwhHari} onChange={(e) => setKwhHari(Math.max(0, Number(e.target.value)))} className={isianKecil} />
                  </div>
                  <div>
                    <label htmlFor="plts-tarif" className="mb-1 block text-[12px] text-[#243247]">
                      {isEn ? "Tariff" : "Tarif PLN"}
                    </label>
                    <select id="plts-tarif" value={tarifMode} onChange={(e) => setTarifMode(e.target.value)} className={isianKecil}>
                      <option value="1441">Rp1.441 (R1/B1)</option>
                      <option value="1699">Rp1.699 (R2/R3/B2)</option>
                      <option value="1115">Rp1.115 (I3)</option>
                      <option value="custom">{isEn ? "Custom…" : "Isi manual…"}</option>
                    </select>
                    {tarifMode === "custom" && (
                      <input type="number" inputMode="numeric" min={100} aria-label={isEn ? "Custom tariff per kWh" : "Tarif manual per kWh"} value={tarifCustom} onChange={(e) => setTarifCustom(Number(e.target.value))} className={`mt-2 ${isianKecil}`} />
                    )}
                  </div>
                  <div>
                    <label htmlFor="plts-modul-wp" className="mb-1 block text-[12px] text-[#243247]">
                      {isEn ? "Panel size" : "Ukuran panel"}
                    </label>
                    <select id="plts-modul-wp" value={wpMode} onChange={(e) => setWpMode(e.target.value)} className={isianKecil}>
                      <option value="450">450 Wp</option>
                      <option value="550">550 Wp</option>
                      <option value="600">600 Wp</option>
                      <option value="custom">{isEn ? "Custom…" : "Isi manual…"}</option>
                    </select>
                    {wpMode === "custom" && (
                      <input type="number" inputMode="numeric" min={100} aria-label={isEn ? "Custom module wattage" : "Kapasitas modul manual"} value={wpCustom} onChange={(e) => setWpCustom(Number(e.target.value))} className={`mt-2 ${isianKecil}`} />
                    )}
                  </div>
                  <div>
                    <label htmlFor="plts-harga" className="mb-1 block text-[12px] text-[#243247]">
                      {isEn ? "Price (M Rp/kWp)" : "Harga (jt/kWp)"}
                    </label>
                    <input id="plts-harga" type="number" min={5} max={40} value={hargaKwpJuta} onChange={(e) => setHargaKwpJuta(Number(e.target.value))} className={isianKecil} />
                  </div>
                  <div>
                    <label htmlFor="plts-eff" className="mb-1 block text-[12px] text-[#243247]">
                      {isEn ? "Efficiency (%)" : "Efisiensi (%)"}
                    </label>
                    <input id="plts-eff" type="number" min={60} max={98} value={effPct} onChange={(e) => setEffPct(Number(e.target.value))} className={isianKecil} />
                  </div>
                  <div>
                    <label htmlFor="plts-eskalasi" className="mb-1 block text-[12px] text-[#243247]">
                      {isEn ? "Tariff rise (%/yr)" : "Kenaikan tarif (%/thn)"}
                    </label>
                    <input id="plts-eskalasi" type="number" min={0} max={20} value={eskalasiPct} onChange={(e) => setEskalasiPct(Number(e.target.value))} className={isianKecil} />
                  </div>
                  <div className="col-span-2 flex items-center justify-between pt-1">
                    <label htmlFor="plts-buf" className="text-[12px] text-[#243247]">
                      {isEn ? "Capacity reserve" : "Cadangan kapasitas"} {bufferPct}%
                    </label>
                    <button type="button" onClick={resetSemua} className="text-[12.5px] font-medium text-[#15499A] hover:underline">
                      {isEn ? "Reset" : "Atur ulang"}
                    </button>
                  </div>
                  <input id="plts-buf" type="range" min={0} max={60} value={bufferPct} onChange={(e) => setBufferPct(Number(e.target.value))} className="mf-geser col-span-2" style={{ ["--isi" as string]: `${(bufferPct / 60) * 100}%` }} />
                </div>
              )}
            </div>
          </div>

          {/* Hasil */}
          <div className="space-y-6 lg:col-span-7">
            <div className="relative overflow-hidden rounded-[18px] bg-[#0B1A33] p-6 text-white sm:p-8">
              <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-[#2F6BFF]/25 blur-3xl" />
              <p className="relative text-[14px] text-white/70">{isEn ? "Estimated savings" : "Perkiraan penghematan"}</p>
              <div className="relative mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <OdometerAngka nilai={hematBulan} format={formatRpCompact} className="text-[52px] leading-none font-semibold tracking-[-0.03em] tabular-nums sm:text-[64px]" />
                <span className="text-[16px] text-white/70">{isEn ? "per month" : "per bulan"}</span>
              </div>

              <dl className="relative mt-8 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-white/12 pt-6 sm:grid-cols-4">
                <div>
                  <dt className="text-[12.5px] text-white/60">{isEn ? "Payback" : "Balik modal"}</dt>
                  <dd className="mt-1 text-[22px] font-semibold tabular-nums">{hasil.breakeven ? `${des(hasil.breakeven)} ${isEn ? "yrs" : "thn"}` : isEn ? ">10 yrs" : ">10 thn"}</dd>
                </div>
                <div>
                  <dt className="text-[12.5px] text-white/60">{isEn ? "Investment" : "Investasi"}</dt>
                  <dd className="mt-1 text-[22px] font-semibold tabular-nums">{formatRpCompact(hasil.biayaInvestasi)}</dd>
                </div>
                <div>
                  <dt className="text-[12.5px] text-white/60">{isEn ? "System size" : "Kapasitas"}</dt>
                  <dd className="mt-1 text-[22px] font-semibold tabular-nums">{des(hasil.kwpActual)} kWp</dd>
                </div>
                <div>
                  <dt className="text-[12.5px] text-white/60">{isEn ? "10-yr savings" : "Hemat 10 tahun"}</dt>
                  <dd className="mt-1 text-[22px] font-semibold text-[#8AB8FF] tabular-nums">{formatRpCompact(hasil.totalHemat)}</dd>
                </div>
              </dl>

              <div className="relative mt-8">
                <div className="flex h-24 items-end gap-1.5" onMouseLeave={() => setHoveredYear(null)}>
                  {hasil.hematPerTahun.map((val, idx) => {
                    const pct = Math.max(10, Math.round((val / maxBar) * 100));
                    const lunas = breakYear > 0 && idx + 1 >= breakYear;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onMouseEnter={() => setHoveredYear(idx)}
                        onFocus={() => setHoveredYear(idx)}
                        aria-label={`${isEn ? "Year" : "Tahun"} ${idx + 1}: ${formatRpCompact(val)}`}
                        style={{ height: `${pct}%` }}
                        className={`flex-1 rounded-t-[4px] transition-colors ${lunas ? "bg-[#4D8BFF]" : "bg-white/18"} ${hoveredYear === idx ? "!bg-white" : ""}`}
                      />
                    );
                  })}
                </div>
                <p className="mt-3 text-[12.5px] text-white/60 tabular-nums">
                  {hoveredYear !== null
                    ? `${isEn ? "Year" : "Tahun"} ${hoveredYear + 1}: ${formatRpCompact(hasil.hematPerTahun[hoveredYear] ?? 0)}`
                    : isEn
                      ? `Savings per year for 10 years · blue = after payback · ${hasil.nPanel} panels, ${hasil.coveragePct}% of your usage`
                      : `Hemat per tahun selama 10 tahun · biru = setelah balik modal · ${hasil.nPanel} panel, ${hasil.coveragePct}% kebutuhan`}
                </p>
              </div>

              {hasil.roofWarning && (
                <p className="relative mt-5 border-t border-white/12 pt-4 text-[13px] text-amber-200">
                  {isEn
                    ? `Your roof fits about ${hasil.maxPanelByRoof} panels; this needs ${hasil.nPanel}. We can suggest a carport or larger panels.`
                    : `Atap Anda muat sekitar ${hasil.maxPanelByRoof} panel, kebutuhan ini ${hasil.nPanel} panel. Kami bisa sarankan kanopi atau panel lebih besar.`}
                </p>
              )}
            </div>

            <PanelSurya3D nPanel={hasil.nPanel} kwpActual={hasil.kwpActual} isEn={isEn} />

            <div className="flex flex-wrap items-center gap-3.5">
              <FormProspek data={dataProspek} isEn={isEn} labelTombol={isEn ? "Get a free site survey" : "Minta survei gratis"} />
              <AntoraBtn href={`https://wa.me/${WA_NUMBER}?text=${waQuery}`} variant="black-outline" external>
                {isEn ? "Chat on WhatsApp" : "Tanya lewat WhatsApp"}
              </AntoraBtn>
            </div>
            <a href={urlPdf} download className="inline-flex min-h-[44px] items-center gap-2.5 text-[15px] font-medium text-[#15499A] underline-offset-4 hover:underline">
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M7.5 1v8.5M4 6.5l3.5 3.5L11 6.5M1.5 13.5h12" />
              </svg>
              {isEn ? "Save this result as a PDF" : "Simpan hasil ini sebagai PDF"}
            </a>
            <p className="text-[12.5px] text-[#243247]/60">
              {isEn ? "Indicative estimate. Final figures follow a site survey." : "Perkiraan awal. Angka final mengikuti survei lokasi."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
