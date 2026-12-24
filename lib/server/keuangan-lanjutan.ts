import type { KlienCloudflare } from "@/lib/cloudflare/client";

/** Arus kas (realisasi dari mutasi bank + proyeksi dari piutang/hutang/payroll) dan jurnal umum. */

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

// ------------------------------------------------------------------ jurnal umum

/**
 * Bagan akun umum; kolom kode bisa dipetakan ulang ke software akuntansi yang dipakai.
 * Pembayaran yang dicatat di luar mutasi bank (gaji, reimburse, dana site) dikreditkan ke akun kliring;
 * mutasi bank keluar yang tidak berreferensi mendebit kliring, sehingga kas tidak tercatat dua kali.
 */
export const AKUN = {
  bank: ["1-1100", "Kas & bank"],
  piutang: ["1-1300", "Piutang usaha"],
  uangMuka: ["1-1500", "Uang muka operasional site"],
  piutangKaryawan: ["1-1600", "Piutang karyawan (kasbon)"],
  kliring: ["1-1900", "Kliring pembayaran (dicocokkan dengan mutasi bank)"],
  hutang: ["2-1100", "Hutang usaha"],
  ppnKeluaran: ["2-1300", "PPN keluaran"],
  hutangPph21: ["2-1410", "Hutang PPh 21"],
  hutangBpjs: ["2-1420", "Hutang BPJS"],
  hutangLain: ["2-1900", "Hutang lain-lain"],
  pendapatan: ["4-1000", "Pendapatan proyek"],
  biayaProyek: ["5-1000", "Biaya langsung proyek"],
  bebanGaji: ["6-1000", "Beban gaji & upah"],
  bebanBpjs: ["6-1100", "Beban BPJS bagian perusahaan"],
  bebanOps: ["6-2000", "Beban operasional"],
  biayaBank: ["6-9000", "Biaya administrasi bank"],
  lain: ["9-9999", "Belum dipetakan"],
} as const;
type Akun = keyof typeof AKUN;

export interface BarisJurnal {
  tanggal: string;
  bukti: string;
  akun: Akun;
  keterangan: string;
  debit: number;
  kredit: number;
}

export async function muatJurnal(db: KlienCloudflare, bulan: string): Promise<BarisJurnal[]> {
  const [y, m] = bulan.split("-").map(Number);
  const a = `${bulan}-01`;
  const b = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const [{ data: inv }, { data: vb }, { data: bank }, { data: per }, { data: rb }, { data: dana }] = await Promise.all([
    db.from("invoices").select("nomor, tanggal, created_at, keterangan, nominal, dpp, ppn, status").neq("status", "draf"),
    db.from("vendor_bills").select("nomor, vendor, proyek_nama, nominal, created_at").gte("created_at", a).lt("created_at", b),
    db.from("bank_transactions").select("tanggal, keterangan, arah, nominal, referensi_tipe, referensi_no").gte("tanggal", a).lt("tanggal", b),
    db.from("payroll_periods").select("bulan, status, payroll_lines(gaji_pokok, tunjangan, uang_makan, transport, lembur, sppd, bonus, potongan_bpjs, bpjs_jht_p, bpjs_jp_p, bpjs_kes_p, bpjs_jkk_p, bpjs_jkm_p, pph21, potongan_lain, potongan_kasbon, bersih)").eq("bulan", a),
    db.from("reimbursements").select("tanggal, keterangan, nominal").eq("status", "disetujui").gte("tanggal", a).lt("tanggal", b),
    db.from("dana_operasional").select("tanggal, keperluan, nominal, status").in("status", ["dicairkan", "selesai"]).gte("tanggal", a).lt("tanggal", b),
  ]);
  const j: BarisJurnal[] = [];
  const dua = (tanggal: string, bukti: string, ket: string, dr: Akun, cr: Akun, nilai: number) => {
    if (!nilai) return;
    j.push({ tanggal, bukti, akun: dr, keterangan: ket, debit: nilai, kredit: 0 }, { tanggal, bukti, akun: cr, keterangan: ket, debit: 0, kredit: nilai });
  };

  for (const i of (inv ?? []) as R[]) {
    const t = String(i.tanggal ?? i.created_at ?? "").slice(0, 10);
    if (t < a || t >= b) continue;
    const total = n(i.nominal);
    const ppn = n(i.ppn);
    const dpp = i.dpp != null ? n(i.dpp) : total - ppn;
    const ket = `Tagihan ${i.keterangan}`;
    j.push({ tanggal: t, bukti: String(i.nomor), akun: "piutang", keterangan: ket, debit: total, kredit: 0 });
    j.push({ tanggal: t, bukti: String(i.nomor), akun: "pendapatan", keterangan: ket, debit: 0, kredit: dpp });
    if (ppn) j.push({ tanggal: t, bukti: String(i.nomor), akun: "ppnKeluaran", keterangan: ket, debit: 0, kredit: ppn });
    if (total !== dpp + ppn) j.push({ tanggal: t, bukti: String(i.nomor), akun: "lain", keterangan: `${ket} (selisih pembulatan)`, debit: 0, kredit: total - dpp - ppn });
  }
  for (const v of (vb ?? []) as R[]) dua(String(v.created_at).slice(0, 10), String(v.nomor), `Tagihan ${v.vendor} · ${v.proyek_nama}`, "biayaProyek", "hutang", n(v.nominal));
  for (const t of (bank ?? []) as R[]) {
    const tg = String(t.tanggal);
    const bukti = String(t.referensi_no ?? "MUTASI");
    const ket = String(t.keterangan);
    if (t.arah === "masuk") dua(tg, bukti, ket, "bank", t.referensi_tipe === "invoice" ? "piutang" : "lain", n(t.nominal));
    else dua(tg, bukti, ket, t.referensi_tipe === "vendor_bill" ? "hutang" : t.referensi_tipe === "biaya_bank" ? "biayaBank" : "kliring", "bank", n(t.nominal));
  }
  for (const p of (per ?? []) as R[]) {
    const ls = (p.payroll_lines ?? []) as R[];
    const jum = (k: string) => ls.reduce((s, l) => s + n(l[k]), 0);
    const bruto = ["gaji_pokok", "tunjangan", "uang_makan", "transport", "lembur", "sppd", "bonus"].reduce((s, k) => s + jum(k), 0);
    const t = new Date(Date.UTC(y, m - 1, 25)).toISOString().slice(0, 10);
    const bukti = `PAYROLL-${bulan}`;
    if (!bruto) continue;
    j.push({ tanggal: t, bukti, akun: "bebanGaji", keterangan: `Payroll ${bulan}`, debit: bruto, kredit: 0 });
    j.push({ tanggal: t, bukti, akun: "kliring", keterangan: `Gaji bersih ${bulan}`, debit: 0, kredit: jum("bersih") });
    j.push({ tanggal: t, bukti, akun: "hutangPph21", keterangan: `PPh 21 ${bulan}`, debit: 0, kredit: jum("pph21") });
    j.push({ tanggal: t, bukti, akun: "hutangBpjs", keterangan: `BPJS ${bulan}`, debit: 0, kredit: jum("potongan_bpjs") });
    j.push({ tanggal: t, bukti, akun: "piutangKaryawan", keterangan: `Potongan kasbon ${bulan}`, debit: 0, kredit: jum("potongan_kasbon") });
    dua(t, bukti, `Iuran BPJS perusahaan ${bulan}`, "bebanBpjs", "hutangBpjs", ["bpjs_jht_p", "bpjs_jp_p", "bpjs_kes_p", "bpjs_jkk_p", "bpjs_jkm_p"].reduce((s, k) => s + jum(k), 0));
    const sisa = bruto - jum("bersih") - jum("pph21") - jum("potongan_bpjs") - jum("potongan_kasbon");
    j.push({ tanggal: t, bukti, akun: "hutangLain", keterangan: `Potongan lain ${bulan}`, debit: sisa < 0 ? -sisa : 0, kredit: sisa > 0 ? sisa : 0 });
  }
  for (const r of (rb ?? []) as R[]) dua(String(r.tanggal), "REIMBURSE", String(r.keterangan), "bebanOps", "kliring", n(r.nominal));
  for (const d of (dana ?? []) as R[]) dua(String(d.tanggal), "DANA-SITE", String(d.keperluan), "uangMuka", "kliring", n(d.nominal));

  return j.filter((x) => x.debit || x.kredit).sort((p, q) => p.tanggal.localeCompare(q.tanggal) || p.bukti.localeCompare(q.bukti));
}
