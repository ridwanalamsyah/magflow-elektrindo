import type { PDFDocument, PDFImage } from "pdf-lib";
import { degrees, rgb } from "pdf-lib";
import { A4, ABU, ABU_MUDA, gambarTtd, Hal, HIJAU, kaki, kopInvoice, siapkan, type Font, type Profil } from "@/lib/server/pdf-tagihan";
import { tanggalSurat } from "@/lib/tagihan";

/**
 * Dokumen resmi berkop surat yang dipakai bersama: penawaran, PO, BAST,
 * surat jalan, laporan proyek, laporan insiden, laporan produksi PLTS.
 * Bentuknya mengikuti invoice asli perusahaan: kop sama, kotak bergaris hitam,
 * kepala tabel putih huruf kapital tebal, total abu-abu dan hijau.
 * Tata letak mengalir otomatis ke halaman berikutnya.
 */

export type Blok =
  | { tipe: "judul"; teks: string }
  | { tipe: "paragraf"; teks: string; kecil?: boolean; abu?: boolean }
  | { tipe: "kv"; baris: [string, string][]; lebarLabel?: number }
  | {
      tipe: "tabel";
      kolom: { judul: string; lebar: number; kanan?: boolean; tengah?: boolean }[];
      baris: string[][];
      total?: { label: string; nilai: string; tebal?: boolean }[];
      kosong?: string;
    }
  | { tipe: "ringkasan"; item: { label: string; nilai: string }[] }
  | { tipe: "foto"; gambar: Uint8Array[]; keterangan?: string }
  | { tipe: "qr"; gambar: Uint8Array; judul: string; teks: string }
  | { tipe: "jarak"; tinggi: number };

export interface Penanda {
  peran: string; // "Disetujui oleh", "Pihak Pertama", dst.
  instansi?: string;
  nama: string;
  jabatan?: string;
  gambar?: Uint8Array | null;
  /** Pakai tanda tangan + cap perusahaan dari profil. */
  perusahaan?: boolean;
  tanggal?: string;
}

export interface Dokumen {
  profil: Profil;
  ttdPerusahaan?: Uint8Array | null;
  judul: string;
  nomor?: string;
  /** Baris kecil di bawah nomor, mis. "Status: Disetujui". */
  subjudul?: string;
  /** Kota, tanggal surat (ISO). */
  tanggal?: string;
  blok: Blok[];
  penanda?: Penanda[];
  /** Teks kecil di paling bawah dokumen. */
  catatanAkhir?: string;
  /** Cap air di halaman, mis. "DRAF". */
  capAir?: string;
}

const L = 24;
const BATAS_BAWAH = 62;
const TEBAL = 1.1;
const TIPIS = 0.5;
const SEL = 8.6;
/** Teks surat sedikit masuk dari garis kotak. */
const INSET = 6;

class Penulis {
  hal!: Hal;
  y = 0;
  halaman: Hal[] = [];
  readonly W = A4[0];
  readonly R = A4[0] - 22;
  /** Kotak terakhir masih menempel: kotak berikutnya menyambung tanpa jarak, seperti di invoice. */
  sambung = false;

  constructor(
    readonly pdf: PDFDocument,
    readonly f: Font,
    readonly d: Dokumen,
  ) {
    this.baru(true);
  }

  baru(pertama = false) {
    this.hal = new Hal(this.pdf.addPage(A4), this.f);
    this.halaman.push(this.hal);
    if (this.d.capAir) {
      this.hal.p.drawText(this.d.capAir, {
        x: 120,
        y: 260,
        size: 96,
        font: this.f.tebal,
        color: rgb(0.93, 0.93, 0.95),
        rotate: degrees(35),
      });
    }
    if (pertama) {
      this.y = kopInvoice(this.hal, this.d);
    } else {
      // Kepala ringkas di halaman lanjutan.
      this.hal.t(this.d.profil.nama, L, 40, { size: 8.5, font: this.f.tebal, warna: ABU });
      this.hal.t(`${this.d.judul}${this.d.nomor ? ` · ${this.d.nomor}` : ""}`, this.R, 40, { size: 8.5, kanan: true, warna: ABU });
      this.hal.garis(L, 47, this.R, 47, 0.5, ABU);
      this.y = 66;
    }
    kaki(this.hal, this.d);
    this.sambung = false;
  }

  /** Pastikan masih ada ruang setinggi `t`; bila tidak, pindah halaman. */
  ruang(t: number) {
    if (this.y + t > this.hal.h - BATAS_BAWAH) {
      this.baru();
      return true;
    }
    return false;
  }

  tingginyaTeks(s: string, w: number, size: number, font = this.f.reg) {
    let n = 0;
    for (const par of s.split(/\r?\n/)) {
      let baris = "";
      n++;
      for (const kata of par.split(/\s+/).filter(Boolean)) {
        const coba = baris ? `${baris} ${kata}` : kata;
        if (this.hal.lebar(coba, size, font) <= w || !baris) baris = coba;
        else {
          n++;
          baris = kata;
        }
      }
    }
    return n * size * 1.35;
  }

  /** Kotak judul seperti "INVOICE", disusul baris nomor dan tanggal. */
  judulDokumen() {
    const h = this.hal;
    const cx = this.W / 2;
    const tinggi = this.d.subjudul ? 66 : 52;
    h.kotak(L, this.y, this.R - L, tinggi, { tebal: TEBAL });
    h.t(this.d.judul.toUpperCase(), cx, this.y + 30, { size: 11, font: this.f.tebal, tengah: true, garisBawah: true });
    if (this.d.subjudul) h.t(this.d.subjudul, cx, this.y + 49, { size: 8, font: this.f.tebal, tengah: true });
    this.y += tinggi;
    const meta = [this.d.nomor ? ["Nomor", this.d.nomor] : null, this.d.tanggal ? ["Tanggal", tanggalSurat(this.d.tanggal)] : null].filter((x): x is string[] => !!x);
    if (meta.length) {
      const w = (this.R - L) / meta.length;
      h.kotak(L, this.y, this.R - L, 16, { tebal: TEBAL });
      meta.forEach(([k, v], i) => {
        const x = L + w * i;
        if (i) h.garis(x, this.y, x, this.y + 16, TIPIS);
        h.t(k, x + INSET, this.y + 11.3, { size: SEL, font: this.f.tebal });
        h.t(`:  ${v}`, x + 62, this.y + 11.3, { size: SEL });
      });
      this.y += 16;
    }
    this.sambung = true;
  }

  /** Jarak sebelum teks setelah kotak. */
  lepas(jarak = 12) {
    if (this.sambung) this.y += jarak;
    this.sambung = false;
  }

  blok(b: Blok, gambar: Map<Uint8Array, PDFImage | null>) {
    const h = () => this.hal;
    const lebar = this.R - L;
    const tebal = this.f.tebal;
    const xt = L + INSET;
    const wt = lebar - INSET * 2;
    switch (b.tipe) {
      case "jarak":
        this.lepas(8);
        this.y += b.tinggi;
        return;
      case "judul": {
        this.lepas(8);
        // Judul tidak boleh tertinggal sendirian di bawah halaman: sisakan ruang untuk kepala tabel + satu baris.
        this.ruang(84);
        this.y += 6;
        h().t(b.teks.toUpperCase(), xt, this.y + 5, { size: 9, font: tebal });
        this.y += 13;
        return;
      }
      case "paragraf": {
        this.lepas();
        const size = b.kecil ? 8.4 : 9.6;
        const font = b.kecil ? this.f.miring : this.f.reg;
        const t = this.tingginyaTeks(b.teks, wt, size, font);
        if (t < 200) this.ruang(t + 4);
        for (const par of b.teks.split(/\r?\n/)) {
          for (const baris of pecah(this, par, wt, size, font)) {
            this.ruang(size * 1.4);
            h().t(baris, xt, this.y + size, { size, font, warna: b.abu ? ABU : undefined });
            this.y += size * 1.4;
          }
        }
        this.y += 6;
        return;
      }
      case "kv": {
        const wl = Math.max(b.lebarLabel ?? 110, ...b.baris.map(([k]) => h().lebar(k, SEL, tebal) + INSET + 12));
        b.baris.forEach(([k, v], i) => {
          const isi = pecah(this, v || "-", lebar - wl - 14, SEL);
          const t = isi.length * 11.4 + 5;
          if (this.ruang(t)) h().garis(L, this.y, this.R, this.y, TEBAL);
          const y = this.y;
          h().t(k, xt, y + 11, { size: SEL, font: tebal });
          h().t(":", L + wl - 8, y + 11, { size: SEL, font: tebal });
          isi.forEach((s, n) => h().t(s, L + wl + 6, y + 11 + n * 11.4, { size: SEL }));
          h().garis(L, y, L, y + t, TEBAL);
          h().garis(this.R, y, this.R, y + t, TEBAL);
          h().garis(L + wl, y, L + wl, y + t, TIPIS);
          if (i === 0) h().garis(L, y, this.R, y, TEBAL);
          this.y += t;
          h().garis(L, this.y, this.R, this.y, i === b.baris.length - 1 ? TEBAL : TIPIS);
        });
        this.sambung = true;
        return;
      }
      case "ringkasan": {
        const n = b.item.length;
        if (!n) return;
        const w = lebar / n;
        this.ruang(38);
        h().kotak(L, this.y, lebar, 38, { tebal: TEBAL });
        b.item.forEach((it, i) => {
          const x = L + i * w;
          if (i) h().garis(x, this.y, x, this.y + 38, TIPIS);
          h().t(potong(this, it.label.toUpperCase(), w - 8, 7.4, tebal), x + w / 2, this.y + 13, { size: 7.4, font: tebal, tengah: true });
          const [teks, size] = pas(this, it.nilai, w - 10, 12, 8, tebal);
          h().t(teks, x + w / 2, this.y + 29, { size, font: tebal, tengah: true });
        });
        this.y += 38;
        this.sambung = true;
        return;
      }
      case "tabel": {
        const total = b.kolom.reduce((s, k) => s + k.lebar, 0);
        const ws = b.kolom.map((k) => (k.lebar / total) * lebar);
        const xs = ws.map((_, i) => L + ws.slice(0, i).reduce((s, v) => s + v, 0));
        const tegak = (y: number, t: number) => {
          h().garis(L, y, L, y + t, TEBAL);
          h().garis(this.R, y, this.R, y + t, TEBAL);
          for (const x of xs.slice(1)) h().garis(x, y, x, y + t, TIPIS);
        };
        const kepala = () => {
          const judul = b.kolom.map((k, i) => pecah(this, k.judul.toUpperCase(), ws[i] - 6, 8, tebal));
          const tk = Math.max(...judul.map((g) => g.length)) * 10.4 + 9;
          h().kotak(L, this.y, lebar, tk, { tebal: TEBAL });
          judul.forEach((g, i) => {
            if (i) h().garis(xs[i], this.y, xs[i], this.y + tk, TIPIS);
            let yy = this.y + tk / 2 - (g.length * 10.4) / 2 + 8;
            for (const s of g) {
              h().t(s, xs[i] + ws[i] / 2, yy, { size: 8, font: tebal, tengah: true });
              yy += 10.4;
            }
          });
          this.y += tk;
        };
        this.ruang(48);
        kepala();
        if (!b.baris.length) {
          h().kotak(L, this.y, lebar, 24, { tebal: TEBAL });
          h().t(b.kosong ?? "Tidak ada data.", L + lebar / 2, this.y + 15, { size: SEL, warna: ABU, tengah: true });
          this.y += 24;
        }
        b.baris.forEach((r, ri) => {
          const garisSel = r.map((s, i) => pecah(this, s ?? "", ws[i] - 9, SEL));
          let t = Math.max(...garisSel.map((g) => g.length)) * 11.4 + 6;
          // Tabel satu baris (penawaran, PO) diberi ruang kosong seperti invoice.
          if (b.baris.length === 1 && b.total?.length) t = Math.max(t, 78);
          if (this.y + t > h().h - BATAS_BAWAH) {
            h().garis(L, this.y, this.R, this.y, TEBAL);
            this.ruang(t);
            kepala();
          }
          garisSel.forEach((gs, i) => {
            const k = b.kolom[i];
            const x = k.kanan ? xs[i] + ws[i] - 4 : k.tengah ? xs[i] + ws[i] / 2 : xs[i] + 4;
            gs.forEach((g, n) => {
              // Kode panjang tanpa spasi dikecilkan agar tidak melewati garis kolom.
              const [teks, size] = pas(this, g, ws[i] - 7, SEL, 6);
              h().t(teks, x, this.y + 11.6 + n * 11.4, { size, kanan: k.kanan, tengah: k.tengah });
            });
          });
          tegak(this.y, t);
          this.y += t;
          const akhir = ri === b.baris.length - 1;
          h().garis(L, this.y, this.R, this.y, akhir ? TEBAL : 0.35, akhir ? undefined : ABU);
        });
        if (b.total?.length) {
          const rr = 15;
          if (this.ruang(b.total.length * rr + 2)) h().garis(L, this.y, this.R, this.y, TEBAL);
          const wNilai = ws[ws.length - 1];
          const xa = Math.min(this.R - 250, this.R - wNilai - 100);
          const xn = this.R - Math.max(110, Math.min(wNilai, 150));
          const y0 = this.y;
          b.total.forEach((t, i) => {
            const isi = t.tebal ? HIJAU : i === 0 ? ABU_MUDA : undefined;
            if (isi) h().kotak(xa, this.y, this.R - xa, rr, { isi, garis: null });
            if (i) h().garis(xa, this.y, this.R, this.y, TIPIS);
            h().t(t.label.toUpperCase(), xa + 5, this.y + 10.8, { size: SEL, font: tebal });
            h().t(t.nilai, this.R - 4, this.y + 10.8, { size: SEL, font: tebal, kanan: true });
            this.y += rr;
          });
          h().garis(xn, y0, xn, this.y, TIPIS);
          h().kotak(xa, y0, this.R - xa, this.y - y0, { tebal: TEBAL });
          h().kotak(L, y0, lebar, this.y - y0, { tebal: TEBAL });
        }
        this.sambung = true;
        return;
      }
      case "qr": {
        const img = gambar.get(b.gambar);
        this.lepas();
        this.ruang(84);
        if (img) h().p.drawImage(img, { x: xt, y: h().h - this.y - 74, width: 74, height: 74 });
        h().t(b.judul, xt + 88, this.y + 28, { size: 9.5, font: this.f.tebal });
        h().bungkus(b.teks, xt + 88, this.y + 43, wt - 88, { size: 8.5, warna: ABU });
        this.y += 84;
        return;
      }
      case "foto": {
        const img = b.gambar.map((g) => gambar.get(g)).filter((g): g is PDFImage => !!g);
        if (!img.length) return;
        this.lepas();
        const kol = 3;
        const gap = 8;
        const w = (wt - gap * (kol - 1)) / kol;
        const tinggi = w * 0.75;
        for (let i = 0; i < img.length; i += kol) {
          this.ruang(tinggi + 8);
          img.slice(i, i + kol).forEach((g, j) => {
            const x = xt + j * (w + gap);
            const s = Math.min(w / g.width, tinggi / g.height);
            const gw = g.width * s;
            const gh = g.height * s;
            h().kotak(x, this.y, w, tinggi, { tebal: 0.8 });
            h().p.drawImage(g, { x: x + (w - gw) / 2, y: h().h - this.y - (tinggi + gh) / 2, width: gw, height: gh });
          });
          this.y += tinggi + gap;
        }
        if (b.keterangan) {
          h().t(b.keterangan, xt, this.y + 7, { size: 7.5, warna: ABU });
          this.y += 12;
        }
        this.y += 6;
        return;
      }
    }
  }

  async penanda(list: Penanda[], ttdPerusahaan: PDFImage | null) {
    if (!list.length) return;
    const n = list.length;
    const lebar = this.R - L;
    const w = n === 1 ? 220 : lebar / n;
    const imgs = await Promise.all(list.map((p) => (p.perusahaan ? Promise.resolve(ttdPerusahaan) : gambarTtd(this.pdf, p.gambar ?? null))));
    this.lepas(8);
    this.y += 10;
    this.ruang(150);
    const h = this.hal;
    if (this.d.tanggal) {
      h.t(`${this.d.profil.kota_surat}, ${tanggalSurat(this.d.tanggal)}`, n === 1 ? this.R - 110 : this.R - INSET, this.y + 6, { size: 9, font: this.f.tebal, kanan: n > 1, tengah: n === 1 });
      this.y += 20;
    }
    const y0 = this.y;
    list.forEach((p, i) => {
      // Satu penanda: rata kanan seperti surat resmi; lebih dari satu: dibagi rata.
      const cx = n === 1 ? this.R - 110 : L + w * i + w / 2;
      h.t(p.peran, cx, y0 + 6, { size: 9, font: this.f.tebal, tengah: true });
      if (p.instansi) {
        const [teks, size] = pas(this, p.instansi, w - 8, 9.5, 7, this.f.tebal);
        h.t(teks, cx, y0 + 19, { size, font: this.f.tebal, tengah: true });
      }
      const img = imgs[i];
      if (img) {
        const maxW = Math.min(110, w - 20);
        const s = Math.min(maxW / img.width, 62 / img.height);
        h.p.drawImage(img, { x: cx - (img.width * s) / 2, y: h.h - (y0 + 92), width: img.width * s, height: img.height * s });
      }
      const nama = p.nama;
      const [teksNama, sizeNama] = pas(this, nama, w - 8, 9.5, 7.5, this.f.tebal);
      if (nama) h.t(teksNama, cx, y0 + 104, { size: sizeNama, font: this.f.tebal, tengah: true });
      const wg = Math.min(178, w - 24) / 2;
      h.garis(cx - wg, y0 + 108, cx + wg, y0 + 108, 0.8);
      if (p.jabatan) h.t(potong(this, p.jabatan.toUpperCase(), w - 12, 8, this.f.tebal), cx, y0 + 119, { size: 8, font: this.f.tebal, tengah: true });
      if (p.tanggal) h.t(p.tanggal, cx, y0 + 131, { size: 7.5, tengah: true, warna: ABU });
    });
    this.y = y0 + 142;
  }

  nomorHalaman() {
    const n = this.halaman.length;
    this.halaman.forEach((h, i) => {
      h.t(`Halaman ${i + 1} dari ${n}`, this.R, h.h - 28, { size: 7, kanan: true, warna: ABU });
    });
  }
}

function pecah(w: Penulis, s: string, lebar: number, size: number, font = w.f.reg): string[] {
  const hasil: string[] = [];
  for (const par of String(s).split(/\r?\n/)) {
    let baris = "";
    for (const kata of par.split(/\s+/).filter(Boolean)) {
      const coba = baris ? `${baris} ${kata}` : kata;
      if (w.hal.lebar(coba, size, font) <= lebar || !baris) baris = coba;
      else {
        hasil.push(baris);
        baris = kata;
      }
    }
    hasil.push(baris);
  }
  return hasil;
}

/** Kecilkan huruf sampai muat (batas `min`), baru dipotong bila tetap tidak muat. */
function pas(w: Penulis, s: string, lebar: number, size: number, min: number, font = w.f.reg): [string, number] {
  let z = size;
  while (z > min && w.hal.lebar(s, z, font) > lebar) z -= 0.5;
  return [potong(w, s, lebar, z, font), z];
}

function potong(w: Penulis, s: string, lebar: number, size: number, font = w.f.reg) {
  if (w.hal.lebar(s, size, font) <= lebar) return s;
  let t = s;
  while (t.length > 1 && w.hal.lebar(`${t}…`, size, font) > lebar) t = t.slice(0, -1);
  return `${t}…`;
}

async function sematGambar(pdf: PDFDocument, isi: Uint8Array): Promise<PDFImage | null> {
  try {
    if (isi[0] === 0x89 && isi[1] === 0x50) return await pdf.embedPng(isi);
    if (isi[0] === 0xff && isi[1] === 0xd8) return await pdf.embedJpg(isi);
  } catch {
    /* format lain (webp/heic) dilewati */
  }
  return null;
}

export async function buatDokumenResmi(d: Dokumen): Promise<Uint8Array> {
  const { pdf, f } = await siapkan();
  pdf.setTitle(`${d.judul}${d.nomor ? ` ${d.nomor}` : ""}`);
  pdf.setAuthor(d.profil.nama);
  pdf.setCreator(d.profil.nama);
  const gambar = new Map<Uint8Array, PDFImage | null>();
  for (const b of d.blok) if (b.tipe === "foto") for (const g of b.gambar) gambar.set(g, await sematGambar(pdf, g));
  for (const b of d.blok) if (b.tipe === "qr") gambar.set(b.gambar, await sematGambar(pdf, b.gambar));
  const ttd = await gambarTtd(pdf, d.ttdPerusahaan ?? null);

  const w = new Penulis(pdf, f, d);
  w.judulDokumen();
  for (const b of d.blok) w.blok(b, gambar);
  if (d.penanda?.length) await w.penanda(d.penanda, ttd);
  if (d.catatanAkhir) {
    w.lepas(4);
    w.ruang(30);
    w.y += 8;
    w.hal.bungkus(d.catatanAkhir, L + INSET, w.y + 8, w.R - L - INSET * 2, { size: 7.5, warna: ABU });
  }
  w.nomorHalaman();
  return pdf.save();
}

export function responsPdf(isi: Uint8Array, nama: string, unduh: boolean) {
  return new Response(Buffer.from(isi), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${unduh ? "attachment" : "inline"}; filename="${nama}"; filename*=UTF-8''${encodeURIComponent(nama)}`,
      "Cache-Control": "private, no-store",
    },
  });
}

/** Nama berkas aman: huruf dan angka, sisanya tanda hubung. */
export function namaPdf(...bagian: (string | null | undefined)[]) {
  return `${bagian
    .filter(Boolean)
    .join("-")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .replace(/^([A-Za-z]+)-\1-/i, "$1-")}.pdf`;
}
