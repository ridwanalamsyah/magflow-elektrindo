/**
 * Template uji digital (test_templates.kolom) dan penilaian hasil.
 * Dipakai server (penilaian resmi) dan diuji di tests/. Aplikasi Android
 * memakai aturan yang sama untuk pewarnaan langsung, tetapi server yang memutuskan.
 */

export type JenisKolom = "rasio" | "min" | "maks" | "pilihan";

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
}

export interface HasilKolom {
  kode: string;
  label: string;
  nilai: number | string | null;
  galatPersen?: number;
  lulus: boolean;
  keterangan: string;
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
        if (!["rasio", "min", "maks", "pilihan"].includes(o.jenis)) return null;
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

export function nilaiKolom(k: KolomUji, mentah: unknown): HasilKolom {
  const dasar = { kode: k.kode, label: k.label };
  if (k.jenis === "pilihan") {
    const v = typeof mentah === "string" ? mentah : null;
    const lulus = v !== null && v === (k.lulusJika ?? k.pilihan?.[0]);
    return { ...dasar, nilai: v, lulus, keterangan: v === null ? "Belum diisi" : lulus ? "Sesuai" : "Tidak sesuai" };
  }
  const n = typeof mentah === "number" ? mentah : typeof mentah === "string" ? Number(mentah.replace(",", ".")) : NaN;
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
