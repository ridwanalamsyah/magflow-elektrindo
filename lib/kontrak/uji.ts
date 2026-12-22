/**
 * Template uji digital (test_templates.kolom) dan penilaian hasil.
 * Dipakai server (penilaian resmi) dan diuji di tests/. Aplikasi Android
 * memakai aturan yang sama untuk pewarnaan langsung, tetapi server yang memutuskan.
 */

export type JenisKolom = "rasio" | "min" | "maks" | "pilihan" | JenisHitung;

/** Butir yang nilainya dihitung dari beberapa isian teknisi. */
export type JenisHitung = "ip" | "isolasi_suhu" | "rasio_tap" | "waktu_rele";

export interface MasukanUji {
  kode: string;
  label: string;
  satuan?: string;
  pilihan?: string[];
}

export const HUBUNGAN_TRAFO = ["Dyn", "Yd", "Yy, Dd, atau satu fasa"] as const;
/** Konstanta kurva waktu terbalik IEC 60255-151: t = TMS × k / ((I/Is)^a − 1). */
const KURVA: Record<string, [number, number]> = {
  "Standard inverse": [0.14, 0.02],
  "Very inverse": [13.5, 1],
  "Extremely inverse": [80, 2],
  "Long time inverse": [120, 1],
};
export const KURVA_RELE = [...Object.keys(KURVA), "Waktu tetap"];

export const MASUKAN_HITUNG: Record<JenisHitung, MasukanUji[]> = {
  ip: [
    { kode: "r1", label: "Tahanan menit ke-1", satuan: "MΩ" },
    { kode: "r10", label: "Tahanan menit ke-10", satuan: "MΩ" },
  ],
  isolasi_suhu: [
    { kode: "r", label: "Tahanan terukur", satuan: "MΩ" },
    { kode: "suhu", label: "Suhu belitan atau minyak", satuan: "°C" },
  ],
  rasio_tap: [
    { kode: "tap", label: "Nomor tap" },
    { kode: "hv", label: "Tegangan HV di tap ini (pelat nama)", satuan: "kV" },
    { kode: "lv", label: "Tegangan LV (pelat nama)", satuan: "kV" },
    { kode: "hubungan", label: "Hubungan belitan", pilihan: [...HUBUNGAN_TRAFO] },
    { kode: "ukur", label: "Rasio terukur" },
  ],
  waktu_rele: [
    { kode: "kurva", label: "Kurva relai", pilihan: KURVA_RELE },
    { kode: "is", label: "Setelan arus", satuan: "A" },
    { kode: "tms", label: "TMS (atau waktu setelan bila waktu tetap)" },
    { kode: "i", label: "Arus uji", satuan: "A" },
    { kode: "ukur", label: "Waktu trip terukur", satuan: "detik" },
  ],
};
const JENIS_SEMUA = ["rasio", "min", "maks", "pilihan", ...Object.keys(MASUKAN_HITUNG)];
const berhitung = (j: string): j is JenisHitung => j in MASUKAN_HITUNG;

export interface KolomUji {
  kode: string;
  label: string;
  satuan?: string;
  jenis: JenisKolom;
  /** rasio: nilai nominal; min/maks: batas. */
  nominal?: number;
  batas?: number;
  /** rasio: batas galat dalam persen (default batas_galat template). */
  galatMaksPersen?: number;
  pilihan?: string[];
  lulusJika?: string;
  /** Isian untuk butir berhitung, diisi server agar aplikasi tahu apa yang ditanyakan. */
  masukan?: MasukanUji[];
}

export interface HasilKolom {
  kode: string;
  label: string;
  nilai: number | string | null;
  galatPersen?: number;
  lulus: boolean;
  keterangan: string;
  /** Isian asli teknisi untuk butir berhitung. */
  masukan?: { label: string; nilai: number | string; satuan?: string }[];
}

/** Mengubah kolom lama berbentuk daftar nama menjadi kolom galat persen. */
export function normalisasiKolom(kolom: unknown, batasGalat: number): KolomUji[] {
  if (!Array.isArray(kolom)) return [];
  return kolom
    .map((k, i): KolomUji | null => {
      if (typeof k === "string") {
        return { kode: `k${i + 1}`, label: k, satuan: "%", jenis: "maks", batas: batasGalat };
      }
      if (k && typeof k === "object" && "kode" in k && "label" in k && "jenis" in k) {
        const o = k as KolomUji;
        if (!JENIS_SEMUA.includes(o.jenis)) return null;
        if (berhitung(o.jenis)) return { ...o, masukan: MASUKAN_HITUNG[o.jenis] };
        return { ...o, galatMaksPersen: o.galatMaksPersen ?? (o.jenis === "rasio" ? batasGalat : undefined) };
      }
      return null;
    })
    .filter((k): k is KolomUji => k !== null);
}

function bulat(n: number, digit = 3) {
  const f = 10 ** digit;
  return Math.round(n * f) / f;
}

const keAngka = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v.trim().replace(",", ".")) : NaN);
const teks = (n: number, digit = 3) => n.toLocaleString("id-ID", { maximumFractionDigits: digit });

/** Waktu trip yang seharusnya (detik), atau null bila arus uji belum melewati setelan. */
export function waktuTripRele(kurva: string, is: number, tms: number, i: number): number | null {
  if (!(is > 0) || !(tms > 0) || !(i > is)) return null;
  if (kurva === "Waktu tetap") return tms;
  const [k, a] = KURVA[kurva] ?? [NaN, NaN];
  const t = (tms * k) / ((i / is) ** a - 1);
  return Number.isFinite(t) ? t : null;
}

/** Rasio per fasa yang seharusnya terbaca alat uji untuk satu posisi tap. */
export function rasioTap(hv: number, lv: number, hubungan: string): number {
  if (hubungan === "Dyn") return (hv * Math.sqrt(3)) / lv;
  if (hubungan === "Yd") return hv / Math.sqrt(3) / lv;
  return hv / lv;
}

/** Tahanan isolasi dikoreksi ke 20 °C: turun separuh tiap kenaikan 10 °C. */
export const isolasi20 = (r: number, suhu: number) => r * 2 ** ((suhu - 20) / 10);

function nilaiHitung(k: KolomUji & { jenis: JenisHitung }, mentah: unknown): HasilKolom {
  const dasar = { kode: k.kode, label: k.label };
  const isi = mentah && typeof mentah === "object" && !Array.isArray(mentah) ? (mentah as Record<string, unknown>) : {};
  const kosong = (keterangan: string): HasilKolom => ({ ...dasar, nilai: null, lulus: false, keterangan });
  const a: Record<string, number> = {};
  const s: Record<string, string> = {};
  const masukan: NonNullable<HasilKolom["masukan"]> = [];
  for (const m of MASUKAN_HITUNG[k.jenis]) {
    const v = isi[m.kode];
    if (m.pilihan) {
      if (typeof v !== "string" || !m.pilihan.includes(v)) return kosong("Belum diisi");
      s[m.kode] = v;
      masukan.push({ label: m.label, nilai: v });
      continue;
    }
    const n = keAngka(v);
    if (!Number.isFinite(n)) return kosong("Belum diisi");
    if (m.kode === "suhu" ? n < -10 || n > 150 : n <= 0) return kosong(`${m.label} tidak masuk akal`);
    a[m.kode] = n;
    masukan.push({ label: m.label, nilai: n, satuan: m.satuan });
  }
  const batas = k.batas ?? 0;
  if (k.jenis === "ip" || k.jenis === "isolasi_suhu") {
    const n = bulat(k.jenis === "ip" ? a.r10 / a.r1 : isolasi20(a.r, a.suhu));
    const lulus = n >= batas;
    const satuan = k.jenis === "isolasi_suhu" ? " MΩ" : "";
    return { ...dasar, nilai: n, lulus, masukan, keterangan: `${lulus ? "Memenuhi" : "Di luar batas"} ≥ ${teks(batas)}${satuan}` };
  }
  const harusnya = k.jenis === "rasio_tap" ? rasioTap(a.hv, a.lv, s.hubungan) : waktuTripRele(s.kurva, a.is, a.tms, a.i);
  if (harusnya === null) return kosong("Arus uji harus di atas setelan arus");
  const galat = bulat(((a.ukur - harusnya) / harusnya) * 100);
  return {
    ...dasar,
    nilai: a.ukur,
    galatPersen: galat,
    lulus: Math.abs(galat) <= batas,
    masukan,
    keterangan: `Seharusnya ${teks(harusnya, 4)}${k.jenis === "waktu_rele" ? " detik" : ""}, galat ${teks(galat)}% (batas ±${teks(batas)}%)`,
  };
}

export function nilaiKolom(k: KolomUji, mentah: unknown): HasilKolom {
  if (berhitung(k.jenis)) return nilaiHitung({ ...k, jenis: k.jenis }, mentah);
  const dasar = { kode: k.kode, label: k.label };
  if (k.jenis === "pilihan") {
    const v = typeof mentah === "string" ? mentah : null;
    const lulus = v !== null && v === (k.lulusJika ?? k.pilihan?.[0]);
    return { ...dasar, nilai: v, lulus, keterangan: v === null ? "Belum diisi" : lulus ? "Sesuai" : "Tidak sesuai" };
  }
  const n = keAngka(mentah);
  if (!Number.isFinite(n)) return { ...dasar, nilai: null, lulus: false, keterangan: "Belum diisi" };

  if (k.jenis === "rasio") {
    const nominal = k.nominal ?? 0;
    if (!nominal) return { ...dasar, nilai: n, lulus: false, keterangan: "Nominal template belum diatur" };
    const galat = bulat(((n - nominal) / nominal) * 100);
    const batas = k.galatMaksPersen ?? 0.5;
    const lulus = Math.abs(galat) <= batas;
    return {
      ...dasar,
      nilai: n,
      galatPersen: galat,
      lulus,
      keterangan: `Galat ${galat.toLocaleString("id-ID")}% (batas ±${batas.toLocaleString("id-ID")}%)`,
    };
  }
  const batas = k.batas ?? 0;
  const lulus = k.jenis === "min" ? n >= batas : n <= batas;
  const simbol = k.jenis === "min" ? "≥" : "≤";
  return {
    ...dasar,
    nilai: n,
    lulus,
    keterangan: `${lulus ? "Memenuhi" : "Di luar batas"} ${simbol} ${batas.toLocaleString("id-ID")}${k.satuan ? ` ${k.satuan}` : ""}`,
  };
}

export function nilaiUji(kolom: KolomUji[], nilai: Record<string, unknown>) {
  const hasil = kolom.map((k) => nilaiKolom(k, nilai[k.kode]));
  const lengkap = hasil.every((h) => h.nilai !== null);
  return { hasil, lengkap, lulus: lengkap && hasil.every((h) => h.lulus) };
}
