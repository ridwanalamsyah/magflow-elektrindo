-- Alat dan kendaraan yang dijual atau rusak hilang dari daftar, tetapi riwayat sewa dan pemakaiannya tetap ada.
ALTER TABLE equipment_assets ADD COLUMN arsip INTEGER NOT NULL DEFAULT 0;
ALTER TABLE vehicles ADD COLUMN arsip INTEGER NOT NULL DEFAULT 0;
