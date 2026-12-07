/** Cuaca site dari Open-Meteo (data ECMWF/DWD; tanpa kunci API). */

const KONDISI: Record<number, string> = {
  0: "Cerah", 1: "Cerah berawan", 2: "Berawan", 3: "Mendung",
  45: "Berkabut", 48: "Berkabut",
  51: "Gerimis", 53: "Gerimis", 55: "Gerimis lebat",
  61: "Hujan ringan", 63: "Hujan sedang", 65: "Hujan lebat",
  80: "Hujan lokal", 81: "Hujan lokal", 82: "Hujan sangat lebat",
  95: "Hujan petir", 96: "Hujan petir & es", 99: "Hujan petir & es",
};

export const kondisiCuaca = (kode: number) => KONDISI[kode] ?? "Berawan";
export const adaPetir = (kode: number) => kode >= 95;

export interface CuacaSite {
  suhuC: number;
  kondisi: string;
  kode: number;
  peringatanPetir: string | null;
  perJam: { jam: string; kode: number; peluangHujan: number }[];
}

/** Ringkas jam-jam petir berurutan menjadi satu kalimat peringatan K3. */
export function ringkasPetir(perJam: { jam: string; kode: number }[]): string | null {
  const petir = perJam.filter((p) => adaPetir(p.kode));
  if (!petir.length) return null;
  const awal = petir[0].jam;
  const akhirJam = Number(petir[petir.length - 1].jam.slice(0, 2)) + 1;
  const akhir = `${String(akhirJam % 24).padStart(2, "0")}.00`;
  return `Potensi hujan petir ${awal}–${akhir}. Hentikan pekerjaan di switchyard dan area terbuka saat petir aktif.`;
}

export async function ambilCuaca(lat: number, lng: number): Promise<CuacaSite | null> {
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
      `&current=temperature_2m,weather_code&hourly=weather_code,precipitation_probability` +
      `&forecast_hours=12&timezone=auto`;
    const res = await fetch(url, { next: { revalidate: 900 }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const j = (await res.json()) as {
      current: { temperature_2m: number; weather_code: number };
      hourly: { time: string[]; weather_code: number[]; precipitation_probability: number[] };
    };
    const perJam = j.hourly.time.map((t, i) => ({
      jam: `${t.slice(11, 13)}.00`,
      kode: j.hourly.weather_code[i],
      peluangHujan: j.hourly.precipitation_probability[i] ?? 0,
    }));
    return {
      suhuC: Math.round(j.current.temperature_2m),
      kondisi: kondisiCuaca(j.current.weather_code),
      kode: j.current.weather_code,
      peringatanPetir: ringkasPetir(perJam),
      perJam,
    };
  } catch {
    return null;
  }
}
