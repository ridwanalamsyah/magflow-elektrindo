"use client";

import { useMemo, useState } from "react";
import { FormProspek } from "@/components/situs/FormProspek";
import { OdometerAngka } from "@/components/ui-moments";
import { AntoraBtn } from "./ShellSitus";
import { WA_NUMBER } from "./data";

type LevelTegangan = "20kv" | "70kv" | "150kv" | "500kv";
type ScopeKey = "primary" | "secondary" | "scada" | "saksi";

const DATA_TEGANGAN: Record<
  LevelTegangan,
  {
    label: string;
    hariPerBay: number;
    engineerDasar: number;
    standar: string[];
    alatUtama: string[];
  }
> = {
  "20kv": {
    label: "20 kV Kubikel / Distribusi",
    hariPerBay: 1.0,
    engineerDasar: 3,
    standar: ["IEC 62271-200", "IEC 60076-1", "SPLN D3.002"],
    alatUtama: ["Omicron CMC 356", "Megger DLRO 200", "Insulation Tester 5 kV"],
  },
  "70kv": {
    label: "70 kV Gardu Induk",
    hariPerBay: 2.0,
    engineerDasar: 4,
    standar: ["IEC 60076-1", "IEC 62271-100", "SPLN T5.002"],
    alatUtama: ["Omicron CPC 100", "Omicron CMC 356", "Kocos ACTAS P260", "Megger DLRO 200"],
  },
  "150kv": {
    label: "150 kV GI / GIS",
    hariPerBay: 2.8,
    engineerDasar: 6,
    standar: ["IEC 60076-1", "IEC 61869-2", "IEC 62271-100", "SPLN T5.002"],
    alatUtama: ["Omicron CPC 100 + TD1", "Omicron CMC 356", "Kocos ACTAS P260", "Megger DLRO 200"],
  },
  "500kv": {
    label: "275–500 kV GITET EHV",
    hariPerBay: 4.0,
    engineerDasar: 8,
    standar: ["IEC 60076-1", "IEC 61869-2", "IEC 62271-100", "IEC 61850", "SPLN T5.002"],
    alatUtama: [
      "Omicron CPC 100 + CP TD1",
      "Omicron CMC 356 (IEC 61850)",
      "Kocos ACTAS P260",
      "SF6 Gas Analyzer & DLRO 200",
    ],
  },
};

const DAFTAR_SCOPE: {
  id: ScopeKey;
  labelId: string;
  labelEn: string;
  bobotHari: number;
  uji: string[];
}[] = [
  {
    id: "primary",
    labelId: "Primary Injection & Uji Trafo/PMT",
    labelEn: "Primary Injection & HV Equipment",
    bobotHari: 1.0,
    uji: [
      "Insulation Resistance (IR/PI)",
      "Contact Resistance (DLRO 200)",
      "CB Timing Open/Close (Kocos)",
      "CT/VT Ratio & Polarity (CPC 100)",
      "Tan Delta & Winding Ratio",
    ],
  },
  {
    id: "secondary",
    labelId: "Secondary Injection & Relay Proteksi",
    labelEn: "Secondary Injection & Relay Protection",
    bobotHari: 0.9,
    uji: [
      "Overcurrent / Earth Fault (50/51)",
      "Differential Protection (87T/87L)",
      "Distance Relay (21) & Auto-Reclose",
      "Trip Matrix & Interlock Logic",
    ],
  },
  {
    id: "scada",
    labelId: "Integrasi SCADA / SAS IEC 61850",
    labelEn: "SCADA / SAS IEC 61850 Integration",
    bobotHari: 0.6,
    uji: [
      "GOOSE Messaging Verification",
      "Point-to-Point Telecontrol RTU",
      "SOE Timestamp & Alarm Check",
    ],
  },
  {
    id: "saksi",
    labelId: "Energize & Pendampingan Saksi PLN",
    labelEn: "Energization & PLN Witnessing",
    bobotHari: 0.5,
    uji: [
      "Pre-Energize Safety Audit & LOTO",
      "Witnessed Functional Test (Hold Point)",
      "As-Built Report & QR Test Certificate",
    ],
  },
];

export function EstimatorTc({ isEn = false }: { isEn?: boolean }) {
  const [tegangan, setTegangan] = useState<LevelTegangan>("150kv");
  const [bayTrafo, setBayTrafo] = useState(1);
  const [bayLine, setBayLine] = useState(2);
  const [bayKopel, setBayKopel] = useState(1);
  const [scopes, setScopes] = useState<ScopeKey[]>(["primary", "secondary", "saksi"]);
  const [lokasi, setLokasi] = useState("Jawa Barat / Jabodetabek");

  function toggleScope(k: ScopeKey) {
    setScopes((prev) =>
      prev.includes(k) ? (prev.length > 1 ? prev.filter((x) => x !== k) : prev) : [...prev, k],
    );
  }

  const hasil = useMemo(() => {
    const cfg = DATA_TEGANGAN[tegangan];
    const totalBay = Math.max(1, bayTrafo + bayLine + bayKopel);
    const bobotScope = DAFTAR_SCOPE.filter((s) => scopes.includes(s.id)).reduce(
      (a, b) => a + b.bobotHari,
      0,
    );
    const durasiHari = Math.max(2, Math.ceil(totalBay * cfg.hariPerBay * (0.55 + bobotScope * 0.35)));
    const jendelaPadam = Math.max(1, Math.ceil(durasiHari * 0.4));
    const timJumlah =
      cfg.engineerDasar + (totalBay >= 5 ? 2 : 0) + (scopes.includes("scada") ? 1 : 0);
    const daftarUji = DAFTAR_SCOPE.filter((s) => scopes.includes(s.id)).flatMap((s) => s.uji);

    return {
      cfg,
      totalBay,
      durasiHari,
      jendelaPadam,
      timJumlah,
      daftarUji,
    };
  }, [tegangan, bayTrafo, bayLine, bayKopel, scopes]);

  const dataProspek = {
    sumber: "estimator_tc" as const,
    layanan: "Testing & Commissioning",
    ringkasan: `T&C ${hasil.cfg.label}, ${hasil.totalBay} bay, ${lokasi}`,
    detail: {
      tegangan: hasil.cfg.label,
      bay_trafo: bayTrafo,
      bay_line: bayLine,
      bay_kopel: bayKopel,
      lingkup: scopes.join(", "),
      lokasi,
      estimasi_hari_kerja: hasil.durasiHari,
      tim_orang: hasil.timJumlah,
    },
  };

  const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    `Halo PT. Magflow Elektrindo Persada, saya ingin meminta penawaran Testing & Commissioning untuk ${hasil.cfg.label} (${bayTrafo} Bay Trafo, ${bayLine} Bay Line, ${bayKopel} Bay Kopel) di ${lokasi}. Estimasi durasi ${hasil.durasiHari} hari kerja dengan lingkup: ${scopes.join(", ")}.`,
  )}`;

  return (
    <div className="grid items-start gap-7 lg:grid-cols-12">
      {/* Input Panel — Unified 0px Architectural Magflow Surface (RX-AS-10 Shape Lock) */}
      <div className="space-y-6 border border-[#15499A]/16 bg-[#F6F5F0] p-6 sm:p-7 lg:col-span-5 rounded-[14px] overflow-hidden">
        <div>
          <span className="mb-2 block text-[13px] font-semibold text-[#0B192F]">
            {isEn ? "System voltage level" : "Level tegangan sistem"}
          </span>
          <div className="grid grid-cols-2 border-t border-l border-[#15499A]/25 sm:grid-cols-4">
            {(
              [
                { id: "20kv", label: "20 kV" },
                { id: "70kv", label: "70 kV" },
                { id: "150kv", label: "150 kV" },
                { id: "500kv", label: "275–500 kV" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTegangan(opt.id)}
                className={`min-h-[44px] border-r border-b border-[#15499A]/25 px-2 text-[13px] font-medium tabular-nums transition-colors ${
                  tegangan === opt.id
                    ? "bg-[#15499A] text-white"
                    : "bg-white text-[#0B192F] hover:bg-[#EBF3FC]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="tc-bay-trafo" className="mb-1.5 block text-[13px] font-medium text-[#243247]">
              Bay Trafo
            </label>
            <input
              id="tc-bay-trafo"
              type="number"
              inputMode="numeric"
              min={0}
              max={12}
              value={bayTrafo}
              onChange={(e) => setBayTrafo(Math.max(0, Number(e.target.value)))}
              className="h-11 w-full border border-[#15499A]/20 bg-white px-3 text-base font-medium text-[#0B192F] tabular-nums focus:border-[#15499A] sm:text-sm rounded-[10px]"
            />
          </div>
          <div>
            <label htmlFor="tc-bay-line" className="mb-1.5 block text-[13px] font-medium text-[#243247]">
              Bay Line
            </label>
            <input
              id="tc-bay-line"
              type="number"
              inputMode="numeric"
              min={0}
              max={16}
              value={bayLine}
              onChange={(e) => setBayLine(Math.max(0, Number(e.target.value)))}
              className="h-11 w-full border border-[#15499A]/20 bg-white px-3 text-base font-medium text-[#0B192F] tabular-nums focus:border-[#15499A] sm:text-sm rounded-[10px]"
            />
          </div>
          <div>
            <label htmlFor="tc-bay-kopel" className="mb-1.5 block text-[13px] font-medium text-[#243247]">
              Bay Kopel
            </label>
            <input
              id="tc-bay-kopel"
              type="number"
              inputMode="numeric"
              min={0}
              max={8}
              value={bayKopel}
              onChange={(e) => setBayKopel(Math.max(0, Number(e.target.value)))}
              className="h-11 w-full border border-[#15499A]/20 bg-white px-3 text-base font-medium text-[#0B192F] tabular-nums focus:border-[#15499A] sm:text-sm rounded-[10px]"
            />
          </div>
        </div>

        <div>
          <span className="mb-2 block text-[13px] font-semibold text-[#0B192F]">
            {isEn ? "Commissioning scope" : "Lingkup pengujian"}
          </span>
          <div className="space-y-2">
            {DAFTAR_SCOPE.map((sc) => {
              const aktif = scopes.includes(sc.id);
              return (
                <button
                  key={sc.id}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => toggleScope(sc.id)}
                  className={`flex min-h-[44px] w-full items-center justify-between border px-3.5 py-2.5 text-left text-[13px] font-medium transition-colors ${
                    aktif
                      ? "border-[#15499A] bg-[#EBF3FC] text-[#0B192F]"
                      : "border-[#15499A]/18 bg-white text-[#243247] hover:border-[#15499A]/45"
                  }`}
                >
                  <span>{isEn ? sc.labelEn : sc.labelId}</span>
                  <span className="font-semibold text-[#15499A]">{aktif ? "✓" : "+"}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="tc-lokasi-proyek" className="mb-1.5 block text-[13px] font-semibold text-[#0B192F]">
            {isEn ? "Project region" : "Lokasi proyek"}
          </label>
          <select
            id="tc-lokasi-proyek"
            value={lokasi}
            onChange={(e) => setLokasi(e.target.value)}
            className="h-11 w-full border border-[#15499A]/20 bg-white px-3 text-base text-[#0B192F] focus:border-[#15499A] sm:text-sm rounded-[10px]"
          >
            <option>Jawa Barat / Jabodetabek</option>
            <option>Jawa Tengah / DIY / Jawa Timur</option>
            <option>Sumatera (Lampung / Sumbar / Riau / Batam)</option>
            <option>Kalimantan / Sulawesi / Indonesia Timur</option>
          </select>
        </div>
      </div>

      {/* Output Panel */}
      <div className="space-y-6 lg:col-span-7">
        <div className="ant-carbon-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/15 pb-6">
            <div>
              <p className="text-[13px] text-[#8AB8FF]">{hasil.cfg.label}</p>
              <p className="mt-1.5 text-3xl font-semibold tracking-tight text-white tabular-nums sm:text-4xl">
                <OdometerAngka
                  nilai={hasil.durasiHari}
                  akhiran={isEn ? " working days" : " hari kerja"}
                />
              </p>
              <p className="mt-1.5 text-[13px] text-white/75 tabular-nums">
                {isEn
                  ? `Estimated outage window: ${hasil.jendelaPadam} days · ${hasil.totalBay} bays total`
                  : `Perkiraan jendela padam: ${hasil.jendelaPadam} hari · total ${hasil.totalBay} bay`}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[13px] text-[#8AB8FF]">
                {isEn ? "Recommended crew" : "Rekomendasi tim"}
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-white tabular-nums sm:text-3xl">
                <OdometerAngka
                  nilai={hasil.timJumlah}
                  akhiran={isEn ? " engineers" : " personel"}
                />
              </p>
              <p className="mt-1 text-[12px] text-white/65">Lead T&amp;C · Relay · HV · K3</p>
            </div>
          </div>

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-[13px] font-semibold text-white">
                {isEn ? "Calibrated test instruments" : "Alat uji direkomendasikan"}
              </p>
              <ul className="mt-2.5 space-y-1.5 text-[13px] text-white/80">
                {hasil.cfg.alatUtama.map((al) => (
                  <li key={al} className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 shrink-0 bg-[#8AB8FF]" />
                    <span>{al}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-[13px] font-semibold text-white">
                {isEn ? "Reference standards" : "Standar acuan wajib"}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {hasil.cfg.standar.map((st) => (
                  <span
                    key={st}
                    className="rounded-[6px] border border-white/25 bg-white/8 px-2.5 py-1 text-[12px] font-medium text-white tabular-nums"
                  >
                    {st}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="border border-[#15499A]/16 bg-white p-6 rounded-[14px] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="u-pilat-20 text-[#0B192F]">
              {isEn ? "Included Mandatory Tests" : "Daftar Item Pengujian Wajib"} ({hasil.daftarUji.length})
            </h3>
            <span className="text-[13px] font-medium text-[#15499A]">ITP + Sertifikat QR</span>
          </div>
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {hasil.daftarUji.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-[13.5px] text-[#243247]">
                <span className="mt-0.5 font-semibold text-[#15499A]" aria-hidden="true">
                  ✓
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-3.5">
          <FormProspek
            data={dataProspek}
            isEn={isEn}
            labelTombol={isEn ? "Request Formal T&C Proposal" : "Minta Penawaran Resmi T&C"}
          />
          <AntoraBtn href={waUrl} variant="black-outline" external>
            {isEn ? "Consult on WhatsApp" : "Konsultasi di WhatsApp"}
          </AntoraBtn>
        </div>
      </div>
    </div>
  );
}
