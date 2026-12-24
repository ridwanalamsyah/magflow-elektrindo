import { AKUN, akunSah, DAFTAR_AKUN, type Akun, type Golongan } from "./akun.ts";

/**
 * Buku besar. Jurnal disusun dari data panel setiap kali dibuka, sehingga koreksi pada sumbernya langsung terbawa.
 * Bulan yang sudah ditutup memakai salinan saat penutupan dan tidak berubah lagi.
 */

export interface BarisJurnal {
  tanggal: string;
  bukti: string;
  akun: Akun;
  keterangan: string;
  debit: number;
  kredit: number;
}

type R = Record<string, unknown>;
export interface DataBuku {
  /** Tanggal awal pembukuan (tanggal 1); null berarti belum diatur, saldo awal tidak ikut. */
  mulai: string | null;
  pkp: boolean;
  invoices: R[];
  bills: R[];
  bank: R[];
  payroll: R[];
  payrollSite: R[];
  reimburse: R[];
  dana: R[];
  kasbon: R[];
  setoran: R[];
  bagiHasil: R[];
  potong: R[];
  aset: R[];
  manual: R[];
}

const n = (v: unknown) => Number(v ?? 0) || 0;
/** Stempel waktu dibaca sebagai tanggal WIB; tanggal polos dipakai apa adanya. */
export const tglWib = (v: unknown) => {
  const s = String(v ?? "");
  return s.includes("T") ? new Date(Date.parse(s) + 7 * 3_600_000).toISOString().slice(0, 10) : s.slice(0, 10);
};
export const akhirBulan = (bulan: string) => {
  const [y, m] = bulan.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};
export const geserBulan = (bulan: string, k: number) => {
  const [y, m] = bulan.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + k, 1)).toISOString().slice(0, 7);
};
const selisihBulan = (a: string, b: string) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
export function daftarBulan(a: string, b: string) {
  const h: string[] = [];
  for (let x = a; x <= b && h.length < 600; x = geserBulan(x, 1)) h.push(x);
  return h;
}

export const tanggalBill = (v: R) => (v.tanggal ? String(v.tanggal).slice(0, 10) : tglWib(v.created_at));
export const tanggalInvoice = (i: R) => (i.tanggal ? String(i.tanggal).slice(0, 10) : tglWib(i.created_at));
/** Kode 02 dan 03: PPN dipungut dan disetor oleh pembeli, jadi tidak ikut ditransfer ke perusahaan. */
export const dipungutPembeli = (i: R) => i.kode_faktur === "02" || i.kode_faktur === "03";
export function akunBill(v: R): Akun {
  if (akunSah(v.akun)) return v.akun;
  if (String(v.nomor).startsWith("OPN")) return "biayaSubkon";
  return !v.proyek_nama || v.proyek_nama === "Umum" ? "bebanOps" : "biayaProyek";
}

/** Akumulasi penyusutan garis lurus sampai akhir bulan tertentu; bulan perolehan dihitung penuh. */
export function akumulasi(a: R, bulan: string) {
  const masa = n(a.masa_bulan);
  const k = Math.min(masa, selisihBulan(String(a.tanggal).slice(0, 7), bulan) + 1);
  return masa <= 0 || k <= 0 ? 0 : Math.round((Math.max(0, n(a.nilai) - n(a.residu)) * k) / masa);
}

export function susunJurnal(d: DataBuku, dari: string, sampai: string): BarisJurnal[] {
  const awal = d.mulai && d.mulai > dari ? d.mulai : dari;
  const j: BarisJurnal[] = [];
  const masuk = (t: string) => t >= awal && t <= sampai;
  const catat = (tanggal: string, bukti: unknown, keterangan: string, baris: [Akun, number][]) => {
    if (!masuk(tanggal)) return;
    // Nilai positif = debit, negatif = kredit.
    for (const [akun, x] of baris) if (x) j.push({ tanggal, bukti: String(bukti ?? "-"), akun, keterangan, debit: x > 0 ? x : 0, kredit: x < 0 ? -x : 0 });
  };

  const nomorInvoice = new Set(d.invoices.map((i) => String(i.nomor)));
  const nomorBill = new Set(d.bills.map((v) => String(v.nomor)));

  for (const i of d.invoices) {
    if (i.status === "draf") continue;
    const ppn = n(i.ppn);
    const t = tanggalInvoice(i);
    catat(t, i.nomor, `Tagihan ${i.keterangan}`, [["piutang", n(i.nominal)], ["pendapatan", -(n(i.nominal) - ppn)], ["ppnKeluaran", -ppn]]);
    if (ppn && dipungutPembeli(i)) catat(t, i.nomor, "PPN dipungut dan disetor pembeli", [["ppnKeluaran", ppn], ["piutang", -ppn]]);
  }

  for (const v of d.bills) {
    const ppn = d.pkp && v.ppn_kredit !== 0 && v.ppn_kredit !== false ? n(v.ppn) : 0;
    catat(tanggalBill(v), v.nomor, `Tagihan ${v.vendor} · ${v.proyek_nama ?? "Umum"}`, [[akunBill(v), n(v.nominal) - ppn], ["ppnMasukan", ppn], ["hutang", -n(v.nominal)]]);
  }

  for (const p of d.potong) {
    const x = n(p.nilai);
    const t = String(p.tanggal).slice(0, 10);
    if (p.arah === "dipotong") catat(t, p.nomor_bukti ?? p.dokumen, `${p.jenis === "pph23" ? "PPh 23" : "PPh final"} dipotong ${p.lawan ?? "klien"} · ${p.dokumen}`, [[p.jenis === "pph23" ? "pphDimuka" : "pphFinal", x], ["piutang", -x]]);
    else catat(t, p.nomor_bukti ?? p.dokumen, `${p.jenis === "pph23" ? "PPh 23" : "PPh 4(2)"} dipotong dari ${p.lawan ?? "vendor"} · ${p.dokumen}`, [["hutang", x], ["hutangPphLain", -x]]);
  }

  for (const t of d.bank) {
    const ref = String(t.referensi_no ?? "");
    const x = n(t.nominal);
    const masukBank = t.arah === "masuk";
    const lawan: Akun =
      t.referensi_tipe === "invoice" || (masukBank && nomorInvoice.has(ref)) ? "piutang"
      : t.referensi_tipe === "vendor_bill" || (!masukBank && nomorBill.has(ref)) ? "hutang"
      : t.referensi_tipe === "biaya_bank" ? "biayaBank"
      : akunSah(t.akun) ? t.akun
      : "kliring";
    catat(String(t.tanggal).slice(0, 10), ref || "MUTASI", String(t.keterangan), masukBank ? [["bank", x], [lawan, -x]] : [[lawan, x], ["bank", -x]]);
  }

  const siteOrang = new Map<string, { upah: number; bpjs: number }>();
  for (const s of d.payrollSite) {
    const id = String(s.line_id);
    const a = siteOrang.get(id) ?? { upah: 0, bpjs: 0 };
    a.upah += n(s.upah) + n(s.uang_makan) + n(s.transport) + n(s.tunjangan_site) + n(s.lembur);
    a.bpjs += n(s.bpjs);
    siteOrang.set(id, a);
  }
  for (const p of d.payroll) {
    if (p.status === "draf") continue;
    const bulan = String(p.bulan).slice(0, 7);
    let upah = 0, gaji = 0, iuranSite = 0, iuranKantor = 0, bersih = 0, pph = 0, bpjs = 0, kasbon = 0;
    for (const l of (p.payroll_lines ?? []) as R[]) {
      const bruto = ["gaji_pokok", "tunjangan", "uang_makan", "transport", "lembur", "sppd", "bonus"].reduce((s, k) => s + n(l[k]), 0);
      const iuran = ["bpjs_jht_p", "bpjs_jp_p", "bpjs_kes_p", "bpjs_jkk_p", "bpjs_jkm_p"].reduce((s, k) => s + n(l[k]), 0);
      const st = siteOrang.get(String(l.id)) ?? { upah: 0, bpjs: 0 };
      const u = Math.min(bruto, st.upah);
      const b = Math.min(iuran, st.bpjs);
      upah += u; gaji += bruto - u; iuranSite += b; iuranKantor += iuran - b;
      bersih += n(l.bersih); pph += n(l.pph21); bpjs += n(l.potongan_bpjs); kasbon += n(l.potongan_kasbon);
    }
    const lain = upah + gaji - bersih - pph - bpjs - kasbon;
    catat(`${bulan}-25`, `PAYROLL-${bulan}`, `Payroll ${bulan}`, [["upahProyek", upah + iuranSite], ["bebanGaji", gaji], ["bebanBpjs", iuranKantor], ["kliring", -bersih], ["hutangPph21", -pph], ["hutangBpjs", -(bpjs + iuranSite + iuranKantor)], ["piutangKaryawan", -kasbon], ["hutangLain", -lain]]);
  }

  for (const r of d.reimburse) catat(String(r.tanggal).slice(0, 10), "REIMBURSE", String(r.keterangan), [[r.project_id ? (r.kategori === "material" ? "biayaProyek" : "biayaSite") : "bebanOps", n(r.nominal)], ["kliring", -n(r.nominal)]]);
  for (const k of d.kasbon) catat(tglWib(k.diputus_at ?? k.tanggal), "KASBON", `Kasbon ${k.nama ?? "karyawan"}`, [["piutangKaryawan", n(k.nominal)], ["kliring", -n(k.nominal)]]);
  for (const x of d.dana) {
    const cair = tglWib(x.dicairkan_at ?? x.tanggal);
    catat(cair, "DANA-SITE", String(x.keperluan), [["uangMuka", n(x.nominal)], ["kliring", -n(x.nominal)]]);
    if (x.status === "selesai" && x.realisasi != null) catat(x.selesai_at ? tglWib(x.selesai_at) : cair, "DANA-SITE", `Pertanggungjawaban ${x.keperluan}`, [["biayaSite", n(x.realisasi)], ["uangMuka", -n(x.nominal)], ["kliring", n(x.nominal) - n(x.realisasi)]]);
  }
  for (const s of d.setoran) catat(String(s.tanggal).slice(0, 10), "INVESTOR", `Dana investor ${s.nama ?? ""}`.trim(), [["kliring", n(s.nominal)], ["danaInvestor", -n(s.nominal)]]);
  for (const s of d.bagiHasil) catat(String(s.dibayar_tanggal).slice(0, 10), "BAGI-HASIL", `Bagi hasil ${s.nama ?? ""} ${s.periode ?? ""}`.replace(/\s+/g, " ").trim(), [["bagiHasil", n(s.nominal)], ["kliring", -(n(s.nominal) - n(s.pajak))], ["hutangPphLain", -n(s.pajak)]]);

  for (const a of d.aset) {
    const beli = String(a.tanggal).slice(0, 10);
    const lepas = a.dilepas ? String(a.dilepas).slice(0, 10) : null;
    const kel = a.kelompok as Akun;
    const nama = String(a.nama);
    const lama = Boolean(d.mulai && beli < d.mulai);
    if (lama && lepas && lepas < d.mulai!) continue;
    if (lama) {
      const akum = akumulasi(a, geserBulan(d.mulai!.slice(0, 7), -1));
      catat(d.mulai!, "SALDO-AWAL", `Aset ${nama}`, [[kel, n(a.nilai)], ["akumPenyusutan", -akum], ["labaDitahan", -(n(a.nilai) - akum)]]);
    } else catat(beli, "ASET", `Pembelian ${nama}`, [[kel, n(a.nilai)], ["kliring", -n(a.nilai)]]);
    for (const b of daftarBulan(awal.slice(0, 7) > beli.slice(0, 7) ? awal.slice(0, 7) : beli.slice(0, 7), sampai.slice(0, 7))) {
      if (lepas && b >= lepas.slice(0, 7)) break;
      const x = akumulasi(a, b) - akumulasi(a, geserBulan(b, -1));
      catat(akhirBulan(b), "PENYUSUTAN", `Penyusutan ${nama}`, [["bebanSusut", x], ["akumPenyusutan", -x]]);
    }
    if (lepas) {
      const akum = akumulasi(a, geserBulan(lepas.slice(0, 7), -1));
      catat(lepas, "ASET", `Aset dilepas ${nama}`, [["akumPenyusutan", akum], ["bebanLain", n(a.nilai) - akum], [kel, -n(a.nilai)]]);
    }
  }

  for (const m of d.manual) {
    const awalan = m.jenis === "saldo_awal";
    if (awalan && !d.mulai) continue;
    const baris = ((m.baris ?? []) as R[]).filter((b) => akunSah(b.akun)).map((b) => [b.akun as Akun, n(b.debit) - n(b.kredit)] as [Akun, number]);
    // Selisih saldo awal adalah laba tahun-tahun sebelum pembukuan dimulai.
    if (awalan) baris.push(["labaDitahan", -baris.reduce((s, [, x]) => s + x, 0)]);
    catat(awalan ? d.mulai! : String(m.tanggal).slice(0, 10), m.bukti, String(m.keterangan), baris);
  }

  return j.sort((p, q) => p.tanggal.localeCompare(q.tanggal) || (p.bukti === "SALDO-AWAL" ? -1 : 0) - (q.bukti === "SALDO-AWAL" ? -1 : 0) || p.bukti.localeCompare(q.bukti));
}

// ------------------------------------------------------------------ laporan

const antara = (j: BarisJurnal[], dari: string, sampai: string) => j.filter((x) => x.tanggal >= dari && x.tanggal <= sampai);
/** Saldo per akun; positif = debit. */
export function saldoAkun(j: BarisJurnal[]) {
  const s = Object.fromEntries(DAFTAR_AKUN.map((a) => [a, 0])) as Record<Akun, number>;
  for (const x of j) s[x.akun] += x.debit - x.kredit;
  return s;
}

export interface BarisLaporan { akun: Akun; nilai: number }
/** Nilai disajikan positif sesuai sifat golongannya. */
function golongan(s: Record<Akun, number>, g: Golongan, saring: (kode: string) => boolean = () => true): BarisLaporan[] {
  const tanda = g === "aset" || g === "beban" ? 1 : -1;
  return DAFTAR_AKUN.filter((a) => AKUN[a][2] === g && saring(AKUN[a][0]) && s[a] !== 0).map((a) => ({ akun: a, nilai: tanda * s[a] }));
}
export const jumlah = (b: BarisLaporan[]) => b.reduce((s, x) => s + x.nilai, 0);

export function labaRugi(j: BarisJurnal[], dari: string, sampai: string) {
  const s = saldoAkun(antara(j, dari, sampai));
  const kode = (...a: string[]) => (k: string) => a.includes(k[0]);
  const pendapatan = golongan(s, "pendapatan", (k) => k < "4-9");
  const langsung = golongan(s, "beban", kode("5"));
  const usaha = golongan(s, "beban", kode("6"));
  const pendapatanLain = golongan(s, "pendapatan", (k) => k >= "4-9");
  const bebanLain = golongan(s, "beban", kode("7"));
  const pajak = golongan(s, "beban", kode("8"));
  const kotor = jumlah(pendapatan) - jumlah(langsung);
  const usahaBersih = kotor - jumlah(usaha);
  const sebelumPajak = usahaBersih + jumlah(pendapatanLain) - jumlah(bebanLain);
  return { pendapatan, langsung, usaha, pendapatanLain, bebanLain, pajak, kotor, usahaBersih, sebelumPajak, bersih: sebelumPajak - jumlah(pajak) };
}

export function neraca(j: BarisJurnal[], sampai: string) {
  const s = saldoAkun(antara(j, "0000", sampai));
  const awalTahun = `${sampai.slice(0, 4)}-01-01`;
  const berjalan = labaRugi(j, awalTahun, sampai).bersih;
  const lalu = labaRugi(j, "0000", `${Number(sampai.slice(0, 4)) - 1}-12-31`).bersih;
  s.labaDitahan -= lalu;
  const lancar = golongan(s, "aset", (k) => k < "1-2");
  const tetap = golongan(s, "aset", (k) => k >= "1-2");
  const kewajiban = golongan(s, "kewajiban");
  const modal = golongan(s, "modal");
  const totalAset = jumlah(lancar) + jumlah(tetap);
  const totalModal = jumlah(modal) + berjalan;
  return { lancar, tetap, kewajiban, modal, berjalan, totalAset, totalKewajiban: jumlah(kewajiban), totalModal, selisih: totalAset - jumlah(kewajiban) - totalModal };
}

export function neracaSaldo(j: BarisJurnal[], dari: string, sampai: string) {
  const awal = saldoAkun(j.filter((x) => x.tanggal < dari));
  const per = antara(j, dari, sampai);
  return DAFTAR_AKUN.map((akun) => {
    const x = per.filter((b) => b.akun === akun);
    const debit = x.reduce((s, b) => s + b.debit, 0);
    const kredit = x.reduce((s, b) => s + b.kredit, 0);
    return { akun, awal: awal[akun], debit, kredit, akhir: awal[akun] + debit - kredit };
  }).filter((b) => b.awal || b.debit || b.kredit);
}

export function bukuBesar(j: BarisJurnal[], akun: Akun, dari: string, sampai: string) {
  let saldo = j.filter((x) => x.akun === akun && x.tanggal < dari).reduce((s, x) => s + x.debit - x.kredit, 0);
  const awal = saldo;
  const baris = antara(j, dari, sampai).filter((x) => x.akun === akun).map((x) => ({ ...x, saldo: (saldo += x.debit - x.kredit) }));
  return { awal, baris, akhir: saldo };
}

export const seimbang = (j: BarisJurnal[]) => j.reduce((s, x) => s + x.debit - x.kredit, 0) === 0;

/** Bukti yang nilainya berbeda antara salinan tutup buku dan data panel sekarang. */
export function bedaTutup(tersimpan: BarisJurnal[], kini: BarisJurnal[]) {
  const ringkas = (j: BarisJurnal[]) => {
    const m = new Map<string, number>();
    for (const x of j) m.set(`${x.bukti}|${x.akun}`, (m.get(`${x.bukti}|${x.akun}`) ?? 0) + x.debit - x.kredit);
    return m;
  };
  const a = ringkas(tersimpan);
  const b = ringkas(kini);
  return [...new Set([...a.keys(), ...b.keys()])]
    .map((k) => ({ bukti: k.slice(0, k.lastIndexOf("|")), akun: k.slice(k.lastIndexOf("|") + 1) as Akun, beda: (b.get(k) ?? 0) - (a.get(k) ?? 0) }))
    .filter((x) => x.beda);
}
