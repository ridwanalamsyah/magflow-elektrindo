import { LOGO_BIRU, LOGO_MERAH, LOGO_VIEWBOX, LOGO_WARNA } from "@/components/logo";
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
export const HITAM = rgb(0.08, 0.08, 0.1);
export const ABU = rgb(0.4, 0.4, 0.45);
export const GARIS = rgb(0.15, 0.15, 0.18);
const KUNING = rgb(1, 0.96, 0.45);
const HIJAU = rgb(0.6, 0.82, 0.45);
export const ABU_MUDA = rgb(0.9, 0.9, 0.92);

export interface Font {
  reg: PDFFont;
  tebal: PDFFont;
  miring: PDFFont;
  tebalMiring: PDFFont;
  serif: PDFFont;
}

/** Helvetica standar hanya WinAnsi: ganti karakter lain agar PDF tidak gagal dibuat. */
function aman(f: PDFFont, s: string): string {
  let out = "";
  for (const ch of s.replace(/\t/g, " ")) {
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

/** Logo Magflow (vektor yang sama dengan public/logo.svg) dengan tulisan MAGFLOW di bawahnya, seperti kop asli. */
function logo(h: Hal, x: number, y: number, skala: number) {
  const yy = h.h - y;
  for (const d of LOGO_BIRU) h.p.drawSvgPath(d, { x, y: yy, scale: skala, color: warnaHex(LOGO_WARNA.biru) });
  for (const d of LOGO_MERAH) h.p.drawSvgPath(d, { x, y: yy, scale: skala, color: warnaHex(LOGO_WARNA.merah) });
  const tinggi = Number(LOGO_VIEWBOX.split(" ")[3]) * skala;
  h.t("MAGFLOW", x + 92 * skala, y + tinggi + 30 * skala, { size: 30 * skala, font: h.f.serif, tengah: true });
}

function warnaHex(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** Kop surat gaya surat resmi (tengah, garis tebal). Mengembalikan y di bawah kop. */
export function kopSurat(h: Hal, d: { profil: Profil }) {
  const W = h.p.getWidth();
  logo(h, 52, 34, 0.46);
  const cx = W / 2 + 60;
  h.t(d.profil.nama, cx, 56, { size: 15, font: h.f.tebal, tengah: true });
  if (d.profil.tagline) h.t(d.profil.tagline, cx, 74, { size: 10.5, tengah: true });
  if (d.profil.alamat) h.t(d.profil.alamat, cx, 89, { size: 8.5, tengah: true });
  const kontak = [d.profil.email && `Email: ${d.profil.email}`, d.profil.telepon && `Telp: ${d.profil.telepon}`].filter(Boolean).join("  ·  ");
  if (kontak) h.t(kontak, cx, 102, { size: 8.5, tengah: true });
  h.garis(40, 114, W - 40, 114, 2.2);
  return 132;
}

export function kaki(h: Hal, d: { profil: Profil }) {
  if (!d.profil.workshop) return;
  const W = h.p.getWidth();
  h.garis(40, h.h - 38, W - 40, h.h - 38, 0.5, ABU);
  h.t(`Workshop : ${d.profil.workshop}`, 40, h.h - 28, { size: 7, warna: ABU });
}

function blokRekening(h: Hal, d: DataTagihan, x: number, y: number) {
  if (!d.profil.bank_rekening) return y;
  h.t(`${d.profil.bank_nama ?? "Bank"}  ${d.profil.bank_rekening}`, x, y, { size: 13, font: h.f.tebal });
  y += 17;
  if (d.profil.bank_atas_nama) h.t(d.profil.bank_atas_nama, x, y, { size: 10, font: h.f.serif });
  y += 13;
  if (d.profil.bank_cabang) h.t(d.profil.bank_cabang.toUpperCase(), x, y, { size: 10, font: h.f.serif });
  return y + 13;
}

/** Tanda tangan penandatangan perusahaan (gambar cap + ttd bila ada). */
export function blokTtd(h: Hal, d: { profil: Profil }, ttd: PDFImage | null, cx: number, y: number, o: { garisBawahNama?: boolean; garisPanjang?: boolean; ukuran?: number } = {}) {
  const w = o.ukuran ?? 92;
  if (ttd) h.gambar(ttd, cx - w / 2, y, w);
  const yNama = y + w + 6;
  const nama = d.profil.penandatangan_nama ?? "";
  h.t(nama, cx, yNama, { size: 9.5, font: h.f.tebal, tengah: true, garisBawah: o.garisBawahNama });
  if (o.garisPanjang) h.garis(cx - 125, yNama + 4, cx + 125, yNama + 4, 0.8);
  h.t(o.garisPanjang ? (d.profil.penandatangan_jabatan ?? "").toUpperCase() : (d.profil.penandatangan_jabatan ?? ""), cx, yNama + 15, { size: 9.5, font: h.f.tebal, tengah: true });
}

// ---------------------------------------------------------------------
// Dokumen
// ---------------------------------------------------------------------

function halInvoice(pdf: PDFDocument, f: Font, d: DataTagihan, ttd: PDFImage | null) {
  const h = new Hal(pdf.addPage(A4), f);
  const W = A4[0];
  const L = 34;
  const R = W - 34;
  const k = d.kontrak;
  const t = d.termin;

  // Kop
  logo(h, 62, 44, 0.52);
  h.t(d.profil.nama, 300, 78, { size: 14, font: f.tebal });
  if (d.profil.tagline) h.t("ELECTRICAL SERVICE AND MAINTENANCE", 300, 96, { size: 8.5, font: f.tebal });
  if (d.profil.alamat) h.t(d.profil.alamat, 300, 113, { size: 7.5, font: f.tebal });
  if (d.profil.email) h.t(`Email : ${d.profil.email}`, 300, 126, { size: 7.5, font: f.tebal });

  // Judul
  const yJ = 150;
  h.kotak(L, yJ, R - L, 100);
  h.t("INVOICE", W / 2, yJ + 30, { size: 10, font: f.tebal, tengah: true, garisBawah: true });
  h.t(k.judul.toUpperCase(), W / 2, yJ + 57, { size: 7.5, font: f.tebal, tengah: true });

  // Bill to & meta
  const yB = yJ + 100;
  const tengah = L + (R - L) * 0.495;
  const rb = 15;
  const meta: [string, string][] = [
    ["Invoice No.", t.nomor],
    ["Invoice Date", tanggalInvoice(t.tanggal)],
    ["SPK/PO/WO No.", k.nomor_po],
    ["Ref No.", ""],
    ["SPK/PO/WO Date", tanggalInvoice(k.tanggal_po)],
    ["Ship Date", "-"],
    ["Ship Via", "-"],
    ["", ""],
    ["", ""],
  ];
  const tinggiB = rb * meta.length;
  h.kotak(L, yB, R - L, tinggiB);
  h.garis(tengah, yB, tengah, yB + tinggiB);
  h.garis(L, yB + rb, tengah, yB + rb);
  h.t("Bill To", (L + tengah) / 2, yB + 11, { size: 7.5, font: f.tebal, tengah: true });
  const kol = tengah + 108;
  meta.forEach(([a, b], i) => {
    const y = yB + i * rb;
    if (i > 0) h.garis(tengah, y, R, y, 0.5);
    if (a) {
      h.t(a, tengah + 4, y + 11, { size: 7.5, font: f.tebal });
      h.t(":", kol, y + 11, { size: 7.5, font: f.tebal });
      h.t(b, kol + 4, y + 11, { size: 7.5 });
    }
  });
  h.garis(kol, yB, kol, yB + rb * 7, 0.5);
  let yk = yB + rb + 11;
  h.t(`Acc -  ${k.klien_nama.toUpperCase()}`, L + 2, yk, { size: 7.5, font: f.tebal });
  yk += 22;
  for (const b of k.klien_alamat.split(/\r?\n/).slice(0, 4)) {
    h.t(b, L + 44, yk, { size: 7.5, font: f.tebal });
    yk += 13;
  }
  if (k.kontak_nama) h.t(`CP         :  ${k.kontak_nama}`, L + 2, yB + rb * 7 + 11, { size: 7.5, font: f.tebal });
  if (k.kontak_hp) h.t(`Phone    :  ${k.kontak_hp}`, L + 2, yB + rb * 8 + 11, { size: 7.5, font: f.tebal });

  // Tabel item
  const yT = yB + tinggiB;
  const c = [L, L + 46, L + 285, L + 318, L + 356, L + 444, R];
  h.kotak(L, yT, R - L, 30);
  for (const x of c.slice(1, -1)) h.garis(x, yT, x, yT + 30);
  h.garis(c[4], yT + 15, R, yT + 15, 0.5);
  h.t("NO", (c[0] + c[1]) / 2, yT + 19, { size: 7.5, font: f.tebal, tengah: true });
  h.t("DESCRIPTION", (c[1] + c[2]) / 2, yT + 19, { size: 7.5, font: f.tebal, tengah: true });
  h.t("QTY", (c[2] + c[3]) / 2, yT + 19, { size: 7.5, font: f.tebal, tengah: true });
  h.t("UNIT", (c[3] + c[4]) / 2, yT + 19, { size: 7.5, font: f.tebal, tengah: true });
  h.t("CURRENT", (c[4] + c[5]) / 2, yT + 11, { size: 7.5, font: f.tebal, tengah: true });
  h.t("PRICE UNIT ( Rp )", (c[4] + c[5]) / 2, yT + 26, { size: 7.5, font: f.tebal, tengah: true });
  h.t("TOTAL", (c[5] + c[6]) / 2, yT + 11, { size: 7.5, font: f.tebal, tengah: true });
  h.t("(Rp)", (c[5] + c[6]) / 2, yT + 26, { size: 7.5, font: f.tebal, tengah: true });

  let y = yT + 30 + 16;
  const yIsi = yT + 30;
  d.item.forEach((it, i) => {
    h.t(String(i + 1), (c[0] + c[1]) / 2, y, { size: 7.5, tengah: true });
    h.t(it.judul.toUpperCase(), c[1] + 4, y, { size: 7.5, font: f.tebal });
    let yy = y + 12;
    if (it.uraian) yy = h.bungkus(it.uraian, c[1] + 4, yy, c[2] - c[1] - 8, { size: 7.5, jarak: 11 });
    h.t(angkaDokumen(it.qty, Number.isInteger(it.qty) ? 0 : 2), (c[2] + c[3]) / 2, y, { size: 7.5, tengah: true });
    h.t(it.satuan, (c[3] + c[4]) / 2, y, { size: 7.5, tengah: true });
    h.t("Rp", c[4] + 4, y, { size: 7.5 });
    h.t(angkaDokumen(it.harga_satuan), c[5] - 4, y, { size: 7.5, kanan: true });
    h.t("Rp", c[5] + 4, y, { size: 7.5 });
    h.t(angkaDokumen(Math.round(it.qty * it.harga_satuan)), R - 4, y, { size: 7.5, kanan: true });
    y = Math.max(yy, y + 12) + 12;
  });
  const yRingkas = Math.max(y, yIsi + 140);
  h.kotak(L, yIsi, R - L, yRingkas - yIsi);
  for (const x of c.slice(1, -1)) h.garis(x, yIsi, x, yRingkas);

  // Ringkasan
  const total = d.item.reduce((n, i) => n + Math.round(i.qty * i.harga_satuan), 0);
  const rr = 15;
  const ringkas: [string, string, number, RGB | undefined, boolean][] = [
    ["TOTAL", "", total, ABU_MUDA, false],
    [`PROGRESS ${t.progres_ke}`, persenDokumen(t.persen), t.nilai_progres, KUNING, true],
    ["DPP", `${k.dpp_pembilang}/${k.dpp_penyebut}`, t.dpp, undefined, false],
    ["VAT", `${angkaDokumen(Number(k.ppn_persen))}%`, t.ppn, undefined, false],
    ["GRAND TOTAL", "", t.nominal, HIJAU, false],
  ];
  const xa = c[2];
  const xRp = c[5];
  h.kotak(L, yRingkas, R - L, rr * ringkas.length);
  ringkas.forEach(([a, b, n, warna, sorot], i) => {
    const yy = yRingkas + i * rr;
    if (warna) h.kotak(xa, yy, R - xa, rr, { isi: warna, garis: null });
    h.garis(xa, yy, R, yy, 0.5);
    if (a === "GRAND TOTAL") h.t(a, (xa + xRp) / 2, yy + 11, { size: 7.5, font: f.tebal, tengah: true });
    else h.t(a, xa + 3, yy + 11, { size: 7.5, font: f.tebal, warna: sorot ? rgb(0.75, 0.1, 0.1) : HITAM });
    if (b) h.t(b, (c[3] + c[5]) / 2 + 10, yy + 11, { size: 7.5, font: f.tebal, tengah: true, warna: sorot ? rgb(0.75, 0.1, 0.1) : HITAM });
    h.t("Rp", xRp + 4, yy + 11, { size: 7.5, font: f.tebal });
    h.t(angkaDokumen(n), R - 4, yy + 11, { size: 7.5, font: f.tebal, kanan: true, warna: sorot ? rgb(0.75, 0.1, 0.1) : HITAM });
  });
  h.garis(xa, yRingkas, xa, yRingkas + rr * ringkas.length);
  h.garis(xRp, yRingkas, xRp, yRingkas + rr * ringkas.length);
  const yAkhir = yRingkas + rr * ringkas.length;

  h.t("Please Transfer to  :", L + 80, yAkhir + 42, { size: 8, font: f.tebal });
  blokRekening(h, d, L + 80, yAkhir + 70);
  h.t("Sincerely,", R - 125, yAkhir + 70, { size: 8, font: f.tebal, tengah: true });
  blokTtd(h, d, ttd, R - 125, yAkhir + 80, { garisPanjang: true });
}

function halSurat(pdf: PDFDocument, f: Font, d: DataTagihan, ttd: PDFImage | null) {
  const h = new Hal(pdf.addPage(A4), f);
  const W = A4[0];
  const L = 88;
  const R = W - 80;
  const k = d.kontrak;
  const t = d.termin;
  let y = kopSurat(h, d) + 22;
  h.t(`${d.profil.kota_surat}, ${tanggalSurat(t.tanggal)}`, R, y, { size: 10, kanan: true });
  y += 18;
  h.t("Nomor", L, y, { size: 10 });
  h.t(`:  ${t.nomor}`, L + 80, y, { size: 10 });
  y += 15;
  h.t("Perihal", L, y, { size: 10 });
  h.t(":  Permohonan Pembayaran", L + 80, y, { size: 10 });
  y += 26;
  h.t("Kepada Yth.", L, y, { size: 10 });
  y += 20;
  h.t(k.klien_nama.toUpperCase(), L, y, { size: 10, font: f.tebal });
  for (const b of k.klien_alamat.split(/\r?\n/).slice(0, 4)) {
    y += 15;
    h.t(b, L, y, { size: 10 });
  }
  y += 24;
  h.t("No PO", L, y, { size: 10 });
  h.t(`: ${k.nomor_po}`, L + 95, y, { size: 10 });
  y += 15;
  h.t("Date Order", L, y, { size: 10 });
  h.t(`: ${tanggalSurat(k.tanggal_po).replace(/^0/, "")}`, L + 95, y, { size: 10 });
  y += 22;
  h.t("Dengan hormat,", L, y, { size: 10 });
  y += 15;
  y = paragrafTebal(
    h,
    [
      ["Sehubungan dengan pelaksanaan pekerjaan ", false],
      [k.pekerjaan, true],
      [", bersama ini kami mengajukan ", false],
      [`permohonan pembayaran ${persenDokumen(t.persen)}`, true],
      [" dari total nilai kontrak pekerjaan sesuai dengan kesepakatan kerja sama yang telah ditandatangani. Dengan total nilai sebagai berikut:", false],
    ],
    L,
    y,
    R - L,
    10,
  );
  y += 22;
  h.t(rupiahDokumen(t.nominal), W / 2, y, { size: 14, font: f.tebal, tengah: true, garisBawah: true });
  y += 18;
  for (const b of pecahBaris(`(${terbilangRupiah(t.nominal)})`, R - L, 9.5, f.tebalMiring)) {
    h.t(b, W / 2, y, { size: 9.5, font: f.tebalMiring, tengah: true });
    y += 13;
  }
  y += 20;
  h.t("Sebagai referensi, kami lampirkan dokumen berikut:", L, y, { size: 10 });
  ["Invoice", "Payment Request", "Payment Receipt", "Faktur Pajak", "Signed PO", "BAPP"].forEach((s, i) => {
    y += 13;
    h.t(`${i + 1}.   ${s}`, L + 6, y, { size: 10 });
  });
  y += 22;
  h.t("Pembayaran dapat di transfer ke rekening berikut:", L, y, { size: 10 });
  y += 20;
  if (d.profil.bank_rekening)
    h.t(`BANK ${(d.profil.bank_nama ?? "").toUpperCase()} a.n ${titel(d.profil.bank_atas_nama ?? d.profil.nama)} No. Rekening ${d.profil.bank_rekening}`, L, y, { size: 10, font: f.tebal });
  y += 22;
  y = h.bungkus("Demikian permohonan pembayaran ini kami sampaikan. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.", L, y, R - L, { size: 10, jarak: 15 });
  y += 16;
  const cx = R - 70;
  h.t("Hormat kami,", cx, y, { size: 10, font: f.tebal, tengah: true });
  blokTtd(h, d, ttd, cx, y + 4, { garisBawahNama: true, ukuran: 76 });
  kaki(h, d);
}

function halKwitansi(pdf: PDFDocument, f: Font, d: DataTagihan, ttd: PDFImage | null) {
  const h = new Hal(pdf.addPage(A4), f);
  const W = A4[0];
  const L = 96;
  const t = d.termin;
  const k = d.kontrak;
  let y = kopSurat(h, d) + 50;
  h.t("PAYMENT RECEIPT", W / 2, y, { size: 22, font: f.tebal, tengah: true, garisBawah: true });
  y += 30;
  const urut = /^(\d+)\//.exec(t.nomor)?.[1] ?? t.nomor;
  h.t(`No:${urut}`, W / 2, y, { size: 16, font: f.tebal, tengah: true });
  y += 80;
  const kol = L + 190;
  const baris = (a: string, b: string, gaya?: { garisBawah?: boolean }) => {
    h.t(a, L, y, { size: 11, font: f.tebal });
    h.t(":", kol - 12, y, { size: 11, font: f.tebal });
    const lines = pecahBaris(b, W - kol - 70, 11, f.tebal);
    lines.forEach((ln, i) => h.t(ln, kol, y + i * 15, { size: 11, font: f.tebal, garisBawah: gaya?.garisBawah && i === 0 }));
    y += lines.length * 15;
  };
  baris("Telah diterima dari", k.klien_nama.toUpperCase());
  y += 22;
  baris("Untuk Pembayaran", k.pekerjaan.replace(/\s+[–-]\s+Project\s+/i, " - "));
  y += 22;
  baris("Jumlah Pembayaran", rupiahDokumen(t.nominal), { garisBawah: true });
  for (const ln of pecahBaris(`(${terbilangRupiah(t.nominal)})`, W - kol - 70, 11, f.tebalMiring)) {
    h.t(ln, kol, y, { size: 11, font: f.tebalMiring });
    y += 15;
  }
  y += 80;
  h.t("Pembayaran dapat ditransfer ke rekening:", L, y, { size: 11, font: f.tebal });
  blokRekening(h, d, L, y + 30);
  y += 110;
  const cx = W - 150;
  h.t(`${d.profil.kota_surat}, ${tanggalSurat(t.tanggal)}`, cx, y, { size: 11, font: f.tebal, tengah: true });
  blokTtd(h, d, ttd, cx, y + 6, { garisBawahNama: true });
  kaki(h, d);
}

/** Paragraf rata kiri dengan potongan tebal; mengembalikan y setelah paragraf. */
function paragrafTebal(h: Hal, potong: [string, boolean][], x: number, y: number, w: number, size: number) {
  const jarak = size * 1.45;
  const kata: { s: string; tebal: boolean }[] = [];
  for (const [s, tebal] of potong) {
    const bagian = s.split(/(\s+)/).filter((p) => p.length);
    for (const p of bagian) kata.push({ s: /^\s+$/.test(p) ? " " : p, tebal });
  }
  // Kata dengan gaya sama digabung jadi satu teks agar spasi tidak bergeser di penampil
  // yang mengganti Helvetica dengan font lain.
  let cx = x;
  let run: { s: string; font: PDFFont; x: number } | null = null;
  const tulis = () => {
    if (run) h.t(run.s.trimEnd(), run.x, y, { size, font: run.font });
    run = null;
  };
  for (const k of kata) {
    const font = k.tebal ? h.f.tebal : h.f.reg;
    const lw = h.lebar(k.s, size, font);
    if (k.s === " ") {
      if (cx > x) {
        cx += lw;
        if (run) run.s += " ";
      }
      continue;
    }
    if (cx + lw > x + w && cx > x) {
      tulis();
      y += jarak;
      cx = x;
    }
    if (run && run.font === font) run.s += k.s;
    else {
      tulis();
      run = { s: k.s, font, x: cx };
    }
    cx += lw;
  }
  tulis();
  return y + jarak;
}

function titel(s: string) {
  return s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/^Pt\b/, "PT.").replace(/^Pt\.\s*/, "PT. ");
}

// ---------------------------------------------------------------------
// API
// ---------------------------------------------------------------------

export async function siapkan() {
  const pdf = await PDFDocument.create();
  const f: Font = {
    reg: await pdf.embedFont(StandardFonts.Helvetica),
    tebal: await pdf.embedFont(StandardFonts.HelveticaBold),
    miring: await pdf.embedFont(StandardFonts.HelveticaOblique),
    tebalMiring: await pdf.embedFont(StandardFonts.HelveticaBoldOblique),
    serif: await pdf.embedFont(StandardFonts.TimesRomanBold),
  };
  return { pdf, f };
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
