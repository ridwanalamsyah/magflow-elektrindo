import assert from "node:assert/strict";
import { test } from "node:test";
import { hitungPph21, iuranPengurang, pajakPasal17, TER, tarifTer } from "../lib/pajak.ts";

const kosong = { bulan: 0, bruto: 0, iuran: 0, pajak: 0 };

test("tabel TER lengkap dan menaik", () => {
  assert.deepEqual([TER.A.length, TER.B.length, TER.C.length], [44, 40, 41]);
  for (const t of Object.values(TER)) for (let i = 1; i < t.length; i++) assert.ok(t[i][0] > t[i - 1][0] && t[i][1] > t[i - 1][1]);
});

test("contoh resmi: bruto 12 juta K/1 memakai TER B 3%, 10 juta TK/0 memakai TER A 2%", () => {
  assert.deepEqual(tarifTer("K/1", 12_000_000), { kategori: "B", persen: 3 });
  assert.equal(hitungPph21({ status: "TK/0", bulanKe: 3, bruto: 10_000_000, iuran: 0, tahun: kosong }).pajak, 200_000);
});

test("batas lapisan: tepat di batas masih tarif lama", () => {
  assert.equal(tarifTer("TK/0", 5_400_000).persen, 0);
  assert.equal(tarifTer("TK/0", 5_400_001).persen, 0.25);
  assert.equal(tarifTer("K/3", 2_000_000_000).persen, 34);
});

test("pasal 17 bertingkat dan dibulatkan ke ribuan", () => {
  assert.equal(pajakPasal17(60_000_999), 3_000_000);
  assert.equal(pajakPasal17(100_000_000), 9_000_000);
  assert.equal(pajakPasal17(-5), 0);
});

test("Desember dihitung setahun dan bisa berupa pengembalian", () => {
  // 10 juta × 12, TK/0, iuran 300 ribu per bulan: neto 120 − 6 − 3,6 = 110,4; PKP 56,4 juta; pajak setahun 2,82 juta.
  const h = hitungPph21({ status: "TK/0", bulanKe: 12, bruto: 10_000_000, iuran: 300_000, tahun: { bulan: 11, bruto: 110_000_000, iuran: 3_300_000, pajak: 2_200_000 } });
  assert.deepEqual(h, { pajak: 620_000, dasar: "Hitung setahun" });
  assert.ok(hitungPph21({ status: "K/3", bulanKe: 12, bruto: 5_000_000, iuran: 0, tahun: { bulan: 11, bruto: 60_000_000, iuran: 0, pajak: 900_000 } }).pajak < 0);
});

test("Desember tanpa data setahun tetap TER dan diberi tanda", () => {
  const h = hitungPph21({ status: "TK/0", bulanKe: 12, bruto: 10_000_000, iuran: 0, tahun: { ...kosong, bulan: 4 } });
  assert.equal(h.pajak, 200_000);
  assert.match(h.dasar, /manual/);
});

test("iuran kesehatan tidak ikut mengurangi penghasilan", () => {
  assert.equal(iuranPengurang(400_000, 4), 300_000);
  assert.equal(iuranPengurang(200_000, 2), 200_000);
  assert.equal(iuranPengurang(0, 0), 0);
});
