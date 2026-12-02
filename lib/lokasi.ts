/**
 * Geofence, perhitungan jarak Haversine, deteksi lokasi palsu (anti-spoofing),
 * dan sinkronisasi jam server untuk absensi lapangan.
 */

export interface TitikLokasi {
  lat: number;
  lng: number;
  akurasi: number; // meter
  waktuMs: number;
  altitude?: number | null;
  altitudeAccuracy?: number | null;
  speed?: number | null;
}

export type JenisAnomaliLokasi = "aplikasi_mock" | "akurasi_buruk" | "loncatan_lokasi";

export interface HasilCekLokasi {
  valid: boolean;
  jarakM: number;
  sudutRad: number; // arah dari titik pusat site ke posisi teknisi
  dalamArea: boolean;
  anomali?: JenisAnomaliLokasi;
  pesanAnomali?: string;
}

const R_BUMI = 6_371_000; // meter

/** Jarak Haversine dalam meter (identik dengan trigger Postgres). */
export function hitungJarakMeter(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R_BUMI * Math.asin(Math.sqrt(a));
}

/** Arah sudut (radian) dari pusat site ke posisi teknisi untuk tampilan peta geofence. */
export function hitungArahRad(
  pusatLat: number,
  pusatLng: number,
  lat: number,
  lng: number,
): number {
  const dy = lat - pusatLat;
  const dx = (lng - pusatLng) * Math.cos((pusatLat * Math.PI) / 180);
  return Math.atan2(-dy, dx);
}

/**
 * Deteksi lokasi palsu sesuai PRD 1.2:
 * 1. Akurasi > 100 m -> ditolak & dicatat.
 * 2. Aplikasi mock GPS (heuristik akurasi 0 / koordinat terlalu bulat / metadata sintetis).
 * 3. Loncatan lokasi tidak masuk akal (> 150 km/jam pada jarak > 200 m dari titik sebelumnya).
 */
export function evaluasiLokasi(
  posisi: TitikLokasi,
  site: { lat: number; lng: number; radiusM: number },
  sebelumnya?: TitikLokasi | null,
  paksaMock = false,
): HasilCekLokasi {
  const jarakM = Math.round(hitungJarakMeter(site.lat, site.lng, posisi.lat, posisi.lng));
  const sudutRad = hitungArahRad(site.lat, site.lng, posisi.lat, posisi.lng);
  const dalamArea = jarakM <= site.radiusM && posisi.akurasi <= 100;

  if (paksaMock) {
    return {
      valid: false,
      jarakM,
      sudutRad,
      dalamArea: false,
      anomali: "aplikasi_mock",
      pesanAnomali: "Lokasi palsu terdeteksi (aplikasi mock GPS). Matikan mock location lalu ulangi.",
    };
  }

  // 1. Akurasi lebih dari 100 m
  if (posisi.akurasi > 100) {
    return {
      valid: false,
      jarakM,
      sudutRad,
      dalamArea: false,
      anomali: "akurasi_buruk",
      pesanAnomali: `Akurasi GPS ${Math.round(posisi.akurasi)} m (batas 100 m). Pindah ke ruang terbuka lalu coba lagi.`,
    };
  }

  // 2. Indikasi mock GPS (akurasi tepat 0 atau koordinat bulat mencurigakan)
  const koordinatTerlaluBulat =
    Math.abs(posisi.lat * 1000 - Math.round(posisi.lat * 1000)) < 1e-6 &&
    Math.abs(posisi.lng * 1000 - Math.round(posisi.lng * 1000)) < 1e-6;
  const mockHeuristik =
    posisi.akurasi <= 0 ||
    (koordinatTerlaluBulat && posisi.akurasi < 2) ||
    (posisi.altitude === 0 && posisi.altitudeAccuracy === 0 && posisi.speed === 0);

  if (mockHeuristik) {
    return {
      valid: false,
      jarakM,
      sudutRad,
      dalamArea: false,
      anomali: "aplikasi_mock",
      pesanAnomali: "Indikasi lokasi palsu (mock GPS) terdeteksi dan dicatat ke sistem.",
    };
  }

  // 3. Loncatan lokasi tidak masuk akal
  if (sebelumnya && posisi.waktuMs > sebelumnya.waktuMs) {
    const pindahM = hitungJarakMeter(sebelumnya.lat, sebelumnya.lng, posisi.lat, posisi.lng);
    const selangDetik = (posisi.waktuMs - sebelumnya.waktuMs) / 1000;
    const kecepatanKmh = selangDetik > 0 ? (pindahM / selangDetik) * 3.6 : 0;
    if (pindahM > 200 && kecepatanKmh > 150) {
      return {
        valid: false,
        jarakM,
        sudutRad,
        dalamArea: false,
        anomali: "loncatan_lokasi",
        pesanAnomali: `Loncatan lokasi tidak wajar (${Math.round(pindahM)} m dalam ${Math.max(1, Math.round(selangDetik))} detik) ditolak dan dicatat.`,
      };
    }
  }

  return { valid: true, jarakM, sudutRad, dalamArea };
}

/** Hitung selisih jam server vs jam HP (ms). */
export async function ambilOffsetJamServer(): Promise<{ offsetMs: number; dariServer: boolean }> {
  try {
    const t0 = Date.now();
    const res = await fetch("/api/waktu", { cache: "no-store" });
    if (!res.ok) return { offsetMs: 0, dariServer: false };
    const data = (await res.json()) as { epoch_ms: number };
    const t1 = Date.now();
    const rttSetengah = Math.round((t1 - t0) / 2);
    return { offsetMs: data.epoch_ms - (t0 + rttSetengah), dariServer: true };
  } catch {
    return { offsetMs: 0, dariServer: false };
  }
}
