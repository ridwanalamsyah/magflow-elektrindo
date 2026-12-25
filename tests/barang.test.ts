import assert from "node:assert/strict";
import { test } from "node:test";
import { butirRab, hargaRata, hitungTerima, kelompokUmur, nilaiRetensi, rapikanQty, susunUmur, totalHarga, totalModal, totalUbah, tulisQty, umurHari } from "../lib/barang.ts";
import { angkaTulis, barisLengkap, susunBaris, type KolomBaris } from "../lib/baris-form.ts";

test("total penawaran dibulatkan per baris, modal terpisah dari harga", () => {
  const r = [
    { nama: "Kabel", kategori: "material", qty: 2.5, satuan: "m", harga: 100_001, modal: 80_000 },
    { nama: "Jasa", kategori: "upah", qty: 1, satuan: "Lot", harga: 5_000_000, modal: 3_000_000 },
  ] as const;
  assert.equal(totalHarga([...r]), 250_003 + 5_000_000);
  assert.equal(totalModal([...r]), 200_000 + 3_000_000);
  const rab = butirRab([...r] as Parameters<typeof butirRab>[0]);
  assert.equal(rab.reduce((n, b) => n + b.nilai, 0), totalModal([...r]));
});

test("tambah kurang: baris kurang mengurangi nilai", () => {
  assert.equal(totalUbah([{ nama: "A", jenis: "tambah", qty: 2, satuan: "Unit", harga: 1_000 }, { nama: "B", jenis: "kurang", qty: 3, satuan: "Unit", harga: 1_000 }]), -1_000);
});

test("penerimaan barang bertahap tidak meninggalkan sisa pecahan", () => {
  const r = [{ nama: "Kabel", qty: 0.3, satuan: "km", harga: 1 }];
  assert.deepEqual([hitungTerima(r, [{ baris: 0, qty: 0.1 }]).sebagian, hitungTerima(r, [{ baris: 0, qty: 0.1 }]).lengkap], [true, false]);
  assert.equal(hitungTerima(r, [{ baris: 0, qty: 0.1 }, { baris: 0, qty: 0.2 }]).lengkap, true);
  assert.equal(hitungTerima(null, []).lengkap, false);
  assert.equal(rapikanQty(0.1 + 0.2), 0.3);
  assert.equal(tulisQty(1250.5), "1.250,5");
});

test("harga rata-rata stok mengikuti yang masuk dan keluar", () => {
  assert.equal(hargaRata([{ jumlah: 10, harga: 100 }, { jumlah: 10, harga: 200 }, { jumlah: -5, harga: 150 }]), 150);
  assert.equal(hargaRata([{ jumlah: 5, harga: 100 }, { jumlah: -5, harga: 100 }]), 0);
});

test("retensi dan umur piutang", () => {
  assert.equal(nilaiRetensi(1_000_001, 5), 50_000);
  assert.equal(nilaiRetensi(1_000_000, null), 0);
  assert.equal(umurHari("2026-12-01", "2027-01-01"), 31);
  assert.deepEqual([-3, 0, 1, 30, 31, 60, 61, 90, 91].map(kelompokUmur), ["belum", "belum", "h30", "h30", "h60", "h60", "h90", "h90", "lebih"]);
  const u = susunUmur(
    [
      { id: "1", nomor: "A", klien: "PT A", sisa: 100, jatuhTempo: "2026-12-31" },
      { id: "2", nomor: "B", klien: "PT A", sisa: 50, jatuhTempo: "2026-09-01" },
      { id: "3", nomor: "C", klien: "PT B", sisa: 0, jatuhTempo: "2026-09-01" },
    ],
    "2026-12-31",
  );
  assert.equal(u.length, 1); // yang sudah lunas tidak ikut
  assert.deepEqual([u[0].total, u[0].per.belum, u[0].per.lebih, u[0].terlama], [150, 100, 50, 121]);
});

test("angka yang diketik di form barang", () => {
  assert.deepEqual(["1.250,5", "1.250", "2.5", "0,75", "-14", "1.250.000"].map(angkaTulis), [1250.5, 1250, 2.5, 0.75, -14, 1250000]);
  assert.ok(Number.isNaN(angkaTulis("abc")));
  assert.ok(Number.isNaN(angkaTulis("")));
});

test("baris form: kosong dilewati, kunci tetap ikut, catatan layar tidak", () => {
  const kolom: KolomBaris[] = [
    { nama: "nama", label: "Nama", wajib: true },
    { nama: "qty", label: "Jumlah", tipe: "desimal", wajib: true },
    { nama: "harga", label: "Harga", tipe: "rupiah" },
  ];
  assert.deepEqual(susunBaris(kolom, [{ nama: "Baut", qty: "1,5", harga: "2.000" }, { nama: " ", qty: "", harga: "" }]), [{ nama: "Baut", qty: 1.5, harga: 2000 }]);
  assert.equal(barisLengkap(kolom, { nama: "Baut", qty: "0", harga: "" }), false);
  const terima: KolomBaris[] = [{ nama: "qty", label: "Datang", tipe: "desimal" }];
  assert.deepEqual(susunBaris(terima, [{ _judul: "Baut", baris: "0", qty: "3" }, { _judul: "Mur", baris: "1", qty: "" }], true), [{ baris: 0, qty: 3 }]);
});
