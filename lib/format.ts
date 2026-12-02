/** Format sesuai PRD › Kebutuhan non-fungsional › Lain-lain. */

export type ZonaWaktu = "Asia/Jakarta" | "Asia/Makassar" | "Asia/Jayapura";

const SINGKATAN: Record<ZonaWaktu, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

/** Rupiah tanpa desimal, pemisah ribuan titik: Rp200.000.000 */
export function formatRupiah(nilai: number): string {
  return "Rp" + Math.round(nilai).toLocaleString("id-ID", { maximumFractionDigits: 0 });
}

/** Jam di zona waktu site, mis. "07.42" */
export function formatJam(waktu: Date | string, zona: ZonaWaktu = "Asia/Jakarta"): string {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: zona,
  }).format(new Date(waktu));
}

/** Tanggal di zona waktu site, mis. "Selasa, 1 Desember" */
export function formatTanggal(
  waktu: Date | string,
  zona: ZonaWaktu = "Asia/Jakarta",
  opsi: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" },
): string {
  return new Intl.DateTimeFormat("id-ID", { ...opsi, timeZone: zona }).format(new Date(waktu));
}

export function singkatanZona(zona: ZonaWaktu): string {
  return SINGKATAN[zona];
}
