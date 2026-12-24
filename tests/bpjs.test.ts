import assert from "node:assert/strict";
import { test } from "node:test";
import { bacaSetelanBpjs, hitungBpjs, iuranObjekPajak, iuranPerusahaan, potonganKaryawan } from "../lib/bpjs.ts";

const s = { ...bacaSetelanBpjs(null), jkkPersen: 0.89 };

test("peserta lengkap: potongan 4%, bagian perusahaan sesuai program", () => {
  const i = hitungBpjs({ upah: 5_000_000, upahLapor: 0, program: "lengkap", kes: true }, s);
  assert.deepEqual(i, { dasar: 5_000_000, jht: 100_000, jp: 50_000, kes: 50_000, jhtP: 185_000, jpP: 100_000, kesP: 200_000, jkkP: 44_500, jkmP: 15_000 });
  assert.equal(potonganKaryawan(i), 200_000);
  assert.equal(iuranPerusahaan(i), 544_500);
  assert.equal(iuranObjekPajak(i), 259_500);
});

test("batas atas hanya berlaku untuk pensiun dan kesehatan", () => {
  const i = hitungBpjs({ upah: 20_000_000, upahLapor: 0, program: "lengkap", kes: true }, s);
  assert.deepEqual([i.jht, i.jp, i.kes], [400_000, 110_863, 120_000]);
});

test("tidak ikut atau tanpa gaji berarti nol; program dasar tidak memotong gaji", () => {
  for (const p of [{ upah: 5_000_000, upahLapor: 4_000_000, program: "tidak", kes: false }, { upah: 0, upahLapor: 4_000_000, program: "lengkap", kes: true }] as const) {
    const i = hitungBpjs(p, s);
    assert.equal(potonganKaryawan(i) + iuranPerusahaan(i) + i.dasar, 0);
  }
  const d = hitungBpjs({ upah: 3_000_000, upahLapor: 0, program: "jkk_jkm", kes: false }, s);
  assert.deepEqual([potonganKaryawan(d), iuranPerusahaan(d)], [0, 26_700 + 9_000]);
});

test("upah yang dilaporkan menggantikan gaji; upah minimum hanya untuk kesehatan", () => {
  const i = hitungBpjs({ upah: 1_200_000, upahLapor: 3_000_000, program: "jht", kes: true }, { ...s, upahMin: 4_000_000 });
  assert.deepEqual([i.dasar, i.jht, i.jp, i.kes], [3_000_000, 60_000, 0, 40_000]);
});
