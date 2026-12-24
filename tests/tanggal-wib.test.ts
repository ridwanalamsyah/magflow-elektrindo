import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Server berjalan di UTC. Tanggal "hari ini" tanpa geseran 7 jam menjadi kemarin antara pukul 00.00 dan 07.00 WIB. */
const POLA = [/new Date\(\)\.toISOString\(\)\.slice\(0, ?(4|7|10)\)/, /new Date\(Date\.now\(\) [+-] \d+ \* 86_400_000\)\.toISOString\(\)\.slice/, /new Date\(\)\.get(FullYear|Month|Date|Day)\(/];

test("tanggal hari ini di server selalu memakai WIB", () => {
  const salah: string[] = [];
  for (const akar of ["lib", "app"])
    for (const f of readdirSync(akar, { recursive: true }) as string[]) {
      if (!/\.tsx?$/.test(f)) continue;
      readFileSync(join(akar, f), "utf8").split("\n").forEach((b, i) => POLA.some((p) => p.test(b)) && salah.push(`${join(akar, f)}:${i + 1}`));
    }
  assert.deepEqual(salah, []);
});
