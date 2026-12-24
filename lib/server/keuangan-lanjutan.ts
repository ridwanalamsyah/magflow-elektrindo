import type { KlienCloudflare } from "@/lib/cloudflare/client";

/** Arus kas yang sudah terjadi, dari mutasi bank. Perkiraan ke depan ada di kas.ts. */

type R = Record<string, unknown>;
const n = (v: unknown) => Number(v ?? 0) || 0;
const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

export interface BarisArus {
  label: string;
  awal: string;
  masuk: number;
  keluar: number;
}
export interface ArusKas {
  realisasi: BarisArus[];
  saldoBersih6Bulan: number;
  piutangTerbuka: number;
  hutangTerbuka: number;
  payrollRata: number;
}

export async function muatArusKas(db: KlienCloudflare): Promise<ArusKas> {
  const hari = hariIni();
  const [th, bl] = hari.split("-").map(Number);
  const awal6 = new Date(Date.UTC(th, bl - 6, 1)).toISOString().slice(0, 10);
  const [{ data: bank }, { data: inv }, { data: vb }, { data: per }] = await Promise.all([
    db.from("bank_transactions").select("tanggal, arah, nominal").gte("tanggal", awal6),
    db.from("invoices").select("nomor, nominal, jatuh_tempo, status, projects(kode)").in("status", ["terkirim", "lewat_tempo"]),
    db.from("vendor_bills").select("nomor, vendor, nominal, jatuh_tempo, status").in("status", ["terbuka", "dijadwalkan"]),
    db.from("payroll_periods").select("id, bulan, payroll_lines(bersih, pph21, potongan_bpjs, bpjs_jht_p, bpjs_jp_p, bpjs_kes_p, bpjs_jkk_p, bpjs_jkm_p)").order("bulan", { ascending: false }).limit(3),
  ]);

  const realisasi: BarisArus[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(th, bl - 1 - i, 1));
    const kunci = d.toISOString().slice(0, 7);
    const rows = (bank ?? []).filter((b) => String(b.tanggal).startsWith(kunci));
    realisasi.push({
      label: d.toLocaleDateString("id-ID", { month: "short", year: "numeric", timeZone: "UTC" }),
      awal: `${kunci}-01`,
      masuk: rows.filter((b) => b.arah === "masuk").reduce((s, b) => s + n(b.nominal), 0),
      keluar: rows.filter((b) => b.arah === "keluar").reduce((s, b) => s + n(b.nominal), 0),
    });
  }

  // Uang yang benar-benar keluar: gaji bersih, setoran PPh 21, dan BPJS kedua bagian.
  const UANG_KELUAR = ["bersih", "pph21", "potongan_bpjs", "bpjs_jht_p", "bpjs_jp_p", "bpjs_kes_p", "bpjs_jkk_p", "bpjs_jkm_p"];
  const totalPer = ((per ?? []) as R[]).map((p) => ((p.payroll_lines ?? []) as R[]).reduce((s, l) => s + UANG_KELUAR.reduce((x, k) => x + n(l[k]), 0), 0)).filter((x) => x > 0);
  const payrollRata = totalPer.length ? Math.round(totalPer.reduce((a, b) => a + b, 0) / totalPer.length) : 0;

  return {
    realisasi,
    saldoBersih6Bulan: realisasi.reduce((s, r) => s + r.masuk - r.keluar, 0),
    piutangTerbuka: ((inv ?? []) as R[]).reduce((s, x) => s + n(x.nominal), 0),
    hutangTerbuka: ((vb ?? []) as R[]).reduce((s, x) => s + n(x.nominal), 0),
    payrollRata,
  };
}
