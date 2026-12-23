import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { gabungDaftar } from "../lib/server/daftar.ts";

/** Penjaga supaya angka di panel selalu sama dengan isi daftarnya. */

test("gabungDaftar: baris terbuka yang lama tetap ikut, tanpa kembar, urutan tetap", () => {
  const semua = Array.from({ length: 10 }, (_, i) => ({ id: 10 - i, status: i % 4 === 3 ? "menunggu" : "selesai" }));
  const buka = semua.filter((r) => r.status === "menunggu");
  const h = gabungDaftar(semua.slice(0, 4), buka);
  assert.deepEqual(h.map((r) => r.id), [10, 9, 8, 7, 3]);
  assert.equal(h.filter((r) => r.status === "menunggu").length, buka.length);
});

test("angka antrean dihitung dari daftar antrean, bukan query terpisah", () => {
  const t = readFileSync("lib/server/antrean.ts", "utf8");
  const fungsi = t.slice(t.indexOf("export const jumlahAntrean"));
  assert.match(fungsi, /hitungAntrean\(await muatAntrean\(ctx\)\)/);
  assert.doesNotMatch(fungsi, /\.from\(/);
});

/**
 * Setiap `.limit(20+)` di halaman panel dan portal harus lewat terbukaDanTerbaru, atau diberi alasan
 * `batas-ok:` di baris yang sama atau tepat di atasnya (daftar murni tampilan, tidak dihitung dan tidak perlu diputuskan).
 */
test("daftar berbatas tidak boleh menyembunyikan baris yang masih terbuka", () => {
  const berkas = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? berkas(join(d, f)) : /\.tsx?$/.test(f) ? [join(d, f)] : []));
  const lolos: string[] = [];
  for (const f of [...berkas("app/(kantor)"), ...berkas("app/portal"), ...berkas("app/investor"), "lib/server/portal.ts", "lib/server/investor.ts", "lib/server/proyek.ts"]) {
    const baris = readFileSync(f, "utf8").split("\n");
    baris.forEach((b, i) => {
      const m = b.match(/\.limit\((\d+)\)/);
      if (m && Number(m[1]) >= 20 && !/batas-ok:/.test(b + (baris[i - 1] ?? ""))) lolos.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(lolos, []);
});
