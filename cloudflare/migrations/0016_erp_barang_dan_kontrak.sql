-- Rincian per barang, stok gudang, penerimaan PO, retensi, tambah kurang, penilaian, surat karyawan, perangkat masuk.
ALTER TABLE quotations ADD COLUMN rincian TEXT;
ALTER TABLE quotations ADD COLUMN project_id TEXT REFERENCES projects(id) ON DELETE SET NULL;
ALTER TABLE quotations ADD COLUMN dikirim_at TEXT;
ALTER TABLE quotations ADD COLUMN tindak_lanjut TEXT;
ALTER TABLE quotations ADD COLUMN catatan_tindak TEXT;
ALTER TABLE quotations ADD COLUMN alasan_kalah TEXT;
ALTER TABLE quotations ADD COLUMN rab_at TEXT;
ALTER TABLE purchase_orders ADD COLUMN rincian TEXT;
ALTER TABLE purchase_orders ADD COLUMN dibutuhkan TEXT;
ALTER TABLE vendor_quotes ADD COLUMN rincian TEXT;
ALTER TABLE vendor_bills ADD COLUMN po_id TEXT REFERENCES purchase_orders(id) ON DELETE SET NULL;
ALTER TABLE delivery_notes ADD COLUMN project_id TEXT REFERENCES projects(id) ON DELETE SET NULL;
ALTER TABLE delivery_notes ADD COLUMN rincian TEXT;
ALTER TABLE kontrak_klien ADD COLUMN retensi_persen REAL NOT NULL DEFAULT 0;
ALTER TABLE kontrak_klien ADD COLUMN retensi_sampai TEXT;
ALTER TABLE kontrak_klien ADD COLUMN nilai_ubah INTEGER NOT NULL DEFAULT 0;
ALTER TABLE invoices ADD COLUMN retensi INTEGER NOT NULL DEFAULT 0;
ALTER TABLE client_assets ADD COLUMN uji_ulang TEXT;
ALTER TABLE auth_sessions ADD COLUMN perangkat_id TEXT;
ALTER TABLE auth_sessions ADD COLUMN perangkat TEXT;
ALTER TABLE auth_sessions ADD COLUMN dilihat_at TEXT;

CREATE TABLE IF NOT EXISTS stok_barang (
  id         TEXT PRIMARY KEY,
  nama       TEXT NOT NULL CHECK (length(nama) >= 2),
  satuan     TEXT NOT NULL,
  minimum    REAL NOT NULL DEFAULT 0 CHECK (minimum >= 0),
  lokasi     TEXT,
  arsip      INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_stok_barang_nama ON stok_barang(nama COLLATE NOCASE, satuan COLLATE NOCASE);

CREATE TABLE IF NOT EXISTS po_terima (
  id          TEXT PRIMARY KEY,
  po_id       TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  baris       INTEGER NOT NULL CHECK (baris >= 0),
  qty         REAL NOT NULL CHECK (qty > 0),
  tanggal     TEXT NOT NULL,
  ke_gudang   INTEGER NOT NULL DEFAULT 0,
  catatan     TEXT,
  dibuat_oleh TEXT REFERENCES employees(id) ON DELETE SET NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_po_terima_po ON po_terima(po_id, baris);

CREATE TABLE IF NOT EXISTS stok_mutasi (
  id             TEXT PRIMARY KEY,
  stok_id        TEXT NOT NULL REFERENCES stok_barang(id) ON DELETE CASCADE,
  jumlah         REAL NOT NULL CHECK (jumlah <> 0),
  tanggal        TEXT NOT NULL,
  jenis          TEXT NOT NULL CHECK (jenis IN ('masuk', 'terima_po', 'keluar', 'kembali', 'opname')),
  harga          REAL NOT NULL DEFAULT 0 CHECK (harga >= 0),
  po_terima_id   TEXT REFERENCES po_terima(id) ON DELETE CASCADE,
  surat_jalan_id TEXT REFERENCES delivery_notes(id) ON DELETE CASCADE,
  project_id     TEXT REFERENCES projects(id) ON DELETE SET NULL,
  keterangan     TEXT,
  dibuat_oleh    TEXT REFERENCES employees(id) ON DELETE SET NULL,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_stok_mutasi_stok ON stok_mutasi(stok_id, tanggal);
CREATE INDEX IF NOT EXISTS idx_stok_mutasi_proyek ON stok_mutasi(project_id);

CREATE TRIGGER IF NOT EXISTS trg_stok_cukup BEFORE INSERT ON stok_mutasi WHEN NEW.jumlah < 0 AND (SELECT COALESCE(SUM(jumlah), 0) FROM stok_mutasi WHERE stok_id = NEW.stok_id) + NEW.jumlah < -0.00001 BEGIN SELECT RAISE(ABORT, 'Stok barang tidak cukup'); END;
CREATE TRIGGER IF NOT EXISTS trg_stok_hapus BEFORE DELETE ON stok_mutasi WHEN OLD.jumlah > 0 AND EXISTS (SELECT 1 FROM stok_barang WHERE id = OLD.stok_id) AND (SELECT COALESCE(SUM(jumlah), 0) FROM stok_mutasi WHERE stok_id = OLD.stok_id) - OLD.jumlah < -0.00001 BEGIN SELECT RAISE(ABORT, 'Barang ini sudah dipakai dari gudang'); END;
CREATE TRIGGER IF NOT EXISTS trg_po_terima BEFORE INSERT ON po_terima WHEN COALESCE((SELECT json_extract(rincian, '$[' || NEW.baris || '].qty') FROM purchase_orders WHERE id = NEW.po_id AND status = 'disetujui'), 0) + 0.00001 < NEW.qty + (SELECT COALESCE(SUM(qty), 0) FROM po_terima WHERE po_id = NEW.po_id AND baris = NEW.baris) BEGIN SELECT RAISE(ABORT, 'Jumlah diterima melebihi pesanan'); END;

CREATE TABLE IF NOT EXISTS kontrak_ubah (
  id                TEXT PRIMARY KEY,
  kontrak_id        TEXT NOT NULL REFERENCES kontrak_klien(id) ON DELETE CASCADE,
  nomor             TEXT NOT NULL UNIQUE,
  tanggal           TEXT NOT NULL,
  judul             TEXT NOT NULL,
  alasan            TEXT,
  rincian           TEXT NOT NULL DEFAULT '[]',
  nilai             INTEGER NOT NULL,
  hari_tambah       INTEGER NOT NULL DEFAULT 0,
  status            TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf', 'diajukan', 'disetujui', 'ditolak')),
  penandatangan     TEXT,
  tanda_tangan_url  TEXT,
  ditandatangani_at TEXT,
  catatan_klien     TEXT,
  dibuat_oleh       TEXT REFERENCES employees(id) ON DELETE SET NULL,
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_kontrak_ubah_kontrak ON kontrak_ubah(kontrak_id);
CREATE TRIGGER IF NOT EXISTS trg_kontrak_ubah_nilai AFTER UPDATE OF status, nilai ON kontrak_ubah BEGIN UPDATE kontrak_klien SET nilai_ubah = (SELECT COALESCE(SUM(nilai), 0) FROM kontrak_ubah WHERE kontrak_id = NEW.kontrak_id AND status = 'disetujui') WHERE id = NEW.kontrak_id; END;

CREATE TABLE IF NOT EXISTS vendor_nilai (
  id          TEXT PRIMARY KEY,
  po_id       TEXT NOT NULL UNIQUE REFERENCES purchase_orders(id) ON DELETE CASCADE,
  vendor      TEXT NOT NULL,
  harga       INTEGER NOT NULL CHECK (harga BETWEEN 1 AND 5),
  waktu       INTEGER NOT NULL CHECK (waktu BETWEEN 1 AND 5),
  mutu        INTEGER NOT NULL CHECK (mutu BETWEEN 1 AND 5),
  catatan     TEXT,
  dibuat_oleh TEXT REFERENCES employees(id) ON DELETE SET NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS klien_nilai (
  id          TEXT PRIMARY KEY,
  bast_id     TEXT NOT NULL UNIQUE REFERENCES bast_handovers(id) ON DELETE CASCADE,
  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  skor        INTEGER NOT NULL CHECK (skor BETWEEN 1 AND 5),
  komentar    TEXT,
  oleh        TEXT REFERENCES employees(id) ON DELETE SET NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS surat_karyawan (
  id          TEXT PRIMARY KEY,
  nomor       TEXT NOT NULL UNIQUE,
  jenis       TEXT NOT NULL CHECK (jenis IN ('tugas', 'keterangan', 'peringatan')),
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  tanggal     TEXT NOT NULL,
  perihal     TEXT NOT NULL,
  isi         TEXT,
  tempat      TEXT,
  mulai       TEXT,
  sampai      TEXT,
  tingkat     INTEGER CHECK (tingkat IS NULL OR tingkat BETWEEN 1 AND 3),
  dibuat_oleh TEXT REFERENCES employees(id) ON DELETE SET NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_surat_karyawan_emp ON surat_karyawan(employee_id);
