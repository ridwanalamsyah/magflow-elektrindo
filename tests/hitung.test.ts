import assert from "node:assert/strict";
import { test } from "node:test";
import { isolasi20, nilaiUji, normalisasiKolom, rasioTap, waktuTripRele } from "../lib/kontrak/uji.ts";
import { nomorWa } from "../lib/server/wa.ts";
import { buatKodeCadangan, hashKodeCadangan } from "../lib/server/totp.ts";
import { bacaZip, crc32, PenulisZip } from "../lib/zip-sederhana.ts";
import { tandaTanganiPut } from "../lib/server/cadangan-luar.ts";

const dekat = (a: number | null, b: number, tol = 1e-3) => assert.ok(a !== null && Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

test("waktu trip relai mengikuti kurva IEC 60255-151", () => {
  dekat(waktuTripRele("Standard inverse", 1, 1, 2), 10.029, 0.001);
  dekat(waktuTripRele("Very inverse", 1, 0.1, 5), 0.3375);
  dekat(waktuTripRele("Extremely inverse", 2, 0.5, 20), (0.5 * 80) / 99);
  dekat(waktuTripRele("Long time inverse", 1, 0.1, 3), 6);
  assert.equal(waktuTripRele("Waktu tetap", 5, 0.4, 6), 0.4);
  assert.equal(waktuTripRele("Standard inverse", 1, 0.1, 1), null);
});

test("rasio per tap memperhitungkan hubungan belitan", () => {
  dekat(rasioTap(150, 20, "Dyn"), 12.9904);
  dekat(rasioTap(150, 20, "Yd"), 4.3301);
  assert.equal(rasioTap(150, 20, "Yy, Dd, atau satu fasa"), 7.5);
});

test("koreksi suhu tahanan isolasi ke 20 °C", () => {
  assert.equal(isolasi20(500, 20), 500);
  assert.equal(isolasi20(500, 30), 1000);
  assert.equal(isolasi20(500, 10), 250);
});

test("butir uji berhitung: lulus, gagal, dan belum lengkap", () => {
  const kolom = normalisasiKolom(
    [
      { kode: "ip", label: "IP", jenis: "ip", batas: 2 },
      { kode: "tap", label: "Tap", jenis: "rasio_tap", batas: 0.5 },
      { kode: "trip", label: "Trip", jenis: "waktu_rele", batas: 5 },
    ],
    0.5,
  );
  assert.equal(kolom[0].masukan?.length, 2);
  const isi = {
    ip: { r1: "1.200".replace(".", ""), r10: "2760" },
    tap: { tap: 9, hv: 150, lv: 20, hubungan: "Dyn", ukur: "13,02" },
    trip: { kurva: "Standard inverse", is: 1, tms: 0.1, i: 2, ukur: 1.03 },
  };
  const h = nilaiUji(kolom, isi);
  assert.equal(h.lulus, true, JSON.stringify(h));
  assert.equal(h.hasil[0].nilai, 2.3);
  dekat(h.hasil[1].galatPersen!, 0.228, 0.001);
  assert.equal(nilaiUji(kolom, { ...isi, ip: { r1: 1200, r10: 1300 } }).lulus, false);
  assert.equal(nilaiUji(kolom, { ...isi, trip: { ...isi.trip, ukur: 1.2 } }).lulus, false);
  assert.equal(nilaiUji(kolom, { ...isi, trip: { ...isi.trip, i: 0.5 } }).lengkap, false);
  assert.equal(nilaiUji(kolom, { ...isi, ip: { r1: 0, r10: 5 } }).lengkap, false);
  assert.equal(nilaiUji(kolom, { ...isi, ip: 2.3 }).lengkap, false);
});

test("nomor WhatsApp dirapikan dan yang tidak sah dibuang", () => {
  assert.deepEqual(nomorWa(["+6281100000003", "081100000003", "62812 1061 6143", "", null, "+628000", "021555"]), ["081100000003", "081210616143"]);
});

test("kode cadangan delapan angka, hash tetap", async () => {
  const k = buatKodeCadangan();
  assert.equal(k.length, 8);
  assert.ok(k.every((x) => /^\d{8}$/.test(x)));
  assert.equal(await hashKodeCadangan("12345678"), await hashKodeCadangan("12345678"));
  assert.notEqual(await hashKodeCadangan("12345678"), await hashKodeCadangan("12345679"));
});

test("ZIP ditulis lalu dibaca utuh, kerusakan ketahuan", async () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  const z = new PenulisZip();
  z.tambah("database.json.gz", new Uint8Array([1, 2, 3]));
  z.tambah("media/bukti/foto é.jpg", new Uint8Array(5000).fill(7));
  const b = z.selesai();
  const isi = await bacaZip(b);
  assert.deepEqual(isi.map((x) => x.nama), ["database.json.gz", "media/bukti/foto é.jpg"]);
  assert.equal((await isi[1].baca()).length, 5000);
  const rusak = new Uint8Array(await b.arrayBuffer());
  rusak[1000] = 9;
  await assert.rejects(async () => (await bacaZip(new Blob([rusak])))[1].baca());
  await assert.rejects(() => bacaZip(new Blob(["bukan zip sama sekali, hanya teks biasa"])));
});

test("tanda tangan S3 sama dengan hasil pustaka resmi AWS", async () => {
  const k = { endpoint: "https://s3.us-west-004.backblazeb2.com", bucket: "magflow-cadangan", region: "us-west-004", kunci: "AKIDCONTOH", rahasia: "rahasiaContoh/123" };
  const { url, headers } = await tandaTanganiPut(k, "media/absen/a b(1).jpg", new TextEncoder().encode("isi"), new Date("2026-12-22T01:02:03Z"));
  assert.equal(url, "https://s3.us-west-004.backblazeb2.com/magflow-cadangan/media/absen/a%20b%281%29.jpg");
  assert.match(headers.Authorization, /Signature=9e4ea1423d471aa6bef2dfa5ea50a57994f81dcc398890c1b74ac2fbd509d532$/);
});
