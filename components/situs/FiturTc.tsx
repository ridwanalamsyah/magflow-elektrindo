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
      { item: "Kualitas Gas SF6 (Dew Point, Purity, SO₂)", std: "IEC 60480", batas: "Purity ≥ 97%, Dew ≤ −15°C", titik: "H", alat: "SF6 Multi-Analyzer" },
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
  { judul: string; site: string; alat: string; standar: string; saksi: string }
> = {
  "UJI-2026-081": {
    judul: "Uji Rasio, Belitan & Tan Delta Trafo Daya 60 MVA Bay #2",
    site: "GI 150 kV Tanjung Sauh, Batam",
    alat: "Omicron CPC 100 + CP TD1 (Kalibrasi s.d. Mar 2027)",
    standar: "IEC 60076-1 / IEC 60137",
    saksi: "PT. Siemens Energy & PLN",
  },
  "UJI-2026-082": {
    judul: "Uji Proteksi Diferensial (87T) & Verifikasi GOOSE IEC 61850",
    site: "GI 150 kV Tanjung Sauh, Batam",
    alat: "Omicron CMC 356 (Kalibrasi s.d. Feb 2027)",
    standar: "SPLN T5.002 / IEC 61850",
    saksi: "Engineer Proteksi PLN & Siemens Energy",
  },
  "UJI-2026-079": {
    judul: "Timing PMT 150 kV & Tahanan Kontak Utama 200 A DC",
    site: "Upgrade GI 150 kV Wilayah Jawa Barat",
    alat: "Kocos ACTAS P260 & Megger DLRO 200",
    standar: "IEC 62271-100",
    saksi: "Pengawas Gardu Induk PT. PLN (Persero)",
  },
};

export function MatriksStandarItp({ isEn = false }: { isEn?: boolean }) {
  const [kat, setKat] = useState<KategoriItp>("trafo");
  const aktif = MATRIKS_ITP[kat];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(MATRIKS_ITP) as KategoriItp[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKat(k)}
            className={`min-h-[44px] px-4 py-2.5 text-[14px] font-medium transition-colors ${
              kat === k
                ? "bg-[#15499A] text-white"
                : "border border-[#15499A]/20 bg-white text-[#0B192F] hover:bg-[#EBF3FC]"
            }`}
          >
            {MATRIKS_ITP[k].label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto border border-[#15499A]/15 bg-white rounded-[14px]">
        <table className="w-full min-w-[640px] text-left text-[14px]">
          <thead className="border-b border-[#15499A]/15 bg-[#EBF3FC] text-[#0B192F]">
            <tr>
              <th className="u-pilat-15 px-5 py-3.5">{isEn ? "Test Item" : "Item Pengujian"}</th>
              <th className="u-pilat-15 px-5 py-3.5">{isEn ? "Standard" : "Standar"}</th>
              <th className="u-pilat-15 px-5 py-3.5 text-center">{isEn ? "Point" : "Titik"}</th>
              <th className="u-pilat-15 px-5 py-3.5">{isEn ? "Acceptance" : "Kriteria Lulus"}</th>
              <th className="u-pilat-15 px-5 py-3.5">{isEn ? "Instrument" : "Alat Uji"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#15499A]/10">
            {aktif.baris.map((b) => (
              <tr key={b.item} className="hover:bg-[#EBF3FC]/55">
                <td className="px-5 py-3.5 font-medium text-[#0B192F]">{b.item}</td>
                <td className="px-5 py-3.5 text-[#243247] tabular-nums">{b.std}</td>
                <td className="px-5 py-3.5 text-center">
                  <span
                    title={b.titik === "H" ? "Hold Point (wajib saksi PLN)" : "Witness Point"}
                    className={`inline-flex h-6 w-6 items-center justify-center text-[12px] font-semibold ${
                      b.titik === "H"
                        ? "bg-[#15499A] text-white"
                        : "border border-[#15499A]/35 text-[#15499A]"
                    }`}
                  >
                    {b.titik}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-[#243247] tabular-nums">{b.batas}</td>
                <td className="px-5 py-3.5 text-[#0B192F]">{b.alat}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-[#15499A]/15 bg-[#F6F5F0] px-5 py-3 text-[13px] text-[#243247]">
          <strong className="text-[#15499A]">H (Hold Point)</strong>: pengujian wajib disaksikan
          langsung oleh pengawas PLN atau pemilik aset sebelum tahap lanjut ·{" "}
          <strong>W (Witness Point)</strong>: saksi diundang hadir.
        </div>
      </div>
    </div>
  );
}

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
    <div className="border border-[#15499A]/16 bg-[#EBF3FC] p-6 sm:p-8 rounded-[14px] overflow-hidden">
      <h3 className="u-pilat-20 text-[#0B192F]">
        {isEn ? "Verify T&C Test Certificate" : "Cek Keaslian Laporan Uji"}
      </h3>
      <p className="mt-3 text-[15px] leading-[1.5] text-[#243247]">
        {isEn
          ? "Enter the report number printed on any Magflow PDF dossier or inspect a sample record below."
          : "Masukkan nomor laporan pada dokumen PDF hasil uji Magflow atau pilih salah satu nomor contoh di bawah."}
      </p>

      <form onSubmit={cek} className="relative mt-6">
        <label htmlFor="input-kode-verifikasi-qr" className="sr-only">
          {isEn ? "Test report verification code" : "Nomor kode verifikasi laporan uji"}
        </label>
        <input
          id="input-kode-verifikasi-qr"
          name="kode_verifikasi"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={kode}
          onChange={(e) => setKode(e.target.value)}
          placeholder="UJI-2026-081…"
          className="w-full rounded-none border-0 border-b border-[#15499A] bg-transparent py-3 pr-11 text-[16px] text-[#0B192F] tabular-nums placeholder:text-[#0B192F]/40 focus:outline-none"
        />
        <button
          type="submit"
          aria-label={isEn ? "Open test certificate" : "Buka sertifikat hasil uji"}
          className="absolute top-1 right-0 inline-flex h-11 w-11 items-center justify-end text-[#15499A] transition-opacity hover:opacity-65"
        >
          <svg width="14" height="12" viewBox="0 0 14 12" fill="none" aria-hidden="true">
            <path
              d="M0.75 6H12.5M12.5 6L7.75 1.25M12.5 6L7.75 10.75"
              stroke="currentColor"
              strokeWidth="1.35"
            />
          </svg>
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-[14px]">
        <span className="text-[#243247]/75">{isEn ? "Sample records:" : "Contoh laporan:"}</span>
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
              className={`inline-flex min-h-[44px] items-center px-1.5 tabular-nums transition-colors sm:min-h-[36px] ${
                aktif
                  ? "font-semibold text-[#15499A] underline underline-offset-4"
                  : "text-[#0B192F]/75 hover:text-[#15499A]"
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>

      {sampel && (
        <div className="mt-7 border border-[#15499A]/15 bg-white p-6 rounded-[14px] overflow-hidden">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="u-pilat-15 text-[#15499A] tabular-nums">{pratinjauKode}</span>
            <span className="text-[14px] text-[#243247]/80">{sampel.standar}</span>
          </div>
          <p className="mt-2 text-[16px] font-semibold text-[#0B192F]">{sampel.judul}</p>
          <p className="mt-1.5 text-[14px] leading-[1.45] text-[#243247]">
            {sampel.site} · {sampel.alat}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#15499A]/12 pt-4 text-[14px]">
            <span className="text-[#243247]/85">
              {isEn ? "Witness:" : "Saksi:"} {sampel.saksi}
            </span>
            <Link
              href={`/verifikasi/${pratinjauKode}`}
              className="inline-flex min-h-[44px] items-center gap-2 font-medium text-[#15499A] underline underline-offset-[3px] hover:opacity-70 sm:min-h-0"
            >
              <span>
                {isEn ? `Open certificate ${pratinjauKode}` : `Buka sertifikat ${pratinjauKode}`}
              </span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

const ALAT_SEWA = [
  { id: "cmc356", nama: "Omicron CMC 356 (Relay Tester)", tarifHari: 5200000, kalibrasi: "Kalibrasi s.d. Feb 2027" },
  { id: "cpc100", nama: "Omicron CPC 100 + TD1 (Primary Injection)", tarifHari: 6500000, kalibrasi: "Kalibrasi s.d. Mar 2027" },
  { id: "actas", nama: "Kocos ACTAS P260 (CB Analyzer)", tarifHari: 3800000, kalibrasi: "Kalibrasi s.d. Apr 2027" },
  { id: "dlro", nama: "Megger DLRO 200 (Micro-Ohm 200 A)", tarifHari: 1900000, kalibrasi: "Kalibrasi s.d. Des 2026" },
];

const MOBILISASI_WILAYAH: Record<string, number> = {
  "Jawa Barat / Jabodetabek": 2500000,
  "Jawa Tengah / Jawa Timur": 4500000,
  "Sumatera / Batam": 8500000,
  "Kalimantan / Sulawesi": 11500000,
};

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
    `Halo PT. Magflow Elektrindo Persada, saya ingin menanyakan ketersediaan sewa/mobilisasi ${alat.nama} selama ${hari} hari (${denganOperator ? "dengan Engineer Operator T&C" : "unit saja"}) ke ${wilayah}. Estimasi kalkulator: Rp${total.toLocaleString("id-ID")}.`,
  )}`;

  return (
    <div className="border border-[#15499A]/16 bg-[#F6F5F0] p-6 sm:p-8 rounded-[14px] overflow-hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="u-pilat-20 text-[#0B192F]">
          {isEn ? "Equipment Dispatch" : "Sewa & Mobilisasi Alat Uji"}
        </h3>
        <span className="text-[13px] font-medium text-[#15499A]">{alat.kalibrasi}</span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="sewa-alat-select" className="mb-1.5 block text-[13px] text-[#243247]">
            {isEn ? "Test instrument" : "Instrumen uji"}
          </label>
          <select
            id="sewa-alat-select"
            name="instrumen_uji"
            value={alatId}
            onChange={(e) => setAlatId(e.target.value)}
            className="h-11 w-full border border-[#15499A]/20 bg-white px-3 text-base text-[#0B192F] focus:border-[#15499A] sm:text-[15px] rounded-[10px]"
          >
            {ALAT_SEWA.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nama} · Rp{(a.tarifHari / 1e6).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} jt/hari
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sewa-durasi-input" className="mb-1.5 block text-[13px] text-[#243247]">
            {isEn ? "Duration (days)" : "Durasi (hari)"}
          </label>
          <input
            id="sewa-durasi-input"
            name="durasi_hari"
            type="number"
            inputMode="numeric"
            min={1}
            max={60}
            value={hari}
            onChange={(e) => setHari(Math.max(1, Number(e.target.value)))}
            className="h-11 w-full border border-[#15499A]/20 bg-white px-3 text-base tabular-nums focus:border-[#15499A] sm:text-[15px] rounded-[10px]"
          />
        </div>

        <div>
          <label htmlFor="sewa-wilayah-select" className="mb-1.5 block text-[13px] text-[#243247]">
            {isEn ? "Mobilization zone" : "Wilayah mobilisasi"}
          </label>
          <select
            id="sewa-wilayah-select"
            name="wilayah_mobilisasi"
            value={wilayah}
            onChange={(e) => setWilayah(e.target.value)}
            className="h-11 w-full border border-[#15499A]/20 bg-white px-3 text-base text-[#0B192F] focus:border-[#15499A] sm:text-[15px] rounded-[10px]"
          >
            {Object.keys(MOBILISASI_WILAYAH).map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </div>
      </div>

      <label className="mt-4 flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[14px] text-[#243247]">
        <input
          type="checkbox"
          checked={denganOperator}
          onChange={(e) => setDenganOperator(e.target.checked)}
          className="h-4 w-4 accent-[#15499A]"
        />
        <span>
          {isEn
            ? "Include certified T&C Operator Engineer (+Rp2,2 jt/day)"
            : "Sertakan Engineer Operator T&C bersertifikat (+Rp2,2 jt/hari)"}
        </span>
      </label>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#15499A]/15 pt-5">
        <div>
          <p className="text-[13px] text-[#243247]">{isEn ? "Estimated total" : "Perkiraan biaya"}</p>
          <p className="mt-0.5 text-[22px] font-semibold text-[#15499A] tabular-nums">
            Rp<OdometerAngka nilai={total} />
          </p>
        </div>
        <AntoraBtn href={waHref} variant="black-solid" external>
          {isEn ? "Book Equipment Dispatch" : "Pesan Mobilisasi Alat"}
        </AntoraBtn>
      </div>
    </div>
  );
}
