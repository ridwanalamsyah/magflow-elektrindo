/**
 * Berkas XML impor Coretax: faktur keluaran (template 1.6.1), bukti potong unifikasi (BPPU 3), dan bukti potong
 * bulanan pegawai tetap (BPMP 3). Urutan elemen mengikuti contoh resmi. Baris yang datanya kurang tidak ikut ditulis
 * dan dilaporkan, karena satu baris salah membuat Coretax menolak berkasnya.
 */

export interface Hasil { xml: string; jumlah: number; masalah: { dokumen: string; pesan: string }[] }

const esc = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const el = (nama: string, v: string | number | null | undefined, t: number) => `${"\t".repeat(t)}${v === null || v === undefined || v === "" ? `<${nama}/>` : `<${nama}>${esc(String(v))}</${nama}>`}`;
const nil = (nama: string, t: number) => `${"\t".repeat(t)}<${nama} xsi:nil="true"/>`;
const XSI = 'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
const persen = (x: number) => String(Math.round(x * 100) / 100);

/** NPWP lama 15 digit menjadi 16 digit dengan 0 di depan; NIK dan NPWP baru dipakai apa adanya. */
export function npwp16(v: unknown): string | null {
  const d = String(v ?? "").replace(/\D/g, "");
  const x = d.length === 15 ? `0${d}` : d;
  return x.length === 16 && !/^0+$/.test(x) ? x : null;
}
/** Nomor tempat kegiatan usaha 22 digit; kosong berarti pusat (NPWP + 000000). */
export function nitku(v: unknown, tin: string) {
  const d = String(v ?? "").replace(/\D/g, "");
  return d.length === 22 && d.startsWith(tin) ? d : `${tin}000000`;
}

export interface FakturKeluar {
  nomor: string; tanggal: string; kode: string; npwp: unknown; nitku?: unknown; nama: string; alamat: string; email?: string | null;
  uraian: string; harga: number; dpp: number; ppn: number; tarif: number;
}
export function xmlFaktur(penjual: { npwp: unknown; nitku?: unknown }, daftar: FakturKeluar[]): Hasil {
  const masalah: Hasil["masalah"] = [];
  const tin = npwp16(penjual.npwp);
  if (!tin) return { xml: "", jumlah: 0, masalah: [{ dokumen: "Perusahaan", pesan: "NPWP perusahaan belum 16 digit. Isi di Kop dan tanda tangan." }] };
  const isi: string[] = [];
  for (const f of daftar) {
    const pembeli = npwp16(f.npwp);
    if (!pembeli) { masalah.push({ dokumen: f.nomor, pesan: `NPWP ${f.nama} belum diisi atau tidak 16 digit.` }); continue; }
    if (!["01", "02", "03", "04"].includes(f.kode)) { masalah.push({ dokumen: f.nomor, pesan: `Kode transaksi ${f.kode} harus dibuat langsung di Coretax.` }); continue; }
    if (Math.abs(Math.round((f.dpp * f.tarif) / 100) - f.ppn) > 1) { masalah.push({ dokumen: f.nomor, pesan: "PPN tidak sama dengan tarif kali dasar pajaknya. Periksa tagihannya." }); continue; }
    const b = 5;
    isi.push(
      "\t\t<TaxInvoice>",
      el("TaxInvoiceDate", f.tanggal, 3), el("TaxInvoiceOpt", "Normal", 3), el("TrxCode", f.kode, 3), el("AddInfo", null, 3), el("CustomDoc", null, 3), el("CustomDocMonthYear", null, 3), el("RefDesc", f.nomor, 3), el("FacilityStamp", null, 3),
      el("SellerIDTKU", nitku(penjual.nitku, tin), 3), el("BuyerTin", pembeli, 3), el("BuyerDocument", "TIN", 3), el("BuyerCountry", "IND", 3), el("BuyerDocumentNumber", null, 3),
      el("BuyerName", f.nama, 3), el("BuyerAdress", f.alamat.replace(/\s+/g, " ").trim(), 3), el("BuyerEmail", f.email ?? null, 3), el("BuyerIDTKU", nitku(f.nitku, pembeli), 3),
      "\t\t\t<ListOfGoodService>", "\t\t\t\t<GoodService>",
      el("Opt", "B", b), el("Code", "000000", b), el("Name", f.uraian.replace(/\s+/g, " ").trim(), b), el("Unit", "UM.0030", b), el("Price", f.harga, b), el("Qty", 1, b), el("TotalDiscount", 0, b),
      el("TaxBase", f.harga, b), el("OtherTaxBase", f.dpp, b), el("VATRate", persen(f.tarif), b), el("VAT", f.ppn, b), el("STLGRate", 0, b), el("STLG", 0, b),
      "\t\t\t\t</GoodService>", "\t\t\t</ListOfGoodService>", "\t\t</TaxInvoice>",
    );
  }
  const jumlah = isi.filter((x) => x === "\t\t<TaxInvoice>").length;
  return { jumlah, masalah, xml: ['<?xml version="1.0" encoding="utf-8" ?>', `<TaxInvoiceBulk ${XSI} xsi:noNamespaceSchemaLocation="TaxInvoice.xsd">`, el("TIN", tin, 1), "\t<ListOfTaxInvoice>", ...isi, "\t</ListOfTaxInvoice>", "</TaxInvoiceBulk>", ""].join("\n") };
}

export interface BuktiPotong { dokumen: string; lawan: string; npwp: unknown; kode: string | null; dpp: number; tarif: number; tanggalDokumen: string; nomorFaktur?: string | null; tanggalFaktur?: string | null; tanggal: string }
export function xmlUnifikasi(pemotong: { npwp: unknown; nitku?: unknown }, masa: string, daftar: BuktiPotong[]): Hasil {
  const masalah: Hasil["masalah"] = [];
  const tin = npwp16(pemotong.npwp);
  if (!tin) return { xml: "", jumlah: 0, masalah: [{ dokumen: "Perusahaan", pesan: "NPWP perusahaan belum 16 digit. Isi di Kop dan tanda tangan." }] };
  const [th, bl] = masa.split("-").map(Number);
  const isi: string[] = [];
  for (const p of daftar) {
    const lawan = npwp16(p.npwp);
    if (!lawan) { masalah.push({ dokumen: p.dokumen, pesan: `NPWP atau NIK ${p.lawan} belum diisi atau tidak 16 digit.` }); continue; }
    if (!p.kode || !/^\d{2}-\d{3}-\d{2}$/.test(p.kode)) { masalah.push({ dokumen: p.dokumen, pesan: "Kode objek pajak belum diisi." }); continue; }
    isi.push(
      "\t\t<Bpu>",
      el("TaxPeriodMonth", bl, 3), el("TaxPeriodYear", th, 3), el("CounterpartTin", lawan, 3), el("IDPlaceOfBusinessActivityOfIncomeRecipient", nitku(null, lawan), 3), el("TaxCertificate", "N/A", 3), el("TaxObjectCode", p.kode, 3),
      el("TaxBase", p.dpp, 3), el("Rate", persen(p.tarif), 3), el("Document", p.nomorFaktur ? "TaxInvoice" : "CommercialInvoice", 3), el("DocumentNumber", p.nomorFaktur || p.dokumen, 3), el("DocumentDate", (p.nomorFaktur && p.tanggalFaktur) || p.tanggalDokumen, 3),
      el("IDPlaceOfBusinessActivity", nitku(pemotong.nitku, tin), 3), el("GovTreasurerOpt", "N/A", 3), nil("SP2DNumber", 3), el("WithholdingDate", p.tanggal, 3),
      "\t\t</Bpu>",
    );
  }
  const jumlah = isi.filter((x) => x === "\t\t<Bpu>").length;
  return { jumlah, masalah, xml: ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', `<BpuBulk ${XSI}>`, el("TIN", tin, 1), "\t<ListOfBpu>", ...isi, "\t</ListOfBpu>", "</BpuBulk>", ""].join("\n") };
}

export interface PegawaiBulanan { nama: string; npwp: unknown; ptkp: string | null; jabatan: string | null; bruto: number; tarif: number; harian: boolean; pajak: number }
export function xmlPegawai(pemotong: { npwp: unknown; nitku?: unknown }, masa: string, tanggal: string, daftar: PegawaiBulanan[]): Hasil {
  const masalah: Hasil["masalah"] = [];
  const tin = npwp16(pemotong.npwp);
  if (!tin) return { xml: "", jumlah: 0, masalah: [{ dokumen: "Perusahaan", pesan: "NPWP perusahaan belum 16 digit. Isi di Kop dan tanda tangan." }] };
  const [th, bl] = masa.split("-").map(Number);
  if (bl === 12) return { xml: "", jumlah: 0, masalah: [{ dokumen: "Desember", pesan: "Masa Desember memakai bukti potong tahunan (BPA1), bukan bukti potong bulanan. Buat di Coretax." }] };
  const isi: string[] = [];
  for (const p of daftar) {
    const nik = npwp16(p.npwp);
    if (p.harian) { masalah.push({ dokumen: p.nama, pesan: "Upah harian memakai bukti potong BP21 (pegawai tidak tetap). Buat di Coretax." }); continue; }
    if (!nik) { masalah.push({ dokumen: p.nama, pesan: "NIK KTP atau NPWP 16 digit belum diisi di Payroll, Komponen gaji." }); continue; }
    if (!p.ptkp) { masalah.push({ dokumen: p.nama, pesan: "Status pajak (PTKP) belum diisi di Payroll, Komponen gaji." }); continue; }
    if (Math.abs(Math.floor((p.bruto * p.tarif) / 100) - p.pajak) > 1) { masalah.push({ dokumen: p.nama, pesan: "PPh 21 di payroll berbeda dengan tarif bulanan (diisi manual atau aturan lain). Buat di Coretax." }); continue; }
    isi.push(
      "\t\t<MmPayroll>",
      el("TaxPeriodMonth", bl, 3), el("TaxPeriodYear", th, 3), el("CounterpartOpt", "Resident", 3), nil("CounterpartPassport", 3), el("CounterpartTin", nik, 3), el("StatusTaxExemption", p.ptkp, 3), el("Position", p.jabatan || "Karyawan", 3), el("TaxCertificate", "N/A", 3),
      el("TaxObjectCode", "21-100-01", 3), el("Gross", p.bruto, 3), el("Rate", persen(p.tarif), 3), el("IDPlaceOfBusinessActivity", nitku(pemotong.nitku, tin), 3), el("WithholdingDate", tanggal, 3),
      "\t\t</MmPayroll>",
    );
  }
  const jumlah = isi.filter((x) => x === "\t\t<MmPayroll>").length;
  return { jumlah, masalah, xml: ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', `<MmPayrollBulk ${XSI}>`, el("TIN", tin, 1), "\t<ListOfMmPayroll>", ...isi, "\t</ListOfMmPayroll>", "</MmPayrollBulk>", ""].join("\n") };
}
