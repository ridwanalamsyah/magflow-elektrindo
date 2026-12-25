import fontkit from "@pdf-lib/fontkit";
import { CARLITO_BOLD, CARLITO_BOLDITALIC, CARLITO_ITALIC, CARLITO_REGULAR } from "@/lib/server/font-carlito";
import { CALADEA_BOLD, CALADEA_REGULAR } from "@/lib/server/font-caladea";
import { LOGO_ASLI, LOGO_BCA } from "@/lib/server/logo-dokumen";
import { PDFDocument, PDFFont, PDFImage, PDFPage, StandardFonts, rgb, type RGB } from "pdf-lib";
import {
  angkaDokumen,
  persenDokumen,
  rupiahDokumen,
  tanggalInvoice,
  tanggalSurat,
  terbilangRupiah,
} from "@/lib/tagihan";

// ---------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------

export interface Profil {
  nama: string;
  tagline: string | null;
  alamat: string | null;
  email: string | null;
  telepon: string | null;
  workshop: string | null;
  kota_surat: string;
  bank_nama: string | null;
  bank_rekening: string | null;
  bank_atas_nama: string | null;
  bank_cabang: string | null;
  penandatangan_nama: string | null;
  penandatangan_jabatan: string | null;
}

export interface Kontrak {
  klien_nama: string;
  klien_alamat: string;
  kontak_nama: string | null;
  kontak_hp: string | null;
  nomor_po: string;
  tanggal_po: string;
  judul: string;
  pekerjaan: string;
  lokasi: string | null;
  ppn_persen: number;
  dpp_pembilang: number;
  dpp_penyebut: number;
  /** Invoice tanpa PO: baris PO dan persen progres tidak dicetak. */
  langsung?: boolean;
  referensi?: string | null;
}

export interface Item {
  judul: string;
  uraian: string | null;
  qty: number;
  satuan: string;
  harga_satuan: number;
}

export interface Termin {
  nomor: string;
  tanggal: string;
  progres_ke: number;
  persen: number;
  nilai_progres: number;
  dpp: number;
  ppn: number;
  nominal: number;
  /** Tagihan retensi setelah masa pemeliharaan. */
  retensi?: boolean;
}

export interface DataTagihan {
  profil: Profil;
  ttd: Uint8Array | null;
  kontrak: Kontrak;
  item: Item[];
  termin: Termin;
}

export interface Lampiran {
  judul: string;
  mime: string;
  isi: Uint8Array;
}

export type JenisDokumen = "invoice" | "surat" | "kwitansi";

// ---------------------------------------------------------------------
// Alat gambar
// ---------------------------------------------------------------------

export const A4: [number, number] = [595.28, 841.89];
const A4L: [number, number] = [841.89, 595.28];
/** Ukuran Letter, sama dengan lembar invoice asli. */
const LETTER: [number, number] = [612, 792];
export const HITAM = rgb(0, 0, 0);
export const ABU = rgb(0.4, 0.4, 0.45);
export const GARIS = rgb(0.15, 0.15, 0.18);
export const KUNING = rgb(1, 0.96, 0.45);
export const HIJAU = rgb(0.6, 0.82, 0.45);
const ABU_INVOICE = rgb(0.851, 0.851, 0.851);
export const ABU_MUDA = rgb(0.9, 0.9, 0.92);

export interface Font {
  reg: PDFFont;
  tebal: PDFFont;
  miring: PDFFont;
  tebalMiring: PDFFont;
  /** Serif (setara Cambria) untuk rekening dan catatan kaki, seperti dokumen asli. */
  serif: PDFFont;
  serifReg: PDFFont;
}

/** Ganti karakter yang tidak ada di font (Helvetica cadangan hanya WinAnsi) agar PDF tidak gagal dibuat. */
function aman(f: PDFFont, s: string): string {
  let out = "";
  for (const ch of s.replace(/\t/g, " ").replace(/\u2126/g, "\u03a9")) {
    try {
      f.encodeText(ch);
      out += ch;
    } catch {
      out += ch === "≤" ? "<=" : ch === "≥" ? ">=" : "?";
    }
  }
  return out;
}

export class Hal {
  readonly h: number;
  constructor(
    readonly p: PDFPage,
    readonly f: Font,
  ) {
    this.h = p.getHeight();
  }

  /** Teks dengan baseline `y` diukur dari atas halaman. */
  t(s: string, x: number, y: number, o: { size?: number; font?: PDFFont; warna?: RGB; kanan?: boolean; tengah?: boolean; garisBawah?: boolean } = {}) {
    const font = o.font ?? this.f.reg;
    const size = o.size ?? 9;
    const teks = aman(font, s);
    const w = font.widthOfTextAtSize(teks, size);
    const xx = o.kanan ? x - w : o.tengah ? x - w / 2 : x;
    this.p.drawText(teks, { x: xx, y: this.h - y, size, font, color: o.warna ?? HITAM });
    if (o.garisBawah) this.p.drawLine({ start: { x: xx, y: this.h - y - 2 }, end: { x: xx + w, y: this.h - y - 2 }, thickness: 0.7, color: o.warna ?? HITAM });
    return w;
  }

  lebar(s: string, size = 9, font = this.f.reg) {
    return font.widthOfTextAtSize(aman(font, s), size);
  }

  /** Teks dibungkus ke lebar `w`; mengembalikan y setelah baris terakhir. */
  bungkus(s: string, x: number, y: number, w: number, o: { size?: number; font?: PDFFont; jarak?: number; warna?: RGB; rata?: boolean } = {}) {
    const size = o.size ?? 9;
    const font = o.font ?? this.f.reg;
    const jarak = o.jarak ?? size * 1.35;
    for (const baris of pecahBaris(s, w, size, font)) {
      this.t(baris, x, y, { size, font, warna: o.warna });
      y += jarak;
    }
    return y;
  }

  kotak(x: number, y: number, w: number, h: number, o: { isi?: RGB; garis?: RGB | null; tebal?: number } = {}) {
    this.p.drawRectangle({
      x,
      y: this.h - y - h,
      width: w,
      height: h,
      color: o.isi,
      borderColor: o.garis === null ? undefined : (o.garis ?? GARIS),
      borderWidth: o.garis === null ? 0 : (o.tebal ?? 0.8),
    });
  }

  garis(x1: number, y1: number, x2: number, y2: number, tebal = 0.8, warna: RGB = GARIS) {
    this.p.drawLine({ start: { x: x1, y: this.h - y1 }, end: { x: x2, y: this.h - y2 }, thickness: tebal, color: warna });
  }

  /** Kotak terisi tanpa garis tepi, dari sudut kiri atas ke kanan bawah. */
  isi(x1: number, y1: number, x2: number, y2: number, warna: RGB = HITAM) {
    this.p.drawRectangle({ x: x1, y: this.h - y2, width: x2 - x1, height: y2 - y1, color: warna });
  }

  /** Teks yang ukurannya mengecil bila lebih panjang dari `w`. */
  muat(s: string, x: number, y: number, w: number, o: { size: number; font?: PDFFont; warna?: RGB }) {
    const l = this.lebar(s, o.size, o.font);
    return this.t(s, x, y, { ...o, size: l > w ? (o.size * w) / l : o.size });
  }

  gambar(img: PDFImage, x: number, y: number, w: number) {
    const h = (img.height / img.width) * w;
    this.p.drawImage(img, { x, y: this.h - y - h, width: w, height: h });
    return h;
  }
}

function pecahBaris(s: string, w: number, size: number, font: PDFFont): string[] {
  const hasil: string[] = [];
  for (const par of s.split(/\r?\n/)) {
    let baris = "";
    for (const kata of par.split(/\s+/).filter(Boolean)) {
      const coba = baris ? `${baris} ${kata}` : kata;
      if (font.widthOfTextAtSize(aman(font, coba), size) <= w || !baris) baris = coba;
      else {
        hasil.push(baris);
        baris = kata;
      }
    }
    hasil.push(baris);
  }
  return hasil;
}

/** Logo dan tulisan MAGFLOW dari kop asli; warnanya mengikuti dokumen asli, bukan warna situs. */
function logo(h: Hal, x: number, y: number, sx: number, sy = sx) {
  const yy = h.h - y;
  h.p.drawSvgPath(skalaJalur(LOGO_ASLI.biru, sx, sy), { x, y: yy, color: warnaHex("#0000FE") });
  h.p.drawSvgPath(skalaJalur(LOGO_ASLI.merah, sx, sy), { x, y: yy, color: warnaHex("#FE0000") });
  h.p.drawSvgPath(skalaJalur(LOGO_ASLI.tulisan, sx, sy), { x, y: yy, color: HITAM });
}

/** Skala lebar dan tinggi terpisah: logo di kop surat asli sedikit lebih ramping daripada di invoice. */
function skalaJalur(d: string, sx: number, sy: number) {
  let n = 0;
  return d.replace(/-?\d+\.?\d*/g, (v) => `${(Number(v) * (n++ % 2 ? sy : sx)).toFixed(3)} `);
}

function warnaHex(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** Kop surat (logo kiri, identitas di tengah, garis tebal). Mengembalikan y di bawah kop. */
export function kopSurat(h: Hal, d: { profil: Profil }) {
  logo(h, 41.75, 24.04, 0.3607, 0.3985);
  const cx = 370.1;
  const tengah = (s: string, y: number, size: number, font = h.f.reg) => {
    const l = h.lebar(s, size, font);
    h.t(s, cx, y, { size: l > 370 ? (size * 370) / l : size, font, tengah: true });
  };
  tengah(d.profil.nama, 43.6, 16, h.f.tebal);
  if (d.profil.tagline) tengah(d.profil.tagline, 60.2, 13);
  if (d.profil.alamat) tengah(d.profil.alamat, 73.3, 10);
  const kontak = [d.profil.email && `Email: ${d.profil.email}`, d.profil.telepon && `Telp: ${d.profil.telepon}`].filter(Boolean).join("   ");
  if (kontak) tengah(kontak, 85.6, 10);
  h.isi(39.1, 100.5, 555.7, 102.6);
  return 112;
}

export function kaki(h: Hal, d: { profil: Profil }) {
  if (!d.profil.workshop) return;
  h.isi(34.6, h.h - 50.6, 560.9, h.h - 50.2, rgb(0.647, 0.647, 0.647));
  h.t(`Workshop : ${d.profil.workshop}`, 36, h.h - 41.7, { size: 8, font: h.f.serifReg, warna: rgb(0.498, 0.498, 0.498) });
}

/** Rekening tujuan: logo bank, nomor, nama, cabang. `s` = skala terhadap gambar di dokumen asli. */
function blokRekening(h: Hal, d: DataTagihan, x: number, y: number, s: number) {
  if (!d.profil.bank_rekening) return;
  const f = h.f.serif;
  const bank = (d.profil.bank_nama ?? "Bank").trim().toUpperCase();
  let xNomor = x + 177 * s;
  if (/^(PT\.?\s*)?(BANK\s*)?(BCA|CENTRAL ASIA)\b/.test(bank)) {
    const yy = h.h - y;
    h.p.drawSvgPath(skalaJalur(LOGO_BCA.isi, s, s), { x, y: yy, color: HITAM });
    h.p.drawSvgPath(skalaJalur(LOGO_BCA.kecil, s, s), { x, y: yy, color: HITAM });
    h.p.drawSvgPath(skalaJalur(LOGO_BCA.bingkai, s, s), { x, y: yy, borderColor: HITAM, borderWidth: 1.5 * s });
  } else {
    xNomor = x + 9 * s + h.t(bank, x + 9 * s, y + 50 * s, { size: 36 * s, font: h.f.tebal }) + 14 * s;
  }
  for (const c of d.profil.bank_rekening) xNomor += h.t(c, xNomor, y + 50 * s, { size: 30.4 * s, font: f }) + 3.3 * s;
  let yy = y + 101 * s;
  if (d.profil.bank_atas_nama) {
    h.t(d.profil.bank_atas_nama.toUpperCase(), x + 8.5 * s, yy, { size: 27.6 * s, font: f });
    yy += 36 * s;
  }
  if (d.profil.bank_cabang) h.t(d.profil.bank_cabang.toUpperCase(), x + 8.5 * s, yy, { size: 27 * s, font: f });
}

/** Cap dan tanda tangan, dipaskan ke tengah kotak `w` x `t`. */
function gambarCap(h: Hal, ttd: PDFImage | null, cx: number, y: number, w: number, t: number) {
  if (!ttd) return;
  const s = Math.min(w / ttd.width, t / ttd.height);
  h.gambar(ttd, cx - (ttd.width * s) / 2, y + (t - ttd.height * s) / 2, ttd.width * s);
}

// ---------------------------------------------------------------------
// Dokumen
// ---------------------------------------------------------------------

/** Kop invoice asli: logo kiri, identitas perusahaan rata kiri di sebelahnya. Mengembalikan y kotak judul. */
export function kopInvoice(h: Hal, d: { profil: Profil }) {
  // Ukuran diambil dari lembar Letter; di kertas A4 digeser agar tetap di tengah.
  const g = (h.p.getWidth() - LETTER[0]) / 2;
  const font = h.f.tebal;
  const x = 303.6 + g;
  const w = 589.8 + g - x;
  logo(h, 83.7 + g, 56.6, 0.3613);
  h.muat(d.profil.nama, x, 74.2, w, { size: 14.6, font });
  h.t("ELECTRICAL SERVICE AND MAINTENANCE", x, 89.5, { size: 10.2, font });
  if (d.profil.alamat) h.muat(d.profil.alamat, x, 103.9, w, { size: 8.8, font });
  if (d.profil.email) h.muat(`Email : ${d.profil.email}`, x, 114.9, w, { size: 8.8, font });
  return 136;
}

/** Bagian atas invoice: kop, judul, tujuan tagihan, dan nomor-nomor. */
function kepalaInvoice(h: Hal, d: DataTagihan) {
  const f = h.f;
  const k = d.kontrak;
  const t = d.termin;
  const u = 8.8;
  const tb = { size: u, font: f.tebal };
  const potong = (s: string, w: number, font: PDFFont) => pecahBaris(s, w, u, font);
  const datar = (x1: number, y: number, x2: number) => h.isi(x1, y, x2, y + 0.7);
  kopInvoice(h, d);
  h.isi(25.1, 225.4, 589, 226.85);
  datar(25.1, 238.5, 589);
  for (let i = 0; i < 7; i++) datar(302.3, 251.2 + i * 12.717, 589);
  h.isi(301.6, 226.8, 302.3, 341);
  h.isi(406.3, 226.8, 407, 341);
  h.t("INVOICE", 307.4, 167.2, { size: 10.2, font: f.tebal, tengah: true });
  const wi = h.lebar("INVOICE", 10.2, f.tebal) / 2;
  datar(307.4 - wi, 168.4, 307.4 + wi);
  potong(k.judul.toUpperCase(), 540, f.tebal)
    .slice(0, 3)
    .forEach((b, i) => h.t(b, 307.1, 189.1 + i * 11.2, { ...tb, tengah: true }));

  // Tujuan tagihan dan nomor-nomor
  h.t("Bill To", 163.6, 235.2, { size: 9.5, font: f.tebal, tengah: true });
  const meta: [string, string][] = [
    ["Invoice No.", t.nomor],
    ["Invoice Date", tanggalInvoice(t.tanggal)],
    ["SPK/PO/WO No.", k.langsung ? " -" : k.nomor_po],
    ["Ref No.", k.referensi ?? ""],
    ["SPK/PO/WO Date", k.langsung ? " -" : tanggalInvoice(k.tanggal_po)],
    ["Ship Date", " -"],
    ["Ship Via", " -"],
  ];
  meta.forEach(([a, b], i) => {
    const y = 235 + i * 12.717;
    h.t(a, 304.2, y, tb);
    h.t(":", 402.6, y, tb);
    h.muat(b, 408.3, y + 0.4, 179, { size: u });
  });
  h.t("Acc -", 26, 247.7, tb);
  potong(k.klien_nama.toUpperCase(), 248, f.tebal)
    .slice(0, 2)
    .forEach((b, i) => h.t(b, 49.5, 247.7 + i * 11.2, tb));
  k.klien_alamat
    .split(/\r?\n/)
    .flatMap((b) => potong(b, 242, f.tebal))
    .slice(0, 4)
    .forEach((b, i) => h.t(b, 56.3, 273.2 + i * 12.7, tb));
  if (k.kontak_nama) {
    h.t("CP", 27, 324.1, tb);
    h.t(":", 77, 324.1, tb);
    h.muat(k.kontak_nama, 84, 324.1, 214, tb);
  }
  if (k.kontak_hp) {
    h.t("Phone", 26.2, 336.8, tb);
    h.t(":", 77, 336.8, tb);
    h.muat(k.kontak_hp, 84, 336.8, 214, tb);
  }
}

function halInvoice(pdf: PDFDocument, f: Font, d: DataTagihan, ttd: PDFImage | null) {
  const k = d.kontrak;
  const t = d.termin;
  const u = 8.8;
  const tb = { size: u, font: f.tebal };
  const potong = (s: string, w: number, font: PDFFont) => pecahBaris(s, w, u, font);

  const baris = d.item.map((it, i) => {
    const judul = potong(it.judul.toUpperCase(), 246, f.tebal);
    const uraian = it.uraian ? potong(it.uraian, 246, f.reg) : [];
    return { it, no: i + 1, judul, uraian, tinggi: 11.2 * (judul.length + uraian.length - 1) };
  });
  const ringkas: [string, string, number, RGB][] = [
    ["TOTAL", "", d.item.reduce((n, i) => n + Math.round(i.qty * i.harga_satuan), 0), ABU_INVOICE],
    ...(k.langsung ? [] : ([[t.retensi ? "RETENSI" : `PROGRESS ${t.progres_ke}`, persenDokumen(t.persen), t.nilai_progres, rgb(1, 1, 0)]] as [string, string, number, RGB][])),
    ["DPP", `${k.dpp_pembilang}/${k.dpp_penyebut}`, t.dpp, ABU_INVOICE],
    ["VAT", `${angkaDokumen(Number(k.ppn_persen))}%`, t.ppn, ABU_INVOICE],
    ["GRAND TOTAL", "", t.nominal, rgb(0.573, 0.816, 0.314)],
  ];
  const rr = 12.72;
  /** Dari garis bawah tabel sampai jabatan penandatangan. */
  const penutup = rr * ringkas.length + 170;

  // Baris dibagi per halaman: yang tidak muat bersama ringkasan dilanjutkan ke halaman berikutnya.
  const KEPALA = 340.2;
  const KEPALA_LANJUT = 64;
  type Lembar = { atas: number; T: number; isi: ((typeof baris)[number] & { y: number })[] };
  const lembar: Lembar[] = [];
  let sisa = baris;
  do {
    const atas = lembar.length ? KEPALA_LANJUT : KEPALA;
    let y = atas + 42.5;
    const isi: Lembar["isi"] = [];
    for (const b of sisa) {
      if (isi.length && y + b.tinggi + 18.7 > LETTER[1] - 40) break;
      isi.push({ ...b, y });
      y += b.tinggi + 22.3;
    }
    let dasar = y - 22.3 + 18.7;
    // Halaman terakhir juga harus memuat ringkasan; bila tidak, satu baris dipindah ke halaman baru.
    if (isi.length === sisa.length && dasar + penutup > LETTER[1] && isi.length > 1) {
      const b = isi.pop()!;
      dasar = b.y - 22.3 + 18.7;
    }
    sisa = sisa.slice(isi.length);
    lembar.push({ atas, T: Math.max(lembar.length ? 0 : 468.4, dasar), isi });
  } while (sisa.length);

  const halaman = lembar.map((l, i) => {
    const h = new Hal(pdf.addPage(LETTER), f);
    if (i) h.t(`INVOICE  ${t.nomor}`, 25, 50, tb);
    if (lembar.length > 1) h.t(`Page ${i + 1} / ${lembar.length}`, 589, i ? 50 : 780, { ...tb, kanan: true });
    return { ...l, h, ujung: i === lembar.length - 1 };
  });
  for (const l of halaman) tabelInvoice(l.h, l.atas, l.T, l.isi, l.ujung ? l.T + rr * ringkas.length + 1.5 : l.T + 1.45);

  /** Kepala kolom, garis, dan isi tabel dari `atas` sampai `T`; bingkai luar diteruskan sampai `E`. */
  function tabelInvoice(h: Hal, atas: number, T: number, isi: Lembar["isi"], E: number) {
    const datar = (x1: number, y: number, x2: number) => h.isi(x1, y, x2, y + 0.7);
    const tegak = (x: number, y1: number, y2: number) => h.isi(x, y1, x + 0.7, y2);
    const atasBingkai = atas === KEPALA ? 135.6 : atas;
    h.isi(23.6, atasBingkai, 25.1, E);
    h.isi(589, atasBingkai, 590.4, E);
    h.isi(23.6, atasBingkai, 590.4, atasBingkai + 1.45);
    h.isi(23.6, T, 590.4, T + 1.45);
    datar(25.1, atas, 589);
    datar(25.1, atas + 22.4, 589);
    datar(407, atas + 11.2, 589);
    for (const x of [81.6, 333.9, 363.3, 406.3, 496.3]) tegak(x, atas + 0.8, T);
    const pusat = { no: 53.6, uraian: 208.5, qty: 349.4, unit: 385.5, harga: 452, total: 543.5 };
    const kt = { ...tb, tengah: true };
    h.t("NO", pusat.no, atas + 14.1, kt);
    h.t("DESCRIPTION", pusat.uraian, atas + 14.1, kt);
    h.t("QTY", pusat.qty, atas + 14.1, kt);
    h.t("UNIT", pusat.unit, atas + 14.1, kt);
    h.t("CURRENT", pusat.harga, atas + 8.9, kt);
    h.t("PRICE UNIT ( Rp )", pusat.harga, atas + 20.1, kt);
    h.t("TOTAL", 544.2, atas + 8.9, kt);
    h.t("(Rp)", pusat.total, atas + 20.1, kt);
    for (const { it, no, y, judul, uraian } of isi) {
      h.t(String(no), pusat.no, y - 0.5, { size: u, tengah: true });
      judul.forEach((b, n) => h.t(b, 83.7, y + n * 11.2, tb));
      uraian.forEach((b, n) => h.t(b, 83.7, y + (judul.length + n) * 11.2, { size: u }));
      h.t(angkaDokumen(it.qty, Number.isInteger(it.qty) ? 0 : 2), pusat.qty, y, { size: u, tengah: true });
      h.t(it.satuan, pusat.unit, y, { size: u, tengah: true });
      h.t("Rp", 412, y, { size: u });
      h.t(angkaDokumen(it.harga_satuan), 492.4, y, { size: u, kanan: true });
      h.t("Rp", 501.5, y, { size: u });
      h.t(angkaDokumen(Math.round(it.qty * it.harga_satuan)), 585.4, y, { size: u, kanan: true });
    }
  }

  kepalaInvoice(halaman[0].h, d);
  const { h, T } = halaman.at(-1)!;
  const E = T + rr * ringkas.length + 1.5;
  /** Garis tipis dokumen asli: 0,7 pt. */
  const datar = (x1: number, y: number, x2: number) => h.isi(x1, y, x2, y + 0.7);

  // Warna ringkasan digambar lebih dulu supaya garis berada di atasnya.
  ringkas.forEach((b, i) => h.isi(334.3, T + 1.45 + i * rr - (i ? 0.65 : 0), 589, T + 0.8 + (i + 1) * rr, b[3]));
  h.isi(23.6, E - 1.5, 590.4, E);
  h.isi(333.6, T, 335, E);
  for (let i = 1; i < ringkas.length; i++) datar(335, T + 0.4 + i * rr, 589);
  h.isi(406.3, T + rr + 1, 407, T + rr * (ringkas.length - 1) + 1);
  h.isi(496.3, T + 1.4, 497, E - 1.4);

  // Ringkasan
  ringkas.forEach(([a, b, n], i) => {
    const y = T + 10 + i * rr;
    if (a === "GRAND TOTAL") h.t(a, 415.9, y, { ...tb, tengah: true });
    else h.t(a, 335.9, y - 0.3, tb);
    if (b) h.t(b, 452.1, y, { ...tb, tengah: true });
    h.t("Rp", 501.8, y, tb);
    h.t(angkaDokumen(n), 585.4, y, { ...tb, kanan: true });
  });

  h.t("Please Transfer to  :", 83.7, E + 30.1, tb);
  blokRekening(h, d, 80.7, E + 37.6, 0.36);
  h.t("Sincerely,", 498.6, E + 68.3, { ...tb, tengah: true });
  gambarCap(h, ttd, 497, E + 70, 76, 73);
  h.t(d.profil.penandatangan_nama ?? "", 498.6, E + 148.2, { ...tb, tengah: true });
  datar(406.6, E + 151.7, 589.8);
  h.t((d.profil.penandatangan_jabatan ?? "").toUpperCase().replace(/^DIREKTUR$/, "DIRECTOR"), 498.6, E + 160.9, { ...tb, tengah: true });
}

function halSurat(pdf: PDFDocument, f: Font, d: DataTagihan, ttd: PDFImage | null) {
  const h = new Hal(pdf.addPage(A4), f);
  const L = 64.3;
  const R = 532.4;
  const k = d.kontrak;
  const t = d.termin;
  const u = 10;
  const j = 12.2;
  const tengah = 298.3;
  kopSurat(h, d);
  h.t(`${d.profil.kota_surat}, ${tanggalSurat(t.tanggal)}`, R, 124.2, { size: u, kanan: true });
  h.t("Nomor", L, 136.6, { size: u });
  h.t(`:  ${t.nomor}`, 141, 136.6, { size: u });
  h.t("Perihal", L, 149.1, { size: u });
  h.t(":  Permohonan Pembayaran", 141, 149.1, { size: u });
  h.t("Kepada Yth.", L, 185.7, { size: u });
  let y = 210.1;
  h.t(k.klien_nama.toUpperCase(), L, y, { size: u, font: f.tebal });
  for (const b of k.klien_alamat.split(/\r?\n/).flatMap((b) => pecahBaris(b, 300, u, f.reg)).slice(0, 4)) {
    y += j;
    h.t(b, L, y, { size: u });
  }
  if (!k.langsung) {
    y += 18.3;
    h.t("No PO", L, y, { size: u });
    h.t(`: ${k.nomor_po}`, 144, y, { size: u });
    y += j;
    h.t("Date Order", L, y, { size: u });
    h.t(`: ${tanggalSurat(k.tanggal_po).replace(/^0/, "")}`, 144, y, { size: u });
  } else if (k.referensi) {
    y += 18.3;
    h.t("Referensi", L, y, { size: u });
    h.t(`: ${k.referensi}`, 144, y, { size: u });
  }
  y += 24.4;
  h.t("Dengan hormat,", L, y, { size: u });
  y += j;
  y = paragrafTebal(
    h,
    [
      ["Sehubungan dengan pelaksanaan pekerjaan ", false],
      [k.pekerjaan, true],
      [", bersama ini kami mengajukan ", false],
      ...((k.langsung
        ? [["permohonan pembayaran", true], [" dengan total nilai sebagai berikut:", false]]
        : [
            [`permohonan pembayaran ${t.retensi ? "retensi " : ""}${persenDokumen(t.persen)}`, true],
            [" dari total nilai kontrak pekerjaan sesuai dengan kesepakatan kerja sama yang telah ditandatangani. Dengan total nilai sebagai berikut:", false],
          ]) as [string, boolean][]),
    ],
    L,
    y,
    R - L,
    u,
    j,
  );
  y += 16.1;
  const nilai = rupiahDokumen(t.nominal);
  const wn = h.t(nilai, tengah, y, { size: 14, font: f.tebal, tengah: true });
  h.isi(tengah - wn / 2, y + 1.6, tengah + wn / 2, y + 2.5);
  y += 13.3;
  for (const b of pecahBaris(`(${terbilangRupiah(t.nominal)})`, R - L, u, f.tebalMiring)) {
    h.t(b, tengah, y, { size: u, font: f.tebalMiring, tengah: true });
    y += j;
  }
  y += 22;
  h.t("Sebagai referensi, kami lampirkan dokumen berikut:", L, y, { size: u });
  (k.langsung ? ["Invoice", "Payment Request", "Payment Receipt", ...(t.ppn > 0 ? ["Faktur Pajak"] : [])] : ["Invoice", "Payment Request", "Payment Receipt", "Faktur Pajak", "Signed PO", "BAPP"]).forEach((s, i) => {
    y += j;
    h.t(`${i + 1}.`, 68.2, y, { size: u });
    h.t(s, 86.2, y, { size: u });
  });
  y += 24.4;
  h.t("Pembayaran dapat di transfer ke rekening berikut:", L, y, { size: u });
  y += 24.4;
  if (d.profil.bank_rekening)
    h.muat(`BANK ${(d.profil.bank_nama ?? "").toUpperCase()} a.n ${titel(d.profil.bank_atas_nama ?? d.profil.nama)} No. Rekening ${d.profil.bank_rekening}`, L, y, R - L, { size: u, font: f.tebal });
  y += 24.4;
  y = paragrafTebal(h, [["Demikian permohonan pembayaran ini kami sampaikan. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.", false]], L, y, R - L, u, j);
  y += 12.3;
  const cx = 447.9;
  h.t("Hormat kami,", cx, y, { size: u, font: f.tebal, tengah: true });
  gambarCap(h, ttd, cx, y + 1.5, 87, 83);
  h.t(d.profil.penandatangan_nama ?? "", cx, y + 89.4, { size: u, font: f.tebal, tengah: true, garisBawah: true });
  h.t(d.profil.penandatangan_jabatan ?? "", cx, y + 101.5, { size: u, font: f.tebal, tengah: true });
  kaki(h, d);
}

function halKwitansi(pdf: PDFDocument, f: Font, d: DataTagihan, ttd: PDFImage | null) {
  const h = new Hal(pdf.addPage(A4), f);
  const L = 69.7;
  const kol = 221.2;
  const w = 527 - kol;
  const u = 12;
  const tb = { size: u, font: f.tebal };
  const t = d.termin;
  const k = d.kontrak;
  kopSurat(h, d);
  const wj = h.t("PAYMENT RECEIPT", 298.3, 137.3, { size: 24, font: f.tebal, tengah: true });
  h.isi(298.3 - wj / 2, 140.1, 298.3 + wj / 2, 141.6);
  const urut = /^(\d+)\//.exec(t.nomor)?.[1] ?? t.nomor;
  const wNo = h.lebar(`No:${urut}`, 20, f.tebal);
  h.t(`No:${urut}`, 298.3 - wNo / 2, 165.6, { size: 20, font: f.tebal });
  // Garis bawah titik-titik di bawah angka, seperti aslinya.
  for (let x = 298.3 + wNo / 2 - h.lebar(urut, 20, f.tebal); x < 298.3 + wNo / 2 - 1; x += 2.88) h.isi(x, 167.9, x + 1.45, 169.2);

  let y = 223.7;
  const label = (a: string) => {
    h.t(a, L, y, tb);
    h.t(":", 206.7, y, tb);
  };
  const isian = (s: string) => {
    for (const b of pecahBaris(s, w, u, f.tebal)) {
      h.t(b, kol, y, tb);
      y += 14.65;
    }
    y += 14.65;
  };
  label("Telah diterima dari");
  isian(k.klien_nama.toUpperCase());
  label("Untuk Pembayaran");
  const kerja = k.pekerjaan.replace(/\s+[–-]\s+Project\s+/i, " - ");
  // Lokasi ditulis di baris sendiri seperti aslinya bila tidak muat sebaris.
  isian(h.lebar(kerja, u, f.tebal) > w ? kerja.replace(/ - /, " -\n") : kerja);
  label("Jumlah Pembayaran");
  const wn = h.t(rupiahDokumen(t.nominal), kol, y, tb);
  h.isi(kol, y + 1.3, kol + wn, y + 2.2);
  y += 16.9;
  for (const b of pecahBaris(`(${terbilangRupiah(t.nominal)})`, w, u, f.tebalMiring)) {
    h.t(b, kol, y, { size: u, font: f.tebalMiring });
    y += 14.65;
  }
  y = Math.max(406.1, y + 40);
  h.t("Pembayaran dapat ditransfer ke rekening:", L, y, tb);
  blokRekening(h, d, 69.8, y + 3.2, 0.475);
  y += 147.2;
  const cx = 448;
  h.t(`${d.profil.kota_surat}, ${tanggalSurat(t.tanggal)}`, cx, y, { ...tb, tengah: true });
  gambarCap(h, ttd, cx + 4, y + 5, 84, 78);
  h.t(d.profil.penandatangan_nama ?? "", cx, y + 87.8, { ...tb, tengah: true, garisBawah: true });
  h.t(d.profil.penandatangan_jabatan ?? "", cx, y + 102.5, { ...tb, tengah: true });
  kaki(h, d);
}

/** Paragraf rata kanan-kiri dengan potongan tebal; mengembalikan y setelah paragraf. */
function paragrafTebal(h: Hal, potong: [string, boolean][], x: number, y: number, w: number, size: number, jarak = size * 1.45) {
  type Kata = { s: string; font: PDFFont; w: number; rapat: boolean };
  // `rapat`: tidak ada spasi sebelum kata ini (mis. koma yang menempel ke kata tebal sebelumnya).
  const kata: Kata[] = [];
  let adaSpasi = true;
  for (const [s, tebal] of potong) {
    const font = tebal ? h.f.tebal : h.f.reg;
    for (const p of s.split(/(\s+)/).filter((q) => q.length)) {
      if (/^\s+$/.test(p)) {
        adaSpasi = true;
        continue;
      }
      kata.push({ s: p, font, w: h.lebar(p, size, font), rapat: !adaSpasi && kata.length > 0 });
      adaSpasi = false;
    }
  }
  const spasi = h.lebar(" ", size);
  const baris: Kata[][] = [[]];
  let lebar = 0;
  for (const k of kata) {
    const tambah = (baris.at(-1)!.length && !k.rapat ? spasi : 0) + k.w;
    // Kelebihan sampai 4 pt dirapatkan di spasi, seperti pengolah kata.
    if (lebar + tambah > w + 4 && baris.at(-1)!.length) {
      baris.push([]);
      lebar = 0;
      k.rapat = false;
    }
    lebar += (baris.at(-1)!.length && !k.rapat ? spasi : 0) + k.w;
    baris.at(-1)!.push(k);
  }
  baris.forEach((bs, i) => {
    const celah = bs.filter((k, n) => n > 0 && !k.rapat).length;
    const isi = bs.reduce((n, k, idx) => n + k.w + (idx > 0 && !k.rapat ? spasi : 0), 0);
    const ekstra = celah && (i < baris.length - 1 || isi > w) ? (w - isi) / celah : 0;
    let cx = x;
    bs.forEach((k, n) => {
      if (n > 0 && !k.rapat) cx += spasi + ekstra;
      h.t(k.s, cx, y, { size, font: k.font });
      cx += k.w;
    });
    y += jarak;
  });
  return y;
}

function titel(s: string) {
  return s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/^Pt\b/, "PT.").replace(/^Pt\.\s*/, "PT. ");
}

// ---------------------------------------------------------------------
// API
// ---------------------------------------------------------------------

function dariBase64(b64: string) {
  const biner = atob(b64);
  const out = new Uint8Array(biner.length);
  for (let i = 0; i < biner.length; i++) out[i] = biner.charCodeAt(i);
  return out;
}

let cacheFont: Uint8Array[] | null = null;

/** Dokumen memakai Carlito (setara Calibri, seperti dokumen asli); Helvetica bila gagal dimuat. */
export async function siapkan() {
  const pdf = await PDFDocument.create();
  try {
    pdf.registerFontkit(fontkit);
    cacheFont ??= [CARLITO_REGULAR, CARLITO_BOLD, CARLITO_ITALIC, CARLITO_BOLDITALIC, CALADEA_BOLD, CALADEA_REGULAR].map(dariBase64);
    const [reg, tebal, miring, tebalMiring, serif, serifReg] = await Promise.all(cacheFont.map((b) => pdf.embedFont(b)));
    return { pdf, f: { reg, tebal, miring, tebalMiring, serif, serifReg } satisfies Font };
  } catch {
    const f: Font = {
      reg: await pdf.embedFont(StandardFonts.Helvetica),
      tebal: await pdf.embedFont(StandardFonts.HelveticaBold),
      miring: await pdf.embedFont(StandardFonts.HelveticaOblique),
      tebalMiring: await pdf.embedFont(StandardFonts.HelveticaBoldOblique),
      serif: await pdf.embedFont(StandardFonts.TimesRomanBold),
      serifReg: await pdf.embedFont(StandardFonts.TimesRoman),
    };
    return { pdf, f };
  }
}

export async function gambarTtd(pdf: PDFDocument, isi: Uint8Array | null) {
  if (!isi) return null;
  try {
    return isi[0] === 0x89 ? await pdf.embedPng(isi) : await pdf.embedJpg(isi);
  } catch {
    return null;
  }
}

async function tambahDokumen(pdf: PDFDocument, f: Font, d: DataTagihan, jenis: JenisDokumen, ttd: PDFImage | null) {
  if (jenis === "invoice") halInvoice(pdf, f, d, ttd);
  else if (jenis === "surat") halSurat(pdf, f, d, ttd);
  else halKwitansi(pdf, f, d, ttd);
}

export async function buatDokumen(d: DataTagihan, jenis: JenisDokumen): Promise<Uint8Array> {
  const { pdf, f } = await siapkan();
  pdf.setTitle(`${judulDokumen(jenis)} ${d.termin.nomor}`);
  pdf.setAuthor(d.profil.nama);
  await tambahDokumen(pdf, f, d, jenis, await gambarTtd(pdf, d.ttd));
  return pdf.save();
}

export function judulDokumen(j: JenisDokumen) {
  return { invoice: "Invoice", surat: "Surat Permohonan Pembayaran", kwitansi: "Payment Receipt" }[j];
}

/** Tempel berkas arsip (PDF atau gambar) sebagai halaman. Berkas rusak dilewati dan dicatat. */
async function tempel(pdf: PDFDocument, l: Lampiran, catatan: string[]) {
  try {
    if (l.mime === "application/pdf") {
      const src = await PDFDocument.load(l.isi, { ignoreEncryption: true });
      const hal = await pdf.copyPages(src, src.getPageIndices());
      hal.forEach((p) => pdf.addPage(p));
      return;
    }
    const img = l.mime === "image/png" ? await pdf.embedPng(l.isi) : await pdf.embedJpg(l.isi);
    const [W, H] = img.width > img.height ? A4L : A4;
    const p = pdf.addPage([W, H]);
    const s = Math.min((W - 40) / img.width, (H - 40) / img.height);
    p.drawImage(img, { x: (W - img.width * s) / 2, y: (H - img.height * s) / 2, width: img.width * s, height: img.height * s });
  } catch {
    catatan.push(l.judul);
  }
}

/**
 * Paket pengajuan pembayaran: Invoice, Surat Permohonan, Payment Receipt, Faktur Pajak,
 * PO bertanda tangan, lalu BAPP + lembar progres bertanda tangan. Dokumen berformat klien
 * diambil dari arsip apa adanya, tidak dibuat ulang.
 */
export async function buatPaket(
  d: DataTagihan,
  arsip: { faktur: Lampiran[]; po: Lampiran[]; bapp: Lampiran[]; lain: Lampiran[] },
): Promise<{ pdf: Uint8Array; dilewati: string[] }> {
  const { pdf, f } = await siapkan();
  pdf.setTitle(`Payment Request ${d.termin.nomor} - ${d.kontrak.klien_nama}`);
  pdf.setAuthor(d.profil.nama);
  const ttd = await gambarTtd(pdf, d.ttd);
  const dilewati: string[] = [];
  await tambahDokumen(pdf, f, d, "invoice", ttd);
  await tambahDokumen(pdf, f, d, "surat", ttd);
  await tambahDokumen(pdf, f, d, "kwitansi", ttd);
  for (const l of arsip.faktur) await tempel(pdf, l, dilewati);
  for (const l of arsip.po) await tempel(pdf, l, dilewati);
  for (const l of arsip.bapp) await tempel(pdf, l, dilewati);
  for (const l of arsip.lain) await tempel(pdf, l, dilewati);
  return { pdf: await pdf.save(), dilewati };
}
