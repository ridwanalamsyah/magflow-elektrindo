-- Portal Investor: perjanjian, setoran, penempatan modal, pindah proyek, bagi hasil, kabar, dan pertanyaan.
-- Akun investor memakai employees.jenis 'klien' tanpa peran proyek; baris di investors yang membedakannya.
CREATE TABLE IF NOT EXISTS investors (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id  TEXT NOT NULL UNIQUE REFERENCES employees(id),
  nomor_perjanjian   TEXT NOT NULL UNIQUE,
  tanggal_perjanjian TEXT NOT NULL,
  skema        TEXT NOT NULL CHECK (skema IN ('laba_proyek', 'tetap_tahunan', 'lainnya')),
  persen       REAL CHECK (persen IS NULL OR (persen > 0 AND persen <= 100)),
  periode      TEXT NOT NULL CHECK (periode IN ('bulanan', 'triwulan', 'semester', 'tahunan', 'akhir_proyek')),
  ketentuan    TEXT,
  perjanjian_url TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS investor_deposits (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  investor_id  TEXT NOT NULL REFERENCES investors(id),
  tanggal      TEXT NOT NULL,
  nominal      INTEGER NOT NULL CHECK (nominal > 0),
  keterangan   TEXT,
  bukti_url    TEXT,
  status       TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'dibatalkan')),
  dicatat_oleh TEXT REFERENCES employees(id),
  diputus_oleh TEXT REFERENCES employees(id),
  diputus_at   TEXT,
  alasan       TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS investor_deposits_idx ON investor_deposits (investor_id, status);
-- project_id kosong = ditempatkan untuk perusahaan secara umum.
CREATE TABLE IF NOT EXISTS investor_allocations (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  investor_id  TEXT NOT NULL REFERENCES investors(id),
  project_id   TEXT REFERENCES projects(id),
  tanggal      TEXT NOT NULL,
  nominal      INTEGER NOT NULL CHECK (nominal > 0),
  keterangan   TEXT,
  status       TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak')),
  dicatat_oleh TEXT REFERENCES employees(id),
  diputus_oleh TEXT REFERENCES employees(id),
  diputus_at   TEXT,
  alasan       TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS investor_allocations_idx ON investor_allocations (investor_id, status);
-- Pindah modal berlaku hanya setelah direktur dan investor sama-sama setuju.
CREATE TABLE IF NOT EXISTS investor_moves (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  investor_id  TEXT NOT NULL REFERENCES investors(id),
  dari_project TEXT REFERENCES projects(id),
  ke_project   TEXT REFERENCES projects(id),
  nominal      INTEGER NOT NULL CHECK (nominal > 0),
  keterangan   TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'menunggu_direktur' CHECK (status IN ('menunggu_direktur', 'menunggu_investor', 'selesai', 'ditolak_direktur', 'ditolak_investor', 'dibatalkan')),
  dicatat_oleh TEXT REFERENCES employees(id),
  diputus_oleh TEXT REFERENCES employees(id),
  diputus_at   TEXT,
  alasan       TEXT,
  investor_nama    TEXT,
  investor_catatan TEXT,
  investor_at      TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (dari_project IS NOT ke_project)
);
CREATE INDEX IF NOT EXISTS investor_moves_idx ON investor_moves (investor_id, status);
CREATE TABLE IF NOT EXISTS investor_payouts (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  investor_id  TEXT NOT NULL REFERENCES investors(id),
  project_id   TEXT REFERENCES projects(id),
  periode      TEXT NOT NULL,
  nominal      INTEGER NOT NULL CHECK (nominal > 0),
  pajak        INTEGER NOT NULL DEFAULT 0 CHECK (pajak >= 0 AND pajak < nominal),
  jadwal       TEXT NOT NULL,
  keterangan   TEXT,
  status       TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'terjadwal', 'dibayar', 'ditolak')),
  dibayar_tanggal TEXT,
  bukti_url    TEXT,
  dicatat_oleh TEXT REFERENCES employees(id),
  diputus_oleh TEXT REFERENCES employees(id),
  diputus_at   TEXT,
  alasan       TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS investor_payouts_idx ON investor_payouts (investor_id, status);
CREATE TABLE IF NOT EXISTS investor_questions (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  investor_id  TEXT NOT NULL REFERENCES investors(id),
  project_id   TEXT REFERENCES projects(id),
  tanya        TEXT NOT NULL,
  jawab        TEXT,
  dijawab_oleh TEXT REFERENCES employees(id),
  dijawab_at   TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS investor_questions_idx ON investor_questions (investor_id, created_at);
-- Tanpa investor_id dan project_id = untuk semua investor; dengan project_id = untuk pendana proyek itu.
CREATE TABLE IF NOT EXISTS investor_news (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  investor_id  TEXT REFERENCES investors(id),
  project_id   TEXT REFERENCES projects(id),
  judul        TEXT NOT NULL,
  isi          TEXT NOT NULL,
  dibuat_oleh  TEXT REFERENCES employees(id),
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
-- Pemakaian modal yang ditempatkan untuk perusahaan secara umum.
CREATE TABLE IF NOT EXISTS investor_fund_use (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  tanggal      TEXT NOT NULL,
  kelompok     TEXT NOT NULL CHECK (kelompok IN ('material', 'alat', 'upah', 'operasional', 'kantor', 'lainnya')),
  uraian       TEXT NOT NULL,
  nominal      INTEGER NOT NULL CHECK (nominal > 0),
  dibuat_oleh  TEXT REFERENCES employees(id),
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
-- Proyek yang nilai kontrak dan labanya tidak ditampilkan ke investor. Tanpa baris = ditampilkan.
CREATE TABLE IF NOT EXISTS investor_project_hidden (
  project_id   TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
  diatur_oleh  TEXT REFERENCES employees(id),
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
