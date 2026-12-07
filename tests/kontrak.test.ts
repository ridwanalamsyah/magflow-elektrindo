import test from "node:test";
import assert from "node:assert/strict";
import { validasiKiriman, hitungLemburJam, kecepatanKmJam, SKEMA_AKSI, BUTIR_PADAM } from "../lib/kontrak/hp.ts";
import { nilaiUji, normalisasiKolom, type KolomUji } from "../lib/kontrak/uji.ts";
import { hitungWaktuSalat } from "../lib/salat.ts";
import { ringkasPetir } from "../lib/cuaca.ts";

const ID = "8b5c0a52-6f0e-4a8e-9d55-0c3a3a1f2b10";
const SITE = "00000000-0000-0000-0000-000000000201";
const FOTO = `laporan/${ID}/0b7e5c3e-1a2b-4c3d-8e9f-001122334455.jpg`;

test("kiriman absen yang lengkap lolos validasi", () => {
  const v = validasiKiriman({
    aksi: "absen",
    idKlien: ID,
    data: {
      jenis: "masuk", siteId: SITE, lat: -5.38, lng: 105.29, akurasi: 8,
      waktuHp: "2026-12-07T07:31:00+07:00", offline: false,
      apd: [{ item: "Helm", ok: true }], wajahCocok: true, skorWajah: 0.91, percobaanWajah: 1,
    },
  });
  assert.equal(v.ok, true);
});

test("aksi tak dikenal dan amplop tanpa idKlien ditolak", () => {
  assert.equal(validasiKiriman({ aksi: "absen_simpan", idKlien: ID, data: {} }).ok, false);
  assert.equal(validasiKiriman({ aksi: "absen", data: {} }).ok, false);
});

test("laporan wajib 3 kelompok foto dan path foto harus berformat storage", () => {
  const dasar = { siteId: SITE, tanggal: "2026-12-07", progresPersen: 40, uraian: "Uji tahanan isolasi" };
  assert.equal(validasiKiriman({ aksi: "laporan", idKlien: ID, data: { ...dasar, fotoSebelum: [FOTO], fotoProgres: [FOTO], fotoSesudah: [FOTO] } }).ok, true);
  assert.equal(validasiKiriman({ aksi: "laporan", idKlien: ID, data: { ...dasar, fotoSebelum: [], fotoProgres: [FOTO], fotoSesudah: [FOTO] } }).ok, false);
  assert.equal(validasiKiriman({ aksi: "laporan", idKlien: ID, data: { ...dasar, fotoSebelum: ["https://x/y.jpg"], fotoProgres: [FOTO], fotoSesudah: [FOTO] } }).ok, false);
});

test("mengembalikan laporan wajib dengan alasan", () => {
  assert.equal(validasiKiriman({ aksi: "laporan_periksa", idKlien: ID, data: { id: ID, keputusan: "dikembalikan" } }).ok, false);
  assert.equal(validasiKiriman({ aksi: "laporan_periksa", idKlien: ID, data: { id: ID, keputusan: "dikembalikan", alasan: "Foto buram" } }).ok, true);
});

test("seluruh aksi punya skema", () => {
  assert.ok(Object.keys(SKEMA_AKSI).length >= 30);
  assert.equal(BUTIR_PADAM.length, 6);
});

test("lembur dihitung dari jam absen, dibulatkan per 30 menit", () => {
  assert.equal(hitungLemburJam("2026-12-07T07:30:00+07:00", "2026-12-07T16:30:00+07:00"), 0);
  assert.equal(hitungLemburJam("2026-12-07T07:30:00+07:00", "2026-12-07T19:10:00+07:00"), 2.5);
});

test("loncatan lokasi > 150 km/jam terdeteksi", () => {
  const a = { lat: -6.2, lng: 106.8, waktuMs: 0 };
  const b = { lat: -5.38, lng: 105.29, waktuMs: 10 * 60_000 };
  assert.ok(kecepatanKmJam(a, b) > 150);
  assert.ok(kecepatanKmJam(a, { ...a, lat: -6.2005, waktuMs: 60_000 }) < 150);
});

test("form uji: galat rasio dihitung dan nilai di luar batas gagal", () => {
  const kolom: KolomUji[] = [
    { kode: "r", label: "Rasio R", jenis: "rasio", nominal: 1500, galatMaksPersen: 0.5 },
    { kode: "ir", label: "IR", satuan: "GΩ", jenis: "min", batas: 1 },
    { kode: "pol", label: "Polaritas", jenis: "pilihan", pilihan: ["Sesuai", "Terbalik"], lulusJika: "Sesuai" },
  ];
  const lulus = nilaiUji(kolom, { r: 1502.1, ir: 5.2, pol: "Sesuai" });
  assert.equal(lulus.lulus, true);
  assert.equal(lulus.hasil[0].galatPersen, 0.14);
  const gagal = nilaiUji(kolom, { r: 1512, ir: 5.2, pol: "Sesuai" });
  assert.equal(gagal.lulus, false);
  assert.equal(nilaiUji(kolom, { r: 1500 }).lengkap, false);
});

test("kolom template lama (daftar nama) tetap terbaca", () => {
  const k = normalisasiKolom(["Fasa R", "Fasa S"], 0.5);
  assert.equal(k.length, 2);
  assert.equal(k[0].jenis, "maks");
});

test("waktu salat Jakarta sesuai jadwal Kemenag (±2 menit)", () => {
  const w = hitungWaktuSalat("2026-12-07", -6.2, 106.8167, "Asia/Jakarta");
  const menit = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  for (const [k, acuan] of Object.entries({ subuh: "04.06", dzuhur: "11.46", ashar: "15.12", maghrib: "18.00", isya: "19.15" })) {
    assert.ok(Math.abs(menit(w[k as keyof typeof w]) - menit(acuan)) <= 2, `${k} ${w[k as keyof typeof w]} vs ${acuan}`);
  }
});

test("peringatan petir diringkas dari jam-jam bertanda petir", () => {
  assert.equal(ringkasPetir([{ jam: "13.00", kode: 3 }]), null);
  assert.match(ringkasPetir([{ jam: "14.00", kode: 95 }, { jam: "15.00", kode: 95 }]) ?? "", /14\.00–16\.00/);
});
