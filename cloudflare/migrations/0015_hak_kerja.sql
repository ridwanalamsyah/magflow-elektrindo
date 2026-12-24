-- Tanggal kerja, THR, kompensasi akhir kontrak, dan gaji tahun berjalan sebelum memakai panel.
ALTER TABLE employees ADD COLUMN mulai_kerja TEXT;
ALTER TABLE employees ADD COLUMN kontrak_mulai TEXT;
ALTER TABLE employees ADD COLUMN berhenti TEXT;
ALTER TABLE employees ADD COLUMN cuti_tahun INTEGER;
ALTER TABLE payroll_lines ADD COLUMN thr INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payroll_lines ADD COLUMN kompensasi INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS hak_gaji (
  id          TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  jenis       TEXT NOT NULL CHECK (jenis IN ('thr', 'kompensasi')),
  bulan       TEXT NOT NULL,
  mulai       TEXT NOT NULL,
  sampai      TEXT NOT NULL,
  masa        REAL NOT NULL CHECK (masa > 0),
  upah        INTEGER NOT NULL CHECK (upah > 0),
  nominal     INTEGER NOT NULL CHECK (nominal > 0),
  dibuat_oleh TEXT REFERENCES employees(id) ON DELETE SET NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (employee_id, jenis, sampai)
);
CREATE INDEX IF NOT EXISTS idx_hak_gaji_bulan ON hak_gaji(bulan);
CREATE TABLE IF NOT EXISTS gaji_awal (
  employee_id  TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  tahun        INTEGER NOT NULL,
  mulai_bulan  INTEGER NOT NULL CHECK (mulai_bulan BETWEEN 1 AND 11),
  sampai_bulan INTEGER NOT NULL CHECK (sampai_bulan BETWEEN 1 AND 11),
  gaji         INTEGER NOT NULL DEFAULT 0,
  lain         INTEGER NOT NULL DEFAULT 0,
  bonus        INTEGER NOT NULL DEFAULT 0,
  asuransi     INTEGER NOT NULL DEFAULT 0,
  iuran        INTEGER NOT NULL DEFAULT 0,
  pajak        INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (employee_id, tahun)
);
