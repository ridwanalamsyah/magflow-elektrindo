import { test } from "node:test";
import assert from "node:assert/strict";
import { base32Dekode, base32Enkode, buatRahasia, cocokkanKode, kodePada } from "../lib/server/totp.ts";

// Vektor uji RFC 6238 (SHA-1, rahasia ASCII "12345678901234567890"), 6 digit terakhir.
const RAHASIA = base32Enkode(new TextEncoder().encode("12345678901234567890"));

test("TOTP cocok dengan vektor uji RFC 6238", async () => {
  const vektor: [number, string][] = [
    [59, "287082"],
    [1111111109, "081804"],
    [1111111111, "050471"],
    [1234567890, "005924"],
    [2000000000, "279037"],
  ];
  for (const [t, kode] of vektor) assert.equal(await kodePada(RAHASIA, Math.floor(t / 30)), kode);
});

test("TOTP menerima geser ±1 langkah dan menolak kode lain", async () => {
  const ms = 1234567890_000;
  const langkah = Math.floor(ms / 30000);
  assert.equal(await cocokkanKode(RAHASIA, "005924", ms), langkah);
  assert.equal(await cocokkanKode(RAHASIA, await kodePada(RAHASIA, langkah - 1), ms), langkah - 1);
  assert.equal(await cocokkanKode(RAHASIA, await kodePada(RAHASIA, langkah + 3), ms), null);
  assert.equal(await cocokkanKode(RAHASIA, "12a456", ms), null);
});

test("base32 bolak-balik dan rahasia 32 karakter", () => {
  const r = buatRahasia();
  assert.equal(r.length, 32);
  assert.equal(base32Enkode(base32Dekode(r)), r);
});
