import type { KlienCloudflare } from "@/lib/cloudflare/client";
import { akhirBulan, bedaTutup, daftarBulan, geserBulan, susunJurnal, tanggalBill, tanggalInvoice, dipungutPembeli, type BarisJurnal, type DataBuku } from "@/lib/buku";
import { hargaInvoice, masaMasukan, nilaiPotong, pphBadan, PPH_KLIEN, pphKlienSah, ppnBeruntun, type PphKlien } from "@/lib/pajak-masa";
import { labaRugi, saldoAkun } from "@/lib/buku";
import { npwp16, xmlFaktur, xmlHarian, xmlPegawai, xmlTahunan, xmlUnifikasi, type Hasil, type PegawaiSetahun } from "@/lib/coretax";
import { pajakAkhir } from "@/lib/hak-kerja";
import { iuranPengurang, statusPtkpSah, tarifTer } from "@/lib/pajak";
import { GalatApi } from "@/lib/server/konteks";

type R = Record<string, unknown>;
const n = (v: unknown) => Number(v ?? 0) || 0;
const rel = (v: unknown) => ((Array.isArray(v) ? v[0] : v) ?? null) as R | null;
export const hariIniWib = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);

export interface AturBuku { mulai: string | null; pkp: boolean; pphKlien: PphKlien; ppnAwal: number; nitku: string | null; npwp: string | null; nama: string }
export async function aturBuku(db: KlienCloudflare): Promise<AturBuku> {
  const { data: p } = await db.from("profil_perusahaan").select("nama, npwp, buku_mulai, pajak_pkp, pajak_pph_klien, pajak_ppn_awal, pajak_nitku").maybeSingle();
  return {
    mulai: (p?.buku_mulai as string | null) ?? null,
    pkp: n(p?.pajak_pkp ?? 1) === 1,
    pphKlien: pphKlienSah(p?.pajak_pph_klien) ? p.pajak_pph_klien : "belum",
    ppnAwal: n(p?.pajak_ppn_awal),
    nitku: (p?.pajak_nitku as string | null) ?? null,
    npwp: (p?.npwp as string | null) ?? null,
    nama: (p?.nama as string) ?? "",
  };
}

async function baca(q: PromiseLike<{ data: unknown; error: { message?: string } | null }>): Promise<R[]> {
  const { data, error } = await q;
  // Laporan keuangan tidak boleh tampil dengan sebagian data hilang.
  if (error) throw new GalatApi(500, "Data keuangan gagal dimuat. Coba lagi.", "galat_server");
  return (data ?? []) as R[];
}

export async function muatData(db: KlienCloudflare, atur: AturBuku): Promise<DataBuku> {
  const [invoices, bills, bank, payroll, payrollSite, reimburse, dana, kasbon, setoran, bagiHasil, potong, aset, manual, orang, investor] = await Promise.all([
    baca(db.from("invoices").select("id, nomor, tanggal, created_at, keterangan, nominal, dpp, ppn, status, nomor_faktur, projects(klien), kontrak_klien(klien_nama, klien_npwp, klien_alamat, klien_nitku, kode_faktur, ppn_persen, pekerjaan, judul)").neq("status", "draf")),
    baca(db.from("vendor_bills").select("id, nomor, vendor, proyek_nama, nominal, created_at, tanggal, akun, ppn, ppn_kredit, nomor_faktur, tanggal_faktur, npwp, status")),
    baca(db.from("bank_transactions").select("id, tanggal, keterangan, arah, nominal, referensi_tipe, referensi_no, akun, status")),
    baca(db.from("payroll_periods").select("bulan, status, payroll_lines(id, employee_id, gaji_pokok, tunjangan, uang_makan, transport, lembur, sppd, bonus, potongan_bpjs, bpjs_jht_p, bpjs_jp_p, bpjs_kes_p, bpjs_jkk_p, bpjs_jkm_p, pph21, pph21_dasar, potongan_lain, potongan_kasbon, bersih)")),
    baca(db.from("payroll_line_sites").select("line_id, upah, uang_makan, transport, tunjangan_site, lembur, bpjs")),
    baca(db.from("reimbursements").select("tanggal, keterangan, nominal, kategori, project_id").eq("status", "disetujui")),
    baca(db.from("dana_operasional").select("tanggal, keperluan, nominal, realisasi, status, dicairkan_at, selesai_at").in("status", ["dicairkan", "selesai"])),
    baca(db.from("kasbon").select("employee_id, tanggal, nominal, diputus_at").in("status", ["disetujui", "lunas"])),
    baca(db.from("investor_deposits").select("investor_id, tanggal, nominal").eq("status", "disetujui")),
    baca(db.from("investor_payouts").select("investor_id, periode, nominal, pajak, dibayar_tanggal").eq("status", "dibayar")),
    baca(db.from("pajak_potong").select("*")),
    baca(db.from("aset_tetap").select("*")),
    baca(db.from("jurnal_manual").select("*")),
    baca(db.from("employees").select("id, nama")),
    baca(db.from("investors").select("id, employee_id")),
  ]);
  const nama = new Map(orang.map((o) => [o.id, o.nama]));
  const investorNama = new Map(investor.map((i) => [i.id, nama.get(i.employee_id)]));
  const inv = invoices.map((i) => {
    const k = rel(i.kontrak_klien);
    return { ...i, klien: k?.klien_nama ?? rel(i.projects)?.klien ?? "-", npwp: k?.klien_npwp ?? null, alamat: k?.klien_alamat ?? "", nitku: k?.klien_nitku ?? null, kode_faktur: k?.kode_faktur ?? "04", ppn_persen: k ? n(k.ppn_persen) : 12, uraian: `${k?.pekerjaan || k?.judul || i.keterangan}` } as R;
  });
  const invPer = new Map(inv.map((i) => [i.id, i]));
  const billPer = new Map(bills.map((v) => [v.id, v]));
  return {
    mulai: atur.mulai, pkp: atur.pkp, invoices: inv, bills, bank, payroll, payrollSite, reimburse, dana,
    kasbon: kasbon.map((k) => ({ ...k, nama: nama.get(k.employee_id) })),
    setoran: setoran.map((s) => ({ ...s, nama: investorNama.get(s.investor_id) })),
    bagiHasil: bagiHasil.map((s) => ({ ...s, nama: investorNama.get(s.investor_id) })),
    // Potongan pada tagihan yang dibatalkan ikut gugur.
    potong: potong.flatMap((p): R[] => {
      const d = p.arah === "dipotong" ? invPer.get(p.invoice_id) : billPer.get(p.bill_id);
      return d ? [{ ...p, dokumen: d.nomor, lawan: d.klien ?? d.vendor, npwp: d.npwp }] : [];
    }),
    aset, manual,
  };
}

export interface Buku {
  atur: AturBuku;
  data: DataBuku;
  jurnal: BarisJurnal[];
  tertutup: string[];
  /** Bulan tertutup yang data panelnya berubah sesudah ditutup. */
  berubah: { bulan: string; beda: ReturnType<typeof bedaTutup> }[];
}
/** Seluruh jurnal dari awal pembukuan sampai akhir bulan `sampai` (YYYY-MM). */
export async function muatBuku(db: KlienCloudflare, sampai: string): Promise<Buku> {
  const atur = await aturBuku(db);
  const [data, tutup] = await Promise.all([muatData(db, atur), baca(db.from("buku_tutup").select("bulan, isi").order("bulan"))]);
  if (!atur.mulai) return { atur, data, jurnal: susunJurnal(data, `${sampai}-01`, akhirBulan(sampai)), tertutup: [], berubah: [] };
  const tertutup = tutup.map((t) => String(t.bulan));
  const batasLive = [sampai, ...tertutup].sort().at(-1)!;
  const langsung = susunJurnal(data, atur.mulai, akhirBulan(batasLive));
  const simpan = new Map(tutup.map((t) => [String(t.bulan), (t.isi ?? []) as BarisJurnal[]]));
  const berubah = tertutup.map((bulan) => ({ bulan, beda: bedaTutup(simpan.get(bulan)!, langsung.filter((x) => x.tanggal.startsWith(bulan))) })).filter((x) => x.beda.length);
  const jurnal = [...simpan.values()].flat().concat(langsung.filter((x) => !simpan.has(x.tanggal.slice(0, 7)))).filter((x) => x.tanggal <= akhirBulan(sampai));
  jurnal.sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  return { atur, data, jurnal, tertutup, berubah };
}

/** Jurnal satu bulan untuk diunduh. */
export async function muatJurnal(db: KlienCloudflare, bulan: string) {
  return (await muatBuku(db, bulan)).jurnal.filter((x) => x.tanggal.startsWith(bulan));
}

export async function bulanTertutup(db: KlienCloudflare, tanggal: unknown): Promise<string | null> {
  const bulan = String(tanggal ?? "").slice(0, 7);
  if (bulan.length !== 7) return null;
  const { data } = await db.from("buku_tutup").select("bulan").eq("bulan", bulan).maybeSingle();
  return data ? `Buku bulan ${namaBulan(bulan)} sudah ditutup. Catat koreksinya sebagai jurnal penyesuaian di bulan berjalan, atau minta direktur membuka kembali bulannya.` : null;
}
export async function wajibBulanTerbuka(db: KlienCloudflare, ...tanggal: unknown[]) {
  for (const t of tanggal) {
    const k = await bulanTertutup(db, t);
    if (k) throw new GalatApi(409, k, "terkunci");
  }
}
export const namaBulan = (b: string) => new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${b}-01T00:00:00Z`));

/** Hal yang perlu dibereskan supaya laporan benar. */
export function periksaBuku(b: Buku, sampai: string) {
  const mulai = b.atur.mulai ?? "0000";
  const akhir = akhirBulan(sampai);
  const dalam = (t: string) => t >= mulai && t <= akhir;
  const bayar = new Map<string, number>();
  for (const t of b.data.bank) if (t.referensi_no) bayar.set(`${t.arah}|${t.referensi_no}`, (bayar.get(`${t.arah}|${t.referensi_no}`) ?? 0) + n(t.nominal));
  const potong = new Map<unknown, number>();
  for (const p of b.data.potong) potong.set(p.invoice_id ?? p.bill_id, (potong.get(p.invoice_id ?? p.bill_id) ?? 0) + n(p.nilai));
  const sisa = (nomor: unknown, id: unknown, total: number, arah: string) => total - (bayar.get(`${arah}|${nomor}`) ?? 0) - (potong.get(id) ?? 0);
  const klien = b.data.invoices
    .filter((i) => i.status === "lunas" && dalam(tanggalInvoice(i)))
    .map((i) => ({ nomor: String(i.nomor), pihak: String(i.klien), sisa: sisa(i.nomor, i.id, n(i.nominal) - (dipungutPembeli(i) ? n(i.ppn) : 0), "masuk") }))
    .filter((x) => x.sisa);
  const vendor = b.data.bills
    .filter((v) => v.status === "lunas" && dalam(tanggalBill(v)))
    .map((v) => ({ nomor: String(v.nomor), pihak: String(v.vendor), sisa: sisa(v.nomor, v.id, n(v.nominal), "keluar") }))
    .filter((x) => x.sisa);
  const bankPerlu = b.data.bank.filter((t) => t.status === "perlu_cek" && !t.akun && dalam(String(t.tanggal))).length;
  return { klien, vendor, bankPerlu, kliring: saldoAkun(b.jurnal).kliring };
}

// ------------------------------------------------------------------ pajak

export interface PajakMasa {
  masa: string;
  ppn: ReturnType<typeof ppnBeruntun>[number];
  keluaran: R[];
  masukan: R[];
  pph21: { total: number; orang: { nama: string; npwp: unknown; ptkp: string | null; jabatan: string | null; bruto: number; tarif: number; harian: boolean; terakhir: boolean; pajak: number }[]; setahun: PegawaiSetahun[] };
  memotong: R[];
  dipotong: R[];
  belumDicatat: { id: string; nomor: string; klien: string; tanggal: string; dpp: number; perkiraan: number }[];
  pph25: number;
  lapor: R[];
}

export async function muatPajakMasa(db: KlienCloudflare, b: Buku, masa: string): Promise<PajakMasa> {
  const d = b.data;
  const awal = (b.atur.mulai ?? `${masa}-01`).slice(0, 7);
  const ppn = ppnBeruntun(daftarBulan(awal <= masa ? awal : masa, masa), { invoices: d.invoices, bills: d.bills, pkp: b.atur.pkp, awal: b.atur.ppnAwal }).at(-1)!;
  const [emp, gaji, lapor, tahunan] = await Promise.all([
    baca(db.from("employees").select("id, nama, jabatan, status_kontrak, mulai_kerja, berhenti")),
    baca(db.from("salary_components").select("employee_id, status_ptkp, skema, npwp, bpjs_persen_karyawan")),
    baca(db.from("pajak_lapor").select("*").eq("masa", masa)),
    baca(db.from("pajak_tahunan").select("tahun, pph25").eq("tahun", Number(masa.slice(0, 4)))),
  ]);
  const orang = new Map(emp.map((e) => [e.id, e]));
  const sc = new Map(gaji.map((g) => [g.employee_id, g]));
  const per = d.payroll.find((p) => String(p.bulan).startsWith(masa) && p.status !== "draf");
  const tahunIni = masa.slice(0, 4);
  const ke = Number(masa.slice(5, 7));
  const [sebelumnya, awalan, setelan] = await Promise.all([
    baca(db.from("payroll_periods").select("bulan, payroll_lines(employee_id, gaji_pokok, tunjangan, uang_makan, transport, lembur, sppd, bonus, potongan_bpjs, bpjs_jht, bpjs_jp, bpjs_kes, bpjs_kes_p, bpjs_jkk_p, bpjs_jkm_p, pph21_dasar)").gte("bulan", `${tahunIni}-01-01`).lte("bulan", `${masa}-01`)),
    baca(db.from("gaji_awal").select("*").eq("tahun", Number(tahunIni))),
    baca(db.from("profil_perusahaan").select("payroll_mulai_tanggal")),
  ]);
  const akhirPajak = (id: unknown, tercatat: number[]) => {
    const e = orang.get(id);
    return pajakAkhir({ bulan: masa, mulaiKerja: (e?.mulai_kerja as string | null) ?? null, berhenti: (e?.berhenti as string | null) ?? null, mulaiTanggal: n(setelan[0]?.payroll_mulai_tanggal) || 1, tidakTetap: sc.get(id)?.skema === "harian" || e?.status_kontrak === "harian", tercatat });
  };
  const setahun: PegawaiSetahun[] = [];
  for (const l of (per?.payroll_lines ?? []) as R[]) {
    if (!akhirPajak(l.employee_id, []).terakhir) continue;
    const e = orang.get(l.employee_id);
    const g = sc.get(l.employee_id);
    const aw = awalan.find((x) => x.employee_id === l.employee_id && n(x.sampai_bulan) < ke);
    const baris = sebelumnya.map((x) => ({ ke: Number(String(x.bulan).slice(5, 7)), l: ((x.payroll_lines ?? []) as R[]).find((y) => y.employee_id === l.employee_id) })).filter((x): x is { ke: number; l: R } => Boolean(x.l) && x.ke > n(aw?.sampai_bulan));
    const tercatat = baris.map((x) => x.ke);
    for (let b = n(aw?.mulai_bulan) || 1; b <= n(aw?.sampai_bulan); b++) tercatat.push(b);
    const a = akhirPajak(l.employee_id, tercatat);
    const jum = (...k: string[]) => baris.reduce((s, x) => s + k.reduce((y, z) => y + n(x.l[z]), 0), 0);
    const iuranLama = baris.reduce((s, x) => s + (n(x.l.bpjs_jht) + n(x.l.bpjs_jp) + n(x.l.bpjs_kes) ? 0 : iuranPengurang(n(x.l.potongan_bpjs), n(g?.bpjs_persen_karyawan ?? 4))), 0);
    setahun.push({
      nama: String(e?.nama ?? "-"), npwp: g?.npwp ?? null, ptkp: statusPtkpSah(g?.status_ptkp) ? g.status_ptkp : null, jabatan: (e?.jabatan as string | null) ?? null, mulai: a.bulanMulai, selesai: ke, kurang: a.kurang,
      gaji: jum("gaji_pokok") + n(aw?.gaji), lain: jum("tunjangan", "uang_makan", "transport", "lembur", "sppd") + n(aw?.lain), asuransi: jum("bpjs_kes_p", "bpjs_jkk_p", "bpjs_jkm_p") + n(aw?.asuransi), bonus: jum("bonus") + n(aw?.bonus),
      iuran: jum("bpjs_jht", "bpjs_jp") + iuranLama + n(aw?.iuran), manual: !String(l.pph21_dasar ?? "").startsWith("Hitung setahun"),
    });
  }
  setahun.sort((x, y) => x.nama.localeCompare(y.nama));
  const pegawai = ((per?.payroll_lines ?? []) as R[]).map((l) => {
    const e = orang.get(l.employee_id);
    const g = sc.get(l.employee_id);
    const bruto = ["gaji_pokok", "tunjangan", "uang_makan", "transport", "lembur", "sppd", "bonus", "bpjs_kes_p", "bpjs_jkk_p", "bpjs_jkm_p"].reduce((s, k) => s + n(l[k]), 0);
    const ptkp = statusPtkpSah(g?.status_ptkp) ? g.status_ptkp : null;
    return { nama: String(e?.nama ?? "-"), npwp: g?.npwp ?? null, ptkp, jabatan: (e?.jabatan as string | null) ?? null, bruto, tarif: ptkp ? tarifTer(ptkp, bruto).persen : 0, harian: g?.skema === "harian" || e?.status_kontrak === "harian", terakhir: akhirPajak(l.employee_id, []).terakhir, pajak: n(l.pph21) };
  }).filter((o) => o.bruto > 0).sort((x, y) => x.nama.localeCompare(y.nama));
  const jenis = PPH_KLIEN[b.atur.pphKlien];
  const sudah = new Set(d.potong.filter((p) => p.arah === "dipotong").map((p) => p.invoice_id));
  return {
    masa, ppn,
    keluaran: d.invoices.filter((i) => b.atur.pkp && n(i.ppn) && tanggalInvoice(i).startsWith(masa)),
    masukan: d.bills.filter((v) => b.atur.pkp && n(v.ppn) && masaMasukan(v) === masa),
    pph21: { total: pegawai.reduce((s, o) => s + o.pajak, 0), orang: pegawai, setahun },
    memotong: d.potong.filter((p) => p.arah === "memotong" && String(p.tanggal).startsWith(masa)),
    dipotong: d.potong.filter((p) => p.arah === "dipotong" && String(p.tanggal).startsWith(masa)),
    belumDicatat: d.invoices
      .filter((i) => i.status === "lunas" && !sudah.has(i.id) && b.atur.pphKlien !== "tidak" && tanggalInvoice(i) <= akhirBulan(masa) && tanggalInvoice(i) >= (b.atur.mulai ?? `${masa}-01`))
      .map((i) => ({ id: String(i.id), nomor: String(i.nomor), klien: String(i.klien), tanggal: tanggalInvoice(i), dpp: hargaInvoice(i), perkiraan: nilaiPotong(hargaInvoice(i), jenis.tarif) })),
    pph25: n(tahunan[0]?.pph25),
    lapor,
  };
}

export function berkasCoretax(b: Buku, p: PajakMasa, jenis: "faktur" | "unifikasi" | "pph21" | "bpa1" | "bp21"): Hasil {
  const kita = { npwp: b.atur.npwp, nitku: b.atur.nitku };
  if (jenis === "faktur")
    return xmlFaktur(kita, p.keluaran.filter((i) => !i.nomor_faktur).map((i) => ({
      nomor: String(i.nomor), tanggal: tanggalInvoice(i), kode: String(i.kode_faktur), npwp: i.npwp, nitku: i.nitku, nama: String(i.klien), alamat: String(i.alamat ?? ""),
      uraian: String(i.uraian), harga: hargaInvoice(i), dpp: i.dpp == null ? hargaInvoice(i) : n(i.dpp), ppn: n(i.ppn), tarif: n(i.ppn_persen),
    })));
  if (jenis === "bpa1") return xmlTahunan(kita, Number(p.masa.slice(0, 4)), akhirBulan(p.masa), p.pph21.setahun);
  if (jenis === "bp21") return xmlHarian(kita, p.masa, akhirBulan(p.masa), p.pph21.orang);
  if (jenis === "pph21") return xmlPegawai(kita, p.masa, akhirBulan(p.masa), p.pph21.orang);
  const bill = new Map(b.data.bills.map((v) => [v.id, v]));
  return xmlUnifikasi(kita, p.masa, p.memotong.map((x) => {
    const v = bill.get(x.bill_id) ?? {};
    return { dokumen: String(x.dokumen), lawan: String(x.lawan), npwp: v.npwp, kode: (x.kode_objek as string | null) ?? null, dpp: n(x.dpp), tarif: n(x.tarif), tanggalDokumen: tanggalBill(v), nomorFaktur: v.nomor_faktur as string | null, tanggalFaktur: v.tanggal_faktur as string | null, tanggal: String(x.tanggal) };
  }));
}

export async function muatPajakTahunan(db: KlienCloudflare, b: Buku, tahun: string) {
  const [t] = await baca(db.from("pajak_tahunan").select("*").eq("tahun", Number(tahun)));
  const a = `${tahun}-01-01`;
  const z = `${tahun}-12-31`;
  const lr = labaRugi(b.jurnal, a, z);
  const nilai = (k: string) => [...lr.usaha, ...lr.bebanLain, ...lr.langsung, ...lr.pendapatan, ...lr.pendapatanLain].find((x) => x.akun === k)?.nilai ?? 0;
  const final = b.data.potong.filter((p) => p.arah === "dipotong" && p.jenis === "pph4_2" && String(p.tanggal).startsWith(tahun)).reduce((s, p) => s + n(p.dpp), 0);
  const dari = (akun: string) => b.jurnal.filter((x) => x.akun === akun && x.tanggal >= a && x.tanggal <= z && x.bukti !== "SALDO-AWAL").reduce((s, x) => s + x.debit, 0);
  const masukan = {
    labaSebelumPajak: lr.sebelumPajak, peredaran: lr.pendapatan.reduce((s, x) => s + x.nilai, 0), peredaranFinal: final, dendaPajak: nilai("dendaPajak"),
    koreksiPositif: n(t?.koreksi_positif), koreksiNegatif: n(t?.koreksi_negatif), kompensasiRugi: n(t?.kompensasi_rugi), kreditPph23: dari("pphDimuka"), kreditPph25: dari("pph25Dimuka"),
  };
  return { tahun, masukan, hasil: pphBadan(masukan), pph25: n(t?.pph25), catatan: (t?.catatan as string | null) ?? null };
}

export const npwpBenar = (v: unknown) => Boolean(npwp16(v));
export const bulanSebelum = () => geserBulan(hariIniWib().slice(0, 7), -1);
