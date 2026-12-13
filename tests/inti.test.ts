import test from "node:test";
import assert from "node:assert/strict";
import { hitungJarakMeter, evaluasiLokasi } from "../lib/lokasi.ts";
import { parseMutasiCsv, cocokkanMutasi } from "../lib/rekonsiliasi.ts";
import { normalisasiHp, validasiHpIndonesia, samarkanRekening, hashPin } from "../lib/keamanan.ts";
import { formatRupiah } from "../lib/format.ts";

const SITE = { lat: -5.3794, lng: 105.2953, radiusM: 200 };

test("geofence menerima lokasi dalam radius dengan akurasi baik", () => {
  const res = evaluasiLokasi(
    { lat: -5.3795, lng: 105.2954, akurasi: 9, waktuMs: 1000 },
    SITE,
  );
  assert.equal(res.valid, true);
  assert.equal(res.dalamArea, true);
  assert.ok(res.jarakM < 30);
});

test("geofence menandai luar radius tapi tetap valid (butuh alasan)", () => {
  const res = evaluasiLokasi(
    { lat: -5.3822, lng: 105.297, akurasi: 12, waktuMs: 1000 },
    SITE,
  );
  assert.equal(res.valid, true);
  assert.equal(res.dalamArea, false);
  assert.ok(res.jarakM > 200);
});

test("deteksi lokasi palsu menolak akurasi > 100 m, mock GPS, dan loncatan > 150 km/jam", () => {
  const buruk = evaluasiLokasi({ lat: SITE.lat, lng: SITE.lng, akurasi: 145, waktuMs: 1000 }, SITE);
  assert.equal(buruk.valid, false);
  assert.equal(buruk.anomali, "akurasi_buruk");

  const mock = evaluasiLokasi({ lat: SITE.lat, lng: SITE.lng, akurasi: 0, waktuMs: 1000 }, SITE);
  assert.equal(mock.valid, false);
  assert.equal(mock.anomali, "aplikasi_mock");

  const loncat = evaluasiLokasi(
    { lat: -5.35, lng: 105.32, akurasi: 10, waktuMs: 11_000 },
    SITE,
    { lat: SITE.lat, lng: SITE.lng, akurasi: 10, waktuMs: 1_000 },
  );
  assert.equal(loncat.valid, false);
  assert.equal(loncat.anomali, "loncatan_lokasi");
  assert.ok(hitungJarakMeter(SITE.lat, SITE.lng, -5.35, 105.32) > 3000);
});

test("rekonsiliasi mutasi CSV cocok otomatis untuk nominal tepat, selisih PPh 2%, dan biaya bank", () => {
  const csv = [
    "tanggal,keterangan,arah,nominal",
    "2026-12-01,Transfer masuk PLN UIT,masuk,864000000",
    "2026-12-01,Bayar PT Omicron Indonesia (potong PPh),keluar,47628000",
    "2026-12-01,Biaya admin bank bulanan,keluar,65000",
    "2026-12-01,Setoran tunai tak dikenal,masuk,1250000",
  ].join("\n");

  const rows = parseMutasiCsv(csv);
  assert.equal(rows.length, 4);

  const ref = [
    { nomor: "INV/2610/024", pihak: "PLN UIT Serpong", nominal: 864000000, arah: "masuk" as const },
    { nomor: "INV/OMI/11/0412", pihak: "PT Omicron Indonesia", nominal: 48600000, arah: "keluar" as const },
  ];

  assert.equal(cocokkanMutasi(rows[0], ref).status, "Cocok");
  assert.equal(cocokkanMutasi(rows[1], ref).status, "Cocok"); // selisih 2% PPh 23
  assert.equal(cocokkanMutasi(rows[2], ref).status, "Cocok"); // biaya admin bank
  assert.equal(cocokkanMutasi(rows[3], ref).status, "Perlu dicek");
});

test("normalisasi nomor HP, format Rupiah tanpa desimal, dan hash PIN PBKDF2", async () => {
  assert.equal(normalisasiHp("0812 3456 7890"), "+6281234567890");
  assert.equal(validasiHpIndonesia("+6281234567890"), true);
  assert.equal(validasiHpIndonesia("+62123"), false);
  assert.equal(samarkanRekening("BCA 1234564471"), "BCA, akhiran 4471");
  assert.equal(formatRupiah(2122875000), "Rp2.122.875.000");

  const h1 = await hashPin("123456", "salt-tetap-123456");
  const h2 = await hashPin("123456", "salt-tetap-123456");
  const h3 = await hashPin("654321", "salt-tetap-123456");
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.equal(h1.length, 64);
});


test("nomor HP format lokal 08xx lolos setelah dinormalisasi (masuk aplikasi)", () => {
  for (const masukan of ["081234567890", "0812-3456-7890", "+6281234567890", "6281234567890", "0812 3456 789"]) {
    assert.equal(validasiHpIndonesia(normalisasiHp(masukan)), true, masukan);
  }
  assert.equal(validasiHpIndonesia(normalisasiHp("0212345678")), false);
  assert.equal(validasiHpIndonesia(normalisasiHp("12345")), false);
});
