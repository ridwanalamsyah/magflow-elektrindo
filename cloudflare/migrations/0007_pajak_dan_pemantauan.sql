-- PPh 21 otomatis: aktif per karyawan hanya setelah status PTKP diisi HR. Angka yang pernah diketik tetap dipakai.
ALTER TABLE salary_components ADD COLUMN status_ptkp TEXT;
ALTER TABLE payroll_lines ADD COLUMN pph21_manual INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payroll_lines ADD COLUMN pph21_dasar TEXT;
UPDATE payroll_lines SET pph21_manual = 1, pph21_dasar = 'Diisi manual' WHERE pph21 <> 0;
-- Catatan galat web, server, dan aplikasi. Satu baris per jenis galat, tanpa data pribadi.
CREATE TABLE IF NOT EXISTS galat_log (
  kunci     TEXT PRIMARY KEY,
  sumber    TEXT NOT NULL CHECK (sumber IN ('situs', 'panel', 'portal', 'server', 'aplikasi')),
  pesan     TEXT NOT NULL,
  lokasi    TEXT NOT NULL DEFAULT '',
  rincian   TEXT NOT NULL DEFAULT '',
  versi     TEXT NOT NULL DEFAULT '',
  jumlah    INTEGER NOT NULL DEFAULT 1,
  pertama   TEXT NOT NULL,
  terakhir  TEXT NOT NULL,
  selesai   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS galat_log_terakhir_idx ON galat_log (selesai, terakhir);
-- Ringkasan mingguan direktur (Senin pagi).
CREATE TABLE IF NOT EXISTS weekly_summaries (
  minggu    TEXT PRIMARY KEY,
  isi       TEXT NOT NULL,
  dibuat_at TEXT NOT NULL
);
