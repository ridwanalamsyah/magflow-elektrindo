/** Bagan akun. Kunci dipakai di data tersimpan (tutup buku, jurnal manual), jadi jangan diganti; kode dan nama boleh. */

export type Golongan = "aset" | "kewajiban" | "modal" | "pendapatan" | "beban";

export const AKUN = {
  kasKecil: ["1-1000", "Kas kecil", "aset"],
  bank: ["1-1100", "Bank", "aset"],
  piutang: ["1-1300", "Piutang usaha", "aset"],
  uangMuka: ["1-1500", "Uang muka operasional site", "aset"],
  piutangKaryawan: ["1-1600", "Piutang karyawan (kasbon)", "aset"],
  ppnMasukan: ["1-1700", "PPN masukan", "aset"],
  pphDimuka: ["1-1710", "PPh 23 dipotong klien", "aset"],
  pph25Dimuka: ["1-1720", "PPh 25 dibayar di muka", "aset"],
  dibayarDimuka: ["1-1800", "Biaya dibayar di muka", "aset"],
  persediaan: ["1-1810", "Persediaan material", "aset"],
  kliring: ["1-1900", "Kliring pembayaran", "aset"],
  asetTanah: ["1-2000", "Tanah", "aset"],
  asetBangunan: ["1-2100", "Bangunan", "aset"],
  asetAlat: ["1-2200", "Peralatan dan alat uji", "aset"],
  asetKendaraan: ["1-2300", "Kendaraan", "aset"],
  asetInventaris: ["1-2400", "Inventaris kantor", "aset"],
  akumPenyusutan: ["1-2900", "Akumulasi penyusutan", "aset"],
  hutang: ["2-1100", "Hutang usaha", "kewajiban"],
  uangMukaKlien: ["2-1200", "Uang muka dari klien", "kewajiban"],
  ppnKeluaran: ["2-1300", "PPN keluaran", "kewajiban"],
  hutangPph21: ["2-1410", "Hutang PPh 21", "kewajiban"],
  hutangBpjs: ["2-1420", "Hutang BPJS", "kewajiban"],
  hutangPphLain: ["2-1430", "Hutang PPh 23 dan PPh 4(2)", "kewajiban"],
  hutangPphBadan: ["2-1440", "Hutang PPh badan", "kewajiban"],
  hutangLain: ["2-1900", "Hutang lain-lain", "kewajiban"],
  pinjaman: ["2-2100", "Pinjaman bank dan leasing", "kewajiban"],
  danaInvestor: ["2-2200", "Dana investor", "kewajiban"],
  modal: ["3-1000", "Modal disetor", "modal"],
  labaDitahan: ["3-2000", "Laba ditahan", "modal"],
  dividen: ["3-3000", "Dividen dan pengambilan pemilik", "modal"],
  pendapatan: ["4-1000", "Pendapatan proyek", "pendapatan"],
  bungaBank: ["4-9100", "Bunga bank", "pendapatan"],
  pendapatanLain: ["4-9000", "Pendapatan lain-lain", "pendapatan"],
  biayaProyek: ["5-1000", "Material dan biaya proyek", "beban"],
  biayaSubkon: ["5-2000", "Biaya subkon", "beban"],
  biayaSewaAlat: ["5-3000", "Sewa alat", "beban"],
  upahProyek: ["5-4000", "Tenaga kerja proyek", "beban"],
  biayaSite: ["5-5000", "Operasional site", "beban"],
  bebanGaji: ["6-1000", "Gaji kantor", "beban"],
  bebanBpjs: ["6-1100", "BPJS bagian perusahaan", "beban"],
  bebanOps: ["6-2000", "Operasional kantor", "beban"],
  bebanSewa: ["6-2100", "Sewa kantor dan gudang", "beban"],
  bebanUtilitas: ["6-2200", "Listrik, air, dan internet", "beban"],
  bebanKendaraan: ["6-2300", "Kendaraan dan BBM", "beban"],
  bebanJasa: ["6-2400", "Jasa profesional dan perizinan", "beban"],
  bebanPemasaran: ["6-2500", "Pemasaran", "beban"],
  bebanAsuransi: ["6-2600", "Asuransi dan jaminan", "beban"],
  bebanSusut: ["6-3000", "Penyusutan aset", "beban"],
  biayaBank: ["6-9000", "Administrasi bank", "beban"],
  bebanBunga: ["7-1000", "Bunga pinjaman", "beban"],
  bagiHasil: ["7-1100", "Bagi hasil investor", "beban"],
  dendaPajak: ["7-1200", "Denda dan sanksi pajak", "beban"],
  bebanLain: ["7-9000", "Beban lain-lain", "beban"],
  pphFinal: ["8-1000", "PPh final jasa konstruksi", "beban"],
  pphBadan: ["8-2000", "PPh badan", "beban"],
} as const satisfies Record<string, readonly [string, string, Golongan]>;

export type Akun = keyof typeof AKUN;
export const akunSah = (v: unknown): v is Akun => typeof v === "string" && Object.hasOwn(AKUN, v);
export const DAFTAR_AKUN = (Object.keys(AKUN) as Akun[]).sort((a, b) => AKUN[a][0].localeCompare(AKUN[b][0]));
export const labelAkun = (a: Akun) => `${AKUN[a][0]} ${AKUN[a][1]}`;
const opsi = (o: [Akun, string?][]) => o.map(([nilai, label]) => ({ nilai: nilai as string, label: label ?? AKUN[nilai][1] }));

export const OPSI_AKUN = DAFTAR_AKUN.map((a) => ({ nilai: a as string, label: labelAkun(a) }));

/** Kegunaan uang di mutasi bank. Yang sudah dicatat di tempat lain masuk kliring supaya tidak terhitung dua kali. */
export const OPSI_BANK = opsi([
  ["kliring", "Sudah dicatat di panel (gaji, reimburse, dana site, kasbon, aset, investor)"],
  ["piutang", "Pembayaran tagihan klien"], ["hutang", "Pembayaran tagihan vendor"], ["uangMukaKlien"], ["kasKecil", "Isi atau setor kas kecil"],
  ["hutangPph21", "Setor PPh 21"], ["hutangPphLain", "Setor PPh 23 dan PPh 4(2)"], ["ppnKeluaran", "Setor PPN"], ["pph25Dimuka", "Setor PPh 25"], ["hutangPphBadan", "Setor PPh badan tahunan"], ["pphFinal", "Setor sendiri PPh final jasa konstruksi"], ["hutangBpjs", "Setor BPJS"],
  ["modal", "Setoran modal pemilik"], ["dividen"], ["pinjaman", "Terima atau bayar pokok pinjaman"], ["bebanBunga"], ["bungaBank"], ["pendapatanLain"],
  ["biayaProyek"], ["biayaSewaAlat"], ["persediaan"], ["bebanSewa"], ["bebanUtilitas"], ["bebanKendaraan"], ["bebanJasa"], ["bebanPemasaran"], ["bebanAsuransi"], ["bebanOps"], ["biayaBank"], ["dibayarDimuka"], ["dendaPajak"], ["bebanLain"], ["hutangLain"],
]);
export const bankSah = (v: unknown): v is Akun => OPSI_BANK.some((o) => o.nilai === v);

export const OPSI_TAGIHAN_VENDOR = opsi([
  ["biayaProyek"], ["biayaSubkon"], ["biayaSewaAlat"], ["persediaan"], ["kliring", "Pembelian aset (dicatat di Aset tetap)"], ["bebanSewa"], ["bebanUtilitas"], ["bebanKendaraan"], ["bebanJasa"], ["bebanPemasaran"], ["bebanAsuransi"], ["bebanOps"], ["dibayarDimuka"],
]);
export const KELOMPOK_ASET = opsi([["asetAlat"], ["asetKendaraan"], ["asetInventaris"], ["asetBangunan"], ["asetTanah"]]);
