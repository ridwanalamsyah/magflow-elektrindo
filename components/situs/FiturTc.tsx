"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { WA_NUMBER } from "./data";
import { AntoraBtn } from "./ShellSitus";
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

const CONTOH_SERTIFIKAT: Record<
  string,
  { judul: string; site: string; alat: string; standar: string; saksi: string; status: string }
> = {
  "UJI-2026-081": {
    judul: "Uji Rasio, Belitan & Tan Delta Trafo Daya 60 MVA Bay #2",
    site: "GI 150 kV Tanjung Sauh — Batam",
    alat: "Omicron CPC 100 + CP TD1 (Kalibrasi aktif s.d. Mar 2027)",
    standar: "IEC 60076-1 / IEC 60137",
    saksi: "Pengawas T&C PT. Siemens Energy & PLN",
    status: "LULUS STANDAR IEC",
  },
  "UJI-2026-082": {
    judul: "Uji Proteksi Diferensial (87T) & Verifikasi GOOSE IEC 61850",
    site: "GI 150 kV Tanjung Sauh — Batam",
    alat: "Omicron CMC 356 (Kalibrasi aktif s.d. Feb 2027)",
    standar: "SPLN T5.002 / IEC 61850",
    saksi: "Engineer Proteksi PLN & Siemens Energy",
    status: "LULUS STANDAR SPLN",
  },
  "UJI-2026-079": {
    judul: "Timing PMT 150 kV & Tahanan Kontak Utama 200 A DC",
    site: "Upgrade GI 150 kV Wilayah Jawa Barat",
    alat: "Kocos ACTAS P260 & Megger DLRO 200",
    standar: "IEC 62271-100",
    saksi: "Pengawas Gardu Induk PT. PLN (Persero)",
    status: "LULUS STANDAR IEC",
  },
};

export function MatriksStandarItp({ isEn = false }: { isEn?: boolean }) {
  const [kat, setKat] = useState<KategoriItp>("trafo");
  const aktif = MATRIKS_ITP[kat];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap border-t border-l border-[#111111]/15">
        {(Object.keys(MATRIKS_ITP) as KategoriItp[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKat(k)}
            className={`ant-mono border-r border-b border-[#111111]/15 px-4 py-2.5 text-[11px] transition ${
              kat === k
                ? "bg-[#111111] text-white"
                : "bg-white text-[#444440] hover:bg-[#EFF5FA] hover:text-[#111111]"
            }`}
          >
            {MATRIKS_ITP[k].label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto border border-[#111111]/15 bg-white">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="border-b border-[#111111]/15 bg-[#F4F2ED] text-[#444440]">
            <tr>
              <th className="ant-mono px-4 py-3">{isEn ? "Test Item" : "Item Pengujian"}</th>
              <th className="ant-mono px-4 py-3">{isEn ? "Standard" : "Standar"}</th>
              <th className="ant-mono px-4 py-3 text-center">{isEn ? "Point" : "Titik"}</th>
              <th className="ant-mono px-4 py-3">{isEn ? "Acceptance" : "Kriteria Lulus"}</th>
              <th className="ant-mono px-4 py-3">{isEn ? "Instrument" : "Alat Uji"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#111111]/10">
            {aktif.baris.map((b) => (
              <tr key={b.item} className="hover:bg-[#EFF5FA]/50">
                <td className="px-4 py-3 font-medium text-[#111111]">{b.item}</td>
                <td className="ant-mono px-4 py-3 text-[11px] text-[#111111]">{b.std}</td>
                <td className="px-4 py-3 text-center">
                  <span
                    title={b.titik === "H" ? "Hold Point (wajib saksi PLN)" : "Witness Point"}
                    className={`ant-mono inline-flex h-6 w-6 items-center justify-center text-[11px] ${
                      b.titik === "H"
                        ? "bg-[#111111] text-white"
                        : "border border-[#111111]/30 text-[#111111]"
                    }`}
                  >
                    {b.titik}
                  </span>
                </td>
                <td className="px-4 py-3 text-[#444440]">{b.batas}</td>
                <td className="px-4 py-3 font-medium text-[#111111]">{b.alat}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-[#111111]/12 bg-[#FAFAFA] px-4 py-2.5 text-[11px] text-[#6E6E68]">
          <strong className="text-[#111111]">H (Hold Point)</strong> = pengujian wajib disaksikan
          langsung oleh pengawas PLN/klien sebelum tahap lanjut ·{" "}
          <strong className="text-[#111111]">W (Witness Point)</strong> = saksi diundang hadir.
        </div>
      </div>
    </div>
  );
}

/** Kotak cek publik keaslian laporan uji bergaya arsitektural Antora + Instant Inline Preview */
export function VerifikasiLaporanPublik({ isEn = false }: { isEn?: boolean }) {
  const router = useRouter();
  const [kode, setKode] = useState("UJI-2026-081");
  const [pratinjauKode, setPratinjauKode] = useState<string>("UJI-2026-081");

  function cek(e: React.FormEvent) {
    e.preventDefault();
    const bersih = kode.trim().toUpperCase();
    if (!bersih) return;
    if (CONTOH_SERTIFIKAT[bersih] && pratinjauKode !== bersih) {
      setPratinjauKode(bersih);
      return;
    }
    router.push(`/verifikasi/${encodeURIComponent(bersih)}`);
  }

  const sampel = CONTOH_SERTIFIKAT[pratinjauKode];

  return (
    <div className="border border-[#111111]/18 bg-white p-6 sm:p-8">
      <div className="flex items-center justify-between gap-2 border-b border-[#111111]/12 pb-4">
        <p className="ant-mono text-[#6E6E68]">
          {isEn ? "QR CERTIFICATE LEDGER" : "REGISTRASI SERTIFIKAT UJI QR"}
        </p>
        <span className="ant-mono border border-[#111111]/20 bg-[#EFF5FA] px-2.5 py-0.5 text-[10px] text-[#111111]">
          D1 LIVE VERIFICATION
        </span>
      </div>

      <h3 className="ant-title mt-4 text-[22px] text-[#111111]">
        {isEn
          ? "Verify official Magflow T&C test sheet"
          : "Verifikasi keaslian sertifikat hasil uji"}
      </h3>
      <p className="mt-2 text-[13.5px] leading-[1.55] text-[#444440]">
        {isEn
          ? "Select an active sample code below for an instant datasheet preview, or enter any printed report number to open the signed PDF certificate."
          : "Klik kode sampel di bawah untuk pratinjau instan lembar uji, atau masukkan nomor laporan pada PDF/stempel QR untuk membuka sertifikat resmi."}
      </p>

      <form onSubmit={cek} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <input
          id="input-kode-verifikasi-qr"
          type="text"
          value={kode}
          onChange={(e) => setKode(e.target.value)}
          placeholder="mis. UJI-2026-081"
          className="ant-mono h-12 flex-1 border border-[#111111]/30 bg-[#FAFAFA] px-4 text-[12.5px] text-[#111111] outline-none transition focus:border-[#111111] focus:bg-white"
        />
        <button
          type="submit"
          className="ant-btn ant-btn-solid-ink justify-between"
        >
          <span className="ant-btn-label">{isEn ? "Open Certificate" : "Buka Sertifikat"}</span>
          <span className="ant-btn-icon ant-btn-icon-right">→</span>
        </button>
      </form>

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <span className="ant-mono text-[10px] text-[#6E6E68]">
          {isEn ? "ACTIVE SAMPLES:" : "PRATINJAU SAMPEL:"}
        </span>
        {Object.keys(CONTOH_SERTIFIKAT).map((c) => {
          const aktif = pratinjauKode === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => {
                setKode(c);
                setPratinjauKode(c);
              }}
              className={`ant-mono border px-2.5 py-1 text-[10.5px] transition ${
                aktif
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[#111111]/20 bg-[#F4F2ED] text-[#111111] hover:border-[#111111]"
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>

      {/* Pratinjau Instan Sertifikat di Tempat (Tanpa Melempar Pengunjung Keluar Beranda) */}
      {sampel && (
        <div className="mt-6 border border-[#111111]/16 bg-[#EFF5FA] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111111]/12 pb-3">
            <span className="ant-mono text-[11px] font-semibold text-[#111111]">
              {pratinjauKode} · {sampel.standar}
            </span>
            <span className="ant-mono bg-[#111111] px-2 py-0.5 text-[10px] text-white">
              ✓ {sampel.status}
            </span>
          </div>
          <p className="mt-3 text-[14.5px] font-semibold text-[#111111]">{sampel.judul}</p>
          <dl className="mt-3 grid gap-2 text-[12.5px] sm:grid-cols-2">
            <div>
              <dt className="ant-mono text-[10px] text-[#6E6E68]">
                {isEn ? "SUBSTATION / SITE" : "LOKASI GARDU"}
              </dt>
              <dd className="mt-0.5 font-medium text-[#111111]">{sampel.site}</dd>
            </div>
            <div>
              <dt className="ant-mono text-[10px] text-[#6E6E68]">
                {isEn ? "CALIBRATED INSTRUMENT" : "INSTRUMEN TERKALIBRASI"}
              </dt>
              <dd className="mt-0.5 font-medium text-[#111111]">{sampel.alat}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#111111]/12 pt-3.5">
            <span className="text-[12px] text-[#444440]">
              {isEn ? "Witness:" : "Saksi:"} {sampel.saksi}
            </span>
            <Link
              href={`/verifikasi/${pratinjauKode}`}
              className="ant-mono inline-flex items-center gap-1.5 text-[11px] text-[#111111] underline underline-offset-4 hover:opacity-75"
            >
              <span>{isEn ? "Full QR Record & PDF →" : "Lihat Dokumen Penuh & PDF →"}</span>
            </Link>
          </div>
        </div>
      )}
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
    <div className="border border-[#111111]/18 bg-[#F4F2ED] p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#111111]/12 pb-4">
        <div>
          <p className="ant-mono text-[#6E6E68]">
            {isEn ? "INSTRUMENT DISPATCH" : "SEWA & MOBILISASI ALAT UJI"}
          </p>
          <h3 className="ant-title mt-2 text-[22px] text-[#111111]">
            {isEn ? "Calibrated Omicron, Kocos & Megger" : "Unit terkalibrasi + operator T&C"}
          </h3>
        </div>
        <span className="ant-mono border border-[#111111]/25 bg-white px-2.5 py-1 text-[10px] text-[#111111]">
          {alat.kalibrasi}
        </span>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="ant-mono mb-1.5 block text-[10.5px] text-[#444440]">
            {isEn ? "Select test instrument" : "Pilih instrumen uji"}
          </label>
          <select
            value={alatId}
            onChange={(e) => setAlatId(e.target.value)}
            className="h-11 w-full border border-[#111111]/25 bg-white px-3 text-sm text-[#111111] outline-none focus:border-[#111111]"
          >
            {ALAT_SEWA.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nama} — Rp{(a.tarifHari / 1e6).toFixed(1)} jt/hari
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="ant-mono mb-1.5 block text-[10.5px] text-[#444440]">
            {isEn ? "Duration (days)" : "Durasi (hari)"}
          </label>
          <input
            type="number"
            min={1}
            max={60}
            value={hari}
            onChange={(e) => setHari(Math.max(1, Number(e.target.value)))}
            className="h-11 w-full border border-[#111111]/25 bg-white px-3 text-sm font-medium tabular-nums outline-none focus:border-[#111111]"
          />
        </div>

        <div>
          <label className="ant-mono mb-1.5 block text-[10.5px] text-[#444440]">
            {isEn ? "Mobilization zone" : "Wilayah mobilisasi"}
          </label>
          <select
            value={wilayah}
            onChange={(e) => setWilayah(e.target.value)}
            className="h-11 w-full border border-[#111111]/25 bg-white px-3 text-sm text-[#111111] outline-none focus:border-[#111111]"
          >
            {Object.keys(MOBILISASI_WILAYAH).map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </div>
      </div>

      <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-xs text-[#111111]">
        <input
          type="checkbox"
          checked={denganOperator}
          onChange={(e) => setDenganOperator(e.target.checked)}
          className="h-4 w-4 accent-[#111111]"
        />
        <span>
          {isEn
            ? "Include certified T&C Operator Engineer (+Rp2,2 jt/day)"
            : "Sertakan Engineer Operator T&C bersertifikat (+Rp2,2 jt/hari)"}
        </span>
      </label>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#111111]/15 pt-5">
        <div>
          <p className="ant-mono text-[10px] text-[#6E6E68]">
            {isEn ? "ESTIMATED DISPATCH" : "ESTIMASI BIAYA"}
          </p>
          <p className="ant-title mt-1 text-2xl font-semibold text-[#111111]">
            Rp<OdometerAngka nilai={total} />
          </p>
        </div>
        <AntoraBtn href={waHref} variant="solid-ink" external>
          {isEn ? "Book Dispatch" : "Pesan Mobilisasi"}
        </AntoraBtn>
      </div>
    </div>
  );
}
