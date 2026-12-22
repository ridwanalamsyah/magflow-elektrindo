-- Portal klien: hasil uji tampil setelah diperiksa PM, dan klien bisa meminta perbaikan BAST.
ALTER TABLE test_records ADD COLUMN ditinjau_at TEXT;
ALTER TABLE test_records ADD COLUMN ditinjau_oleh TEXT REFERENCES employees(id);
-- Laporan yang sudah terlanjur dilihat klien tidak ditarik kembali.
UPDATE test_records SET ditinjau_at = created_at WHERE ditinjau_at IS NULL;
ALTER TABLE bast_handovers ADD COLUMN revisi_catatan TEXT;
ALTER TABLE bast_handovers ADD COLUMN revisi_at TEXT;
ALTER TABLE bast_handovers ADD COLUMN revisi_oleh TEXT;
