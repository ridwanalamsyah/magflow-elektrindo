/**
 * Iuran BPJS penerima upah. Status ikut diatur per orang karena pekerja PKWT sering masuk dan keluar.
 * Dasar upah: gaji pokok dan tunjangan tetap, atau upah yang dilaporkan ke BPJS bila diisi.
 */
export const PROGRAM_TK = {
  tidak: "Tidak ikut",
  jkk_jkm: "Kecelakaan kerja dan kematian",
  jht: "Ditambah hari tua",
  lengkap: "Lengkap dengan pensiun",
} as const;
export type ProgramTk = keyof typeof PROGRAM_TK;
export const programTkSah = (v: unknown): v is ProgramTk => typeof v === "string" && Object.hasOwn(PROGRAM_TK, v);

/** Tarif JKK menurut tingkat risiko kerja (PP 44/2015). */
export const TARIF_JKK = ["0.24", "0.54", "0.89", "1.27", "1.74"] as const;

export interface SetelanBpjs {
  jkkPersen: number;
  batasJp: number;
  batasKes: number;
  upahMin: number;
}
export interface IuranBpjs {
  dasar: number;
  jht: number;
  jp: number;
  kes: number;
  jhtP: number;
  jpP: number;
  kesP: number;
  jkkP: number;
  jkmP: number;
}

export function bacaSetelanBpjs(p: Record<string, unknown> | null | undefined): SetelanBpjs {
  return {
    jkkPersen: Number(p?.bpjs_jkk_persen ?? 0),
    batasJp: Number(p?.bpjs_batas_jp ?? 11_086_300),
    batasKes: Number(p?.bpjs_batas_kes ?? 12_000_000),
    upahMin: Number(p?.bpjs_upah_min ?? 0),
  };
}

/** `upah` nol berarti tidak ada gaji di periode itu, jadi tidak ada iuran. */
export function hitungBpjs(p: { upah: number; upahLapor: number; program: ProgramTk; kes: boolean }, s: SetelanBpjs): IuranBpjs {
  const dasar = p.upah <= 0 || (p.program === "tidak" && !p.kes) ? 0 : Math.round(p.upahLapor > 0 ? p.upahLapor : p.upah);
  const persen = (nilai: number, tarif: number) => Math.round((nilai * tarif) / 100);
  const tk = p.program === "tidak" ? 0 : dasar;
  const jht = p.program === "jht" || p.program === "lengkap" ? dasar : 0;
  const jp = p.program === "lengkap" ? Math.min(dasar, s.batasJp) : 0;
  const kes = p.kes && dasar ? Math.min(Math.max(dasar, s.upahMin), s.batasKes) : 0;
  return {
    dasar,
    jht: persen(jht, 2),
    jp: persen(jp, 1),
    kes: persen(kes, 1),
    jhtP: persen(jht, 3.7),
    jpP: persen(jp, 2),
    kesP: persen(kes, 4),
    jkkP: persen(tk, s.jkkPersen),
    jkmP: persen(tk, 0.3),
  };
}

export const potonganKaryawan = (i: IuranBpjs) => i.jht + i.jp + i.kes;
export const iuranPerusahaan = (i: IuranBpjs) => i.jhtP + i.jpP + i.kesP + i.jkkP + i.jkmP;
/** JKK, JKM, dan Kesehatan yang dibayar perusahaan ikut menjadi penghasilan bruto PPh 21. */
export const iuranObjekPajak = (i: IuranBpjs) => i.kesP + i.jkkP + i.jkmP;
