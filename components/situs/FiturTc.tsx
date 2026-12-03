"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { WA_NUMBER } from "./data";
import { OdometerAngka } from "@/components/ui-moments";

export type KategoriItp = "trafo" | "pmt" | "ctvt" | "relay" | "gis" | "ground";

const MATRIKS_ITP: Record<
  KategoriItp,
  {
    label: string;
    baris: { item: string; std: string; batas: string; titik: "H" | "W"; alat: string }[];
  }
> = {
  trafo: {
    label: "Trafo Daya",
    baris: [
      { item: "Insulation Resistance (IR) & Polarization Index (PI)", std: "IEC 60076-1", batas: "≥ 1.000 MΩ @ 5 kV, PI ≥ 1,3", titik: "H", alat: "Megger MIT525" },
      { item: "Transformer Turns Ratio (TTR) semua tap", std: "IEC 60076-1", batas: "Galat ≤ ±0,5% rasio nominal", titik: "W", alat: "Omicron CPC 100" },
      { item: "Winding Resistance & OLTC Continuity", std: "IEC 60076-1", batas: "Deviasi antar fasa ≤ 2%", titik: "W", alat: "Omicron CPC 100" },
      { item: "Tan Delta & Kapasitansi Belitan / Bushing", std: "IEC 60137", batas: "Tan δ ≤ 0,5% (20°C)", titik: "W", alat: "Omicron CP TD1" },
      { item: "Breakdown Voltage (BDV) & DGA Oli", std: "IEC 60156", batas: "BDV ≥ 60 kV / 2,5 mm", titik: "H", alat: "Oil Tester 100 kV" },
    ],
  },
  pmt: {
    label: "PMT / Circuit Breaker",
    baris: [
      { item: "Waktu Buka / Tutup (Open-Close Timing) & Sinkronisasi", std: "IEC 62271-100", batas: "Open ≤ 33 ms, Δ fasa ≤ 2 ms", titik: "H", alat: "Kocos ACTAS P260" },
      { item: "Tahanan Kontak Utama (Contact Resistance)", std: "IEC 62271-100", batas: "≤ 50 µΩ @ 200 A DC", titik: "W", alat: "Megger DLRO 200" },
      { item: "Kurva Kecepatan Kontak & Arus Coil Trip/Close", std: "IEC 62271-100", batas: "Sesuai kurva pabrikan", titik: "W", alat: "Kocos ACTAS P260" },
      { item: "Kualitas Gas SF6 (Dew Point, Purity, SO₂)", std: "IEC 60480", batas: "Purity ≥ 97%, Dew ≤ -15°C", titik: "H", alat: "SF6 Multi-Analyzer" },
    ],
  },
  ctvt: {
    label: "CT & PT/VT",
    baris: [
      { item: "Rasio, Polaritas & Kesalahan Sudut Fasa CT", std: "IEC 61869-2", batas: "Kelas 0,2S / 5P20", titik: "W", alat: "Omicron CT Analyzer" },
      { item: "Kurva Eksitasi (Knee Point) & Burden CT", std: "IEC 61869-2", batas: "Sesuai nameplate & desain", titik: "W", alat: "Omicron CPC 100" },
      { item: "Rasio & Polaritas VT / CVT 150–500 kV", std: "IEC 61869-3", batas: "Galat ≤ ±0,5%", titik: "W", alat: "Omicron CPC 100" },
      { item: "Insulation Resistance Primer–Sekunder–Tanah", std: "IEC 61869-1", batas: "≥ 1.000 MΩ @ 2,5–5 kV", titik: "W", alat: "Megger 5 kV" },
    ],
  },
  relay: {
    label: "Relay & IEC 61850",
    baris: [
      { item: "Uji Pickup & Karakteristik Waktu OCR/GFR (50/51)", std: "SPLN T5.002", batas: "Galat arus ≤ ±5%, waktu ≤ ±3%", titik: "W", alat: "Omicron CMC 356" },
      { item: "Uji Relay Diferensial Trafo / Line (87T / 87L)", std: "SPLN T5.002", batas: "Slope & stabilitas sesuai setting", titik: "H", alat: "Omicron CMC 356" },
      { item: "Uji Distance Protection (21) Zone 1–3 & Teleproteksi", std: "IEEE C37.113", batas: "Reach ≤ ±5%, Zone 1 ≤ 30 ms", titik: "H", alat: "Omicron CMC 356" },
      { item: "Verifikasi GOOSE, MMS & Interlock SCADA/SAS", std: "IEC 61850", batas: "Latency GOOSE < 3 ms, 100% point OK", titik: "H", alat: "Omicron IEDScout" },
    ],
  },
  gis: {
    label: "GIS & Kabel HV",
    baris: [
      { item: "HV AC Withstand / VLF Test & Partial Discharge", std: "IEC 62271-203", batas: "Lulus 1 menit tanpa flashover", titik: "H", alat: "HV Resonant Test Set" },
      { item: "Uji Kebocoran Gas SF6 Kompartemen GIS", std: "IEC 62271-203", batas: "Kebocoran < 0,5% per tahun", titik: "H", alat: "SF6 Leak Detector" },
      { item: "Tahanan Isolasi & Sheath Test Kabel 20–150 kV", std: "IEC 60840", batas: "Lulus 10 kV DC selama 1 menit", titik: "W", alat: "DC Hipot Tester" },
    ],
  },
  ground: {
    label: "Grounding Grid",
    baris: [
      { item: "Pengukuran Tahanan Pembumian (Fall of Potential)", std: "IEC 61936 / IEEE 80", batas: "GI 150–500 kV ≤ 1,0 Ω", titik: "H", alat: "Earth Tester 4-Pole" },
      { item: "Uji Kontinuitas Bonding Rangka & Pagar Switchyard", std: "IEEE 80", batas: "≤ 0,1 Ω tiap titik sambungan", titik: "W", alat: "Megger DLRO 200" },
      { item: "Pengukuran Tegangan Langkah & Sentuh (Step/Touch)", std: "IEEE 80", batas: "Di bawah ambang aman 50 kg", titik: "W", alat: "CPC 100 + HGT1" },
    ],
  },
};

export function MatriksStandarItp({ isEn = false }: { isEn?: boolean }) {
  const [kat, setKat] = useState<KategoriItp>("trafo");
  const aktif = MATRIKS_ITP[kat];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(MATRIKS_ITP) as KategoriItp[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKat(k)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              kat === k
                ? "bg-zinc-950 text-white"
                : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950"
            }`}
          >
            {MATRIKS_ITP[k].label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-500">
            <tr>
              <th className="px-4 py-3 font-medium">{isEn ? "Test Item" : "Item Pengujian"}</th>
              <th className="px-4 py-3 font-medium">{isEn ? "Standard" : "Standar"}</th>
              <th className="px-4 py-3 text-center font-medium">{isEn ? "Point" : "Titik"}</th>
              <th className="px-4 py-3 font-medium">{isEn ? "Acceptance Criteria" : "Kriteria Lulus"}</th>
              <th className="px-4 py-3 font-medium">{isEn ? "Instrument" : "Alat Uji"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {aktif.baris.map((b) => (
              <tr key={b.item} className="hover:bg-zinc-50/60">
                <td className="px-4 py-3 font-medium text-zinc-950">{b.item}</td>
                <td className="px-4 py-3 text-[#0B2D6B] font-medium">{b.std}</td>
                <td className="px-4 py-3 text-center">
                  <span
                    title={b.titik === "H" ? "Hold Point (wajib saksi PLN)" : "Witness Point"}
                    className={`inline-flex h-6 w-6 items-center justify-center rounded text-[11px] font-semibold ${
                      b.titik === "H" ? "bg-zinc-950 text-white" : "border border-zinc-300 text-zinc-700"
                    }`}
                  >
                    {b.titik}
                  </span>
                </td>
                <td className="px-4 py-3 text-zinc-600">{b.batas}</td>
                <td className="px-4 py-3 text-zinc-700">{b.alat}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-zinc-100 bg-zinc-50/70 px-4 py-2.5 text-[11px] text-zinc-500">
          <strong>H (Hold Point)</strong> = pengujian wajib disaksikan langsung oleh pengawas PLN/klien sebelum tahap lanjut ·{" "}
          <strong>W (Witness Point)</strong> = saksi diundang hadir.
        </div>
      </div>
    </div>
  );
}

/** Kotak cek publik keaslian laporan uji -> langsung ke /verifikasi/[kode] */
export function VerifikasiLaporanPublik({ isEn = false }: { isEn?: boolean }) {
  const router = useRouter();
  const [kode, setKode] = useState("");

  function cek(e: React.FormEvent) {
    e.preventDefault();
    const bersih = kode.trim().toUpperCase();
    if (!bersih) return;
    router.push(`/verifikasi/${encodeURIComponent(bersih)}`);
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6">
      <p className="text-xs font-semibold text-[#0B2D6B]">
        {isEn ? "Public QR Certificate Check" : "Cek Keaslian Laporan Uji (QR)"}
      </p>
      <h3 className="mt-1 text-lg font-semibold text-zinc-950">
        {isEn ? "Verify official Magflow T&C test report" : "Verifikasi sertifikat hasil pengujian Magflow"}
      </h3>
      <p className="mt-1.5 text-xs leading-[1.45] text-zinc-600">
        {isEn
          ? "Enter the report code printed on the PDF/QR stamp to verify authenticity, calibrated tool ID, and witness signature."
          : "Masukkan nomor laporan pada dokumen PDF atau hasil pindai QR untuk mengecek keaslian, nomor seri alat uji terkalibrasi, dan status kelulusan."}
      </p>

      <form onSubmit={cek} className="mt-4 flex flex-wrap gap-2.5">
        <input
          type="text"
          value={kode}
          onChange={(e) => setKode(e.target.value)}
          placeholder="mis. UJI-2026-081"
          className="h-11 flex-1 min-w-[200px] rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm font-medium uppercase outline-none focus:border-[#0B2D6B] focus:bg-white"
        />
        <button
          type="submit"
          className="inline-flex h-11 items-center rounded-xl bg-[#0B2D6B] px-5 text-sm font-medium text-white transition hover:bg-[#15499A]"
        >
          {isEn ? "Verify Report →" : "Cek Keaslian →"}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
        <span>{isEn ? "Sample active reports:" : "Coba periksa laporan aktif:"}</span>
        {["UJI-2026-081", "UJI-2026-082", "UJI-2026-079"].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => router.push(`/verifikasi/${c}`)}
            className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-medium text-[#0B2D6B] transition hover:border-[#0B2D6B]"
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}

const ALAT_SEWA = [
  { id: "cmc356", nama: "Omicron CMC 356 (Relay Tester)", tarifHari: 5200000, kalibrasi: "Aktif s.d. Feb 2027" },
  { id: "cpc100", nama: "Omicron CPC 100 + TD1 (Primary Injection)", tarifHari: 6500000, kalibrasi: "Aktif s.d. Mar 2027" },
  { id: "actas", nama: "Kocos ACTAS P260 (CB Analyzer)", tarifHari: 3800000, kalibrasi: "Aktif s.d. Apr 2027" },
  { id: "dlro", nama: "Megger DLRO 200 (Micro-Ohm 200 A)", tarifHari: 1900000, kalibrasi: "Aktif s.d. Des 2026" },
];

const MOBILISASI_WILAYAH: Record<string, number> = {
  "Jawa Barat / Jabodetabek": 2500000,
  "Jawa Tengah / Jawa Timur": 4500000,
  "Sumatera / Batam": 8500000,
  "Kalimantan / Sulawesi": 11500000,
};

/** Estimator Sewa & Mobilisasi Alat Uji Terkalibrasi */
export function EstimatorSewaAlat({ isEn = false }: { isEn?: boolean }) {
  const [alatId, setAlatId] = useState(ALAT_SEWA[0].id);
  const [hari, setHari] = useState(5);
  const [denganOperator, setDenganOperator] = useState(true);
  const [wilayah, setWilayah] = useState("Jawa Barat / Jabodetabek");

  const alat = ALAT_SEWA.find((a) => a.id === alatId) ?? ALAT_SEWA[0];
  const biayaOperator = denganOperator ? 2200000 * hari : 0;
  const biayaMob = MOBILISASI_WILAYAH[wilayah] ?? 2500000;
  const total = alat.tarifHari * hari + biayaOperator + biayaMob;

  const waHref = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    `Halo PT. Magflow, saya ingin menanyakan ketersediaan sewa/mobilisasi ${alat.nama} selama ${hari} hari (${denganOperator ? "dengan Engineer Operator T&C" : "unit saja"}) ke ${wilayah}. Estimasi kalkulator: Rp${total.toLocaleString("id-ID")}.`,
  )}`;

  return (
    <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#0B2D6B]">
            {isEn ? "Calibrated Equipment Rental" : "Estimator Sewa & Mobilisasi Alat Uji"}
          </p>
          <h3 className="mt-1 text-lg font-semibold text-zinc-950">
            {isEn ? "Rent calibrated Omicron, Kocos, or Megger" : "Estimasi sewa unit terkalibrasi + operator"}
          </h3>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
          {alat.kalibrasi}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-zinc-700">
            {isEn ? "Select test instrument" : "Pilih instrumen uji"}
          </label>
          <select
            value={alatId}
            onChange={(e) => setAlatId(e.target.value)}
            className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-[#0B2D6B]"
          >
            {ALAT_SEWA.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nama} — Rp{(a.tarifHari / 1e6).toFixed(1)} jt/hari
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-700">
            {isEn ? "Duration (days)" : "Durasi (hari)"}
          </label>
          <input
            type="number"
            min={1}
            max={60}
            value={hari}
            onChange={(e) => setHari(Math.max(1, Number(e.target.value)))}
            className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm font-medium tabular-nums outline-none focus:border-[#0B2D6B]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-700">
            {isEn ? "Mobilization zone" : "Wilayah mobilisasi"}
          </label>
          <select
            value={wilayah}
            onChange={(e) => setWilayah(e.target.value)}
            className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-[#0B2D6B]"
          >
            {Object.keys(MOBILISASI_WILAYAH).map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </div>
      </div>

      <label className="mt-3.5 flex cursor-pointer items-center gap-2.5 text-xs text-zinc-700">
        <input
          type="checkbox"
          checked={denganOperator}
          onChange={(e) => setDenganOperator(e.target.checked)}
          className="h-4 w-4 accent-[#0B2D6B]"
        />
        <span>
          {isEn
            ? "Include certified T&C Operator Engineer (+Rp2,2 jt/day)"
            : "Sertakan Engineer Operator T&C bersertifikat (+Rp2,2 jt/hari)"}
        </span>
      </label>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4">
        <div>
          <p className="text-[11px] text-zinc-500">{isEn ? "Estimated total" : "Perkiraan total"}</p>
          <p className="text-xl font-semibold text-zinc-950">
            Rp<OdometerAngka nilai={total} />
          </p>
        </div>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center rounded-xl bg-[#0B2D6B] px-4 text-xs font-semibold text-white transition hover:bg-[#15499A]"
        >
          {isEn ? "Book Dispatch →" : "Pesan Mobilisasi →"}
        </a>
      </div>
    </div>
  );
}
