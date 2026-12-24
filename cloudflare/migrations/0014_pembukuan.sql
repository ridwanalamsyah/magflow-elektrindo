-- Pembukuan (saldo awal, jurnal manual, tutup buku, aset tetap) dan pajak bulanan.
CREATE TABLE IF NOT EXISTS jurnal_manual (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  tanggal     TEXT NOT NULL,
  jenis       TEXT NOT NULL DEFAULT 'umum' CHECK (jenis IN ('umum', 'penyesuaian', 'saldo_awal')),
  bukti       TEXT NOT NULL,
  keterangan  TEXT NOT NULL,
  baris       TEXT NOT NULL CHECK (json_valid(baris) AND json_type(baris) = 'array'),
  dibuat_oleh TEXT REFERENCES employees(id),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS jurnal_manual_idx ON jurnal_manual (tanggal);
CREATE UNIQUE INDEX IF NOT EXISTS jurnal_saldo_awal_satu ON jurnal_manual (jenis) WHERE jenis = 'saldo_awal';
CREATE TABLE IF NOT EXISTS buku_tutup (
  bulan        TEXT PRIMARY KEY CHECK (length(bulan) = 7),
  isi          TEXT NOT NULL CHECK (json_valid(isi)),
  ditutup_oleh TEXT REFERENCES employees(id),
  ditutup_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS aset_tetap (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  nama        TEXT NOT NULL,
  kelompok    TEXT NOT NULL CHECK (kelompok IN ('asetAlat', 'asetKendaraan', 'asetInventaris', 'asetBangunan', 'asetTanah')),
  tanggal     TEXT NOT NULL,
  nilai       INTEGER NOT NULL CHECK (nilai > 0),
  masa_bulan  INTEGER NOT NULL DEFAULT 48 CHECK (masa_bulan >= 0),
  residu      INTEGER NOT NULL DEFAULT 0 CHECK (residu >= 0),
  dilepas     TEXT,
  catatan     TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS pajak_potong (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  arah          TEXT NOT NULL CHECK (arah IN ('dipotong', 'memotong')),
  jenis         TEXT NOT NULL CHECK (jenis IN ('pph23', 'pph4_2')),
  invoice_id    TEXT REFERENCES invoices(id) ON DELETE CASCADE,
  bill_id       TEXT REFERENCES vendor_bills(id) ON DELETE CASCADE,
  tanggal       TEXT NOT NULL,
  kode_objek    TEXT,
  dpp           INTEGER NOT NULL CHECK (dpp > 0),
  tarif         REAL NOT NULL CHECK (tarif > 0 AND tarif <= 100),
  nilai         INTEGER NOT NULL CHECK (nilai > 0),
  nomor_bukti   TEXT,
  tanggal_bukti TEXT,
  dibuat_oleh   TEXT REFERENCES employees(id),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK ((arah = 'dipotong' AND invoice_id IS NOT NULL AND bill_id IS NULL) OR (arah = 'memotong' AND bill_id IS NOT NULL AND invoice_id IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS pajak_potong_invoice ON pajak_potong (invoice_id, jenis) WHERE invoice_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS pajak_potong_bill ON pajak_potong (bill_id, jenis) WHERE bill_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS pajak_lapor (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  masa           TEXT NOT NULL CHECK (length(masa) = 7),
  jenis          TEXT NOT NULL CHECK (jenis IN ('ppn', 'pph21', 'unifikasi', 'pph25')),
  setor_tanggal  TEXT,
  setor_nominal  INTEGER,
  ntpn           TEXT,
  lapor_tanggal  TEXT,
  nomor_bukti    TEXT,
  diperbarui     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (masa, jenis)
);
CREATE TABLE IF NOT EXISTS pajak_tahunan (
  tahun            INTEGER PRIMARY KEY CHECK (tahun BETWEEN 2015 AND 2100),
  koreksi_positif  INTEGER NOT NULL DEFAULT 0 CHECK (koreksi_positif >= 0),
  koreksi_negatif  INTEGER NOT NULL DEFAULT 0 CHECK (koreksi_negatif >= 0),
  kompensasi_rugi  INTEGER NOT NULL DEFAULT 0 CHECK (kompensasi_rugi >= 0),
  pph25            INTEGER NOT NULL DEFAULT 0 CHECK (pph25 >= 0),
  catatan          TEXT,
  diperbarui       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
ALTER TABLE profil_perusahaan ADD COLUMN buku_mulai TEXT;
ALTER TABLE profil_perusahaan ADD COLUMN pajak_pkp INTEGER NOT NULL DEFAULT 1;
ALTER TABLE profil_perusahaan ADD COLUMN pajak_pph_klien TEXT NOT NULL DEFAULT 'belum';
ALTER TABLE profil_perusahaan ADD COLUMN pajak_ppn_awal INTEGER NOT NULL DEFAULT 0;
ALTER TABLE profil_perusahaan ADD COLUMN pajak_nitku TEXT;
ALTER TABLE bank_transactions ADD COLUMN akun TEXT;
ALTER TABLE vendor_bills ADD COLUMN tanggal TEXT;
ALTER TABLE vendor_bills ADD COLUMN akun TEXT;
ALTER TABLE vendor_bills ADD COLUMN ppn INTEGER NOT NULL DEFAULT 0;
ALTER TABLE vendor_bills ADD COLUMN ppn_kredit INTEGER NOT NULL DEFAULT 1;
ALTER TABLE vendor_bills ADD COLUMN nomor_faktur TEXT;
ALTER TABLE vendor_bills ADD COLUMN tanggal_faktur TEXT;
ALTER TABLE vendor_bills ADD COLUMN npwp TEXT;
ALTER TABLE kontrak_klien ADD COLUMN kode_faktur TEXT NOT NULL DEFAULT '04';
ALTER TABLE kontrak_klien ADD COLUMN klien_nitku TEXT;
ALTER TABLE dana_operasional ADD COLUMN selesai_at TEXT;
ALTER TABLE salary_components ADD COLUMN npwp TEXT;
