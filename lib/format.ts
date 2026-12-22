/** Format sesuai PRD › Kebutuhan non-fungsional › Lain-lain. */

export type ZonaWaktu = "Asia/Jakarta" | "Asia/Makassar" | "Asia/Jayapura";

const SINGKATAN: Record<ZonaWaktu, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

/** Rupiah tanpa desimal, pemisah ribuan titik: Rp200.000.000 */
export function formatRupiah(nilai: number): string {
  const bulat = Math.round(nilai);
  return `${bulat < 0 ? "-" : ""}Rp${Math.abs(bulat).toLocaleString("id-ID", { maximumFractionDigits: 0 })}`;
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

/** Tanggal pendek, mis. "3 Des 2026". Kolom `date` (YYYY-MM-DD) dibaca sebagai tanggal kalender. */
export function formatTanggalPendek(waktu: string, denganTahun = true): string {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(waktu) ? new Date(`${waktu}T12:00:00+07:00`) : new Date(waktu);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    ...(denganTahun ? { year: "numeric" } : {}),
    timeZone: "Asia/Jakarta",
  })
    .format(d)
    .replaceAll(" ", "\u00a0"); // tanggal tidak boleh terpotong ke baris berikutnya
}

/** Rupiah ringkas untuk angka besar, mis. "Rp1,92 M" atau "Rp496,6 jt". */
export function formatRupiahRingkas(nilai: number): string {
  const a = Math.abs(nilai);
  const minus = nilai < 0 ? "-" : "";
  if (a >= 1e9) return `${minus}Rp${(a / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 2 })} M`;
  if (a >= 1e6) return `${minus}Rp${(a / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  return formatRupiah(nilai);
}

/** Persen dengan koma desimal, mis. "4,5%" atau "+0,5%" bila `tanda`. */
export function formatPersen(nilai: number, desimal = 1, tanda = false): string {
  const teks = nilai.toLocaleString("id-ID", { maximumFractionDigits: desimal });
  return `${tanda && nilai > 0 && teks !== "0" ? "+" : ""}${teks}%`;
}

/** Status tagihan yang ditampilkan: yang sudah terkirim dan melewati jatuh tempo selalu "lewat_tempo", tanpa menunggu tugas harian. */
export function statusTagihan(status: string, jatuhTempo: string | null | undefined): string {
  const hariIni = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
  return status === "terkirim" && jatuhTempo && jatuhTempo.slice(0, 10) < hariIni ? "lewat_tempo" : status;
}

/** Teks lama yang masih memuat tanggal mentah (2027-08-14) dirapikan saat ditampilkan (14 Agu 2027). */
export function rapikanTanggal(teks: string): string {
  return teks.replace(/\b\d{4}-\d{2}-\d{2}\b/g, (t) => formatTanggalPendek(t));
}
