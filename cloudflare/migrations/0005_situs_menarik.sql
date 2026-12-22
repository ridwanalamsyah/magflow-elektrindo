-- Situs publik: cerita proyek (lokasi, sebelum/sesudah, hasil) dan isi berkala (kabar lapangan, tim, kutipan klien).
ALTER TABLE site_projects ADD COLUMN wilayah TEXT NOT NULL DEFAULT '';
ALTER TABLE site_projects ADD COLUMN kebutuhan TEXT NOT NULL DEFAULT '';
ALTER TABLE site_projects ADD COLUMN hasil TEXT NOT NULL DEFAULT '';
ALTER TABLE site_projects ADD COLUMN foto_sebelum TEXT;
-- Menggantikan proyek bawaan situs dengan id ini (alamat halamannya tetap sama).
ALTER TABLE site_projects ADD COLUMN bawaan_id TEXT;
CREATE TABLE IF NOT EXISTS site_isi (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  jenis      TEXT NOT NULL CHECK (jenis IN ('kabar', 'tim', 'kutipan')),
  judul      TEXT NOT NULL CHECK (length(judul) BETWEEN 2 AND 160),
  isi        TEXT NOT NULL DEFAULT '',
  keterangan TEXT NOT NULL DEFAULT '',
  tanggal    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d', 'now')),
  foto_url   TEXT,
  urutan     INTEGER NOT NULL DEFAULT 0,
  tampil     INTEGER NOT NULL DEFAULT 1 CHECK (tampil IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_site_isi_jenis ON site_isi (jenis, tampil, tanggal);
