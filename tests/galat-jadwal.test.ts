import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import type { D1Database } from "@cloudflare/workers-types";
import { MIGRASI } from "../cloudflare/sql-migrasi.ts";
import { catatGalat, samarkan } from "../lib/server/galat.ts";
import { susunJadwalKlien } from "../lib/server/jadwal-klien.ts";
import { saatnyaDiingatkan } from "../lib/server/tugas-terjadwal.ts";

test("data pribadi disamarkan sebelum galat disimpan", () => {
  const t = samarkan("Gagal untuk budi@contoh.co.id 0812-3456-7890 di /kantor/tim?nama=Budi id 0f8fad5b-d9cb-469f-a165-70867728950e", 500);
  for (const x of ["budi", "3456", "nama=Budi", "0f8fad5b"]) assert.ok(!t.includes(x), t);
  assert.match(t, /\/kantor\/tim/);
});

test("galat yang sama dihitung, bukan ditumpuk, dan terbuka lagi bila muncul lagi", async () => {
  const s = new DatabaseSync(":memory:");
  const buat = MIGRASI.flatMap((m) => m.sql).find((q) => q.includes("TABLE IF NOT EXISTS galat_log"))!;
  s.exec(buat);
  const db = { prepare: (sql: string) => ({ bind: (...p: (string | number)[]) => ({ run: async () => s.prepare(sql).run(...p) }) }) } as unknown as D1Database;
  await catatGalat(db, { sumber: "panel", pesan: "TypeError: x", lokasi: "/kantor" });
  s.exec("UPDATE galat_log SET selesai = 1");
  await catatGalat(db, { sumber: "panel", pesan: "TypeError: x", lokasi: "/kantor" });
  await catatGalat(db, { sumber: "server", pesan: "TypeError: x", lokasi: "/kantor" });
  const r = s.prepare("SELECT jumlah, selesai FROM galat_log ORDER BY jumlah DESC").all() as { jumlah: number; selesai: number }[];
  assert.deepEqual(r.map((x) => [x.jumlah, x.selesai]), [[2, 0], [1, 0]]);
});

test("jadwal klien: keadaan tahap dan tahap berikutnya", () => {
  const t = (id: string, mulai: string, selesai: string, progres: number) => ({ id, nama: id, mulai, selesai, bobot: 1, progres, urutan: 0 });
  const j = susunJadwalKlien([t("c", "2026-03-01", "2026-03-31", 0), t("a", "2026-01-01", "2026-01-31", 100), t("b", "2026-02-01", "2026-02-10", 60), t("d", "2026-02-01", "2026-02-28", 20)], "2026-02-15")!;
  assert.deepEqual(j.tahap.map((x) => [x.id, x.keadaan]), [["a", "selesai"], ["b", "lewat"], ["d", "berjalan"], ["c", "nanti"]]);
  assert.equal(j.selesai, 1);
  assert.equal(j.berikutnya?.id, "c");
  assert.equal(j.realisasi, 45);
  assert.equal(susunJadwalKlien([], "2026-02-15"), null);
});

test("pengingat tagihan tidak datang tiap hari", () => {
  assert.deepEqual([8, 7, 5, 3, 1, 0, -1, -2, -7, -8, -14].map(saatnyaDiingatkan), [false, true, false, true, false, true, true, false, true, false, true]);
});
