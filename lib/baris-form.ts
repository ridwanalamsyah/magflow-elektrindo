/** Baris barang di form: teks yang diketik menjadi angka yang dikirim (murni, dipakai form dan uji). */

export interface KolomBaris {
  nama: string;
  label: string;
  tipe?: "teks" | "desimal" | "rupiah" | "pilih";
  opsi?: { nilai: string; label: string }[];
  wajib?: boolean;
  bawaan?: string;
}
export type IsiBaris = Record<string, string>;

/** "1.250,5" → 1250,5. NaN bila bukan angka. */
export function angkaTulis(s: string): number {
  const t = s.trim().replace(/^−/, "-");
  if (t.startsWith("-")) return -angkaTulis(t.slice(1));
  if (!/^\d[\d.,]*$/.test(t)) return NaN;
  // Titik diikuti tepat tiga angka adalah pemisah ribuan; selain itu dibaca sebagai koma.
  const n = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, "") : t;
  return Number(n);
}

const angkaKolom = (k: KolomBaris) => k.tipe === "desimal" || k.tipe === "rupiah";

/** Baris yang belum disentuh tidak ikut dikirim: kolom utamanya masih kosong. */
export const barisKosong = (kolom: KolomBaris[], b: IsiBaris, tetap: boolean) => (tetap ? !(b[kolom.at(-1)!.nama] ?? "").trim() : !(b[kolom[0].nama] ?? "").trim());

export function barisLengkap(kolom: KolomBaris[], b: IsiBaris): boolean {
  return kolom.every((k) => {
    const v = (b[k.nama] ?? "").trim();
    if (!v) return !k.wajib;
    return k.tipe !== "desimal" || angkaTulis(v) > 0;
  });
}

/** Isi yang dikirim ke server. Kunci tambahan pada baris tetap (mis. nomor baris PO) ikut sebagai angka. */
export function susunBaris(kolom: KolomBaris[], baris: IsiBaris[], tetap = false): Record<string, unknown>[] {
  return baris
    .filter((b) => !barisKosong(kolom, b, tetap))
    .map((b) => {
      const h: Record<string, unknown> = {};
      if (tetap) for (const [k, v] of Object.entries(b)) if (!k.startsWith("_") && !kolom.some((x) => x.nama === k)) h[k] = /^\d+$/.test(v) ? Number(v) : v;
      for (const k of kolom) {
        const v = (b[k.nama] ?? "").trim();
        if (v) h[k.nama] = k.tipe === "rupiah" ? Number(v.replace(/\D/g, "")) : angkaKolom(k) ? angkaTulis(v) : v;
      }
      return h;
    });
}
