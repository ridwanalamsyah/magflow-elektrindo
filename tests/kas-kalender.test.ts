import assert from "node:assert/strict";
import { test } from "node:test";
import { cocokProyek, persenSerapan, tingkatAnggaran } from "../lib/anggaran.ts";
import { kotakBulan, padaHari } from "../lib/kalender.ts";
import { susunKas, susunMingguKas, type ButirKas } from "../lib/kas.ts";

const b = (jenis: ButirKas["jenis"], tanggal: string, nilai: number): ButirKas => ({ jenis, tanggal, nilai, label: jenis });

test("perkiraan kas: saldo berlanjut, lewat tempo masuk bulan berjalan, yang terlalu jauh tidak ikut", () => {
  const butir = [b("tagihan", "2026-10-02", 100), b("tagihan", "2027-01-05", 50), b("gaji", "2026-12-25", 30), b("gaji", "2027-01-25", 30), b("gaji", "2027-02-25", 30), b("pajak", "2027-02-15", 200), b("tagihan", "2027-03-01", 999), b("hutang", "2026-12-30", 0)];
  const k = susunKas("2026-12-24", 10, butir);
  assert.deepEqual(k.map((x) => [x.bulan, x.awal, x.masuk, x.keluar, x.akhir]), [["2026-12", 10, 100, 30, 80], ["2027-01", 80, 50, 30, 100], ["2027-02", 100, 0, 230, -130]]);
  assert.equal(k[0].butir.length, 2);
});

test("rincian mingguan berakhir di saldo yang sama dengan rincian bulanan", () => {
  for (const hari of ["2026-12-24", "2027-01-01", "2027-01-31", "2028-02-29"]) {
    const butir = [b("tagihan", "2020-01-01", 70)];
    for (let i = 0; i < 120; i += 3) butir.push(b(i % 2 ? "hutang" : "tagihan", new Date(Date.parse(`${hari}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10), 11 + i));
    const k = susunKas(hari, 5, butir);
    const m = susunMingguKas(hari, 5, butir);
    assert.equal(m.at(-1)!.akhir, k.at(-1)!.akhir, hari);
    assert.equal(m.reduce((s, x) => s + x.butir.length, 0), k.reduce((s, x) => s + x.butir.length, 0), hari);
  }
});

test("peringatan RAB pada 80% dan 100%", () => {
  assert.equal(tingkatAnggaran({ rab: 0, biaya: 500 }), "aman");
  assert.equal(tingkatAnggaran({ rab: 100, biaya: 79.9 }), "aman");
  assert.equal(tingkatAnggaran({ rab: 100, biaya: 80 }), "hampir");
  assert.equal(tingkatAnggaran({ rab: 100, biaya: 100 }), "hampir");
  assert.equal(tingkatAnggaran({ rab: 1000, biaya: 1001 }), "lewat");
  assert.equal(persenSerapan({ rab: 1000, biaya: 999 }), 99);
  assert.equal(persenSerapan({ rab: 1000, biaya: 1001 }), 101);
  assert.equal(cocokProyek("", { kode: "A-1", nama: "Gardu" }), false);
  assert.equal(cocokProyek("Opname A-1 tahap 2", { kode: "A-1", nama: "Gardu" }), true);
});

test("kotak kalender: mulai Senin, minggu penuh, memuat seluruh bulan", () => {
  for (let m = 1; m <= 36; m++) {
    const bulan = `${2026 + Math.floor((m - 1) / 12)}-${String(((m - 1) % 12) + 1).padStart(2, "0")}`;
    const k = kotakBulan(bulan);
    assert.equal(k.length % 7, 0);
    assert.equal(new Date(`${k[0]}T00:00:00Z`).getUTCDay(), 1);
    const [y, mm] = bulan.split("-").map(Number);
    assert.equal(k.filter((t) => t.startsWith(bulan)).length, new Date(Date.UTC(y, mm, 0)).getUTCDate());
  }
  const a = [{ jenis: "cuti" as const, judul: "x", mulai: "2026-12-30", selesai: "2027-01-02" }];
  assert.equal(padaHari(a, "2027-01-01").length, 1);
  assert.equal(padaHari(a, "2027-01-03").length, 0);
});
