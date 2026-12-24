/**
 * PPh 21 karyawan: tarif efektif bulanan (TER, PP 58/2023) Januari sampai November,
 * dan hitung ulang setahun (Pasal 17 UU PPh jo. UU HPP, PMK 168/2023) di bulan Desember.
 * Tabel dicocokkan dari dua sumber independen terhadap Lampiran PP 58/2023.
 */
export const STATUS_PTKP = ["TK/0", "TK/1", "TK/2", "TK/3", "K/0", "K/1", "K/2", "K/3"] as const;
export type StatusPtkp = (typeof STATUS_PTKP)[number];
export type KategoriTer = "A" | "B" | "C";

export const PTKP: Record<StatusPtkp, number> = {
  "TK/0": 54_000_000, "TK/1": 58_500_000, "TK/2": 63_000_000, "TK/3": 67_500_000,
  "K/0": 58_500_000, "K/1": 63_000_000, "K/2": 67_500_000, "K/3": 72_000_000,
};

export const KATEGORI: Record<StatusPtkp, KategoriTer> = {
  "TK/0": "A", "TK/1": "A", "K/0": "A", "TK/2": "B", "TK/3": "B", "K/1": "B", "K/2": "B", "K/3": "C",
};

/** [batas atas bruto sebulan dalam ribuan rupiah, tarif persen] */
export const TER: Record<KategoriTer, readonly (readonly [number, number])[]> = {
  A: [
    [5400, 0], [5650, 0.25], [5950, 0.5], [6300, 0.75], [6750, 1], [7500, 1.25], [8550, 1.5], [9650, 1.75],
    [10050, 2], [10350, 2.25], [10700, 2.5], [11050, 3], [11600, 3.5], [12500, 4], [13750, 5], [15100, 6],
    [16950, 7], [19750, 8], [24150, 9], [26450, 10], [28000, 11], [30050, 12], [32400, 13], [35400, 14],
    [39100, 15], [43850, 16], [47800, 17], [51400, 18], [56300, 19], [62200, 20], [68600, 21], [77500, 22],
    [89000, 23], [103000, 24], [125000, 25], [157000, 26], [206000, 27], [337000, 28], [454000, 29], [550000, 30],
    [695000, 31], [910000, 32], [1400000, 33], [Infinity, 34],
  ],
  B: [
    [6200, 0], [6500, 0.25], [6850, 0.5], [7300, 0.75], [9200, 1], [10750, 1.5], [11250, 2], [11600, 2.5],
    [12600, 3], [13600, 4], [14950, 5], [16400, 6], [18450, 7], [21850, 8], [26000, 9], [27700, 10],
    [29350, 11], [31450, 12], [33950, 13], [37100, 14], [41100, 15], [45800, 16], [49500, 17], [53800, 18],
    [58500, 19], [64000, 20], [71000, 21], [80000, 22], [93000, 23], [109000, 24], [129000, 25], [163000, 26],
    [211000, 27], [374000, 28], [459000, 29], [555000, 30], [704000, 31], [957000, 32], [1405000, 33], [Infinity, 34],
  ],
  C: [
    [6600, 0], [6950, 0.25], [7350, 0.5], [7800, 0.75], [8850, 1], [9800, 1.25], [10950, 1.5], [11200, 1.75],
    [12050, 2], [12950, 3], [14150, 4], [15550, 5], [17050, 6], [19500, 7], [22700, 8], [26600, 9],
    [28100, 10], [30100, 11], [32600, 12], [35400, 13], [38900, 14], [43000, 15], [47400, 16], [51200, 17],
    [55800, 18], [60400, 19], [66700, 20], [74500, 21], [83200, 22], [95600, 23], [110000, 24], [134000, 25],
    [169000, 26], [221000, 27], [390000, 28], [463000, 29], [561000, 30], [709000, 31], [965000, 32], [1419000, 33],
    [Infinity, 34],
  ],
};

const PASAL_17: readonly (readonly [number, number])[] = [
  [60_000_000, 5], [250_000_000, 15], [500_000_000, 25], [5_000_000_000, 30], [Infinity, 35],
];

export const statusPtkpSah = (s: unknown): s is StatusPtkp => STATUS_PTKP.includes(s as StatusPtkp);

export function tarifTer(status: StatusPtkp, bruto: number) {
  const kategori = KATEGORI[status];
  const persen = TER[kategori].find(([batas]) => bruto <= batas * 1000)![1];
  return { kategori, persen };
}

/** Pajak setahun dari penghasilan kena pajak (dibulatkan ke bawah ke ribuan). */
export function pajakPasal17(pkp: number) {
  let sisa = Math.max(0, Math.floor(pkp / 1000) * 1000);
  let bawah = 0;
  let pajak = 0;
  for (const [batas, persen] of PASAL_17) {
    const lapis = Math.min(sisa, batas - bawah);
    if (lapis <= 0) break;
    pajak += (lapis * persen) / 100;
    sisa -= lapis;
    bawah = batas;
  }
  return Math.floor(pajak);
}

/** Bagian potongan BPJS yang mengurangi penghasilan: JHT 2% + JP 1%. Iuran kesehatan tidak mengurangi. */
export function iuranPengurang(potonganBpjs: number, persenBpjs: number) {
  if (persenBpjs <= 0) return 0;
  return Math.round((potonganBpjs * Math.min(3, persenBpjs)) / persenBpjs);
}

export interface TahunBerjalan {
  /** Banyak bulan sebelumnya di tahun ini yang gajinya sudah tercatat untuk karyawan ini. */
  bulan: number;
  bruto: number;
  iuran: number;
  pajak: number;
}

export interface HasilPph {
  pajak: number;
  /** Penjelasan singkat untuk panel, misalnya "TER A 2%". */
  dasar: string;
}

/** Desember dihitung setahun bila Januari sampai November lengkap; bila tidak, tetap TER dan diberi tanda. */
export function hitungPph21(p: { status: StatusPtkp; bulanKe: number; bruto: number; iuran: number; tahun: TahunBerjalan; akhir?: { terakhir: boolean; lengkap: boolean } }): HasilPph {
  const bruto = Math.max(0, Math.round(p.bruto));
  const { terakhir, lengkap } = p.akhir ?? { terakhir: p.bulanKe === 12, lengkap: p.tahun.bulan === 11 };
  if (terakhir && lengkap) {
    const bulan = p.tahun.bulan + 1;
    const total = bruto + p.tahun.bruto;
    // Penghasilan sebagian tahun tidak disetahunkan; biaya jabatan paling banyak Rp500.000 per bulan bekerja.
    const biayaJabatan = Math.min(500_000 * bulan, Math.floor(total * 0.05));
    const neto = total - biayaJabatan - p.iuran - p.tahun.iuran;
    return { pajak: pajakPasal17(neto - PTKP[p.status]) - p.tahun.pajak, dasar: bulan === 12 ? "Hitung setahun" : `Hitung setahun, ${bulan} bulan kerja` };
  }
  const { kategori, persen } = tarifTer(p.status, bruto);
  const dasar = `TER ${kategori} ${String(persen).replace(".", ",")}%`;
  return { pajak: Math.floor((bruto * persen) / 100 + 1e-6), dasar: terakhir ? `${dasar}, hitung setahun manual` : dasar };
}
