import assert from "node:assert/strict";
import { test } from "node:test";
import { bulanBayarThr, bulanGaji, hitungKompensasi, hitungThr, ingatKontrak, masaKerja, pajakAkhir } from "../lib/hak-kerja.ts";
import { hitungPph21 } from "../lib/pajak.ts";
import { tanggalSah } from "../lib/tanggal-sah.ts";

test("masa kerja menghitung bulan penuh dan sisa hari", () => {
  assert.deepEqual(masaKerja("2026-01-01", "2027-01-01"), { bulan: 12, hari: 0 });
  assert.deepEqual(masaKerja("2026-01-15", "2026-03-10"), { bulan: 1, hari: 23 });
  assert.deepEqual(masaKerja("2026-01-31", "2026-02-28"), { bulan: 1, hari: 0 });
  assert.deepEqual(masaKerja("2026-05-01", "2026-04-01"), { bulan: 0, hari: 0 });
});

test("THR: penuh setelah 12 bulan, sebanding di bawahnya, nol sebelum sebulan", () => {
  assert.deepEqual(hitungThr(6_000_000, "2024-01-02", "2027-03-10"), { masa: 12, nominal: 6_000_000 });
  assert.deepEqual(hitungThr(6_000_000, "2026-11-10", "2027-03-10"), { masa: 4, nominal: 2_000_000 });
  assert.equal(hitungThr(6_000_000, "2027-02-20", "2027-03-10").nominal, 0);
});

test("kompensasi kontrak: setahun satu bulan upah, dua tahun dua bulan, di bawah sebulan nol", () => {
  assert.deepEqual(hitungKompensasi(6_000_000, "2026-01-01", "2026-12-31"), { masa: 12, nominal: 6_000_000 });
  assert.equal(hitungKompensasi(6_000_000, "2025-01-01", "2026-12-31").nominal, 12_000_000);
  assert.equal(hitungKompensasi(6_000_000, "2026-01-01", "2026-06-30").nominal, 3_000_000);
  assert.equal(hitungKompensasi(6_000_000, "2026-01-01", "2026-01-20").nominal, 0);
});

test("bulan payroll mengikuti tanggal tutup buku, THR ikut gaji sebelum H-7", () => {
  assert.equal(bulanGaji("2026-12-28", 1), "2026-12");
  assert.equal(bulanGaji("2026-12-28", 26), "2027-01");
  assert.equal(bulanGaji("2026-12-25", 26), "2026-12");
  assert.equal(bulanBayarThr("2027-03-10"), "2027-02");
  assert.equal(bulanBayarThr("2027-01-05"), "2026-11");
  assert.ok(ingatKontrak(30, false) && !ingatKontrak(29, true) && ingatKontrak(-3, true) && !ingatKontrak(-3, false));
});

test("masa pajak terakhir: Desember, bulan berhenti, dan pekerja harian", () => {
  const d = { bulan: "2026-12-01", mulaiKerja: null, berhenti: null, mulaiTanggal: 1, tidakTetap: false, tercatat: [] as number[] };
  assert.equal(pajakAkhir(d).kurang.length, 11);
  assert.deepEqual(pajakAkhir({ ...d, mulaiKerja: "2026-09-14", tercatat: [9, 10, 11] }), { terakhir: true, tidakTetap: false, bulanMulai: 9, kurang: [] });
  assert.equal(pajakAkhir({ ...d, tidakTetap: true }).terakhir, false);
  assert.equal(pajakAkhir({ ...d, bulan: "2026-07-01", berhenti: "2026-07-20" }).terakhir, true);
  assert.equal(pajakAkhir({ ...d, bulan: "2026-07-01" }).terakhir, false);
  assert.equal(pajakAkhir({ ...d, mulaiKerja: "2026-12-05" }).bulanMulai, 12);
});

test("PPh masa terakhir sebagian tahun: tidak disetahunkan, biaya jabatan per bulan bekerja", () => {
  // Masuk September, 20 juta × 4 = 80; biaya jabatan 5% = 4 dibatasi 2 juta; neto 78 − 54 = 24 juta; pajak 1,2 juta.
  const tahun = { bulan: 3, bruto: 60_000_000, iuran: 0, pajak: 5_400_000 };
  assert.deepEqual(hitungPph21({ status: "TK/0", bulanKe: 12, bruto: 20_000_000, iuran: 0, tahun, akhir: { terakhir: true, lengkap: true } }), { pajak: 1_200_000 - 5_400_000, dasar: "Hitung setahun, 4 bulan kerja" });
  // Pekerja harian tetap memakai tarif bulanan di Desember.
  assert.equal(hitungPph21({ status: "TK/0", bulanKe: 12, bruto: 10_000_000, iuran: 0, tahun: { ...tahun, bulan: 11 }, akhir: { terakhir: false, lengkap: false } }).dasar, "TER A 2%");
});

test("tanggal yang tidak ada di kalender ditolak", () => {
  for (const v of ["2026-02-31", "2026-13-01", "2026-00-10", "abc", "", null, "2026-1-1", "2026-02-10T25:00"]) assert.equal(tanggalSah(v), false, String(v));
  for (const v of ["2028-02-29", "2026-12-31", "2026-12-31T23:59"]) assert.equal(tanggalSah(v), true, v);
});
