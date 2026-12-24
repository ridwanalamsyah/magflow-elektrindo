import { akhirBulan, geserBulan } from "./buku.ts";
import { geserHari } from "./hak-kerja.ts";

/** Perkiraan kas tiga bulan: uang yang sudah jelas akan masuk dan keluar, disusun per bulan. */

export type JenisKas = "tagihan" | "hutang" | "gaji" | "hak" | "pajak";
export interface ButirKas {
  jenis: JenisKas;
  label: string;
  tanggal: string;
  nilai: number;
  /** Angka yang diperkirakan dari bulan sebelumnya, belum pasti. */
  perkiraan?: boolean;
}
export interface BulanKas {
  bulan: string;
  awal: number;
  masuk: number;
  keluar: number;
  akhir: number;
  per: Record<JenisKas, number>;
  butir: ButirKas[];
}

/** Yang sudah lewat jatuh tempo dihitung di bulan berjalan; yang jatuh sesudah bulan ketiga tidak ikut. */
export function susunKas(hariIni: string, saldo: number, butir: ButirKas[], banyak = 3): BulanKas[] {
  const pertama = hariIni.slice(0, 7);
  let awal = saldo;
  return Array.from({ length: banyak }, (_, i) => {
    const bulan = geserBulan(pertama, i);
    const isi = butir.filter((b) => b.nilai > 0 && (i === 0 ? b.tanggal <= akhirBulan(bulan) : b.tanggal.startsWith(bulan))).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    const per = { tagihan: 0, hutang: 0, gaji: 0, hak: 0, pajak: 0 } as Record<JenisKas, number>;
    for (const b of isi) per[b.jenis] += b.nilai;
    const masuk = per.tagihan;
    const keluar = per.hutang + per.gaji + per.hak + per.pajak;
    const r = { bulan, awal, masuk, keluar, akhir: awal + masuk - keluar, per, butir: isi };
    awal = r.akhir;
    return r;
  });
}

export interface MingguKas { awal: string; sampai: string; masuk: number; keluar: number; akhir: number; butir: ButirKas[] }
/** Butir yang sama dipecah per minggu mulai hari ini, sampai akhir bulan ketiga. */
export function susunMingguKas(hariIni: string, saldo: number, butir: ButirKas[], banyakBulan = 3): MingguKas[] {
  const batas = akhirBulan(geserBulan(hariIni.slice(0, 7), banyakBulan - 1));
  const hasil: MingguKas[] = [];
  let kas = saldo;
  for (let awal = hariIni; awal <= batas; awal = geserHari(awal, 7)) {
    const akhirMinggu = geserHari(awal, 6);
    const sampai = akhirMinggu < batas ? akhirMinggu : batas;
    const isi = butir.filter((b) => b.nilai > 0 && b.tanggal <= sampai && (hasil.length === 0 || b.tanggal >= awal));
    const masuk = isi.filter((b) => b.jenis === "tagihan").reduce((s, b) => s + b.nilai, 0);
    const keluar = isi.filter((b) => b.jenis !== "tagihan").reduce((s, b) => s + b.nilai, 0);
    kas += masuk - keluar;
    hasil.push({ awal, sampai, masuk, keluar, akhir: kas, butir: isi });
  }
  return hasil;
}
