import assert from "node:assert/strict";
import test from "node:test";
import { bacaZip, PenulisZip } from "../lib/zip-sederhana.ts";
import { hitungPlts } from "../lib/plts.ts";
import { hitungPph21, iuranPengurang, pajakPasal17, STATUS_PTKP } from "../lib/pajak.ts";
import { bacaNominal, bacaTanggal, cocokkanMutasi, parseMutasiCsv } from "../lib/rekonsiliasi.ts";
import { angkaDokumen, hitungTermin, persenDokumen, rupiahDokumen, terbilang, totalKontrak } from "../lib/tagihan.ts";

/** Acak dengan benih tetap: ribuan masukan berbeda, tetapi hasil ujinya selalu bisa diulang. */
function acak(benih: number) {
  let a = benih;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const bulat = (r: () => number, a: number, b: number) => Math.floor(r() * (b - a + 1)) + a;

test("termin: total selalu nilai + PPN, dan membagi kontrak menjadi termin tidak pernah melebihi nilainya", () => {
  const r = acak(11);
  const pajak = { ppnPersen: 12, dppPembilang: 11, dppPenyebut: 12 };
  for (let i = 0; i < 3000; i++) {
    const total = bulat(r, 1, 50_000_000_000);
    const persen = r() * 100;
    const h = hitungTermin(total, pajak, { persen });
    assert.ok(Number.isInteger(h.nilaiProgres) && Number.isInteger(h.ppn) && Number.isInteger(h.dpp));
    assert.equal(h.total, h.nilaiProgres + h.ppn);
    assert.ok(h.nilaiProgres >= 0 && h.nilaiProgres <= total);
    assert.ok(Math.abs(h.ppn - h.nilaiProgres * 0.11) <= 1.5, "PPN 12% × 11/12 setara 11%");
    const sisa = hitungTermin(total, pajak, { nilai: total - h.nilaiProgres });
    assert.equal(sisa.nilaiProgres + h.nilaiProgres, total);
  }
  assert.deepEqual(hitungTermin(0, pajak, { nilai: 0 }), { persen: 0, nilaiProgres: 0, dpp: 0, ppn: 0, total: 0 });
  assert.equal(hitungTermin(100, pajak, {}).nilaiProgres, 0);
  assert.equal(hitungTermin(300, pajak, { nilai: 100 }).persen, 33.33333);
  assert.equal(totalKontrak([{ qty: 0.5, hargaSatuan: 3 }, { qty: 2, hargaSatuan: 10 }]), 22);
});

/** Membaca kembali terbilang menjadi angka, untuk membuktikan tidak ada angka yang salah tulis. */
function angkaDari(t: string): number {
  const s: Record<string, number> = { Satu: 1, Dua: 2, Tiga: 3, Empat: 4, Lima: 5, Enam: 6, Tujuh: 7, Delapan: 8, Sembilan: 9, Sepuluh: 10, Sebelas: 11, Seratus: 100, Nol: 0 };
  const b: Record<string, number> = { Ribu: 1e3, Juta: 1e6, Miliar: 1e9, Triliun: 1e12 };
  let total = 0, kelompok = 0, satuan = 0;
  for (const k of t.split(" ")) {
    if (k === "Seribu") total += 1000;
    else if (k === "Belas") satuan += 10;
    else if (k === "Puluh") { kelompok += satuan * 10; satuan = 0; }
    else if (k === "Ratus") { kelompok += satuan * 100; satuan = 0; }
    else if (k in b) { total += (kelompok + satuan) * b[k]; kelompok = satuan = 0; }
    else if (k in s) { kelompok += satuan; satuan = s[k]; }
    else assert.fail(`kata tak dikenal: ${k} di ${t}`);
  }
  return total + kelompok + satuan;
}

test("terbilang selalu bisa dibaca kembali menjadi angka yang sama", () => {
  const r = acak(7);
  for (let n = 0; n <= 2100; n++) assert.equal(angkaDari(terbilang(n)), n);
  for (let i = 0; i < 5000; i++) {
    const n = Math.floor(10 ** (r() * 14.9));
    assert.equal(angkaDari(terbilang(n)), n, String(n));
  }
  for (const n of [1e6, 1e9, 1e12, 1_000_001, 11_000, 100_000, 200_011, 1_001_001_000]) assert.equal(angkaDari(terbilang(n)), n);
});

test("PPh 21: tidak pernah minus di bulan biasa, naik mengikuti penghasilan, dan tidak melebihi 34%", () => {
  const r = acak(3);
  const tahun = { bulan: 0, bruto: 0, iuran: 0, pajak: 0 };
  for (let i = 0; i < 4000; i++) {
    const status = STATUS_PTKP[bulat(r, 0, 7)];
    const a = bulat(r, 0, 60_000_000);
    const b = a + bulat(r, 0, 20_000_000);
    const pa = hitungPph21({ status, bulanKe: bulat(r, 1, 11), bruto: a, iuran: 0, tahun }).pajak;
    const pb = hitungPph21({ status, bulanKe: 6, bruto: b, iuran: 0, tahun }).pajak;
    assert.ok(Number.isInteger(pa) && pa >= 0 && pa <= a * 0.34 + 1);
    assert.ok(pb >= pa);
  }
  for (let i = 0; i < 2000; i++) {
    const p = bulat(r, 0, 8_000_000_000);
    assert.ok(pajakPasal17(p + 1000) >= pajakPasal17(p));
    assert.ok(pajakPasal17(p) <= p * 0.35);
  }
  assert.equal(pajakPasal17(250_000_000), 31_500_000);
  assert.equal(pajakPasal17(500_000_000), 94_000_000);
  assert.equal(pajakPasal17(5_000_000_000), 1_444_000_000);
  assert.equal(pajakPasal17(5_100_000_000), 1_479_000_000);
  assert.equal(iuranPengurang(100_000, -1), 0);
});

test("PLTS: hasil selalu masuk akal untuk masukan apa pun", () => {
  const r = acak(5);
  for (let i = 0; i < 3000; i++) {
    const h = hitungPlts({ kwhHari: r() * 5000 - 100, tarif: r() * 3000, luasAtap: r() * 2000 - 50, wp: r() * 700, psh: r() * 7, effPct: r() * 140 - 20, bufferPct: r() * 150 - 20, hargaKwpJuta: r() * 20 - 1, eskalasiPct: r() * 12 - 1, siangPct: r() * 140 - 20 });
    for (const [k, v] of Object.entries(h)) if (typeof v === "number") assert.ok(Number.isFinite(v), `${k} ${v}`);
    assert.ok(h.nPanel >= 0 && Number.isInteger(h.nPanel) && h.coveragePct >= 0 && h.coveragePct <= 100);
    assert.equal(h.hematPerTahun.length, 10);
    if (h.breakeven !== null) assert.ok(h.breakeven >= 0 && h.breakeven <= 10);
  }
  // Contoh hitungan tangan: 100 kWh siang, 5 jam, efisiensi 100→99%, tanpa cadangan, panel 500 Wp.
  const h = hitungPlts({ kwhHari: 99, tarif: 1000, luasAtap: 70, wp: 500, psh: 5, effPct: 100, bufferPct: 0, hargaKwpJuta: 10, eskalasiPct: 0 });
  assert.equal(h.nPanel, 40);
  assert.equal(h.kwpActual, 20);
  assert.equal(h.biayaInvestasi, 200_000_000);
  assert.equal(h.hematTahun1, 99 * 365 * 1000);
  assert.ok(Math.abs(h.breakeven! - 200_000_000 / 36_135_000) < 1e-9);
  assert.equal(h.netProfit10, 361_350_000 - 200_000_000);
  assert.equal(h.returnPct10, 181);
  assert.equal(h.coveragePct, 100);
  assert.equal(h.maxPanelByRoof, 20);
  assert.equal(h.roofWarning, true);
  assert.ok(Math.abs(h.co2Ton - 31.43745) < 1e-9);
});

test("nominal mutasi bank dibaca benar dalam semua gaya penulisan", () => {
  const r = acak(9);
  for (let i = 0; i < 2000; i++) {
    const n = bulat(r, 1, 99_999_999_999);
    for (const t of [String(n), n.toLocaleString("id-ID"), n.toLocaleString("en-US"), rupiahDokumen(n), `${n}.00`, `${n.toLocaleString("en-US")}.00`, `Rp ${n.toLocaleString("id-ID")}`]) {
      assert.equal(bacaNominal(t), n, t);
    }
  }
  for (const t of ["", "-500", "abc", "12a", "Rp", "1e9", "NaN"]) assert.equal(bacaNominal(t), 0, t);
  assert.equal(bacaTanggal("9/12/2026"), "2026-12-09");
  assert.equal(bacaTanggal("2026-2-9"), "2026-02-09");
  for (const t of ["2026-02-30", "31/02/2026", "13/13/2026", "besok", "", "2026-12-01T00"]) assert.equal(bacaTanggal(t), null, t);
});

test("CSV bank: kutip, titik koma, gaya debit/kredit, dan baris rusak", () => {
  const h = parseMutasiCsv('\uFEFF"Tanggal",ket,arah,nominal\n01/12/2026,"PT ""Maju"", Tbk",CR,"1,212,500,000.00"\n2026-12-02;Bayar vendor;DB;47.628.000,00\n2026-12-03,Tanpa kutip,masuk,1.250.000,00\nrusak\n2026-12-04,Salah arah,entah,500\n2026-02-30,Tanggal salah,masuk,500');
  assert.deepEqual([...h], [
    { tanggal: "2026-12-01", keterangan: 'PT "Maju", Tbk', arah: "masuk", nominal: 1_212_500_000 },
    { tanggal: "2026-12-02", keterangan: "Bayar vendor", arah: "keluar", nominal: 47_628_000 },
    { tanggal: "2026-12-03", keterangan: "Tanpa kutip", arah: "masuk", nominal: 1_250_000 },
  ]);
  assert.equal(h.dilewati, 3);
  const ref = [{ nomor: "A1", pihak: "PT Sinar", nominal: 500, arah: "masuk" as const }, { nomor: "B2", pihak: "PT Cahaya", nominal: 500, arah: "masuk" as const }];
  const m = { tanggal: "2026-12-01", keterangan: "TRF CAHAYA", arah: "masuk" as const, nominal: 500 };
  assert.equal(cocokkanMutasi(m, ref).referensi, "B2 · PT Cahaya");
  assert.equal(cocokkanMutasi({ ...m, arah: "keluar" }, ref).status, "Perlu dicek");
  assert.equal(cocokkanMutasi({ ...m, nominal: 480 }, ref).status, "Perlu dicek");
  assert.match(cocokkanMutasi({ ...m, nominal: 490 }, ref).referensi!, /^B2 \(selisih PPh 2\.0%\)/);
});

test("ZIP: isi acak dibaca kembali persis, berkas acak tidak membuat macet", async () => {
  const r = acak(21);
  for (let i = 0; i < 40; i++) {
    const z = new PenulisZip();
    const asal = Array.from({ length: bulat(r, 1, 6) }, (_, k) => ({ nama: `map/${k}-é😀.bin`, isi: Uint8Array.from({ length: bulat(r, 0, 900) }, () => bulat(r, 0, 255)) }));
    for (const a of asal) z.tambah(a.nama, a.isi);
    const hasil = await bacaZip(z.selesai());
    assert.equal(hasil.length, asal.length);
    for (const [k, h] of hasil.entries()) assert.deepEqual(Buffer.from(await h.baca()), Buffer.from(asal[k].isi));
    const sampah = Uint8Array.from({ length: bulat(r, 0, 400) }, () => bulat(r, 0, 255));
    await assert.rejects(async () => bacaZip(new Blob([sampah])));
  }
});

test("angka dokumen memakai format Indonesia", () => {
  assert.equal(rupiahDokumen(129_852_518), "Rp129.852.518,00");
  assert.equal(angkaDokumen(1234.5, 2), "1.234,50");
  assert.equal(persenDokumen(19.62025), "19,62%");
});

test("PLTS: cadangan, kenaikan tarif, dan batas atap ikut dihitung", () => {
  const dasar = { kwhHari: 100, tarif: 1000, luasAtap: 0, wp: 500, psh: 4, effPct: 80, bufferPct: 0, hargaKwpJuta: 10, eskalasiPct: 0 };
  // 100 / 0,8 / 4 = 31,25 kWp = 62,5 panel 500 Wp.
  assert.equal(hitungPlts(dasar).nPanel, 63);
  assert.equal(hitungPlts({ ...dasar, bufferPct: 20 }).nPanel, 75);
  const naik = hitungPlts({ ...dasar, eskalasiPct: 10 }).hematPerTahun;
  assert.equal(Math.round(naik[0]), 36_500_000);
  assert.equal(Math.round(naik[2]), 44_165_000);
  assert.equal(hitungPlts(dasar).roofWarning, false);
  assert.equal(hitungPlts({ ...dasar, luasAtap: 63 * 3.5 }).roofWarning, false);
  assert.equal(hitungPlts({ ...dasar, luasAtap: 62 * 3.5 }).roofWarning, true);
  for (const x of [{ psh: 0 }, { wp: 0 }, { kwhHari: 0 }]) assert.equal(hitungPlts({ ...dasar, ...x }).nPanel, 0);
});

test("biaya bank otomatis hanya untuk uang keluar kecil", () => {
  const m = { tanggal: "2026-12-01", keterangan: "Biaya admin", arah: "keluar" as const, nominal: 500_000 };
  assert.equal(cocokkanMutasi(m, []).referensi, "Biaya bank (6109)");
  assert.equal(cocokkanMutasi({ ...m, nominal: 500_001 }, []).status, "Perlu dicek");
  assert.equal(cocokkanMutasi({ ...m, arah: "masuk" }, []).status, "Perlu dicek");
  assert.equal(cocokkanMutasi({ ...m, keterangan: "Bayar sewa" }, []).status, "Perlu dicek");
  // Kata pendek seperti "PT" tidak dianggap nama pihak.
  assert.equal(cocokkanMutasi({ ...m, keterangan: "TRF PT LAIN", nominal: 98 }, [{ nomor: "V1", pihak: "PT ABC", nominal: 100, arah: "keluar" }]).status, "Perlu dicek");
});

test("PPh Desember: biaya jabatan dibatasi 6 juta setahun, bulan lain tetap memakai tarif bulanan", () => {
  const tahun = { bulan: 11, bruto: 330_000_000, iuran: 9_900_000, pajak: 40_000_000 };
  // 360 − 6 − 10,8 − 54 = 289,2 juta; pajak 3 + 28,5 + 9,8 = 41,3 juta.
  assert.equal(hitungPph21({ status: "TK/0", bulanKe: 12, bruto: 30_000_000, iuran: 900_000, tahun }).pajak, 1_300_000);
  assert.deepEqual(hitungPph21({ status: "TK/0", bulanKe: 11, bruto: 10_000_000, iuran: 0, tahun }), { pajak: 200_000, dasar: "TER A 2%" });
});
