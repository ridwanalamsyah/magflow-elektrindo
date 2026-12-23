import test from "node:test";
import assert from "node:assert/strict";
import { bagianLaba, hasilTetap, kalimatBagiHasil, perkiraanLaba, posisiModal } from "../lib/investor.ts";

test("posisi modal mengikuti perpindahan dan totalnya tetap", () => {
  const m = posisiModal([{ project_id: "A", nominal: 500 }, { project_id: null, nominal: 200 }], [{ dari_project: "A", ke_project: "B", nominal: 500 }, { dari_project: null, ke_project: "B", nominal: 50 }]);
  assert.deepEqual([...m].sort(), [["B", 550], ["umum", 150]]);
});

test("perkiraan laba memakai angka terbesar tiap kelompok biaya", () => {
  const biaya = [{ rencana: 400, terpakai: 450 }, { rencana: 300, terpakai: 100 }];
  assert.deepEqual(perkiraanLaba({ kontrak: 1000, selesai: false, biaya }), { rencana: 300, sekarang: 250 });
  assert.deepEqual(perkiraanLaba({ kontrak: 1000, selesai: true, biaya }), { rencana: 300, sekarang: 450 });
});

test("tanpa rencana biaya atau nilai kontrak tidak ada perkiraan laba", () => {
  assert.deepEqual(perkiraanLaba({ kontrak: 1000, selesai: false, biaya: [{ rencana: 0, terpakai: 100 }] }), { rencana: null, sekarang: null });
  assert.deepEqual(perkiraanLaba({ kontrak: 0, selesai: false, biaya: [{ rencana: 10, terpakai: 0 }] }), { rencana: null, sekarang: null });
});

test("bagi hasil tetap dihitung harian sejak tiap setoran", () => {
  assert.equal(hasilTetap([{ tanggal: "2026-01-01", nominal: 100_000_000 }], 12, "2027-01-01"), 12_000_000);
  assert.equal(hasilTetap([{ tanggal: "2026-06-01", nominal: 100_000_000 }], 12, "2026-01-01"), 0);
});

test("rugi tidak menjadi bagian minus", () => {
  assert.equal(bagianLaba(-500, 20), 0);
  assert.equal(bagianLaba(1000, 20), 200);
  assert.equal(bagianLaba(null, 20), null);
});

test("kalimat perjanjian menyebut persen, dasar, dan waktu bayar yang benar", () => {
  assert.equal(kalimatBagiHasil({ skema: "laba_proyek", persen: 12.5, periode: "triwulan" }), "12,5% dari laba proyek yang didanai, dibayar setiap tiga bulan");
  assert.equal(kalimatBagiHasil({ skema: "tetap_tahunan", persen: 10, periode: "akhir_proyek" }), "10% per tahun dari modal, dibayar setelah proyek selesai");
  assert.equal(kalimatBagiHasil({ skema: "lainnya", persen: null, periode: "bulanan" }), "Mengikuti ketentuan di perjanjian, dibayar setiap bulan");
});
