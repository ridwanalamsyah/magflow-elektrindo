import type { Peran } from "@/lib/peran";

/**
 * Folder berkas privat yang boleh dibuka dari Panel Kantor, beserta perannya.
 * Folder yang tidak terdaftar selalu ditolak: cadangan database (`backup/`) ada di penyimpanan yang sama,
 * dan namanya mudah ditebak karena memakai tanggal.
 */
const KANTOR: Peran[] = ["hse", "pm", "finance", "hr", "direktur"];
const UANG: Peran[] = ["finance", "direktur"];

const FOLDER: Record<string, { peran: Peran[]; global?: boolean }> = {
  absen: { peran: KANTOR },
  laporan: { peran: KANTOR },
  insiden: { peran: KANTOR },
  tbm: { peran: KANTOR },
  bast: { peran: KANTOR },
  timesheet: { peran: KANTOR },
  alat: { peran: KANTOR },
  survei: { peran: KANTOR },
  inspeksi: { peran: KANTOR },
  tiket: { peran: KANTOR },
  dokumen: { peran: KANTOR },
  dokproyek: { peran: KANTOR },
  "foto-proyek": { peran: KANTOR },
  sertifikat: { peran: KANTOR },
  situs: { peran: KANTOR },
  reimburse: { peran: ["pm", "hr", "finance", "direktur"] },
  arsip: { peran: UANG },
  bukti: { peran: UANG },
  jaminan: { peran: UANG },
  "investor-perjanjian": { peran: UANG, global: true },
  "investor-setoran": { peran: UANG, global: true },
  "investor-bagi": { peran: UANG, global: true },
};

export function bolehBukaBerkas(path: string, peran: readonly { role: string; project_id: string | null }[]): boolean {
  if (!/^[a-z-]+(\/[\w-]+)?\/[\w-]+\.(jpg|jpeg|png|webp|pdf|mp4)$/i.test(path)) return false;
  const folder = path.split("/")[0];
  const izin = Object.hasOwn(FOLDER, folder) ? FOLDER[folder] : undefined;
  return Boolean(izin && peran.some((p) => izin.peran.includes(p.role as Peran) && (!izin.global || p.project_id === null)));
}
