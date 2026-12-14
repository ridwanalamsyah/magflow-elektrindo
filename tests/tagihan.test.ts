import test from "node:test";
import assert from "node:assert/strict";
import {
  hitungTermin,
  nomorInvoice,
  tanggalInvoice,
  tanggalSurat,
  terbilang,
  terbilangRupiah,
  totalKontrak,
  urutDariNomor,
} from "../lib/tagihan.ts";

const PAJAK = { ppnPersen: 12, dppPembilang: 11, dppPenyebut: 12 };

test("termin Siemens 161: nilai, DPP 11/12, PPN 12%, grand total sama persis dengan invoice", () => {
  const total = totalKontrak([
    { qty: 1, hargaSatuan: 169_250_000 },
    { qty: 1, hargaSatuan: 322_000_000 },
    { qty: 1, hargaSatuan: 105_000_000 },
  ]);
  assert.equal(total, 596_250_000);
  const h = hitungTermin(total, PAJAK, { nilai: 116_984_250 });
  assert.equal(h.dpp, 107_235_563);
  assert.equal(h.ppn, 12_868_268);
  assert.equal(h.total, 129_852_518);
  assert.equal(h.persen.toFixed(2), "19.62");
});

test("termin dari persen dibulatkan ke rupiah", () => {
  const h = hitungTermin(596_250_000, PAJAK, { persen: 10 });
  assert.equal(h.nilaiProgres, 59_625_000);
  assert.equal(h.total, h.nilaiProgres + h.ppn);
});

test("terbilang rupiah", () => {
  assert.equal(
    terbilangRupiah(129_852_518),
    "Seratus Dua Puluh Sembilan Juta Delapan Ratus Lima Puluh Dua Ribu Lima Ratus Delapan Belas Rupiah",
  );
  assert.equal(terbilang(1_000), "Seribu");
  assert.equal(terbilang(11), "Sebelas");
  assert.equal(terbilang(2026), "Dua Ribu Dua Puluh Enam");
  assert.equal(terbilang(1_500_000_000), "Satu Miliar Lima Ratus Juta");
});

test("nomor dan tanggal dokumen", () => {
  assert.equal(nomorInvoice(161, "SEI", 2, "2026-12-09"), "161/MEP-SEI/INV2/XII/2026");
  assert.equal(urutDariNomor("161/MEP-SEI/INV2/XII/2026"), 161);
  assert.equal(urutDariNomor("INV/MEP/2612/0001"), null);
  assert.equal(tanggalInvoice("2026-12-09"), "09-Dec-26");
  assert.equal(tanggalSurat("2026-12-09"), "09 Desember 2026");
});
