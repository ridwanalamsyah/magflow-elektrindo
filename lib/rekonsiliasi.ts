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
}

/**
 * Parse teks CSV mutasi bank sederhana:
 * `2026-11-28,Transfer masuk PLN UIT,masuk,1270000000`
 */
export function parseMutasiCsv(teks: string): Omit<MutasiBank, "id" | "status" | "referensi">[] {
  const baris = teks
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const hasil: Omit<MutasiBank, "id" | "status" | "referensi">[] = [];
  for (const line of baris) {
    if (/^tanggal/i.test(line)) continue; // lewati header
    const kolom = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    if (kolom.length < 4) continue;
    const [tanggal, keterangan, arahRaw, nomRaw] = kolom;
    const nominal = Number(nomRaw.replace(/[^\d]/g, ""));
    if (!nominal || Number.isNaN(nominal)) continue;
    const arah: "masuk" | "keluar" = /keluar|db|debit/i.test(arahRaw) ? "keluar" : "masuk";
    hasil.push({ tanggal, keterangan, arah, nominal });
  }
  return hasil;
}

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

  for (const ref of referensi) {
    if (ref.arah !== mutasi.arah) continue;
    if (ref.nominal === mutasi.nominal) {
      return { status: "Cocok", referensi: `${ref.nomor} · ${ref.pihak}` };
    }
    const kataKunci = ref.pihak.toLowerCase().split(/\s+/).filter((w) => w.length >= 4);
    const namaCocok = kataKunci.some((w) => ket.includes(w));
    const selisihPersen = Math.abs(ref.nominal - mutasi.nominal) / Math.max(1, ref.nominal);
    if (namaCocok && selisihPersen <= 0.025) {
      return { status: "Cocok", referensi: `${ref.nomor} (selisih PPh ${(selisihPersen * 100).toFixed(1)}%)` };
    }
  }

  return { status: "Perlu dicek" };
}

export function rekonsiliasiBatch(
  daftar: Omit<MutasiBank, "id" | "status" | "referensi">[],
  referensi: ReferensiCocok[],
): MutasiBank[] {
  return daftar.map((m, idx) => ({
    ...m,
    id: `mut-${Date.now()}-${idx}`,
    ...cocokkanMutasi(m, referensi),
  }));
}
