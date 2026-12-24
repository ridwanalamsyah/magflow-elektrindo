-- Invoice tanpa PO, pembatalan invoice dengan alasan, dan foto proyek di Panel Kantor.
-- Invoice yang dibatalkan tetap berstatus 'draf' supaya tidak pernah ikut terhitung sebagai piutang; batal_at yang menandainya.
ALTER TABLE invoices ADD COLUMN batal_at TEXT;
ALTER TABLE invoices ADD COLUMN batal_alasan TEXT;
ALTER TABLE invoices ADD COLUMN batal_oleh TEXT REFERENCES employees(id);
ALTER TABLE kontrak_klien ADD COLUMN langsung INTEGER NOT NULL DEFAULT 0;
ALTER TABLE kontrak_klien ADD COLUMN referensi TEXT;
ALTER TABLE projects ADD COLUMN foto TEXT NOT NULL DEFAULT '[]';
