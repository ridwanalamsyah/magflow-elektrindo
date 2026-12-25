-- Dokumen yang sudah disimpan ke Google Drive. `sidik` berubah bila isi dokumennya berubah, lalu berkas yang sama diperbarui.
CREATE TABLE IF NOT EXISTS drive_arsip (
  kunci     TEXT PRIMARY KEY,
  sidik     TEXT NOT NULL DEFAULT '',
  status    TEXT NOT NULL DEFAULT 'proses' CHECK (status IN ('proses', 'selesai', 'gagal')),
  berkas_id TEXT,
  folder    TEXT NOT NULL DEFAULT '',
  nama      TEXT NOT NULL DEFAULT '',
  percobaan INTEGER NOT NULL DEFAULT 0,
  pesan     TEXT,
  waktu     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_drive_arsip_status ON drive_arsip(status, waktu);
CREATE TABLE IF NOT EXISTS drive_folder (
  jalur TEXT PRIMARY KEY,
  id    TEXT NOT NULL
);
