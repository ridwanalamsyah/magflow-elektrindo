/**
 * Pemrosesan wajah di perangkat (UU PDP: hanya vektor 128 dimensi yang disimpan,
 * bukan foto mentah).
 *
 * Ekstraksi ringan berbasis luminansi + gradien wilayah oval tengah agar jalan
 * cepat offline tanpa unduhan model multi-MB di Langkah 2; antarmuka fungsi
 * disiapkan agar bisa langsung memakai MediaPipe / face-api.js di Langkah 3.
 */

export type SudutWajah = "depan" | "kiri" | "kanan";

export const DAFTAR_SUDUT: {
  id: SudutWajah;
  judul: string;
  petunjuk: string;
}[] = [
  {
    id: "depan",
    judul: "Hadap lurus ke kamera",
    petunjuk: "Posisikan wajah di dalam bingkai oval dengan cahaya cukup.",
  },
  {
    id: "kiri",
    judul: "Toleh sedikit ke kiri",
    petunjuk: "Putar kepala perlahan ke kiri sekitar 20 derajat.",
  },
  {
    id: "kanan",
    judul: "Toleh sedikit ke kanan",
    petunjuk: "Putar kepala perlahan ke kanan sekitar 20 derajat.",
  },
];

export interface HasilEkstraksi {
  ok: boolean;
  vektor: number[];
  alasan?: string;
}

/**
 * Ambil frame dari elemen <video> dan hasilkan vektor 128 dimensi ternormalisasi L2.
 * Foto mentah tidak pernah disimpan atau dikirim ke server.
 */
export function ekstrakVektorDariVideo(video: HTMLVideoElement): HasilEkstraksi {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) {
    return { ok: false, vektor: [], alasan: "Kamera belum siap." };
  }

  // Potong kotak tengah wajah lalu kecilkan ke 8x8 untuk luminansi (64) + gradien (64) = 128 fitur.
  const ukuran = Math.min(vw, vh) * 0.6;
  const sx = (vw - ukuran) / 2;
  const sy = (vh - ukuran) / 2;

  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { ok: false, vektor: [], alasan: "Gagal membaca gambar kamera." };

  ctx.drawImage(video, sx, sy, ukuran, ukuran, 0, 0, 16, 16);
  const { data } = ctx.getImageData(0, 0, 16, 16);

  const gray = new Float32Array(256);
  let sum = 0;
  for (let i = 0; i < 256; i++) {
    const g = (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) / 255;
    gray[i] = g;
    sum += g;
  }
  const mean = sum / 256;
  let variance = 0;
  for (let i = 0; i < 256; i++) variance += (gray[i] - mean) ** 2;
  const std = Math.sqrt(variance / 256);

  if (mean < 0.08) {
    return { ok: false, vektor: [], alasan: "Terlalu gelap. Cari tempat yang lebih terang." };
  }
  if (std < 0.025) {
    return { ok: false, vektor: [], alasan: "Wajah belum terlihat jelas di dalam bingkai." };
  }

  const fitur: number[] = [];
  // 64 blok 2x2 rata-rata luminansi terpusat + 64 gradien lokal
  for (let by = 0; by < 8; by++) {
    for (let bx = 0; bx < 8; bx++) {
      const idx = (by * 2) * 16 + bx * 2;
      const avg = (gray[idx] + gray[idx + 1] + gray[idx + 16] + gray[idx + 17]) / 4;
      fitur.push((avg - mean) / (std || 1));
    }
  }
  for (let by = 0; by < 8; by++) {
    for (let bx = 0; bx < 8; bx++) {
      const idx = (by * 2) * 16 + bx * 2;
      const gx = gray[idx + 1] - gray[idx];
      const gy = gray[idx + 16] - gray[idx];
      fitur.push(Math.hypot(gx, gy));
    }
  }

  return { ok: true, vektor: normalisasiL2(fitur) };
}

/** Vektor simulasi untuk pengujian tanpa kamera di mode demo. */
export function buatVektorSimulasi(sudut: SudutWajah, benih: string): number[] {
  let h = 2166136261;
  const teks = `${benih}:${sudut}`;
  for (let i = 0; i < teks.length; i++) {
    h ^= teks.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const v: number[] = [];
  for (let i = 0; i < 128; i++) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    v.push(((h >>> 0) / 4294967295) * 2 - 1);
  }
  return normalisasiL2(v);
}

function normalisasiL2(v: number[]): number[] {
  const norm = Math.sqrt(v.reduce((acc, x) => acc + x * x, 0)) || 1;
  return v.map((x) => Number((x / norm).toFixed(5)));
}

/** Kemiripan kosinus 0..1 untuk pencocokan wajah di perangkat (Langkah 3). */
export function kemiripanWajah(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return Math.max(0, Math.min(1, (dot + 1) / 2));
}
