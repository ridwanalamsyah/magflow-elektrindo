import { realisasiJadwal, rencanaPada, type Tugas } from "./biaya-proyek.ts";

export interface TahapKlien {
  id: string;
  nama: string;
  mulai: string;
  selesai: string;
  progres: number;
  keadaan: "selesai" | "berjalan" | "lewat" | "nanti";
}
export interface JadwalKlien {
  tahap: TahapKlien[];
  rencana: number;
  realisasi: number;
  selesai: number;
  berikutnya: TahapKlien | null;
}

/** Jadwal yang dilihat klien: tahap, rencana, dan realisasi. Bobot dan biaya tidak ikut. */
export function susunJadwalKlien(tugas: Tugas[], hari: string): JadwalKlien | null {
  if (!tugas.length) return null;
  const tahap = [...tugas]
    .sort((a, b) => a.mulai.localeCompare(b.mulai) || a.selesai.localeCompare(b.selesai))
    .map((t): TahapKlien => ({
      id: t.id,
      nama: t.nama,
      mulai: t.mulai,
      selesai: t.selesai,
      progres: t.progres,
      keadaan: t.progres >= 100 ? "selesai" : t.selesai < hari ? "lewat" : t.mulai <= hari || t.progres > 0 ? "berjalan" : "nanti",
    }));
  return {
    tahap,
    rencana: Math.round(rencanaPada(tugas, hari)),
    realisasi: Math.round(realisasiJadwal(tugas)),
    selesai: tahap.filter((t) => t.keadaan === "selesai").length,
    berikutnya: tahap.find((t) => t.keadaan === "nanti") ?? null,
  };
}
