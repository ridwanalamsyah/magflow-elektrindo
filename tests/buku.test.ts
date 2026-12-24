import test from "node:test";
import assert from "node:assert/strict";
import { akumulasi, bedaTutup, bukuBesar, geserBulan, labaRugi, neraca, neracaSaldo, saldoAkun, seimbang, susunJurnal, type DataBuku } from "../lib/buku.ts";
import { AKUN, DAFTAR_AKUN, OPSI_BANK, OPSI_TAGIHAN_VENDOR, akunSah } from "../lib/akun.ts";
import { nilaiPotong, pphBadan, ppnBeruntun, tenggat } from "../lib/pajak-masa.ts";
import { npwp16, xmlFaktur, xmlHarian, xmlPegawai, xmlTahunan, xmlUnifikasi } from "../lib/coretax.ts";

const kosong = (): DataBuku => ({ mulai: "2026-01-01", pkp: true, invoices: [], bills: [], bank: [], payroll: [], payrollSite: [], reimburse: [], dana: [], kasbon: [], setoran: [], bagiHasil: [], potong: [], aset: [], manual: [] });
const inv = { id: "i1", nomor: "INV-1", tanggal: "2026-02-10", keterangan: "Uji trafo", nominal: 129_852_518, dpp: 107_235_563, ppn: 12_868_268, status: "lunas", kode_faktur: "04" };

function lengkap(): DataBuku {
  return {
    ...kosong(),
    invoices: [inv, { ...inv, id: "i2", nomor: "INV-2", tanggal: "2026-03-05", kode_faktur: "03" }, { ...inv, id: "i3", nomor: "INV-3", status: "draf" }, { ...inv, id: "i0", nomor: "INV-0", tanggal: "2025-12-20" }],
    bills: [
      { id: "b1", nomor: "V-1", vendor: "Kabel", proyek_nama: "PLTS", nominal: 11_100_000, ppn: 1_100_000, ppn_kredit: 1, tanggal: "2026-02-03", created_at: "2026-02-03T00:00:00Z" },
      { id: "b2", nomor: "OPN-1", vendor: "Subkon", proyek_nama: "PLTS", nominal: 20_000_000, ppn: 0, ppn_kredit: 1, tanggal: "2026-02-28" },
    ],
    bank: [
      { tanggal: "2026-02-20", arah: "masuk", nominal: 127_512_833, referensi_tipe: "invoice", referensi_no: "INV-1", keterangan: "Trf" },
      { tanggal: "2026-02-21", arah: "keluar", nominal: 11_100_000, referensi_no: "V-1", keterangan: "Kabel" },
      { tanggal: "2026-02-25", arah: "keluar", nominal: 9_000_000, keterangan: "Gaji" },
      { tanggal: "2026-02-26", arah: "keluar", nominal: 3_000_000, akun: "bebanSewa", keterangan: "Sewa" },
    ],
    payroll: [{ bulan: "2026-02-01", status: "dikunci", payroll_lines: [{ id: "l1", gaji_pokok: 10_000_000, bpjs_jht_p: 370_000, potongan_bpjs: 300_000, pph21: 200_000, potongan_kasbon: 500_000, bersih: 9_000_000 }] }, { bulan: "2026-03-01", status: "draf", payroll_lines: [{ id: "l2", gaji_pokok: 5 }] }],
    payrollSite: [{ line_id: "l1", upah: 4_000_000, bpjs: 100_000 }],
    reimburse: [{ tanggal: "2026-02-05", keterangan: "Bensin", nominal: 50_000, kategori: "transport", project_id: "p" }],
    dana: [{ tanggal: "2026-02-06", dicairkan_at: "2026-02-06T20:00:00Z", selesai_at: "2026-03-02T03:00:00Z", status: "selesai", keperluan: "Site", nominal: 1_000_000, realisasi: 800_000 }],
    kasbon: [{ tanggal: "2026-01-10", nominal: 500_000 }],
    setoran: [{ tanggal: "2026-01-15", nominal: 50_000_000 }],
    bagiHasil: [{ dibayar_tanggal: "2026-03-10", nominal: 1_000_000, pajak: 150_000 }],
    potong: [{ arah: "dipotong", jenis: "pph23", invoice_id: "i1", tanggal: "2026-02-20", nilai: 2_339_685, dokumen: "INV-1" }, { arah: "memotong", jenis: "pph4_2", bill_id: "b2", tanggal: "2026-02-28", nilai: 350_000, dokumen: "OPN-1" }],
    aset: [
      { nama: "Megger", kelompok: "asetAlat", tanggal: "2025-01-15", nilai: 48_000_000, masa_bulan: 48, residu: 0 },
      { nama: "Laptop", kelompok: "asetInventaris", tanggal: "2026-02-10", nilai: 10_000_000, masa_bulan: 48, residu: 0, dilepas: "2026-03-20" },
    ],
    manual: [
      { jenis: "saldo_awal", tanggal: "2026-01-01", bukti: "SALDO-AWAL", keterangan: "Awal", baris: [{ akun: "bank", debit: 100_000_000, kredit: 0 }, { akun: "modal", debit: 0, kredit: 80_000_000 }] },
      { jenis: "umum", tanggal: "2026-03-31", bukti: "JU-1", keterangan: "Koreksi", baris: [{ akun: "bebanOps", debit: 5, kredit: 0 }, { akun: "kasKecil", debit: 0, kredit: 5 }] },
    ],
  };
}

test("bagan akun: kode tidak ganda, pilihan valid", () => {
  assert.equal(new Set(DAFTAR_AKUN.map((a) => AKUN[a][0])).size, DAFTAR_AKUN.length);
  for (const o of [...OPSI_BANK, ...OPSI_TAGIHAN_VENDOR]) assert.ok(akunSah(o.nilai), o.nilai);
});

test("semua sumber: tiap bukti seimbang, neraca seimbang tiap bulan", () => {
  const j = susunJurnal(lengkap(), "2026-01-01", "2026-12-31");
  assert.ok(seimbang(j));
  for (const b of new Set(j.map((x) => `${x.tanggal}|${x.bukti}`))) assert.ok(seimbang(j.filter((x) => `${x.tanggal}|${x.bukti}` === b)), b);
  for (const z of ["2026-01-31", "2026-02-28", "2026-03-31", "2026-12-31", "2027-06-30"]) assert.equal(neraca(j, z).selisih, 0, z);
  assert.ok(!j.some((x) => ["INV-3", "INV-0"].includes(x.bukti)));
});

test("pendapatan adalah harga penuh, bukan DPP 11/12", () => {
  const s = saldoAkun(susunJurnal({ ...kosong(), invoices: [inv] }, "2026-01-01", "2026-12-31"));
  assert.equal(-s.pendapatan, 116_984_250);
  assert.equal(-s.ppnKeluaran, 12_868_268);
  assert.equal(s.piutang, 129_852_518);
});

test("piutang habis setelah bayar dan potongan; PPN dipungut pembeli tidak jadi hutang", () => {
  const j = susunJurnal(lengkap(), "2026-01-01", "2026-12-31");
  assert.equal(j.filter((x) => x.akun === "piutang" && x.tanggal < "2026-03-01").reduce((s, x) => s + x.debit - x.kredit, 0), 0);
  const s = saldoAkun(j);
  assert.equal(s.piutang, 116_984_250);
  assert.equal(-s.ppnKeluaran, 12_868_268);
  assert.equal(s.pphDimuka, 2_339_685);
  assert.equal(-s.hutang, 19_650_000);
});

test("payroll: upah proyek dan kantor terpisah, kasbon lunas", () => {
  const s = saldoAkun(susunJurnal(lengkap(), "2026-01-01", "2026-02-28"));
  assert.equal(s.upahProyek, 4_100_000);
  assert.equal(s.bebanGaji, 6_000_000);
  assert.equal(s.bebanBpjs, 270_000);
  assert.equal(-s.hutangBpjs, 670_000);
  assert.equal(s.piutangKaryawan, 0);
});

test("penyusutan: aset lama masuk saldo awal, aset dilepas berhenti", () => {
  const j = susunJurnal(lengkap(), "2026-01-01", "2026-12-31");
  const a = lengkap().aset[0];
  assert.equal(akumulasi(a, "2025-12"), 12_000_000);
  assert.equal(akumulasi(a, "2030-01"), 48_000_000);
  const s = saldoAkun(j);
  assert.equal(s.asetInventaris, 0);
  assert.equal(-s.akumPenyusutan, 24_000_000);
  assert.equal(s.bebanSusut, 12_000_000 + 208_333);
  assert.equal(-j.filter((x) => x.akun === "labaDitahan").reduce((t, x) => t + x.debit - x.kredit, 0), 36_000_000 + 20_000_000);
});

test("laba tahun lalu pindah ke laba ditahan", () => {
  const j = susunJurnal(lengkap(), "2026-01-01", "2027-01-31");
  const th = labaRugi(j, "2026-01-01", "2026-12-31").bersih;
  const n = neraca(j, "2027-01-31");
  assert.equal(n.modal.find((x) => x.akun === "labaDitahan")!.nilai, 56_000_000 + th);
  assert.equal(n.berjalan, -1_000_000);
});

test("buku besar dan neraca saldo sejalan; beda bulan tertutup terlihat", () => {
  const j = susunJurnal(lengkap(), "2026-01-01", "2026-03-31");
  for (const x of neracaSaldo(j, "2026-02-01", "2026-02-28")) assert.equal(bukuBesar(j, x.akun, "2026-02-01", "2026-02-28").akhir, x.akhir);
  const d = lengkap();
  assert.deepEqual(bedaTutup(j, susunJurnal(d, "2026-01-01", "2026-03-31")), []);
  d.reimburse[0].nominal = 60_000;
  assert.deepEqual(bedaTutup(j, susunJurnal(d, "2026-01-01", "2026-03-31")).map((x) => [x.akun, x.beda]).sort(), [["biayaSite", 10_000], ["kliring", -10_000]]);
});

test("bukan PKP: PPN vendor menjadi biaya", () => {
  const s = saldoAkun(susunJurnal({ ...lengkap(), pkp: false }, "2026-01-01", "2026-12-31"));
  assert.equal(s.ppnMasukan, 0);
  assert.equal(s.biayaProyek, 11_100_000);
});

test("PPN lebih bayar terbawa ke bulan berikutnya", () => {
  const d = { invoices: [{ ...inv, ppn: 100, tanggal: "2026-02-01" }, { ...inv, ppn: 50, tanggal: "2026-03-01" }], bills: [{ ppn: 120, ppn_kredit: 1, tanggal: "2026-02-01" }], pkp: true, awal: 10 };
  const h = ppnBeruntun(["2026-01", "2026-02", "2026-03"], d);
  assert.deepEqual(h.map((x) => [x.bayar, x.lebih]), [[0, 10], [0, 30], [20, 0]]);
});

test("tenggat pajak bergeser dari akhir pekan", () => {
  assert.deepEqual(tenggat("2026-01", "pph21"), { setor: "2026-02-16", lapor: "2026-02-20" });
  assert.deepEqual(tenggat("2026-01", "ppn"), { setor: "2026-03-02", lapor: "2026-03-02" });
  assert.equal(tenggat("2026-12", "pph21").setor, "2027-01-15");
  assert.equal(geserBulan("2026-01", -1), "2025-12");
  assert.equal(nilaiPotong(116_984_250, 2.65), 3_100_083);
});

test("PPh badan: Pasal 31E, penghasilan final, rugi", () => {
  const m = { labaSebelumPajak: 1_000_000_000, peredaran: 4_000_000_000, peredaranFinal: 0, dendaPajak: 0, koreksiPositif: 0, koreksiNegatif: 0, kompensasiRugi: 0, kreditPph23: 10_000_000, kreditPph25: 0 };
  assert.equal(pphBadan(m).pajak, 110_000_000);
  assert.equal(pphBadan(m).kurang, 100_000_000);
  assert.equal(pphBadan({ ...m, peredaran: 9_600_000_000 }).pajak, 165_000_000);
  assert.equal(pphBadan({ ...m, peredaran: 60_000_000_000 }).pajak, 220_000_000);
  assert.equal(pphBadan({ ...m, peredaranFinal: 4_000_000_000 }).pajak, 0);
  assert.equal(pphBadan({ ...m, labaSebelumPajak: -5 }).pajak, 0);
});

const kita = { npwp: "0940013626445000" };
test("Coretax faktur: urutan elemen, NPWP 15 digit, karakter khusus, yang kurang dilewati", () => {
  assert.equal(npwp16("01.061.004.3-092.000"), "0010610043092000");
  assert.equal(npwp16("123"), null);
  const f = { nomor: "INV/1", tanggal: "2026-02-10", kode: "04", npwp: "010610043092000", nama: "PT A & B", alamat: "Jl. <1>\nJakarta", uraian: "Uji", harga: 116_984_250, dpp: 107_235_563, ppn: 12_868_268, tarif: 12 };
  const h = xmlFaktur(kita, [f, { ...f, nomor: "X", npwp: "" }, { ...f, nomor: "Y", ppn: 5 }]);
  assert.equal(h.jumlah, 1);
  assert.deepEqual(h.masalah.map((x) => x.dokumen), ["X", "Y"]);
  assert.deepEqual([...h.xml.matchAll(/^\t{3}<(\w+)/gm)].map((x) => x[1]), ["TaxInvoiceDate", "TaxInvoiceOpt", "TrxCode", "AddInfo", "CustomDoc", "CustomDocMonthYear", "RefDesc", "FacilityStamp", "SellerIDTKU", "BuyerTin", "BuyerDocument", "BuyerCountry", "BuyerDocumentNumber", "BuyerName", "BuyerAdress", "BuyerEmail", "BuyerIDTKU", "ListOfGoodService"]);
  assert.deepEqual([...h.xml.matchAll(/^\t{5}<(\w+)/gm)].map((x) => x[1]), ["Opt", "Code", "Name", "Unit", "Price", "Qty", "TotalDiscount", "TaxBase", "OtherTaxBase", "VATRate", "VAT", "STLGRate", "STLG"]);
  assert.ok(h.xml.includes("PT A &amp; B") && h.xml.includes("Jl. &lt;1&gt; Jakarta") && h.xml.includes("<BuyerIDTKU>0010610043092000000000</BuyerIDTKU>"));
});

test("Coretax bukti potong: unifikasi dan pegawai", () => {
  const u = xmlUnifikasi(kita, "2026-02", [{ dokumen: "V-1", lawan: "CV A", npwp: "3273062212790005", kode: "28-409-22", dpp: 20_000_000, tarif: 1.75, tanggalDokumen: "2026-02-28", tanggal: "2026-02-28" }, { dokumen: "V-2", lawan: "B", npwp: null, kode: "24-104-01", dpp: 1, tarif: 2, tanggalDokumen: "2026-02-28", tanggal: "2026-02-28" }]);
  assert.equal(u.jumlah, 1);
  assert.deepEqual([...u.xml.matchAll(/^\t{3}<(\w+)/gm)].map((x) => x[1]), ["TaxPeriodMonth", "TaxPeriodYear", "CounterpartTin", "IDPlaceOfBusinessActivityOfIncomeRecipient", "TaxCertificate", "TaxObjectCode", "TaxBase", "Rate", "Document", "DocumentNumber", "DocumentDate", "IDPlaceOfBusinessActivity", "GovTreasurerOpt", "SP2DNumber", "WithholdingDate"]);
  assert.ok(u.xml.includes("<Rate>1.75</Rate>") && u.xml.includes('<SP2DNumber xsi:nil="true"/>') && u.xml.includes("<TaxPeriodMonth>2</TaxPeriodMonth>"));
  const o = { nama: "A", npwp: "3273062212790005", ptkp: "K/2", jabatan: "Teknisi", bruto: 10_000_000, tarif: 1.5, harian: false, pajak: 150_000 };
  const g = xmlPegawai(kita, "2026-02", "2026-02-28", [o, { ...o, harian: true }, { ...o, npwp: "1" }, { ...o, ptkp: null }, { ...o, pajak: 9 }]);
  assert.equal(g.jumlah, 1);
  assert.equal(g.masalah.length, 3);
  assert.deepEqual([...g.xml.matchAll(/^\t{3}<(\w+)/gm)].map((x) => x[1]), ["TaxPeriodMonth", "TaxPeriodYear", "CounterpartOpt", "CounterpartPassport", "CounterpartTin", "StatusTaxExemption", "Position", "TaxCertificate", "TaxObjectCode", "Gross", "Rate", "IDPlaceOfBusinessActivity", "WithholdingDate"]);
  assert.equal(xmlPegawai(kita, "2026-12", "2026-12-31", [{ ...o, terakhir: true }]).jumlah, 0);
});

test("Coretax BPA1 dan BP21: urutan elemen dan data yang kurang", () => {
  const p = { nama: "A", npwp: "3273062212790005", ptkp: "K/2", jabatan: "Teknisi & QC", mulai: 1, selesai: 12, gaji: 96_000_000, lain: 12_000_000, asuransi: 4_200_000, bonus: 8_000_000, iuran: 2_880_000, kurang: [] as number[], manual: false };
  const h = xmlTahunan(kita, 2026, "2026-12-31", [p, { ...p, mulai: 6 }, { ...p, kurang: [3, 4] }, { ...p, manual: true }, { ...p, npwp: "" }]);
  assert.equal(h.jumlah, 2);
  assert.equal(h.masalah.length, 3);
  assert.match(h.masalah[0].pesan, /Maret, April/);
  const urut = "WorkForSecondEmployer TaxPeriodMonthStart TaxPeriodMonthEnd TaxPeriodYear CounterpartOpt CounterpartPassport CounterpartTin TaxExemptOpt StatusOfWithholding CounterpartPosition TaxObjectCode NumberOfMonths SalaryPensionJhtTht GrossUpOpt IncomeTaxBenefit OtherBenefit Honorarium InsurancePaidByEmployer Natura TantiemBonusThr PensionContributionJhtThtFee Zakat PrevWhTaxSlip TaxCertificate Article21IncomeTax IDPlaceOfBusinessActivity WithholdingDate".split(" ");
  assert.deepEqual([...h.xml.matchAll(/^\t{3}<(\w+)/gm)].map((x) => x[1]).slice(0, urut.length), urut);
  assert.ok(h.xml.includes("FullYear") && h.xml.includes("PartialYear") && h.xml.includes("Teknisi dan QC"));
  const o = { nama: "B", npwp: "3273062212790005", ptkp: "TK/0", jabatan: null, bruto: 10_000_000, tarif: 2, harian: true, pajak: 200_000 };
  const b = xmlHarian(kita, "2026-12", "2026-12-31", [o, { ...o, harian: false }, { ...o, pajak: 1 }]);
  assert.equal(b.jumlah, 1);
  assert.equal(b.masalah.length, 1);
  assert.deepEqual([...b.xml.matchAll(/^\t{3}<(\w+)/gm)].map((x) => x[1]), "TaxPeriodMonth TaxPeriodYear CounterpartTin IDPlaceOfBusinessActivityOfIncomeRecipient StatusTaxExemption TaxCertificate TaxObjectCode Gross Deemed Rate Document DocumentNumber DocumentDate IDPlaceOfBusinessActivity WithholdingDate".split(" "));
});
