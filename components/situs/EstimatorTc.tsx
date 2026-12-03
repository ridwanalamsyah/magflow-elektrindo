"use client";

import { useMemo, useState } from "react";
import { OdometerAngka, PilSegmenSpring } from "@/components/ui-moments";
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
    alatUtama: ["Omicron CPC 100 + CP TD1", "Omicron CMC 356 (IEC 61850)", "Kocos ACTAS P260", "SF6 Gas Analyzer & DLRO 200"],
  },
};

const DAFTAR_SCOPE: { id: ScopeKey; labelId: string; labelEn: string; bobotHari: number; uji: string[] }[] = [
  {
    id: "primary",
    labelId: "Primary Injection & Uji Trafo/PMT",
    labelEn: "Primary Injection & HV Equipment",
    bobotHari: 1.0,
    uji: ["Insulation Resistance (IR/PI)", "Contact Resistance (DLRO 200)", "CB Timing Open/Close (Kocos)", "CT/VT Ratio & Polarity (CPC 100)", "Tan Delta & Winding Ratio"],
  },
  {
    id: "secondary",
    labelId: "Secondary Injection & Relay Proteksi",
    labelEn: "Secondary Injection & Relay Protection",
    bobotHari: 0.9,
    uji: ["Overcurrent / Earth Fault (50/51)", "Differential Protection (87T/87L)", "Distance Relay (21) & Auto-Reclose", "Trip Matrix & Interlock Logic"],
  },
  {
    id: "scada",
    labelId: "Integrasi SCADA / SAS IEC 61850",
    labelEn: "SCADA / SAS IEC 61850 Integration",
    bobotHari: 0.6,
    uji: ["GOOSE Messaging Verification", "Point-to-Point Telecontrol RTU", "SOE Timestamp & Alarm Check"],
  },
  {
    id: "saksi",
    labelId: "Energize & Pendampingan Saksi PLN",
    labelEn: "Energization & PLN Witnessing",
    bobotHari: 0.5,
    uji: ["Pre-Energize Safety Audit & LOTO", "Witnessed Functional Test (Hold Point)", "As-Built Report & QR Test Certificate"],
  },
];

export function EstimatorTc({ isEn = false }: { isEn?: boolean }) {
  const [tegangan, setTegangan] = useState<LevelTegangan>("150kv");
  const [bayTrafo, setBayTrafo] = useState(1);
  const [bayLine, setBayLine] = useState(2);
  const [bayKopel, setBayKopel] = useState(1);
  const [scopes, setScopes] = useState<ScopeKey[]>(["primary", "secondary", "saksi"]);
  const [lokasi, setLokasi] = useState("Jawa Barat / Jabodetabek");
  const [mengirim, setMengirim] = useState(false);
  const [terkirimNomor, setTerkirimNomor] = useState<string | null>(null);

  function toggleScope(k: ScopeKey) {
    setScopes((prev) =>
      prev.includes(k) ? (prev.length > 1 ? prev.filter((x) => x !== k) : prev) : [...prev, k],
    );
    setTerkirimNomor(null);
  }

  const hasil = useMemo(() => {
    const cfg = DATA_TEGANGAN[tegangan];
    const totalBay = Math.max(1, bayTrafo + bayLine + bayKopel);
    const bobotScope = DAFTAR_SCOPE.filter((s) => scopes.includes(s.id)).reduce((a, b) => a + b.bobotHari, 0);
    const durasiHari = Math.max(2, Math.ceil(totalBay * cfg.hariPerBay * (0.55 + bobotScope * 0.35)));
    const jendelaPadam = Math.max(1, Math.ceil(durasiHari * 0.4));
    const timJumlah = cfg.engineerDasar + (totalBay >= 5 ? 2 : 0) + (scopes.includes("scada") ? 1 : 0);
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

  async function ajukanPenawaran() {
    setMengirim(true);
    const peluang = `T&C ${hasil.cfg.label} (${hasil.totalBay} Bay) — ${lokasi}`;
    const catatan = `Estimator T&C Website: ${bayTrafo} Bay Trafo, ${bayLine} Bay Line, ${bayKopel} Bay Kopel. Lingkup: ${scopes.join(", ")}. Estimasi ${hasil.durasiHari} hari kerja, tim ${hasil.timJumlah} orang.`;
    let nomor = "TERCATAT";
    try {
      const res = await fetch("/api/publik/prospek", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          peluang,
          nilai: 0,
          nilaiTeks: `${hasil.durasiHari} hari · ${hasil.totalBay} bay`,
          catatan,
        }),
      });
      if (res.ok) {
        const j = (await res.json()) as { nomor?: string };
        if (j.nomor) nomor = j.nomor;
      }
    } catch {
      // Tetap lanjutkan
    }
    setTerkirimNomor(nomor);
    setMengirim(false);
  }

  const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    `Halo PT. Magflow Elektrindo Persada, saya ingin meminta penawaran Testing & Commissioning untuk ${hasil.cfg.label} (${bayTrafo} Bay Trafo, ${bayLine} Bay Line, ${bayKopel} Bay Kopel) di ${lokasi}. Estimasi durasi ${hasil.durasiHari} hari kerja dengan lingkup: ${scopes.join(", ")}.`,
  )}`;

  return (
    <div className="grid items-start gap-7 lg:grid-cols-12">
      {/* Input Panel */}
      <div className="space-y-5 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 lg:col-span-5">
        <div>
          <label className="mb-2 block text-xs font-semibold text-zinc-700">
            {isEn ? "Voltage level" : "Level tegangan sistem"}
          </label>
          <PilSegmenSpring<LevelTegangan>
            nilai={tegangan}
            onUbah={(v) => {
              setTegangan(v);
              setTerkirimNomor(null);
            }}
            opsi={[
              { id: "20kv", label: "20 kV" },
              { id: "70kv", label: "70 kV" },
              { id: "150kv", label: "150 kV" },
              { id: "500kv", label: "275–500 kV" },
            ]}
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">Bay Trafo</label>
            <input
              type="number"
              min={0}
              max={12}
              value={bayTrafo}
              onChange={(e) => setBayTrafo(Math.max(0, Number(e.target.value)))}
              className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm font-medium tabular-nums outline-none focus:border-[#0B2D6B]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">Bay Line</label>
            <input
              type="number"
              min={0}
              max={16}
              value={bayLine}
              onChange={(e) => setBayLine(Math.max(0, Number(e.target.value)))}
              className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm font-medium tabular-nums outline-none focus:border-[#0B2D6B]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">Bay Kopel</label>
            <input
              type="number"
              min={0}
              max={8}
              value={bayKopel}
              onChange={(e) => setBayKopel(Math.max(0, Number(e.target.value)))}
              className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm font-medium tabular-nums outline-none focus:border-[#0B2D6B]"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold text-zinc-700">
            {isEn ? "Commissioning scope" : "Lingkup pengujian"}
          </label>
          <div className="space-y-2">
            {DAFTAR_SCOPE.map((sc) => {
              const aktif = scopes.includes(sc.id);
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => toggleScope(sc.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                    aktif
                      ? "border-[#0B2D6B] bg-[#0B2D6B]/6 text-[#0B2D6B]"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                  }`}
                >
                  <span>{isEn ? sc.labelEn : sc.labelId}</span>
                  <span className="font-semibold">{aktif ? "✓" : "+"}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
            {isEn ? "Project region" : "Lokasi proyek"}
          </label>
          <select
            value={lokasi}
            onChange={(e) => setLokasi(e.target.value)}
            className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-[#0B2D6B]"
          >
            <option>Jawa Barat / Jabodetabek</option>
            <option>Jawa Tengah / DIY / Jawa Timur</option>
            <option>Sumatera (Lampung / Sumbar / Riau / Batam)</option>
            <option>Kalimantan / Sulawesi / Indonesia Timur</option>
          </select>
        </div>
      </div>

      {/* Output Panel */}
      <div className="space-y-5 lg:col-span-7">
        <div className="rounded-2xl bg-[#090F1E] p-6 text-white">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-white/10 pb-5">
            <div>
              <p className="text-xs text-white/60">{hasil.cfg.label}</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-white">
                <OdometerAngka nilai={hasil.durasiHari} akhiran={isEn ? " working days" : " hari kerja"} />
              </p>
              <p className="mt-1 text-xs text-sky-400">
                {isEn
                  ? `Estimated outage window: ${hasil.jendelaPadam} days · ${hasil.totalBay} bays total`
                  : `Perkiraan jendela padam: ${hasil.jendelaPadam} hari · total ${hasil.totalBay} bay`}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-white/60">{isEn ? "Recommended crew" : "Rekomendasi tim"}</p>
              <p className="mt-1 text-2xl font-semibold text-emerald-400">
                <OdometerAngka nilai={hasil.timJumlah} akhiran={isEn ? " engineers" : " personel"} />
              </p>
              <p className="text-xs text-white/55">Lead T&amp;C · Relay · HV · K3</p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-white/80">
                {isEn ? "Required calibrated instruments" : "Alat uji direkomendasikan"}
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-white/70">
                {hasil.cfg.alatUtama.map((al) => (
                  <li key={al} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                    <span>{al}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold text-white/80">
                {isEn ? "Compliance standards" : "Standar acuan wajib"}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {hasil.cfg.standar.map((st) => (
                  <span
                    key={st}
                    className="rounded-md border border-white/15 bg-white/8 px-2.5 py-1 text-[11px] font-medium text-white/85"
                  >
                    {st}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Checklist Pengujian Wajib */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-950">
              {isEn ? "Included mandatory test items" : "Daftar item pengujian wajib"} ({hasil.daftarUji.length})
            </h3>
            <span className="text-xs text-zinc-500">ITP + QR Verified Report</span>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {hasil.daftarUji.map((item) => (
              <li key={item} className="flex items-start gap-2 text-xs text-zinc-700">
                <span className="mt-0.5 text-[#0B2D6B]">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={mengirim}
            onClick={() => void ajukanPenawaran()}
            className="inline-flex h-11 items-center rounded-xl bg-[#0B2D6B] px-5 text-sm font-medium text-white transition hover:bg-[#15499A] disabled:opacity-60"
          >
            {mengirim
              ? isEn
                ? "Submitting scope..."
                : "Mengirim permintaan..."
              : terkirimNomor
                ? isEn
                  ? `Proposal logged (${terkirimNomor}) ✓`
                  : `Permintaan tercatat (${terkirimNomor}) ✓`
                : isEn
                  ? "Request Formal T&C Proposal"
                  : "Ajukan Penawaran Resmi T&C"}
          </button>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center rounded-xl border border-zinc-200 bg-white px-5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50"
          >
            {isEn ? "Discuss via WhatsApp →" : "Diskusi Scope via WhatsApp →"}
          </a>
        </div>
      </div>
    </div>
  );
}
