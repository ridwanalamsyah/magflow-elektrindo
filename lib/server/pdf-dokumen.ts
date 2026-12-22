import type { PDFDocument, PDFImage } from "pdf-lib";
import { degrees, rgb } from "pdf-lib";
import { A4, ABU, ABU_MUDA, gambarTtd, Hal, kaki, kopSurat, siapkan, type Font, type Profil } from "@/lib/server/pdf-tagihan";
import { tanggalSurat } from "@/lib/tagihan";

/**
 * Dokumen resmi berkop surat yang dipakai bersama: penawaran, PO, BAST,
 * surat jalan, laporan proyek, laporan insiden, laporan produksi PLTS.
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

const L = 48;
const BIRU = rgb(0.055, 0.1, 0.2);
const BATAS_BAWAH = 62;

class Penulis {
  hal!: Hal;
  y = 0;
  halaman: Hal[] = [];
  readonly W = A4[0];
  readonly R = A4[0] - L;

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
      this.y = kopSurat(this.hal, this.d) + 4;
    } else {
      // Kepala ringkas di halaman lanjutan.
      this.hal.t(this.d.profil.nama, L, 40, { size: 8.5, font: this.f.tebal, warna: ABU });
      this.hal.t(`${this.d.judul}${this.d.nomor ? ` · ${this.d.nomor}` : ""}`, this.R, 40, { size: 8.5, kanan: true, warna: ABU });
      this.hal.garis(L, 47, this.R, 47, 0.5, ABU);
      this.y = 66;
    }
    kaki(this.hal, this.d);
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

  judulDokumen() {
    const h = this.hal;
    const cx = this.W / 2;
    h.t(this.d.judul.toUpperCase(), cx, this.y + 8, { size: 13, font: this.f.tebal, tengah: true, garisBawah: true });
    this.y += 22;
    if (this.d.nomor) {
      h.t(`Nomor: ${this.d.nomor}`, cx, this.y + 2, { size: 9.5, tengah: true });
      this.y += 14;
    }
    if (this.d.subjudul) {
      h.t(this.d.subjudul, cx, this.y + 2, { size: 8.5, tengah: true, warna: ABU });
      this.y += 13;
    }
    this.y += 12;
  }

  blok(b: Blok, gambar: Map<Uint8Array, PDFImage | null>) {
    const h = () => this.hal;
    const lebar = this.R - L;
    switch (b.tipe) {
      case "jarak":
        this.y += b.tinggi;
        return;
      case "judul": {
        // Judul tidak boleh tertinggal sendirian di bawah halaman: sisakan ruang untuk kepala tabel + satu baris.
        this.ruang(84);
        this.y += 6;
        h().kotak(L, this.y - 9, 3, 13, { isi: BIRU, garis: null });
        h().t(b.teks, L + 9, this.y + 1, { size: 10.5, font: this.f.tebal });
        this.y += 16;
        return;
      }
      case "paragraf": {
        const size = b.kecil ? 8 : 9.5;
        const t = this.tingginyaTeks(b.teks, lebar, size);
        if (t < 200) this.ruang(t + 4);
        for (const par of b.teks.split(/\r?\n/)) {
          for (const baris of pecah(this, par, lebar, size)) {
            this.ruang(size * 1.4);
            h().t(baris, L, this.y + size, { size, warna: b.abu ? ABU : undefined });
            this.y += size * 1.4;
          }
        }
        this.y += 6;
        return;
      }
      case "kv": {
        const wl = b.lebarLabel ?? 130;
        for (const [k, v] of b.baris) {
          const t = Math.max(13, this.tingginyaTeks(v || "-", lebar - wl - 12, 9.5));
          this.ruang(t);
          h().t(k, L, this.y + 9.5, { size: 9.5, warna: ABU });
          h().t(":", L + wl, this.y + 9.5, { size: 9.5, warna: ABU });
          h().bungkus(v || "-", L + wl + 10, this.y + 9.5, lebar - wl - 12, { size: 9.5 });
          this.y += t + 2;
        }
        this.y += 8;
        return;
      }
      case "ringkasan": {
        const n = b.item.length;
        if (!n) return;
        const gap = 8;
        const w = (lebar - gap * (n - 1)) / n;
        this.ruang(52);
        b.item.forEach((it, i) => {
          const x = L + i * (w + gap);
          h().kotak(x, this.y, w, 44, { isi: rgb(0.96, 0.97, 0.99), garis: ABU_MUDA });
          h().t(it.label, x + 9, this.y + 15, { size: 7.5, warna: ABU });
          const [teks, size] = pas(this, it.nilai, w - 18, 12.5, 9, this.f.tebal);
          h().t(teks, x + 9, this.y + 33, { size, font: this.f.tebal });
        });
        this.y += 54;
        return;
      }
      case "tabel": {
        const total = b.kolom.reduce((s, k) => s + k.lebar, 0);
        const ws = b.kolom.map((k) => (k.lebar / total) * lebar);
        const xs = ws.map((_, i) => L + ws.slice(0, i).reduce((s, v) => s + v, 0));
        const kepala = () => {
          const tk = Math.max(...b.kolom.map((k, i) => this.tingginyaTeks(k.judul, ws[i] - 10, 8, this.f.tebal))) + 8;
          h().kotak(L, this.y, lebar, tk, { isi: BIRU, garis: null });
          b.kolom.forEach((k, i) => {
            const x = k.kanan ? xs[i] + ws[i] - 5 : k.tengah ? xs[i] + ws[i] / 2 : xs[i] + 5;
            let yy = this.y + 12;
            for (const baris of pecah(this, k.judul, ws[i] - 10, 8, this.f.tebal)) {
              h().t(baris, x, yy, { size: 8, font: this.f.tebal, warna: rgb(1, 1, 1), kanan: k.kanan, tengah: k.tengah });
              yy += 10.8;
            }
          });
          this.y += tk;
        };
        this.ruang(48);
        kepala();
        if (!b.baris.length) {
          h().kotak(L, this.y, lebar, 22, { garis: ABU_MUDA });
          h().t(b.kosong ?? "Tidak ada data.", L + lebar / 2, this.y + 14, { size: 8.5, warna: ABU, tengah: true });
          this.y += 22;
        }
        b.baris.forEach((r, ri) => {
          const garisSel = r.map((s, i) => pecah(this, s ?? "", ws[i] - 10, 8.5));
          const t = Math.max(...garisSel.map((g) => g.length)) * 11.2 + 7;
          if (this.ruang(t)) kepala();
          if (ri % 2 === 1) h().kotak(L, this.y, lebar, t, { isi: rgb(0.975, 0.978, 0.985), garis: null });
          garisSel.forEach((gs, i) => {
            const k = b.kolom[i];
            const x = k.kanan ? xs[i] + ws[i] - 5 : k.tengah ? xs[i] + ws[i] / 2 : xs[i] + 5;
            let yy = this.y + 12;
            for (const g of gs) {
              h().t(g, x, yy, { size: 8.5, kanan: k.kanan, tengah: k.tengah });
              yy += 11.2;
            }
          });
          this.y += t;
          h().garis(L, this.y, this.R, this.y, 0.4, ABU_MUDA);
        });
        if (b.total?.length) {
          this.ruang(b.total.length * 16 + 6);
          this.y += 4;
          for (const t of b.total) {
            const f = t.tebal ? this.f.tebal : this.f.reg;
            if (t.tebal) h().kotak(this.R - 230, this.y - 1, 230, 17, { isi: rgb(0.93, 0.95, 0.99), garis: null });
            h().t(t.label, this.R - 120, this.y + 11, { size: 9, font: f, kanan: true, warna: t.tebal ? undefined : ABU });
            h().t(t.nilai, this.R - 5, this.y + 11, { size: 9.5, font: f, kanan: true });
            this.y += 17;
          }
        }
        this.y += 12;
        return;
      }
      case "qr": {
        const img = gambar.get(b.gambar);
        this.ruang(84);
        if (img) h().p.drawImage(img, { x: L, y: h().h - this.y - 74, width: 74, height: 74 });
        h().t(b.judul, L + 88, this.y + 28, { size: 9.5, font: this.f.tebal });
        h().bungkus(b.teks, L + 88, this.y + 43, lebar - 88, { size: 8.5, warna: ABU });
        this.y += 84;
        return;
      }
      case "foto": {
        const img = b.gambar.map((g) => gambar.get(g)).filter((g): g is PDFImage => !!g);
        if (!img.length) return;
        const kol = 3;
        const gap = 8;
        const w = (lebar - gap * (kol - 1)) / kol;
        const tinggi = w * 0.75;
        for (let i = 0; i < img.length; i += kol) {
          this.ruang(tinggi + 8);
          img.slice(i, i + kol).forEach((g, j) => {
            const x = L + j * (w + gap);
            const s = Math.min(w / g.width, tinggi / g.height);
            const gw = g.width * s;
            const gh = g.height * s;
            h().kotak(x, this.y, w, tinggi, { isi: rgb(0.96, 0.96, 0.97), garis: ABU_MUDA });
            h().p.drawImage(g, { x: x + (w - gw) / 2, y: h().h - this.y - (tinggi + gh) / 2, width: gw, height: gh });
          });
          this.y += tinggi + gap;
        }
        if (b.keterangan) {
          h().t(b.keterangan, L, this.y + 7, { size: 7.5, warna: ABU });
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
    this.y += 10;
    this.ruang(150);
    const h = this.hal;
    if (this.d.tanggal) {
      h.t(`${this.d.profil.kota_surat}, ${tanggalSurat(this.d.tanggal)}`, this.R, this.y + 6, { size: 9.5, kanan: true });
      this.y += 20;
    }
    const y0 = this.y;
    list.forEach((p, i) => {
      // Satu penanda: rata kanan seperti surat resmi; lebih dari satu: dibagi rata.
      const cx = n === 1 ? this.R - 110 : L + w * i + w / 2;
      h.t(p.peran, cx, y0 + 6, { size: 9.5, tengah: true });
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
      const nama = p.nama || "(.................................)";
      const [teksNama, sizeNama] = pas(this, nama, w - 8, 9.5, 7.5, this.f.tebal);
      h.t(teksNama, cx, y0 + 106, { size: sizeNama, font: this.f.tebal, tengah: true, garisBawah: !!p.nama });
      if (p.jabatan) h.t(potong(this, p.jabatan, w - 12, 8.5), cx, y0 + 119, { size: 8.5, tengah: true, warna: ABU });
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
    w.ruang(30);
    w.y += 8;
    w.hal.bungkus(d.catatanAkhir, L, w.y + 8, w.R - L, { size: 7.5, warna: ABU });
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
