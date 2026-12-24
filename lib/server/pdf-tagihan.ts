import { LOGO_BIRU, LOGO_MERAH, LOGO_VIEWBOX } from "@/components/logo";
import fontkit from "@pdf-lib/fontkit";
import { CARLITO_BOLD, CARLITO_BOLDITALIC, CARLITO_ITALIC, CARLITO_REGULAR } from "@/lib/server/font-carlito";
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
export const KUNING = rgb(1, 0.96, 0.45);
export const HIJAU = rgb(0.6, 0.82, 0.45);
export const ABU_MUDA = rgb(0.9, 0.9, 0.92);

export interface Font {
  reg: PDFFont;
  tebal: PDFFont;
  miring: PDFFont;
  tebalMiring: PDFFont;
  /** Serif tebal untuk tulisan MAGFLOW & rekening, seperti kop asli. */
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
/** Warna logo di dokumen cetak mengikuti kop asli (biru & merah terang), bukan warna situs. */
const LOGO_DOKUMEN = { biru: "#0707EC", merah: "#E91011" };

function logo(h: Hal, x: number, y: number, skala: number) {
  const yy = h.h - y;
  for (const d of LOGO_BIRU) h.p.drawSvgPath(d, { x, y: yy, scale: skala, color: warnaHex(LOGO_DOKUMEN.biru) });
  for (const d of LOGO_MERAH) h.p.drawSvgPath(d, { x, y: yy, scale: skala, color: warnaHex(LOGO_DOKUMEN.merah) });
  const tinggi = Number(LOGO_VIEWBOX.split(" ")[3]) * skala;
  h.t("MAGFLOW", x + 58 * skala, y + tinggi + 26 * skala, { size: 25 * skala, font: h.f.serif, tengah: true });
}

function warnaHex(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** Kop surat gaya surat resmi (tengah, garis tebal). Mengembalikan y di bawah kop. */
export function kopSurat(h: Hal, d: { profil: Profil }) {
  const W = h.p.getWidth();
  logo(h, 58, 26, 0.53);
  const cx = W / 2 + 74;
  h.t(d.profil.nama, cx, 44, { size: 16, font: h.f.tebal, tengah: true });
  if (d.profil.tagline) h.t(d.profil.tagline, cx, 59, { size: 11.5, tengah: true });
  if (d.profil.alamat) h.t(d.profil.alamat, cx, 72, { size: 9, tengah: true });
  const kontak = [d.profil.email && `Email: ${d.profil.email}`, d.profil.telepon && `Telp: ${d.profil.telepon}`].filter(Boolean).join("   ");
  if (kontak) h.t(kontak, cx, 84, { size: 9, tengah: true });
  h.garis(40, 101, W - 28, 101, 2.4);
  return 112;
}

export function kaki(h: Hal, d: { profil: Profil }) {
  if (!d.profil.workshop) return;
  const W = h.p.getWidth();
  h.garis(36, h.h - 52, W - 36, h.h - 52, 0.5, ABU);
  h.t(`Workshop : ${d.profil.workshop}`, 36, h.h - 43, { size: 7, font: h.f.serifReg, warna: ABU });
}

function blokRekening(h: Hal, d: DataTagihan, x: number, y: number) {
  if (!d.profil.bank_rekening) return y;
  const bank = (d.profil.bank_nama ?? "Bank").toUpperCase();
  const wb = h.t(bank, x, y, { size: 15, font: h.f.tebalMiring, warna: rgb(0.05, 0.1, 0.35) });
  h.t(d.profil.bank_rekening, x + wb + 8, y - 1, { size: 11, font: h.f.serif });
  y += 18;
  if (d.profil.bank_atas_nama) h.t(d.profil.bank_atas_nama.toUpperCase(), x, y, { size: 9, font: h.f.serif });
  y += 12;
  if (d.profil.bank_cabang) h.t(d.profil.bank_cabang.toUpperCase(), x, y, { size: 9, font: h.f.serif });
  return y + 12;
}

/** Tanda tangan penandatangan perusahaan (gambar cap + ttd bila ada). */
export function blokTtd(h: Hal, d: { profil: Profil }, ttd: PDFImage | null, cx: number, y: number, o: { garisBawahNama?: boolean; garisPanjang?: boolean; ukuran?: number } = {}) {
  const w = o.ukuran ?? 80;
  // Ruang tanda tangan tetap sama tinggi walau gambar cap berbeda rasio.
  const tinggi = w * 0.86;
  if (ttd) {
    const hh = (ttd.height / ttd.width) * w;
    const skala = hh > tinggi ? tinggi / hh : 1;
    h.gambar(ttd, cx - (w * skala) / 2, y + (tinggi - hh * skala) / 2, w * skala);
  }
  const yNama = y + tinggi + 8;
  const nama = d.profil.penandatangan_nama ?? "";
  const ukuranHuruf = o.garisPanjang ? 8.6 : 10;
  h.t(nama, cx, yNama, { size: ukuranHuruf, font: h.f.tebal, tengah: true, garisBawah: o.garisBawahNama });
  if (o.garisPanjang) h.garis(cx - 89, yNama + 5, cx + 89, yNama + 5, 0.8);
  const jabatan = d.profil.penandatangan_jabatan ?? "";
  h.t(o.garisPanjang ? jabatan.toUpperCase().replace(/^DIREKTUR$/, "DIRECTOR") : jabatan, cx, yNama + (o.garisPanjang ? 14 : 13), { size: ukuranHuruf, font: h.f.tebal, tengah: true });
}

// ---------------------------------------------------------------------
// Dokumen
// ---------------------------------------------------------------------

/** Kop invoice asli: logo kiri, identitas perusahaan rata kiri di sebelahnya. Mengembalikan y kotak judul. */
export function kopInvoice(h: Hal, d: { profil: Profil }) {
  const f = h.f;
  logo(h, 98, 60, 0.53);
  h.t(d.profil.nama, 295, 79, { size: 13.5, font: f.tebal });
  h.t("ELECTRICAL SERVICE AND MAINTENANCE", 295, 95, { size: 9, font: f.tebal });
  if (d.profil.alamat) h.t(d.profil.alamat, 295, 110, { size: 7.6, font: f.tebal });
  if (d.profil.email) h.t(`Email : ${d.profil.email}`, 295, 122, { size: 7.6, font: f.tebal });
  return 144;
}

function halInvoice(pdf: PDFDocument, f: Font, d: DataTagihan, ttd: PDFImage | null) {
  const h = new Hal(pdf.addPage(A4), f);
  const W = A4[0];
  const L = 24;
  const R = W - 22;
  const k = d.kontrak;
  const t = d.termin;
  const ukuran = 8.6;
  const tb = { size: ukuran, font: f.tebal };

  kopInvoice(h, d);

  // Judul
  const yJ = 144;
  const tinggiJ = 96;
  h.kotak(L, yJ, R - L, tinggiJ, { tebal: 1.1 });
  h.t("INVOICE", W / 2, yJ + 34, { size: 9.5, font: f.tebal, tengah: true, garisBawah: true });
  h.t(k.judul.toUpperCase(), W / 2, yJ + 56, { size: 7.6, font: f.tebal, tengah: true });

  // Bill to & meta
  const yB = yJ + tinggiJ;
  const tengah = 294;
  const kol = 392;
  const rb = 13.5;
  const meta: [string, string][] = [
    ["Invoice No.", t.nomor],
    ["Invoice Date", tanggalInvoice(t.tanggal)],
    ["SPK/PO/WO No.", k.langsung ? "-" : k.nomor_po],
    ["Ref No.", k.referensi ?? ""],
    ["SPK/PO/WO Date", k.langsung ? "-" : tanggalInvoice(k.tanggal_po)],
    ["Ship Date", "-"],
    ["Ship Via", "-"],
    ["", ""],
    ["", ""],
  ];
  const tinggiB = rb * meta.length;
  h.kotak(L, yB, R - L, tinggiB, { tebal: 1.1 });
  h.garis(tengah, yB, tengah, yB + tinggiB);
  h.garis(L, yB + rb, tengah, yB + rb, 0.5);
  h.t("Bill To", (L + tengah) / 2, yB + 10, { ...tb, tengah: true });
  meta.forEach(([a, b], i) => {
    const y = yB + i * rb;
    if (i > 0) h.garis(tengah, y, R, y, 0.5);
    if (a) {
      h.t(a, tengah + 2, y + 10, tb);
      h.t(":", kol - 3, y + 10, tb);
      h.t(b, kol + 1, y + 10, { size: ukuran });
    }
  });
  h.garis(kol, yB, kol, yB + tinggiB, 0.5);
  h.t(`Acc -  ${k.klien_nama.toUpperCase()}`, L + 1, yB + rb + 10, tb);
  let yk = yB + rb * 3 + 10;
  for (const b of k.klien_alamat.split(/\r?\n/).slice(0, 4)) {
    h.t(b, L + 42, yk, tb);
    yk += rb;
  }
  h.garis(L, yB + rb * 7, tengah, yB + rb * 7, 0.5);
  if (k.kontak_nama) {
    h.t("CP", L + 1, yB + rb * 7 + 10, tb);
    h.t(`:  ${k.kontak_nama}`, L + 50, yB + rb * 7 + 10, tb);
  }
  if (k.kontak_hp) {
    h.t("Phone", L + 1, yB + rb * 8 + 10, tb);
    h.t(`:  ${k.kontak_hp}`, L + 50, yB + rb * 8 + 10, tb);
  }

  // Tabel item
  const yT = yB + tinggiB;
  const c = [L, 79, 325, 354, 395, 482, R];
  const tinggiKepala = 25;
  h.kotak(L, yT, R - L, tinggiKepala, { tebal: 1.1 });
  for (const x of c.slice(1, -1)) h.garis(x, yT, x, yT + tinggiKepala, 0.5);
  h.garis(c[4], yT + 11, R, yT + 11, 0.5);
  const tengahKol = (i: number) => (c[i] + c[i + 1]) / 2;
  h.t("NO", tengahKol(0), yT + 15.5, { ...tb, tengah: true });
  h.t("DESCRIPTION", tengahKol(1), yT + 15.5, { ...tb, tengah: true });
  h.t("QTY", tengahKol(2), yT + 15.5, { ...tb, tengah: true });
  h.t("UNIT", tengahKol(3), yT + 15.5, { ...tb, tengah: true });
  h.t("CURRENT", tengahKol(4), yT + 10, { ...tb, tengah: true });
  h.t("PRICE UNIT ( Rp )", tengahKol(4), yT + 21.5, { ...tb, tengah: true });
  h.t("TOTAL", tengahKol(5), yT + 10, { ...tb, tengah: true });
  h.t("(Rp)", tengahKol(5), yT + 21.5, { ...tb, tengah: true });

  const yIsi = yT + tinggiKepala;
  let y = yIsi + 16;
  d.item.forEach((it, i) => {
    h.t(String(i + 1), tengahKol(0), y, { size: ukuran, tengah: true });
    h.t(it.judul.toUpperCase(), c[1] + 3, y, tb);
    let yy = y + 13;
    if (it.uraian) yy = h.bungkus(it.uraian, c[1] + 3, yy, c[2] - c[1] - 8, { size: ukuran, jarak: 12 });
    h.t(angkaDokumen(it.qty, Number.isInteger(it.qty) ? 0 : 2), tengahKol(2), y, { size: ukuran, tengah: true });
    h.t(it.satuan, tengahKol(3), y, { size: ukuran, tengah: true });
    h.t("Rp", c[4] + 4, y, { size: ukuran });
    h.t(angkaDokumen(it.harga_satuan), c[5] - 3, y, { size: ukuran, kanan: true });
    h.t("Rp", c[5] + 4, y, { size: ukuran });
    h.t(angkaDokumen(Math.round(it.qty * it.harga_satuan)), R - 3, y, { size: ukuran, kanan: true });
    y = Math.max(yy, y + 13) + 10;
  });
  const yRingkas = Math.max(y, yIsi + 112);
  h.kotak(L, yIsi, R - L, yRingkas - yIsi, { tebal: 1.1 });
  for (const x of c.slice(1, -1)) h.garis(x, yIsi, x, yRingkas, 0.5);

  // Ringkasan
  const total = d.item.reduce((n, i) => n + Math.round(i.qty * i.harga_satuan), 0);
  const rr = 13.5;
  const ringkas: [string, string, number, RGB | undefined, boolean][] = [
    ["TOTAL", "", total, ABU_MUDA, false],
    ...(k.langsung ? [] : ([[`PROGRESS ${t.progres_ke}`, persenDokumen(t.persen), t.nilai_progres, KUNING, false]] as [string, string, number, RGB | undefined, boolean][])),
    ["DPP", `${k.dpp_pembilang}/${k.dpp_penyebut}`, t.dpp, undefined, false],
    ["VAT", `${angkaDokumen(Number(k.ppn_persen))}%`, t.ppn, undefined, false],
    ["GRAND TOTAL", "", t.nominal, HIJAU, false],
  ];
  const xa = c[2];
  const xRp = c[5];
  const tinggiR = rr * ringkas.length;
  ringkas.forEach(([a, b, n, warna, sorot], i) => {
    const yy = yRingkas + i * rr;
    if (warna) h.kotak(xa, yy, R - xa, rr, { isi: warna, garis: null });
    h.garis(xa, yy, R, yy, 0.5);
    const merah = sorot ? rgb(0.75, 0.1, 0.1) : HITAM;
    if (a === "GRAND TOTAL") h.t(a, (xa + xRp) / 2, yy + 10, { ...tb, tengah: true });
    else h.t(a, xa + 2, yy + 10, { ...tb, warna: merah });
    if (b) h.t(b, tengahKol(4), yy + 10, { ...tb, tengah: true, warna: merah });
    h.t("Rp", xRp + 4, yy + 10, tb);
    h.t(angkaDokumen(n), R - 3, yy + 10, { ...tb, kanan: true, warna: merah });
  });
  h.kotak(L, yRingkas, R - L, tinggiR, { tebal: 1.1 });
  h.kotak(xa, yRingkas, R - xa, tinggiR, { tebal: 1.1 });
  h.garis(c[4], yRingkas + rr, c[4], yRingkas + rr * (ringkas.length - 1), 0.5);
  h.garis(xRp, yRingkas, xRp, yRingkas + tinggiR, 0.5);
  const yAkhir = yRingkas + tinggiR;

  h.t("Please Transfer to  :", 80, yAkhir + 30, { size: 8.6, font: f.tebal });
  blokRekening(h, d, 80, yAkhir + 54);
  const cx = (c[4] + R) / 2;
  h.t("Sincerely,", cx, yAkhir + 70, { size: 8.6, font: f.tebal, tengah: true });
  blokTtd(h, d, ttd, cx, yAkhir + 76, { garisPanjang: true, ukuran: 80 });
}

function halSurat(pdf: PDFDocument, f: Font, d: DataTagihan, ttd: PDFImage | null) {
  const h = new Hal(pdf.addPage(A4), f);
  const W = A4[0];
  const L = 64;
  const R = W - 62;
  const k = d.kontrak;
  const t = d.termin;
  const u = 10;
  const j = 12.2;
  kopSurat(h, d);
  h.t(`${d.profil.kota_surat}, ${tanggalSurat(t.tanggal)}`, R, 124, { size: u, kanan: true });
  h.t("Nomor", L, 136, { size: u });
  h.t(`:  ${t.nomor}`, L + 76, 136, { size: u });
  h.t("Perihal", L, 148, { size: u });
  h.t(":  Permohonan Pembayaran", L + 76, 148, { size: u });
  h.t("Kepada Yth.", L, 176, { size: u });
  let y = 209;
  h.t(k.klien_nama.toUpperCase(), L, y, { size: u, font: f.tebal });
  for (const b of k.klien_alamat.split(/\r?\n/).slice(0, 4)) {
    y += j;
    h.t(b, L, y, { size: u });
  }
  y += 20;
  if (!k.langsung) {
    h.t("No PO", L, y, { size: u });
    h.t(`: ${k.nomor_po}`, L + 80, y, { size: u });
    y += j;
    h.t("Date Order", L, y, { size: u });
    h.t(`: ${tanggalSurat(k.tanggal_po).replace(/^0/, "")}`, L + 80, y, { size: u });
  } else if (k.referensi) {
    h.t("Referensi", L, y, { size: u });
    h.t(`: ${k.referensi}`, L + 80, y, { size: u });
  }
  y += 19;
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
            [`permohonan pembayaran ${persenDokumen(t.persen)}`, true],
            [" dari total nilai kontrak pekerjaan sesuai dengan kesepakatan kerja sama yang telah ditandatangani. Dengan total nilai sebagai berikut:", false],
          ]) as [string, boolean][]),
    ],
    L,
    y,
    R - L,
    u,
    j,
  );
  y += 20;
  h.t(rupiahDokumen(t.nominal), W / 2, y, { size: 14, font: f.tebal, tengah: true, garisBawah: true });
  y += 14;
  for (const b of pecahBaris(`(${terbilangRupiah(t.nominal)})`, R - L, 9.5, f.tebalMiring)) {
    h.t(b, W / 2, y, { size: 9.5, font: f.tebalMiring, tengah: true });
    y += 12;
  }
  y += 26;
  h.t("Sebagai referensi, kami lampirkan dokumen berikut:", L, y, { size: u });
  (k.langsung ? ["Invoice", "Payment Request", "Payment Receipt", ...(t.ppn > 0 ? ["Faktur Pajak"] : [])] : ["Invoice", "Payment Request", "Payment Receipt", "Faktur Pajak", "Signed PO", "BAPP"]).forEach((s, i) => {
    y += j;
    h.t(`${i + 1}.`, L + 3, y, { size: u });
    h.t(s, L + 22, y, { size: u });
  });
  y += 23;
  h.t("Pembayaran dapat di transfer ke rekening berikut:", L, y, { size: u });
  y += 27;
  if (d.profil.bank_rekening)
    h.t(`BANK ${(d.profil.bank_nama ?? "").toUpperCase()} a.n ${titel(d.profil.bank_atas_nama ?? d.profil.nama)} No. Rekening ${d.profil.bank_rekening}`, L, y, { size: u, font: f.tebal });
  y += 29;
  y = paragrafTebal(h, [["Demikian permohonan pembayaran ini kami sampaikan. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.", false]], L, y, R - L, u, j);
  y += 7;
  const cx = R - 85;
  h.t("Hormat kami,", cx, y, { size: u, font: f.tebal, tengah: true });
  blokTtd(h, d, ttd, cx, y + 4, { garisBawahNama: true, ukuran: 80 });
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
    if (lebar + tambah > w && baris.at(-1)!.length) {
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
    const ekstra = i < baris.length - 1 && celah ? (w - isi) / celah : 0;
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

let cacheCarlito: Uint8Array[] | null = null;

/** Dokumen memakai Carlito (setara Calibri, seperti dokumen asli); Helvetica bila gagal dimuat. */
export async function siapkan() {
  const pdf = await PDFDocument.create();
  const serif = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const serifReg = await pdf.embedFont(StandardFonts.TimesRoman);
  try {
    pdf.registerFontkit(fontkit);
    cacheCarlito ??= [CARLITO_REGULAR, CARLITO_BOLD, CARLITO_ITALIC, CARLITO_BOLDITALIC].map(dariBase64);
    const [reg, tebal, miring, tebalMiring] = await Promise.all(cacheCarlito.map((b) => pdf.embedFont(b)));
    return { pdf, f: { reg, tebal, miring, tebalMiring, serif, serifReg } satisfies Font };
  } catch {
    const f: Font = {
      reg: await pdf.embedFont(StandardFonts.Helvetica),
      tebal: await pdf.embedFont(StandardFonts.HelveticaBold),
      miring: await pdf.embedFont(StandardFonts.HelveticaOblique),
      tebalMiring: await pdf.embedFont(StandardFonts.HelveticaBoldOblique),
      serif,
      serifReg,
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
