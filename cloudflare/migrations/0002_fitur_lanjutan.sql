-- 0002: fitur lanjutan PRD Fase 2-4.
-- Hanya tabel & indeks baru (idempoten, IF NOT EXISTS) agar aman diterapkan ke database produksi yang sudah berisi data.
-- Dijalankan otomatis sekali oleh MagflowSqliteDO (dicatat di _magflow_meta 'migrasi:0002_fitur_lanjutan').

-- Proyek: jadwal (Gantt + kurva S)
CREATE TABLE IF NOT EXISTS project_tasks (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  nama       TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 200),
  mulai      TEXT NOT NULL,
  selesai    TEXT NOT NULL,
  bobot      REAL NOT NULL DEFAULT 1 CHECK (bobot > 0 AND bobot <= 100),
  progres    INTEGER NOT NULL DEFAULT 0 CHECK (progres BETWEEN 0 AND 100),
  urutan     INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (selesai >= mulai)
);
CREATE INDEX IF NOT EXISTS project_tasks_proyek_idx ON project_tasks (project_id, urutan);

-- Proyek: RAB
CREATE TABLE IF NOT EXISTS project_budget (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  kategori   TEXT NOT NULL CHECK (kategori IN ('material', 'upah', 'subkon', 'alat', 'operasional', 'lainnya')),
  uraian     TEXT NOT NULL,
  nilai      INTEGER NOT NULL CHECK (nilai >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS project_budget_proyek_idx ON project_budget (project_id);

-- Proyek: notulen rapat
CREATE TABLE IF NOT EXISTS meeting_minutes (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  tanggal     TEXT NOT NULL,
  judul       TEXT NOT NULL,
  peserta     TEXT,
  isi         TEXT NOT NULL,
  keputusan   TEXT,
  dibuat_oleh TEXT REFERENCES employees(id),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS meeting_minutes_proyek_idx ON meeting_minutes (project_id, tanggal DESC);

-- Proyek: daftar risiko
CREATE TABLE IF NOT EXISTS project_risks (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  risiko      TEXT NOT NULL,
  kemungkinan INTEGER NOT NULL CHECK (kemungkinan BETWEEN 1 AND 5),
  dampak      INTEGER NOT NULL CHECK (dampak BETWEEN 1 AND 5),
  mitigasi    TEXT,
  pemilik     TEXT,
  status      TEXT NOT NULL DEFAULT 'terbuka' CHECK (status IN ('terbuka', 'dimitigasi', 'ditutup')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS project_risks_proyek_idx ON project_risks (project_id, status);

-- Proyek: dokumen proyek (as-built, gambar, manual) yang bisa ditampilkan ke klien
CREATE TABLE IF NOT EXISTS project_documents (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  jenis       TEXT NOT NULL CHECK (jenis IN ('as_built', 'gambar', 'manual', 'sertifikat', 'lainnya')),
  judul       TEXT NOT NULL,
  file_url    TEXT NOT NULL,
  tampil_klien INTEGER NOT NULL DEFAULT 1 CHECK (tampil_klien IN (0, 1)),
  dibuat_oleh TEXT REFERENCES employees(id),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS project_documents_proyek_idx ON project_documents (project_id);

-- Pengadaan: permintaan barang dari lapangan
CREATE TABLE IF NOT EXISTS material_requests (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  nomor        TEXT NOT NULL UNIQUE,
  project_id   TEXT NOT NULL REFERENCES projects(id),
  site_id      TEXT REFERENCES sites(id),
  diminta_oleh TEXT NOT NULL REFERENCES employees(id),
  dibutuhkan   TEXT,
  barang       TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(barang) AND json_type(barang) = 'array'),
  catatan      TEXT,
  status       TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'dipesan', 'diterima', 'dibatalkan')),
  alasan       TEXT,
  diputus_oleh TEXT REFERENCES employees(id),
  po_id        TEXT REFERENCES purchase_orders(id),
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS material_requests_status_idx ON material_requests (status, created_at DESC);

-- Pengadaan: penawaran harga vendor per permintaan
CREATE TABLE IF NOT EXISTS vendor_quotes (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  request_id  TEXT NOT NULL REFERENCES material_requests(id) ON DELETE CASCADE,
  vendor      TEXT NOT NULL,
  nilai       INTEGER NOT NULL CHECK (nilai > 0),
  waktu_hari  INTEGER CHECK (waktu_hari IS NULL OR waktu_hari >= 0),
  catatan     TEXT,
  dipilih     INTEGER NOT NULL DEFAULT 0 CHECK (dipilih IN (0, 1)),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS vendor_quotes_req_idx ON vendor_quotes (request_id);

-- Kendaraan
CREATE TABLE IF NOT EXISTS vehicles (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  nopol         TEXT NOT NULL UNIQUE,
  nama          TEXT NOT NULL,
  pajak_sampai  TEXT,
  kir_sampai    TEXT,
  servis_km     INTEGER,
  km            INTEGER NOT NULL DEFAULT 0 CHECK (km >= 0),
  dipegang_oleh TEXT REFERENCES employees(id),
  status        TEXT NOT NULL DEFAULT 'tersedia' CHECK (status IN ('tersedia', 'dipakai', 'servis')),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS vehicle_logs (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  vehicle_id  TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  employee_id TEXT NOT NULL REFERENCES employees(id),
  project_id  TEXT REFERENCES projects(id),
  tanggal     TEXT NOT NULL,
  tujuan      TEXT NOT NULL,
  km_awal     INTEGER NOT NULL CHECK (km_awal >= 0),
  km_akhir    INTEGER CHECK (km_akhir IS NULL OR km_akhir >= km_awal),
  bbm_rp      INTEGER NOT NULL DEFAULT 0 CHECK (bbm_rp >= 0),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS vehicle_logs_vehicle_idx ON vehicle_logs (vehicle_id, tanggal DESC);

-- Keuangan: bank garansi, jaminan, asuransi
CREATE TABLE IF NOT EXISTS guarantees (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  jenis      TEXT NOT NULL CHECK (jenis IN ('jaminan_penawaran', 'jaminan_pelaksanaan', 'jaminan_uang_muka', 'jaminan_pemeliharaan', 'asuransi_car', 'asuransi_alat', 'asuransi_kecelakaan', 'lainnya')),
  nomor      TEXT NOT NULL,
  penerbit   TEXT NOT NULL,
  project_id TEXT REFERENCES projects(id),
  nilai      INTEGER NOT NULL CHECK (nilai >= 0),
  premi      INTEGER NOT NULL DEFAULT 0 CHECK (premi >= 0),
  mulai      TEXT NOT NULL,
  sampai     TEXT NOT NULL,
  file_url   TEXT,
  status     TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'dikembalikan', 'diklaim')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS guarantees_sampai_idx ON guarantees (status, sampai);

-- Dokumen: register nomor surat keluar
CREATE TABLE IF NOT EXISTS letter_numbers (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  nomor       TEXT NOT NULL UNIQUE,
  kode        TEXT NOT NULL,
  urut        INTEGER NOT NULL,
  tahun       INTEGER NOT NULL,
  tanggal     TEXT NOT NULL,
  perihal     TEXT NOT NULL,
  tujuan      TEXT NOT NULL,
  project_id  TEXT REFERENCES projects(id),
  dibuat_oleh TEXT REFERENCES employees(id),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (kode, tahun, urut)
);

-- Klien: kontrak pemeliharaan berulang
CREATE TABLE IF NOT EXISTS maintenance_plans (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  project_id     TEXT NOT NULL REFERENCES projects(id),
  judul          TEXT NOT NULL,
  interval_bulan INTEGER NOT NULL CHECK (interval_bulan BETWEEN 1 AND 24),
  berikut        TEXT NOT NULL,
  sampai         TEXT,
  nilai_per_kunjungan INTEGER NOT NULL DEFAULT 0 CHECK (nilai_per_kunjungan >= 0),
  aktif          INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0, 1)),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Klien: aset terpasang, garansi, nomor seri, riwayat uji
CREATE TABLE IF NOT EXISTS client_assets (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  project_id     TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  nama           TEXT NOT NULL,
  merek          TEXT,
  tipe           TEXT,
  nomor_seri     TEXT,
  lokasi         TEXT,
  dipasang       TEXT,
  garansi_sampai TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS client_assets_proyek_idx ON client_assets (project_id);
CREATE TABLE IF NOT EXISTS asset_tests (
  asset_id       TEXT NOT NULL REFERENCES client_assets(id) ON DELETE CASCADE,
  test_record_id TEXT NOT NULL REFERENCES test_records(id) ON DELETE CASCADE,
  PRIMARY KEY (asset_id, test_record_id)
);

-- Klien: log laporan mingguan otomatis
CREATE TABLE IF NOT EXISTS weekly_reports (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  minggu     TEXT NOT NULL,
  dibuat_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (project_id, minggu)
);

-- SDM: pelatihan & jadwal sertifikasi
CREATE TABLE IF NOT EXISTS trainings (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id    TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  judul          TEXT NOT NULL,
  certificate_id TEXT REFERENCES certificates(id) ON DELETE SET NULL,
  jadwal         TEXT,
  penyelenggara  TEXT,
  biaya          INTEGER NOT NULL DEFAULT 0 CHECK (biaya >= 0),
  sumber         TEXT NOT NULL DEFAULT 'manual' CHECK (sumber IN ('manual', 'otomatis')),
  status         TEXT NOT NULL DEFAULT 'direncanakan' CHECK (status IN ('direncanakan', 'terjadwal', 'selesai', 'batal')),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS trainings_satu_per_sertifikat ON trainings (certificate_id) WHERE certificate_id IS NOT NULL AND status IN ('direncanakan', 'terjadwal');

-- SDM: penilaian kinerja
CREATE TABLE IF NOT EXISTS performance_reviews (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  periode     TEXT NOT NULL,
  penilai_id  TEXT REFERENCES employees(id),
  teknis      INTEGER NOT NULL CHECK (teknis BETWEEN 1 AND 5),
  k3          INTEGER NOT NULL CHECK (k3 BETWEEN 1 AND 5),
  disiplin    INTEGER NOT NULL CHECK (disiplin BETWEEN 1 AND 5),
  kerjasama   INTEGER NOT NULL CHECK (kerjasama BETWEEN 1 AND 5),
  catatan     TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (employee_id, periode)
);

-- SDM: pengumuman (panel + aplikasi HP)
CREATE TABLE IF NOT EXISTS announcements (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  judul       TEXT NOT NULL,
  isi         TEXT NOT NULL,
  penting     INTEGER NOT NULL DEFAULT 0 CHECK (penting IN (0, 1)),
  project_id  TEXT REFERENCES projects(id),
  sampai      TEXT,
  dibuat_oleh TEXT REFERENCES employees(id),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Manajemen: tender
CREATE TABLE IF NOT EXISTS tenders (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  nama       TEXT NOT NULL,
  pemberi    TEXT NOT NULL,
  nilai_hps  INTEGER CHECK (nilai_hps IS NULL OR nilai_hps >= 0),
  batas      TEXT,
  status     TEXT NOT NULL DEFAULT 'pantau' CHECK (status IN ('pantau', 'daftar', 'submit', 'menang', 'kalah', 'batal')),
  catatan    TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Manajemen: ringkasan harian 18.00
CREATE TABLE IF NOT EXISTS daily_summaries (
  tanggal   TEXT PRIMARY KEY,
  isi       TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(isi)),
  dibuat_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Keamanan: verifikasi dua langkah (TOTP) web kantor
CREATE TABLE IF NOT EXISTS employee_totp (
  employee_id TEXT PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,
  rahasia     TEXT NOT NULL,
  aktif       INTEGER NOT NULL DEFAULT 0 CHECK (aktif IN (0, 1)),
  dipakai_terakhir INTEGER,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
