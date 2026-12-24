import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { RELASI_TABEL } from "../lib/cloudflare/skema.ts";

/** Relasi yang tidak terdaftar menghasilkan data kosong tanpa galat, jadi setiap `.select("tabel(...)")` diperiksa di sini. */
function pecah(s: string) {
  const hasil: string[] = [];
  let dalam = 0;
  let kini = "";
  for (const c of s) {
    if (c === "(") dalam++;
    if (c === ")") dalam--;
    if (c === "," && !dalam) {
      hasil.push(kini.trim());
      kini = "";
    } else kini += c;
  }
  return [...hasil, kini.trim()];
}

test("semua relasi yang dipakai kueri terdaftar di skema", () => {
  const hilang: string[] = [];
  let jumlah = 0;
  const periksa = (tabel: string, pilih: string, berkas: string) => {
    for (const x of pecah(pilih)) {
      const i = x.indexOf("(");
      if (i < 0) continue;
      const nama = x.slice(0, i).trim().split(":").pop()!.replace(/!inner/g, "");
      const m = RELASI_TABEL[tabel]?.[nama] ?? RELASI_TABEL[tabel]?.[nama.split("!")[0]];
      jumlah++;
      if (m) periksa(m.target, x.slice(i + 1, -1), berkas);
      else hilang.push(`${tabel} -> ${nama} (${berkas})`);
    }
  };
  for (const dir of ["lib", "app"]) {
    for (const f of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
      if (!/\.tsx?$/.test(f)) continue;
      const isi = readFileSync(join(dir, f), "utf8");
      for (const m of isi.matchAll(/\.from\(\s*"(\w+)"\s*\)([\s\S]{0,900}?)\.select\(\s*(["'`])([\s\S]*?)\3/g)) {
        if (!m[2].includes(".from(") && m[4].includes("(")) periksa(m[1], m[4].replace(/\$\{[^}]*\}/g, "x"), join(dir, f));
      }
    }
  }
  assert.deepEqual(hilang, []);
  assert.ok(jumlah > 60, `hanya ${jumlah} relasi terbaca`);
});
