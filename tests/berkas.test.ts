import assert from "node:assert/strict";
import test from "node:test";
import { bersihkanFoto } from "../lib/cloudflare/bersih-foto.ts";
import { bolehBukaBerkas } from "../lib/server/izin-berkas.ts";

const u = "0f0e0d0c-0b0a-4908-8706-050403020100";
const p = (role: string, project_id: string | null = null) => [{ role, project_id }];

test("cadangan database dan folder tak dikenal tidak bisa dibuka siapa pun lewat rute berkas", () => {
  for (const role of ["hse", "pm", "hr", "finance", "direktur"]) {
    for (const path of ["backup/db-2026-12-24.json.gz", "backup/terakhir.json", "Backup/x.jpg", `lain/${u}.jpg`, `__proto__/${u}.jpg`, `../backup/${u}.jpg`, `/absen/${u}.jpg`, `absen/../backup/${u}.jpg`, ""]) {
      assert.equal(bolehBukaBerkas(path, p(role)), false, `${role} ${path}`);
    }
  }
});

test("berkas uang hanya untuk keuangan dan direktur; berkas investor hanya peran global", () => {
  for (const f of ["arsip", "bukti", "jaminan"]) {
    assert.equal(bolehBukaBerkas(`${f}/${u}.pdf`, p("pm", "x")), false);
    assert.equal(bolehBukaBerkas(`${f}/${u}.pdf`, p("hse")), false);
    assert.equal(bolehBukaBerkas(`${f}/${u}.pdf`, p("finance")), true);
  }
  assert.equal(bolehBukaBerkas(`investor-setoran/${u}.pdf`, p("finance", "x")), false);
  assert.equal(bolehBukaBerkas(`investor-setoran/${u}.pdf`, p("direktur")), true);
  assert.equal(bolehBukaBerkas(`absen/${u}/${u}.jpg`, p("pm", "x")), true);
  assert.equal(bolehBukaBerkas(`absen/${u}/${u}.jpg`, p("klien", "x")), false);
});

/** JPG kecil dengan Exif berisi arah putar 6 dan penanda GPS. */
function jpgBerlokasi() {
  const tiff = [0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 2, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0x88, 0x25, 0, 4, 0, 0, 0, 1, 0, 0, 0, 38, 0, 0, 0, 0, ...Buffer.from("GPS-7.04,107.55")];
  const isi = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  const n = isi.length + 2;
  return Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xe1, n >> 8, n & 255, ...isi, 0xff, 0xda, 0, 2, 9, 9, 9, 0xff, 0xd9]);
}

test("lokasi GPS dibuang dari foto, arah putar dan gambarnya tetap", () => {
  const h = bersihkanFoto(jpgBerlokasi());
  assert.equal(Buffer.from(h).includes("GPS"), false);
  assert.deepEqual([...h.subarray(-9)], [0xff, 0xda, 0, 2, 9, 9, 9, 0xff, 0xd9]);
  // Dibersihkan ulang tidak mengubah apa pun: berarti Exif arah putar yang ditulis bisa dibaca kembali.
  assert.deepEqual(bersihkanFoto(h), h);
  const i = Buffer.from(h).indexOf(Buffer.from([0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6]));
  assert.ok(i > 0);
});

test("PNG kehilangan teks tersembunyi; berkas lain dan berkas rusak tidak diubah", () => {
  const c = (j: string, d: number[]) => [0, 0, 0, d.length, ...Buffer.from(j), ...d, 0, 0, 0, 0];
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, ...c("IHDR", [1]), ...c("tEXt", [7, 7]), ...c("IDAT", [5]), ...c("IEND", [])]);
  const h = Buffer.from(bersihkanFoto(png));
  assert.equal(h.includes("tEXt"), false);
  assert.ok(h.includes("IDAT") && h.includes("IEND"));
  const pdf = new Uint8Array(Buffer.from("%PDF-1.7 isi"));
  assert.equal(bersihkanFoto(pdf), pdf);
  const rusak = Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff, 1]);
  assert.deepEqual(bersihkanFoto(rusak), rusak);
});

test("setiap folder foto lapangan dan dokumen terbuka untuk kantor, tertutup untuk pihak luar", () => {
  const lapangan = ["absen", "laporan", "insiden", "tbm", "bast", "timesheet", "alat", "survei", "inspeksi", "tiket", "dokumen", "dokproyek", "sertifikat", "situs"];
  for (const f of lapangan) {
    for (const r of ["hse", "pm", "hr", "finance", "direktur"]) assert.equal(bolehBukaBerkas(`${f}/${u}.jpg`, p(r)), true, `${f} ${r}`);
    for (const r of ["teknisi", "site_lead", "klien", "investor"]) assert.equal(bolehBukaBerkas(`${f}/${u}.jpg`, p(r)), false, `${f} ${r}`);
  }
  for (const r of ["pm", "hr", "finance", "direktur"]) assert.equal(bolehBukaBerkas(`reimburse/${u}/${u}.jpg`, p(r)), true);
  assert.equal(bolehBukaBerkas(`reimburse/${u}/${u}.jpg`, p("hse")), false);
  for (const f of ["investor-perjanjian", "investor-setoran", "investor-bagi"]) {
    assert.equal(bolehBukaBerkas(`${f}/${u}.pdf`, p("finance")), true);
    assert.equal(bolehBukaBerkas(`${f}/${u}.pdf`, p("direktur", "x")), false);
    assert.equal(bolehBukaBerkas(`${f}/${u}.pdf`, p("hr")), false);
  }
  // Satu peran yang cocok sudah cukup walau pemilik akun punya peran lain.
  assert.equal(bolehBukaBerkas(`arsip/${u}.pdf`, [...p("pm", "x"), ...p("finance")]), true);
  assert.equal(bolehBukaBerkas(`arsip/${u}.pdf.exe`, p("finance")), false);
});
