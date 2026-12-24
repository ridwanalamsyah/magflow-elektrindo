/**
 * Mesin rekonsiliasi mutasi bank otomatis (Fase 4 — W-Akuntansi).
 * Mem-parse berkas CSV mutasi rekening (tanggal,keterangan,arah,nominal) lalu
 * mencocokkan otomatis dengan daftar piutang (invoice) dan hutang vendor.
 */

export interface MutasiBank {
  id: string;
  tanggal: string;
  keterangan: string;
  arah: "masuk" | "keluar";
  nominal: number;
  status: "Cocok" | "Perlu dicek";
  referensi?: string;
}

export interface ReferensiCocok {
  nomor: string;
  pihak: string;
  nominal: number;
  arah: "masuk" | "keluar";
  /** Nilai lain yang juga berarti lunas, misalnya setelah PPh dipotong. */
  alternatif?: number[];
}

/** Memecah satu baris CSV; tanda kutip ganda boleh membungkus isi yang memuat pemisah. */
function pecahBaris(baris: string, pemisah: string): string[] {
  const kolom: string[] = [];
  let isi = "";
  let kutip = false;
  for (let i = 0; i < baris.length; i++) {
    const c = baris[i];
    if (c === '"') {
      if (kutip && baris[i + 1] === '"') isi += baris[i++];
      else kutip = !kutip;
    } else if (c === pemisah && !kutip) {
      kolom.push(isi.trim());
      isi = "";
    } else isi += c;
  }
  kolom.push(isi.trim());
  return kolom;
}

/** "1.270.000,00", "1,270,000.00", "Rp1.270.000", dan "1270000.00" semuanya menjadi 1270000. Bentuk lain menjadi 0. */
export function bacaNominal(teks: string): number {
  const s = teks.replace(/^(rp|idr)\.?\s*/i, "").replace(/\s/g, "");
  if (!/^\d[\d.,]*$/.test(s)) return 0;
  const m = /^(.*\d)[.,](\d{1,2})$/.exec(s);
  const n = Number(`${(m ? m[1] : s).replace(/[.,]/g, "")}.${m?.[2] ?? "0"}`);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

/** YYYY-MM-DD atau DD/MM/YYYY menjadi YYYY-MM-DD; tanggal yang tidak ada menjadi null. */
export function bacaTanggal(teks: string): string | null {
  const a = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(teks);
  const b = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(teks);
  const [y, m, d] = a ? [a[1], a[2], a[3]] : b ? [b[3], b[2], b[1]] : [];
  if (!y) return null;
  const iso = `${y}-${m!.padStart(2, "0")}-${d!.padStart(2, "0")}`;
  const t = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === iso ? iso : null;
}

/**
 * Parse teks CSV mutasi bank sederhana (pemisah koma atau titik koma):
 * `2026-11-28,Transfer masuk PLN UIT,masuk,1270000000`
 * Baris yang tidak terbaca dilewati dan dihitung di `dilewati`.
 */
export function parseMutasiCsv(teks: string) {
  const baris = teks.replace(/^\uFEFF/, "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const hasil: Omit<MutasiBank, "id" | "status" | "referensi">[] & { dilewati?: number } = [];
  hasil.dilewati = 0;
  for (const line of baris) {
    if (/^"?tanggal/i.test(line)) continue; // judul kolom
    const kolom = pecahBaris(line, /^"?[\d/.-]+"?;/.test(line) ? ";" : ",");
    // Nominal berpemisah koma tanpa tanda kutip terpecah ke beberapa kolom; satukan lagi.
    const [tanggalRaw, keterangan, arahRaw] = kolom;
    const tanggal = bacaTanggal(tanggalRaw ?? "");
    const nominal = bacaNominal(kolom.slice(3).join(",").replace(/,+$/, ""));
    const arah = /^(keluar|db|debit|debet|d)$/i.test(arahRaw ?? "") ? "keluar" : /^(masuk|cr|kredit|credit|k)$/i.test(arahRaw ?? "") ? "masuk" : null;
    if (!tanggal || !keterangan || !arah || nominal <= 0) {
      hasil.dilewati++;
      continue;
    }
    hasil.push({ tanggal, keterangan, arah, nominal });
  }
  return hasil;
}

const sebutPihak = (ket: string, pihak: string) =>
  pihak.toLowerCase().split(/\s+/).filter((w) => w.length >= 4).some((w) => ket.includes(w));

/**
 * Cocokkan satu mutasi terhadap daftar invoice (masuk) & hutang vendor (keluar).
 * Aturan cocok otomatis:
 * 1. Biaya administrasi bank (< Rp500.000 & mengandung "admin"/"biaya bank") -> Cocok otomatis.
 * 2. Nominal tepat sama + arah sama -> Cocok otomatis ke nomor referensi.
 * 3. Nama pihak cocok & selisih nominal <= 2% (mis. potongan PPh 23 2%) -> Cocok otomatis.
 */
export function cocokkanMutasi(
  mutasi: Omit<MutasiBank, "id" | "status" | "referensi">,
  referensi: ReferensiCocok[],
): Pick<MutasiBank, "status" | "referensi"> {
  const ket = mutasi.keterangan.toLowerCase();

  if (mutasi.arah === "keluar" && mutasi.nominal <= 500_000 && /(admin|biaya bank|materai)/.test(ket)) {
    return { status: "Cocok", referensi: "Biaya bank (6109)" };
  }

  const persis = referensi.filter((r) => r.arah === mutasi.arah && r.nominal === mutasi.nominal);
  const samaNominal = persis.length ? persis : referensi.filter((r) => r.arah === mutasi.arah && r.alternatif?.includes(mutasi.nominal));
  if (samaNominal.length) {
    // Beberapa tagihan bernilai sama: yang nama pihaknya disebut di keterangan bank didahulukan.
    const pilih = samaNominal.find((r) => sebutPihak(ket, r.pihak)) ?? samaNominal[0];
    return { status: "Cocok", referensi: `${pilih.nomor} · ${pilih.pihak}` };
  }

  for (const ref of referensi) {
    if (ref.arah !== mutasi.arah) continue;
    const namaCocok = sebutPihak(ket, ref.pihak);
    const selisihPersen = Math.abs(ref.nominal - mutasi.nominal) / Math.max(1, ref.nominal);
    if (namaCocok && selisihPersen <= 0.025) {
      return { status: "Cocok", referensi: `${ref.nomor} (selisih PPh ${(selisihPersen * 100).toFixed(1)}%)` };
    }
  }

  return { status: "Perlu dicek" };
}
