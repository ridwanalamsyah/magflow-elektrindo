/** Perhitungan PLTS yang dipakai bersama oleh kalkulator situs dan PDF hasilnya. */
export interface MasukanPlts {
  kwhHari: number;
  /** Rp per kWh. */
  tarif: number;
  luasAtap: number;
  wp: number;
  /** Jam matahari efektif per hari. */
  psh: number;
  effPct: number;
  bufferPct: number;
  hargaKwpJuta: number;
  eskalasiPct: number;
  /**
   * Bagian pemakaian yang terjadi siang hari (persen). Untuk on-grid hanya bagian ini yang bisa dihemat, karena
   * kelebihan listrik ke PLN tidak lagi mengurangi tagihan (Permen ESDM 2/2024). Bawaan 100 untuk sistem berbaterai.
   */
  siangPct?: number;
}

/** Nilai awal on-grid yang dipakai hitungan singkat di halaman PLTS dan kalkulator lengkap. */
export const PLTS_ONGRID = { tarif: 1441, wp: 550, psh: 4.5, effPct: 85, bufferPct: 10, hargaKwpJuta: 11, eskalasiPct: 5, siangPct: 60 };

export function hitungPlts({ kwhHari, tarif, luasAtap, wp, psh, effPct, bufferPct, hargaKwpJuta, eskalasiPct, siangPct = 100 }: MasukanPlts) {
  const kwhTotal = Math.max(kwhHari, 0);
  const kwh = (kwhTotal * Math.min(100, Math.max(0, siangPct))) / 100;
  const eff = Math.min(99, Math.max(1, effPct)) / 100;
  const buf = Math.min(100, Math.max(0, bufferPct)) / 100;
  const wpKwp = wp / 1000;
  const hargaKwp = Math.max(hargaKwpJuta, 0) * 1e6;
  const eskalasi = Math.max(eskalasiPct, 0) / 100;

  const energiKotor = kwh > 0 ? kwh / eff : 0;
  const kwpMinimum = psh > 0 ? energiKotor / psh : 0;
  const kwpTarget = kwpMinimum * (1 + buf);
  const nPanel = kwpTarget > 0 && wpKwp > 0 ? Math.ceil(kwpTarget / wpKwp) : 0;
  const kwpActual = nPanel * wpKwp;

  const produksiBersih = kwpActual * psh * eff;
  const produksiTahunan = produksiBersih * 365;
  // Penghematan hanya dari listrik yang benar-benar terpakai (tidak melebihi tagihan).
  const terpakaiTahunan = Math.min(produksiTahunan, kwh * 365);
  const biayaInvestasi = kwpActual * hargaKwp;
  const hematTahun1 = terpakaiTahunan * tarif;

  let totalHemat = 0;
  let kumulatif = -biayaInvestasi;
  let breakeven: number | null = null;
  const hematPerTahun: number[] = [];

  for (let yr = 1; yr <= 10; yr++) {
    const h = terpakaiTahunan * tarif * Math.pow(1 + eskalasi, yr - 1);
    totalHemat += h;
    const sebelum = kumulatif;
    kumulatif += h;
    if (breakeven === null && h > 0 && kumulatif >= 0) {
      breakeven = yr - 1 + (0 - sebelum) / h;
    }
    hematPerTahun.push(h);
  }

  const netProfit10 = totalHemat - biayaInvestasi;
  const returnPct10 = biayaInvestasi > 0 ? Math.round((totalHemat / biayaInvestasi) * 100) : 0;
  const kebutuhanTahunan = kwhTotal * 365;
  const coveragePct =
    kebutuhanTahunan > 0 ? Math.round((terpakaiTahunan / kebutuhanTahunan) * 100) : 0;
  const co2Ton = (produksiTahunan * 0.87) / 1000;
  const maxPanelByRoof = luasAtap > 0 ? Math.floor(luasAtap / 3.5) : 0;
  const roofWarning = luasAtap > 0 && maxPanelByRoof > 0 && nPanel > maxPanelByRoof;

  return {
    nPanel,
    kwpActual,
    produksiBersih,
    biayaInvestasi,
    hematTahun1,
    totalHemat,
    netProfit10,
    returnPct10,
    breakeven,
    hematPerTahun,
    coveragePct,
    co2Ton,
    maxPanelByRoof,
    roofWarning,
  };
}

export type HasilPlts = ReturnType<typeof hitungPlts>;
