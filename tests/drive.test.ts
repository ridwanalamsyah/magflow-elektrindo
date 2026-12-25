import assert from "node:assert/strict";
import { test } from "node:test";
import { jalurFolder, KELOMPOK_AWAL, namaAman, namaDariKepala, tujuanManual } from "../lib/drive.ts";
import { bukaSandi, konfigGoogle, sandikan } from "../lib/server/google-drive.ts";

const ID = "0b8f7c52-3b0f-4a56-9d5e-1c2d3e4f5a6b";

test("alamat yang boleh disimpan ke Drive hanya rute dokumen kantor", () => {
  assert.deepEqual(tujuanManual(`/api/dokumen/po/${ID}`), { folder: "Keuangan/Purchase order", kunci: `po:${ID}` });
  assert.deepEqual(tujuanManual(`/api/kantor/tagihan/${ID}/pdf?dok=paket&unduh=1`), { folder: "Keuangan/Invoice", kunci: `invoice:${ID}` });
  assert.equal(tujuanManual(`/api/kantor/tagihan/${ID}/pdf?dok=kuitansi`)?.kunci, null);
  assert.equal(tujuanManual("/api/kantor/payroll/slip?bulan=2026-12")?.kunci, "slip:2026-12");
  assert.equal(tujuanManual(`/api/kantor/payroll/slip?bulan=2026-12&employee=${ID}`)?.kunci, null);
  for (const h of ["https://contoh.id/api/dokumen/po/1", "//contoh.id/api/dokumen/po/1", "/api/kantor/backup", "/api/kantor/drive/hubung", "/api/dokumen/../kantor/backup", `/api/dokumen/constructor/${ID}`, "/api/media?path=x", `/api/dokumen/po/${ID}#x`, "/api/kantor/berkas?path=x"]) assert.equal(tujuanManual(h), null, h);
});

test("nama folder dan berkas aman di Drive dan Windows", () => {
  assert.equal(namaAman("161/MEP/INV: Siemens?"), "161-MEP-INV- Siemens-");
  assert.equal(namaAman(".. "), "Tanpa nama");
  assert.equal(jalurFolder("Proyek", "MEP-1 GI/Bay 2", null, "BAST"), "Proyek/MEP-1 GI-Bay 2/BAST");
  assert.equal(namaDariKepala(`attachment; filename="a.pdf"; filename*=UTF-8''Slip%20Gaji.pdf`, "x"), "Slip Gaji.pdf");
  assert.equal(namaDariKepala(null, "Magflow"), "Magflow");
});

test("gaji dan data pribadi tidak ikut sebelum dipilih direktur", () => {
  const awal: string[] = KELOMPOK_AWAL;
  assert.ok(!awal.includes("karyawan") && !awal.includes("database"));
});

test("token Google tersimpan terenkripsi dan tidak terbuka dengan kunci lain", async () => {
  const s = await sandikan("1//token-penyegar", "a".repeat(40));
  assert.ok(!s.includes("token"));
  assert.equal(await bukaSandi(s, "a".repeat(40)), "1//token-penyegar");
  await assert.rejects(bukaSandi(s, "b".repeat(40)));
});

test("alamat uji hanya berlaku untuk komputer sendiri", () => {
  const dasar = { GOOGLE_CLIENT_ID: "x", GOOGLE_CLIENT_SECRET: "y" };
  assert.equal(konfigGoogle({ GOOGLE_CLIENT_ID: "x" }), null);
  assert.equal(konfigGoogle({ ...dasar, DRIVE_ALAMAT_UJI: "https://jahat.id" })?.api, "https://www.googleapis.com");
  assert.equal(konfigGoogle({ ...dasar, DRIVE_ALAMAT_UJI: "http://127.0.0.1:8799" })?.api, "http://127.0.0.1:8799");
});
