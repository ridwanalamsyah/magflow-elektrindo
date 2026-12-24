import type { KlienCloudflare } from "@/lib/cloudflare/client";

/** Arus kas: realisasi dari mutasi bank dan proyeksi dari piutang, hutang, serta payroll. */

type R = Record<string, unknown>;
const n = (v: unknown) => Number(v ?? 0) || 0;
const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
const tambahHari = (s: string, h: number) => new Date(Date.parse(`${s}T00:00:00Z`) + h * 86_400_000).toISOString().slice(0, 10);

export interface BarisArus {
  label: string;
  awal: string;
  masuk: number;
  keluar: number;
}
export interface ArusKas {
  realisasi: BarisArus[];
  proyeksi: (BarisArus & { rincianMasuk: string[]; rincianKeluar: string[] })[];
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

  // 12 minggu ke depan; yang sudah lewat jatuh tempo dimasukkan ke minggu pertama.
  const proyeksi: ArusKas["proyeksi"] = [];
  for (let w = 0; w < 12; w++) {
    const a = tambahHari(hari, w * 7);
    const b = tambahHari(hari, w * 7 + 7);
    const masukRows = ((inv ?? []) as R[]).filter((x) => (w === 0 ? String(x.jatuh_tempo) < b : String(x.jatuh_tempo) >= a && String(x.jatuh_tempo) < b));
    const keluarRows = ((vb ?? []) as R[]).filter((x) => (w === 0 ? String(x.jatuh_tempo) < b : String(x.jatuh_tempo) >= a && String(x.jatuh_tempo) < b));
    let keluar = keluarRows.reduce((s, x) => s + n(x.nominal), 0);
    const rincianKeluar = keluarRows.map((x) => `${x.vendor} ${x.nomor}`);
    // Gaji dibayar sekitar tanggal 25 tiap bulan.
    for (let h = 0; h < 7; h++) {
      const t = tambahHari(a, h);
      if (t.endsWith("-25") && payrollRata) {
        keluar += payrollRata;
        rincianKeluar.push("Perkiraan gaji, BPJS, dan pajak");
      }
    }
    proyeksi.push({
      label: `Minggu ${w + 1}`,
      awal: a,
      masuk: masukRows.reduce((s, x) => s + n(x.nominal), 0),
      keluar,
      rincianMasuk: masukRows.map((x) => `${x.nomor}${x.status === "lewat_tempo" ? " (lewat tempo)" : ""}`),
      rincianKeluar,
    });
  }

  return {
    realisasi,
    proyeksi,
    saldoBersih6Bulan: realisasi.reduce((s, r) => s + r.masuk - r.keluar, 0),
    piutangTerbuka: ((inv ?? []) as R[]).reduce((s, x) => s + n(x.nominal), 0),
    hutangTerbuka: ((vb ?? []) as R[]).reduce((s, x) => s + n(x.nominal), 0),
    payrollRata,
  };
}
