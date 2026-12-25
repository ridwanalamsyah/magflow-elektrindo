// Berkas ini dibangkitkan oleh scripts/bangun-migrasi.mjs dari cloudflare/migrations/0002+ — jangan diedit manual.
export const MIGRASI: readonly { id: string; sql: readonly string[] }[] = [
  {
    "id": "0002_fitur_lanjutan",
    "sql": [
      "CREATE TABLE IF NOT EXISTS project_tasks (\n  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,\n  nama       TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 200),\n  mulai      TEXT NOT NULL,\n  selesai    TEXT NOT NULL,\n  bobot      REAL NOT NULL DEFAULT 1 CHECK (bobot > 0 AND bobot <= 100),\n  progres    INTEGER NOT NULL DEFAULT 0 CHECK (progres BETWEEN 0 AND 100),\n  urutan     INTEGER NOT NULL DEFAULT 0,\n  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),\n  CHECK (selesai >= mulai)\n);",
      "CREATE INDEX IF NOT EXISTS project_tasks_proyek_idx ON project_tasks (project_id, urutan);",
      "CREATE TABLE IF NOT EXISTS project_budget (\n  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,\n  kategori   TEXT NOT NULL CHECK (kategori IN ('material', 'upah', 'subkon', 'alat', 'operasional', 'lainnya')),\n  uraian     TEXT NOT NULL,\n  nilai      INTEGER NOT NULL CHECK (nilai >= 0),\n  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS project_budget_proyek_idx ON project_budget (project_id);",
      "CREATE TABLE IF NOT EXISTS meeting_minutes (\n  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,\n  tanggal     TEXT NOT NULL,\n  judul       TEXT NOT NULL,\n  peserta     TEXT,\n  isi         TEXT NOT NULL,\n  keputusan   TEXT,\n  dibuat_oleh TEXT REFERENCES employees(id),\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS meeting_minutes_proyek_idx ON meeting_minutes (project_id, tanggal DESC);",
      "CREATE TABLE IF NOT EXISTS project_risks (\n  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,\n  risiko      TEXT NOT NULL,\n  kemungkinan INTEGER NOT NULL CHECK (kemungkinan BETWEEN 1 AND 5),\n  dampak      INTEGER NOT NULL CHECK (dampak BETWEEN 1 AND 5),\n  mitigasi    TEXT,\n  pemilik     TEXT,\n  status      TEXT NOT NULL DEFAULT 'terbuka' CHECK (status IN ('terbuka', 'dimitigasi', 'ditutup')),\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS project_risks_proyek_idx ON project_risks (project_id, status);",
      "CREATE TABLE IF NOT EXISTS project_documents (\n  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,\n  jenis       TEXT NOT NULL CHECK (jenis IN ('as_built', 'gambar', 'manual', 'sertifikat', 'lainnya')),\n  judul       TEXT NOT NULL,\n  file_url    TEXT NOT NULL,\n  tampil_klien INTEGER NOT NULL DEFAULT 1 CHECK (tampil_klien IN (0, 1)),\n  dibuat_oleh TEXT REFERENCES employees(id),\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS project_documents_proyek_idx ON project_documents (project_id);",
      "CREATE TABLE IF NOT EXISTS material_requests (\n  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  nomor        TEXT NOT NULL UNIQUE,\n  project_id   TEXT NOT NULL REFERENCES projects(id),\n  site_id      TEXT REFERENCES sites(id),\n  diminta_oleh TEXT NOT NULL REFERENCES employees(id),\n  dibutuhkan   TEXT,\n  barang       TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(barang) AND json_type(barang) = 'array'),\n  catatan      TEXT,\n  status       TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'dipesan', 'diterima', 'dibatalkan')),\n  alasan       TEXT,\n  diputus_oleh TEXT REFERENCES employees(id),\n  po_id        TEXT REFERENCES purchase_orders(id),\n  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS material_requests_status_idx ON material_requests (status, created_at DESC);",
      "CREATE TABLE IF NOT EXISTS vendor_quotes (\n  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  request_id  TEXT NOT NULL REFERENCES material_requests(id) ON DELETE CASCADE,\n  vendor      TEXT NOT NULL,\n  nilai       INTEGER NOT NULL CHECK (nilai > 0),\n  waktu_hari  INTEGER CHECK (waktu_hari IS NULL OR waktu_hari >= 0),\n  catatan     TEXT,\n  dipilih     INTEGER NOT NULL DEFAULT 0 CHECK (dipilih IN (0, 1)),\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS vendor_quotes_req_idx ON vendor_quotes (request_id);",
      "CREATE TABLE IF NOT EXISTS vehicles (\n  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  nopol         TEXT NOT NULL UNIQUE,\n  nama          TEXT NOT NULL,\n  pajak_sampai  TEXT,\n  kir_sampai    TEXT,\n  servis_km     INTEGER,\n  km            INTEGER NOT NULL DEFAULT 0 CHECK (km >= 0),\n  dipegang_oleh TEXT REFERENCES employees(id),\n  status        TEXT NOT NULL DEFAULT 'tersedia' CHECK (status IN ('tersedia', 'dipakai', 'servis')),\n  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE TABLE IF NOT EXISTS vehicle_logs (\n  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  vehicle_id  TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,\n  employee_id TEXT NOT NULL REFERENCES employees(id),\n  project_id  TEXT REFERENCES projects(id),\n  tanggal     TEXT NOT NULL,\n  tujuan      TEXT NOT NULL,\n  km_awal     INTEGER NOT NULL CHECK (km_awal >= 0),\n  km_akhir    INTEGER CHECK (km_akhir IS NULL OR km_akhir >= km_awal),\n  bbm_rp      INTEGER NOT NULL DEFAULT 0 CHECK (bbm_rp >= 0),\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS vehicle_logs_vehicle_idx ON vehicle_logs (vehicle_id, tanggal DESC);",
      "CREATE TABLE IF NOT EXISTS guarantees (\n  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  jenis      TEXT NOT NULL CHECK (jenis IN ('jaminan_penawaran', 'jaminan_pelaksanaan', 'jaminan_uang_muka', 'jaminan_pemeliharaan', 'asuransi_car', 'asuransi_alat', 'asuransi_kecelakaan', 'lainnya')),\n  nomor      TEXT NOT NULL,\n  penerbit   TEXT NOT NULL,\n  project_id TEXT REFERENCES projects(id),\n  nilai      INTEGER NOT NULL CHECK (nilai >= 0),\n  premi      INTEGER NOT NULL DEFAULT 0 CHECK (premi >= 0),\n  mulai      TEXT NOT NULL,\n  sampai     TEXT NOT NULL,\n  file_url   TEXT,\n  status     TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'dikembalikan', 'diklaim')),\n  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS guarantees_sampai_idx ON guarantees (status, sampai);",
      "CREATE TABLE IF NOT EXISTS letter_numbers (\n  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  nomor       TEXT NOT NULL UNIQUE,\n  kode        TEXT NOT NULL,\n  urut        INTEGER NOT NULL,\n  tahun       INTEGER NOT NULL,\n  tanggal     TEXT NOT NULL,\n  perihal     TEXT NOT NULL,\n  tujuan      TEXT NOT NULL,\n  project_id  TEXT REFERENCES projects(id),\n  dibuat_oleh TEXT REFERENCES employees(id),\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),\n  UNIQUE (kode, tahun, urut)\n);",
      "CREATE TABLE IF NOT EXISTS maintenance_plans (\n  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  project_id     TEXT NOT NULL REFERENCES projects(id),\n  judul          TEXT NOT NULL,\n  interval_bulan INTEGER NOT NULL CHECK (interval_bulan BETWEEN 1 AND 24),\n  berikut        TEXT NOT NULL,\n  sampai         TEXT,\n  nilai_per_kunjungan INTEGER NOT NULL DEFAULT 0 CHECK (nilai_per_kunjungan >= 0),\n  aktif          INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0, 1)),\n  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE TABLE IF NOT EXISTS client_assets (\n  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  project_id     TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,\n  nama           TEXT NOT NULL,\n  merek          TEXT,\n  tipe           TEXT,\n  nomor_seri     TEXT,\n  lokasi         TEXT,\n  dipasang       TEXT,\n  garansi_sampai TEXT,\n  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS client_assets_proyek_idx ON client_assets (project_id);",
      "CREATE TABLE IF NOT EXISTS asset_tests (\n  asset_id       TEXT NOT NULL REFERENCES client_assets(id) ON DELETE CASCADE,\n  test_record_id TEXT NOT NULL REFERENCES test_records(id) ON DELETE CASCADE,\n  PRIMARY KEY (asset_id, test_record_id)\n);",
      "CREATE TABLE IF NOT EXISTS weekly_reports (\n  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,\n  minggu     TEXT NOT NULL,\n  dibuat_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),\n  PRIMARY KEY (project_id, minggu)\n);",
      "CREATE TABLE IF NOT EXISTS trainings (\n  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  employee_id    TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,\n  judul          TEXT NOT NULL,\n  certificate_id TEXT REFERENCES certificates(id) ON DELETE SET NULL,\n  jadwal         TEXT,\n  penyelenggara  TEXT,\n  biaya          INTEGER NOT NULL DEFAULT 0 CHECK (biaya >= 0),\n  sumber         TEXT NOT NULL DEFAULT 'manual' CHECK (sumber IN ('manual', 'otomatis')),\n  status         TEXT NOT NULL DEFAULT 'direncanakan' CHECK (status IN ('direncanakan', 'terjadwal', 'selesai', 'batal')),\n  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE UNIQUE INDEX IF NOT EXISTS trainings_satu_per_sertifikat ON trainings (certificate_id) WHERE certificate_id IS NOT NULL AND status IN ('direncanakan', 'terjadwal');",
      "CREATE TABLE IF NOT EXISTS performance_reviews (\n  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,\n  periode     TEXT NOT NULL,\n  penilai_id  TEXT REFERENCES employees(id),\n  teknis      INTEGER NOT NULL CHECK (teknis BETWEEN 1 AND 5),\n  k3          INTEGER NOT NULL CHECK (k3 BETWEEN 1 AND 5),\n  disiplin    INTEGER NOT NULL CHECK (disiplin BETWEEN 1 AND 5),\n  kerjasama   INTEGER NOT NULL CHECK (kerjasama BETWEEN 1 AND 5),\n  catatan     TEXT,\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),\n  UNIQUE (employee_id, periode)\n);",
      "CREATE TABLE IF NOT EXISTS announcements (\n  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  judul       TEXT NOT NULL,\n  isi         TEXT NOT NULL,\n  penting     INTEGER NOT NULL DEFAULT 0 CHECK (penting IN (0, 1)),\n  project_id  TEXT REFERENCES projects(id),\n  sampai      TEXT,\n  dibuat_oleh TEXT REFERENCES employees(id),\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE TABLE IF NOT EXISTS tenders (\n  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  nama       TEXT NOT NULL,\n  pemberi    TEXT NOT NULL,\n  nilai_hps  INTEGER CHECK (nilai_hps IS NULL OR nilai_hps >= 0),\n  batas      TEXT,\n  status     TEXT NOT NULL DEFAULT 'pantau' CHECK (status IN ('pantau', 'daftar', 'submit', 'menang', 'kalah', 'batal')),\n  catatan    TEXT,\n  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE TABLE IF NOT EXISTS daily_summaries (\n  tanggal   TEXT PRIMARY KEY,\n  isi       TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(isi)),\n  dibuat_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE TABLE IF NOT EXISTS employee_totp (\n  employee_id TEXT PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,\n  rahasia     TEXT NOT NULL,\n  aktif       INTEGER NOT NULL DEFAULT 0 CHECK (aktif IN (0, 1)),\n  dipakai_terakhir INTEGER,\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);"
    ]
  },
  {
    "id": "0003_situs",
    "sql": [
      "CREATE TABLE IF NOT EXISTS site_content (\n  kunci       TEXT PRIMARY KEY,\n  nilai       TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(nilai)),\n  diubah_oleh TEXT REFERENCES employees(id),\n  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE TABLE IF NOT EXISTS site_projects (\n  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  kategori   TEXT NOT NULL DEFAULT 'hv' CHECK (kategori IN ('hv', 'solar', 'maint', 'install', 'ongoing')),\n  judul_id   TEXT NOT NULL,\n  judul_en   TEXT,\n  desk_id    TEXT NOT NULL DEFAULT '',\n  desk_en    TEXT,\n  klien      TEXT NOT NULL DEFAULT '',\n  tahun      TEXT NOT NULL DEFAULT '',\n  label      TEXT NOT NULL DEFAULT '',\n  tags       TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags) AND json_type(tags) = 'array'),\n  foto_url   TEXT,\n  urutan     INTEGER NOT NULL DEFAULT 0,\n  tampil     INTEGER NOT NULL DEFAULT 1 CHECK (tampil IN (0, 1)),\n  sorotan    INTEGER NOT NULL DEFAULT 0 CHECK (sorotan IN (0, 1)),\n  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS idx_site_projects_urutan ON site_projects (tampil, urutan);"
    ]
  },
  {
    "id": "0004_portal_periksa",
    "sql": [
      "ALTER TABLE test_records ADD COLUMN ditinjau_at TEXT;",
      "ALTER TABLE test_records ADD COLUMN ditinjau_oleh TEXT REFERENCES employees(id);",
      "UPDATE test_records SET ditinjau_at = created_at WHERE ditinjau_at IS NULL;",
      "ALTER TABLE bast_handovers ADD COLUMN revisi_catatan TEXT;",
      "ALTER TABLE bast_handovers ADD COLUMN revisi_at TEXT;",
      "ALTER TABLE bast_handovers ADD COLUMN revisi_oleh TEXT;"
    ]
  },
  {
    "id": "0005_situs_menarik",
    "sql": [
      "ALTER TABLE site_projects ADD COLUMN wilayah TEXT NOT NULL DEFAULT '';",
      "ALTER TABLE site_projects ADD COLUMN kebutuhan TEXT NOT NULL DEFAULT '';",
      "ALTER TABLE site_projects ADD COLUMN hasil TEXT NOT NULL DEFAULT '';",
      "ALTER TABLE site_projects ADD COLUMN foto_sebelum TEXT;",
      "ALTER TABLE site_projects ADD COLUMN bawaan_id TEXT;",
      "CREATE TABLE IF NOT EXISTS site_isi (\n  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  jenis      TEXT NOT NULL CHECK (jenis IN ('kabar', 'tim', 'kutipan')),\n  judul      TEXT NOT NULL CHECK (length(judul) BETWEEN 2 AND 160),\n  isi        TEXT NOT NULL DEFAULT '',\n  keterangan TEXT NOT NULL DEFAULT '',\n  tanggal    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d', 'now')),\n  foto_url   TEXT,\n  urutan     INTEGER NOT NULL DEFAULT 0,\n  tampil     INTEGER NOT NULL DEFAULT 1 CHECK (tampil IN (0, 1)),\n  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS idx_site_isi_jenis ON site_isi (jenis, tampil, tanggal);"
    ]
  },
  {
    "id": "0006_pengaman_dan_uji",
    "sql": [
      "ALTER TABLE auth_sessions ADD COLUMN dua_langkah INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE employee_totp ADD COLUMN kode_cadangan TEXT NOT NULL DEFAULT '[]';",
      "ALTER TABLE service_tickets ADD COLUMN foto TEXT NOT NULL DEFAULT '[]';",
      "CREATE TABLE IF NOT EXISTS cadangan_luar (\n  kunci   TEXT PRIMARY KEY,\n  ukuran  INTEGER NOT NULL DEFAULT 0,\n  waktu   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "INSERT OR IGNORE INTO test_templates (id, nama, deskripsi, batas_galat, kolom, status, dipakai) VALUES ('00000000-0000-0000-0000-000000000904', 'Tahanan isolasi trafo (IP dan koreksi suhu)', 'Indeks polarisasi dan tahanan isolasi yang dikoreksi ke 20 °C dihitung otomatis', 0.5, '[{\"kode\":\"ip_hv\",\"label\":\"Indeks polarisasi HV–G\",\"jenis\":\"ip\",\"batas\":2,\"satuan\":\"\"},{\"kode\":\"ip_lv\",\"label\":\"Indeks polarisasi LV–G\",\"jenis\":\"ip\",\"batas\":2,\"satuan\":\"\"},{\"kode\":\"r20_hv\",\"label\":\"Tahanan isolasi HV–G pada 20 °C\",\"jenis\":\"isolasi_suhu\",\"batas\":1000,\"satuan\":\"MΩ\"},{\"kode\":\"r20_lv\",\"label\":\"Tahanan isolasi LV–G pada 20 °C\",\"jenis\":\"isolasi_suhu\",\"batas\":1000,\"satuan\":\"MΩ\"}]', 'draf', 0);",
      "INSERT OR IGNORE INTO test_templates (id, nama, deskripsi, batas_galat, kolom, status, dipakai) VALUES ('00000000-0000-0000-0000-000000000905', 'Rasio trafo per tap', 'Isi tegangan tiap tap dari pelat nama, galatnya dihitung otomatis', 0.5, '[{\"kode\":\"tap_a\",\"label\":\"Fasa A\",\"jenis\":\"rasio_tap\",\"batas\":0.5,\"satuan\":\"\"},{\"kode\":\"tap_b\",\"label\":\"Fasa B\",\"jenis\":\"rasio_tap\",\"batas\":0.5,\"satuan\":\"\"},{\"kode\":\"tap_c\",\"label\":\"Fasa C\",\"jenis\":\"rasio_tap\",\"batas\":0.5,\"satuan\":\"\"}]', 'draf', 0);",
      "INSERT OR IGNORE INTO test_templates (id, nama, deskripsi, batas_galat, kolom, status, dipakai) VALUES ('00000000-0000-0000-0000-000000000906', 'Waktu trip relai arus lebih', 'Waktu seharusnya dihitung dari setelan dan kurva, lalu dibandingkan dengan hasil ukur', 5, '[{\"kode\":\"trip_2x\",\"label\":\"Uji pada 2× setelan\",\"jenis\":\"waktu_rele\",\"batas\":5,\"satuan\":\"s\"},{\"kode\":\"trip_5x\",\"label\":\"Uji pada 5× setelan\",\"jenis\":\"waktu_rele\",\"batas\":5,\"satuan\":\"s\"}]', 'draf', 0);"
    ]
  },
  {
    "id": "0007_pajak_dan_pemantauan",
    "sql": [
      "ALTER TABLE salary_components ADD COLUMN status_ptkp TEXT;",
      "ALTER TABLE payroll_lines ADD COLUMN pph21_manual INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE payroll_lines ADD COLUMN pph21_dasar TEXT;",
      "UPDATE payroll_lines SET pph21_manual = 1, pph21_dasar = 'Diisi manual' WHERE pph21 <> 0;",
      "CREATE TABLE IF NOT EXISTS galat_log (\n  kunci     TEXT PRIMARY KEY,\n  sumber    TEXT NOT NULL CHECK (sumber IN ('situs', 'panel', 'portal', 'server', 'aplikasi')),\n  pesan     TEXT NOT NULL,\n  lokasi    TEXT NOT NULL DEFAULT '',\n  rincian   TEXT NOT NULL DEFAULT '',\n  versi     TEXT NOT NULL DEFAULT '',\n  jumlah    INTEGER NOT NULL DEFAULT 1,\n  pertama   TEXT NOT NULL,\n  terakhir  TEXT NOT NULL,\n  selesai   INTEGER NOT NULL DEFAULT 0\n);",
      "CREATE INDEX IF NOT EXISTS galat_log_terakhir_idx ON galat_log (selesai, terakhir);",
      "CREATE TABLE IF NOT EXISTS weekly_summaries (\n  minggu    TEXT PRIMARY KEY,\n  isi       TEXT NOT NULL,\n  dibuat_at TEXT NOT NULL\n);"
    ]
  },
  {
    "id": "0008_investor",
    "sql": [
      "CREATE TABLE IF NOT EXISTS investors (\n  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  employee_id  TEXT NOT NULL UNIQUE REFERENCES employees(id),\n  nomor_perjanjian   TEXT NOT NULL UNIQUE,\n  tanggal_perjanjian TEXT NOT NULL,\n  skema        TEXT NOT NULL CHECK (skema IN ('laba_proyek', 'tetap_tahunan', 'lainnya')),\n  persen       REAL CHECK (persen IS NULL OR (persen > 0 AND persen <= 100)),\n  periode      TEXT NOT NULL CHECK (periode IN ('bulanan', 'triwulan', 'semester', 'tahunan', 'akhir_proyek')),\n  ketentuan    TEXT,\n  perjanjian_url TEXT,\n  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE TABLE IF NOT EXISTS investor_deposits (\n  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  investor_id  TEXT NOT NULL REFERENCES investors(id),\n  tanggal      TEXT NOT NULL,\n  nominal      INTEGER NOT NULL CHECK (nominal > 0),\n  keterangan   TEXT,\n  bukti_url    TEXT,\n  status       TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'dibatalkan')),\n  dicatat_oleh TEXT REFERENCES employees(id),\n  diputus_oleh TEXT REFERENCES employees(id),\n  diputus_at   TEXT,\n  alasan       TEXT,\n  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS investor_deposits_idx ON investor_deposits (investor_id, status);",
      "CREATE TABLE IF NOT EXISTS investor_allocations (\n  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  investor_id  TEXT NOT NULL REFERENCES investors(id),\n  project_id   TEXT REFERENCES projects(id),\n  tanggal      TEXT NOT NULL,\n  nominal      INTEGER NOT NULL CHECK (nominal > 0),\n  keterangan   TEXT,\n  status       TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak')),\n  dicatat_oleh TEXT REFERENCES employees(id),\n  diputus_oleh TEXT REFERENCES employees(id),\n  diputus_at   TEXT,\n  alasan       TEXT,\n  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS investor_allocations_idx ON investor_allocations (investor_id, status);",
      "CREATE TABLE IF NOT EXISTS investor_moves (\n  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  investor_id  TEXT NOT NULL REFERENCES investors(id),\n  dari_project TEXT REFERENCES projects(id),\n  ke_project   TEXT REFERENCES projects(id),\n  nominal      INTEGER NOT NULL CHECK (nominal > 0),\n  keterangan   TEXT NOT NULL,\n  status       TEXT NOT NULL DEFAULT 'menunggu_direktur' CHECK (status IN ('menunggu_direktur', 'menunggu_investor', 'selesai', 'ditolak_direktur', 'ditolak_investor', 'dibatalkan')),\n  dicatat_oleh TEXT REFERENCES employees(id),\n  diputus_oleh TEXT REFERENCES employees(id),\n  diputus_at   TEXT,\n  alasan       TEXT,\n  investor_nama    TEXT,\n  investor_catatan TEXT,\n  investor_at      TEXT,\n  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),\n  CHECK (dari_project IS NOT ke_project)\n);",
      "CREATE INDEX IF NOT EXISTS investor_moves_idx ON investor_moves (investor_id, status);",
      "CREATE TABLE IF NOT EXISTS investor_payouts (\n  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  investor_id  TEXT NOT NULL REFERENCES investors(id),\n  project_id   TEXT REFERENCES projects(id),\n  periode      TEXT NOT NULL,\n  nominal      INTEGER NOT NULL CHECK (nominal > 0),\n  pajak        INTEGER NOT NULL DEFAULT 0 CHECK (pajak >= 0 AND pajak < nominal),\n  jadwal       TEXT NOT NULL,\n  keterangan   TEXT,\n  status       TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'terjadwal', 'dibayar', 'ditolak')),\n  dibayar_tanggal TEXT,\n  bukti_url    TEXT,\n  dicatat_oleh TEXT REFERENCES employees(id),\n  diputus_oleh TEXT REFERENCES employees(id),\n  diputus_at   TEXT,\n  alasan       TEXT,\n  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS investor_payouts_idx ON investor_payouts (investor_id, status);",
      "CREATE TABLE IF NOT EXISTS investor_questions (\n  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  investor_id  TEXT NOT NULL REFERENCES investors(id),\n  project_id   TEXT REFERENCES projects(id),\n  tanya        TEXT NOT NULL,\n  jawab        TEXT,\n  dijawab_oleh TEXT REFERENCES employees(id),\n  dijawab_at   TEXT,\n  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS investor_questions_idx ON investor_questions (investor_id, created_at);",
      "CREATE TABLE IF NOT EXISTS investor_news (\n  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  investor_id  TEXT REFERENCES investors(id),\n  project_id   TEXT REFERENCES projects(id),\n  judul        TEXT NOT NULL,\n  isi          TEXT NOT NULL,\n  dibuat_oleh  TEXT REFERENCES employees(id),\n  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE TABLE IF NOT EXISTS investor_fund_use (\n  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  tanggal      TEXT NOT NULL,\n  kelompok     TEXT NOT NULL CHECK (kelompok IN ('material', 'alat', 'upah', 'operasional', 'kantor', 'lainnya')),\n  uraian       TEXT NOT NULL,\n  nominal      INTEGER NOT NULL CHECK (nominal > 0),\n  dibuat_oleh  TEXT REFERENCES employees(id),\n  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE TABLE IF NOT EXISTS investor_project_hidden (\n  project_id   TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,\n  diatur_oleh  TEXT REFERENCES employees(id),\n  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);"
    ]
  },
  {
    "id": "0009_bersihkan_catatan",
    "sql": [
      "UPDATE audit_log SET data_lama = json_remove(data_lama, '$.rahasia', '$.kode_cadangan'), data_baru = json_remove(data_baru, '$.rahasia', '$.kode_cadangan') WHERE tabel = 'employee_totp';",
      "UPDATE audit_log SET data_baru = json_remove(data_baru, '$.nama', '$.no_hp', '$.domisili', '$.pengalaman') WHERE aksi = 'PELAMAR_HAPUS';",
      "UPDATE audit_log SET data_baru = json_remove(data_baru, '$.nama', '$.perusahaan', '$.no_hp', '$.email', '$.ringkasan') WHERE aksi = 'PROSPEK_HAPUS';"
    ]
  },
  {
    "id": "0010_invoice_langsung",
    "sql": [
      "ALTER TABLE invoices ADD COLUMN batal_at TEXT;",
      "ALTER TABLE invoices ADD COLUMN batal_alasan TEXT;",
      "ALTER TABLE invoices ADD COLUMN batal_oleh TEXT REFERENCES employees(id);",
      "ALTER TABLE kontrak_klien ADD COLUMN langsung INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE kontrak_klien ADD COLUMN referensi TEXT;",
      "ALTER TABLE projects ADD COLUMN foto TEXT NOT NULL DEFAULT '[]';"
    ]
  },
  {
    "id": "0011_ganti_direktur",
    "sql": [
      "DROP TRIGGER IF EXISTS user_roles_guard_upd;",
      "DROP TRIGGER IF EXISTS user_roles_guard_del;",
      "CREATE TRIGGER IF NOT EXISTS user_roles_guard_upd BEFORE UPDATE ON user_roles FOR EACH ROW WHEN OLD.role = 'direktur' BEGIN SELECT RAISE(ABORT, 'Peran direktur tidak bisa dicabut dari aplikasi'); END;",
      "CREATE TRIGGER IF NOT EXISTS user_roles_guard_del BEFORE DELETE ON user_roles FOR EACH ROW WHEN OLD.role = 'direktur' AND NOT EXISTS (SELECT 1 FROM user_roles r JOIN employees e ON e.id = r.employee_id WHERE r.role = 'direktur' AND r.project_id IS NULL AND e.aktif = 1 AND r.id <> OLD.id) BEGIN SELECT RAISE(ABORT, 'Peran direktur terakhir tidak bisa dicabut.'); END;"
    ]
  },
  {
    "id": "0012_arsip_alat",
    "sql": [
      "ALTER TABLE equipment_assets ADD COLUMN arsip INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE vehicles ADD COLUMN arsip INTEGER NOT NULL DEFAULT 0;"
    ]
  },
  {
    "id": "0013_bpjs",
    "sql": [
      "CREATE TABLE IF NOT EXISTS bpjs_peserta (\n  employee_id TEXT PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,\n  tk_program  TEXT NOT NULL DEFAULT 'tidak' CHECK (tk_program IN ('tidak', 'jkk_jkm', 'jht', 'lengkap')),\n  kes         INTEGER NOT NULL DEFAULT 0,\n  upah        INTEGER NOT NULL DEFAULT 0 CHECK (upah >= 0),\n  diperbarui  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "INSERT OR IGNORE INTO bpjs_peserta (employee_id, tk_program, kes)\nSELECT e.id,\n  CASE WHEN trim(coalesce(e.bpjs_tk, '')) = '' THEN 'tidak' WHEN coalesce(s.bpjs_persen_karyawan, 4) >= 3 THEN 'lengkap' WHEN coalesce(s.bpjs_persen_karyawan, 4) >= 2 THEN 'jht' ELSE 'tidak' END,\n  CASE WHEN trim(coalesce(e.bpjs_kes, '')) <> '' AND (coalesce(s.bpjs_persen_karyawan, 4) >= 4 OR coalesce(s.bpjs_persen_karyawan, 4) = 1) THEN 1 ELSE 0 END\nFROM employees e LEFT JOIN salary_components s ON s.employee_id = e.id WHERE e.jenis = 'internal';",
      "ALTER TABLE profil_perusahaan ADD COLUMN bpjs_jkk_persen REAL;",
      "ALTER TABLE profil_perusahaan ADD COLUMN bpjs_batas_jp INTEGER NOT NULL DEFAULT 11086300;",
      "ALTER TABLE profil_perusahaan ADD COLUMN bpjs_batas_kes INTEGER NOT NULL DEFAULT 12000000;",
      "ALTER TABLE profil_perusahaan ADD COLUMN bpjs_upah_min INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE payroll_lines ADD COLUMN bpjs_dasar INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE payroll_lines ADD COLUMN bpjs_jht INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE payroll_lines ADD COLUMN bpjs_jp INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE payroll_lines ADD COLUMN bpjs_kes INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE payroll_lines ADD COLUMN bpjs_jht_p INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE payroll_lines ADD COLUMN bpjs_jp_p INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE payroll_lines ADD COLUMN bpjs_kes_p INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE payroll_lines ADD COLUMN bpjs_jkk_p INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE payroll_lines ADD COLUMN bpjs_jkm_p INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE payroll_line_sites ADD COLUMN bpjs INTEGER NOT NULL DEFAULT 0;"
    ]
  },
  {
    "id": "0014_pembukuan",
    "sql": [
      "CREATE TABLE IF NOT EXISTS jurnal_manual (\n  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  tanggal     TEXT NOT NULL,\n  jenis       TEXT NOT NULL DEFAULT 'umum' CHECK (jenis IN ('umum', 'penyesuaian', 'saldo_awal')),\n  bukti       TEXT NOT NULL,\n  keterangan  TEXT NOT NULL,\n  baris       TEXT NOT NULL CHECK (json_valid(baris) AND json_type(baris) = 'array'),\n  dibuat_oleh TEXT REFERENCES employees(id),\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS jurnal_manual_idx ON jurnal_manual (tanggal);",
      "CREATE UNIQUE INDEX IF NOT EXISTS jurnal_saldo_awal_satu ON jurnal_manual (jenis) WHERE jenis = 'saldo_awal';",
      "CREATE TABLE IF NOT EXISTS buku_tutup (\n  bulan        TEXT PRIMARY KEY CHECK (length(bulan) = 7),\n  isi          TEXT NOT NULL CHECK (json_valid(isi)),\n  ditutup_oleh TEXT REFERENCES employees(id),\n  ditutup_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE TABLE IF NOT EXISTS aset_tetap (\n  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  nama        TEXT NOT NULL,\n  kelompok    TEXT NOT NULL CHECK (kelompok IN ('asetAlat', 'asetKendaraan', 'asetInventaris', 'asetBangunan', 'asetTanah')),\n  tanggal     TEXT NOT NULL,\n  nilai       INTEGER NOT NULL CHECK (nilai > 0),\n  masa_bulan  INTEGER NOT NULL DEFAULT 48 CHECK (masa_bulan >= 0),\n  residu      INTEGER NOT NULL DEFAULT 0 CHECK (residu >= 0),\n  dilepas     TEXT,\n  catatan     TEXT,\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE TABLE IF NOT EXISTS pajak_potong (\n  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  arah          TEXT NOT NULL CHECK (arah IN ('dipotong', 'memotong')),\n  jenis         TEXT NOT NULL CHECK (jenis IN ('pph23', 'pph4_2')),\n  invoice_id    TEXT REFERENCES invoices(id) ON DELETE CASCADE,\n  bill_id       TEXT REFERENCES vendor_bills(id) ON DELETE CASCADE,\n  tanggal       TEXT NOT NULL,\n  kode_objek    TEXT,\n  dpp           INTEGER NOT NULL CHECK (dpp > 0),\n  tarif         REAL NOT NULL CHECK (tarif > 0 AND tarif <= 100),\n  nilai         INTEGER NOT NULL CHECK (nilai > 0),\n  nomor_bukti   TEXT,\n  tanggal_bukti TEXT,\n  dibuat_oleh   TEXT REFERENCES employees(id),\n  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),\n  CHECK ((arah = 'dipotong' AND invoice_id IS NOT NULL AND bill_id IS NULL) OR (arah = 'memotong' AND bill_id IS NOT NULL AND invoice_id IS NULL))\n);",
      "CREATE UNIQUE INDEX IF NOT EXISTS pajak_potong_invoice ON pajak_potong (invoice_id, jenis) WHERE invoice_id IS NOT NULL;",
      "CREATE UNIQUE INDEX IF NOT EXISTS pajak_potong_bill ON pajak_potong (bill_id, jenis) WHERE bill_id IS NOT NULL;",
      "CREATE TABLE IF NOT EXISTS pajak_lapor (\n  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),\n  masa           TEXT NOT NULL CHECK (length(masa) = 7),\n  jenis          TEXT NOT NULL CHECK (jenis IN ('ppn', 'pph21', 'unifikasi', 'pph25')),\n  setor_tanggal  TEXT,\n  setor_nominal  INTEGER,\n  ntpn           TEXT,\n  lapor_tanggal  TEXT,\n  nomor_bukti    TEXT,\n  diperbarui     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),\n  UNIQUE (masa, jenis)\n);",
      "CREATE TABLE IF NOT EXISTS pajak_tahunan (\n  tahun            INTEGER PRIMARY KEY CHECK (tahun BETWEEN 2015 AND 2100),\n  koreksi_positif  INTEGER NOT NULL DEFAULT 0 CHECK (koreksi_positif >= 0),\n  koreksi_negatif  INTEGER NOT NULL DEFAULT 0 CHECK (koreksi_negatif >= 0),\n  kompensasi_rugi  INTEGER NOT NULL DEFAULT 0 CHECK (kompensasi_rugi >= 0),\n  pph25            INTEGER NOT NULL DEFAULT 0 CHECK (pph25 >= 0),\n  catatan          TEXT,\n  diperbarui       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "ALTER TABLE profil_perusahaan ADD COLUMN buku_mulai TEXT;",
      "ALTER TABLE profil_perusahaan ADD COLUMN pajak_pkp INTEGER NOT NULL DEFAULT 1;",
      "ALTER TABLE profil_perusahaan ADD COLUMN pajak_pph_klien TEXT NOT NULL DEFAULT 'belum';",
      "ALTER TABLE profil_perusahaan ADD COLUMN pajak_ppn_awal INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE profil_perusahaan ADD COLUMN pajak_nitku TEXT;",
      "ALTER TABLE bank_transactions ADD COLUMN akun TEXT;",
      "ALTER TABLE vendor_bills ADD COLUMN tanggal TEXT;",
      "ALTER TABLE vendor_bills ADD COLUMN akun TEXT;",
      "ALTER TABLE vendor_bills ADD COLUMN ppn INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE vendor_bills ADD COLUMN ppn_kredit INTEGER NOT NULL DEFAULT 1;",
      "ALTER TABLE vendor_bills ADD COLUMN nomor_faktur TEXT;",
      "ALTER TABLE vendor_bills ADD COLUMN tanggal_faktur TEXT;",
      "ALTER TABLE vendor_bills ADD COLUMN npwp TEXT;",
      "ALTER TABLE kontrak_klien ADD COLUMN kode_faktur TEXT NOT NULL DEFAULT '04';",
      "ALTER TABLE kontrak_klien ADD COLUMN klien_nitku TEXT;",
      "ALTER TABLE dana_operasional ADD COLUMN selesai_at TEXT;",
      "ALTER TABLE salary_components ADD COLUMN npwp TEXT;"
    ]
  },
  {
    "id": "0015_hak_kerja",
    "sql": [
      "ALTER TABLE employees ADD COLUMN mulai_kerja TEXT;",
      "ALTER TABLE employees ADD COLUMN kontrak_mulai TEXT;",
      "ALTER TABLE employees ADD COLUMN berhenti TEXT;",
      "ALTER TABLE employees ADD COLUMN cuti_tahun INTEGER;",
      "ALTER TABLE payroll_lines ADD COLUMN thr INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE payroll_lines ADD COLUMN kompensasi INTEGER NOT NULL DEFAULT 0;",
      "CREATE TABLE IF NOT EXISTS hak_gaji (\n  id          TEXT PRIMARY KEY,\n  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,\n  jenis       TEXT NOT NULL CHECK (jenis IN ('thr', 'kompensasi')),\n  bulan       TEXT NOT NULL,\n  mulai       TEXT NOT NULL,\n  sampai      TEXT NOT NULL,\n  masa        REAL NOT NULL CHECK (masa > 0),\n  upah        INTEGER NOT NULL CHECK (upah > 0),\n  nominal     INTEGER NOT NULL CHECK (nominal > 0),\n  dibuat_oleh TEXT REFERENCES employees(id) ON DELETE SET NULL,\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),\n  UNIQUE (employee_id, jenis, sampai)\n);",
      "CREATE INDEX IF NOT EXISTS idx_hak_gaji_bulan ON hak_gaji(bulan);",
      "CREATE TABLE IF NOT EXISTS gaji_awal (\n  employee_id  TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,\n  tahun        INTEGER NOT NULL,\n  mulai_bulan  INTEGER NOT NULL CHECK (mulai_bulan BETWEEN 1 AND 11),\n  sampai_bulan INTEGER NOT NULL CHECK (sampai_bulan BETWEEN 1 AND 11),\n  gaji         INTEGER NOT NULL DEFAULT 0,\n  lain         INTEGER NOT NULL DEFAULT 0,\n  bonus        INTEGER NOT NULL DEFAULT 0,\n  asuransi     INTEGER NOT NULL DEFAULT 0,\n  iuran        INTEGER NOT NULL DEFAULT 0,\n  pajak        INTEGER NOT NULL DEFAULT 0,\n  PRIMARY KEY (employee_id, tahun)\n);"
    ]
  },
  {
    "id": "0016_erp_barang_dan_kontrak",
    "sql": [
      "ALTER TABLE quotations ADD COLUMN rincian TEXT;",
      "ALTER TABLE quotations ADD COLUMN project_id TEXT REFERENCES projects(id) ON DELETE SET NULL;",
      "ALTER TABLE quotations ADD COLUMN dikirim_at TEXT;",
      "ALTER TABLE quotations ADD COLUMN tindak_lanjut TEXT;",
      "ALTER TABLE quotations ADD COLUMN catatan_tindak TEXT;",
      "ALTER TABLE quotations ADD COLUMN alasan_kalah TEXT;",
      "ALTER TABLE quotations ADD COLUMN rab_at TEXT;",
      "ALTER TABLE purchase_orders ADD COLUMN rincian TEXT;",
      "ALTER TABLE purchase_orders ADD COLUMN dibutuhkan TEXT;",
      "ALTER TABLE vendor_quotes ADD COLUMN rincian TEXT;",
      "ALTER TABLE vendor_bills ADD COLUMN po_id TEXT REFERENCES purchase_orders(id) ON DELETE SET NULL;",
      "ALTER TABLE delivery_notes ADD COLUMN project_id TEXT REFERENCES projects(id) ON DELETE SET NULL;",
      "ALTER TABLE delivery_notes ADD COLUMN rincian TEXT;",
      "ALTER TABLE kontrak_klien ADD COLUMN retensi_persen REAL NOT NULL DEFAULT 0;",
      "ALTER TABLE kontrak_klien ADD COLUMN retensi_sampai TEXT;",
      "ALTER TABLE kontrak_klien ADD COLUMN nilai_ubah INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE invoices ADD COLUMN retensi INTEGER NOT NULL DEFAULT 0;",
      "ALTER TABLE client_assets ADD COLUMN uji_ulang TEXT;",
      "ALTER TABLE auth_sessions ADD COLUMN perangkat_id TEXT;",
      "ALTER TABLE auth_sessions ADD COLUMN perangkat TEXT;",
      "ALTER TABLE auth_sessions ADD COLUMN dilihat_at TEXT;",
      "CREATE TABLE IF NOT EXISTS stok_barang (\n  id         TEXT PRIMARY KEY,\n  nama       TEXT NOT NULL CHECK (length(nama) >= 2),\n  satuan     TEXT NOT NULL,\n  minimum    REAL NOT NULL DEFAULT 0 CHECK (minimum >= 0),\n  lokasi     TEXT,\n  arsip      INTEGER NOT NULL DEFAULT 0,\n  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE UNIQUE INDEX IF NOT EXISTS idx_stok_barang_nama ON stok_barang(nama COLLATE NOCASE, satuan COLLATE NOCASE);",
      "CREATE TABLE IF NOT EXISTS po_terima (\n  id          TEXT PRIMARY KEY,\n  po_id       TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,\n  baris       INTEGER NOT NULL CHECK (baris >= 0),\n  qty         REAL NOT NULL CHECK (qty > 0),\n  tanggal     TEXT NOT NULL,\n  ke_gudang   INTEGER NOT NULL DEFAULT 0,\n  catatan     TEXT,\n  dibuat_oleh TEXT REFERENCES employees(id) ON DELETE SET NULL,\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS idx_po_terima_po ON po_terima(po_id, baris);",
      "CREATE TABLE IF NOT EXISTS stok_mutasi (\n  id             TEXT PRIMARY KEY,\n  stok_id        TEXT NOT NULL REFERENCES stok_barang(id) ON DELETE CASCADE,\n  jumlah         REAL NOT NULL CHECK (jumlah <> 0),\n  tanggal        TEXT NOT NULL,\n  jenis          TEXT NOT NULL CHECK (jenis IN ('masuk', 'terima_po', 'keluar', 'kembali', 'opname')),\n  harga          REAL NOT NULL DEFAULT 0 CHECK (harga >= 0),\n  po_terima_id   TEXT REFERENCES po_terima(id) ON DELETE CASCADE,\n  surat_jalan_id TEXT REFERENCES delivery_notes(id) ON DELETE CASCADE,\n  project_id     TEXT REFERENCES projects(id) ON DELETE SET NULL,\n  keterangan     TEXT,\n  dibuat_oleh    TEXT REFERENCES employees(id) ON DELETE SET NULL,\n  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS idx_stok_mutasi_stok ON stok_mutasi(stok_id, tanggal);",
      "CREATE INDEX IF NOT EXISTS idx_stok_mutasi_proyek ON stok_mutasi(project_id);",
      "CREATE TRIGGER IF NOT EXISTS trg_stok_cukup BEFORE INSERT ON stok_mutasi WHEN NEW.jumlah < 0 AND (SELECT COALESCE(SUM(jumlah), 0) FROM stok_mutasi WHERE stok_id = NEW.stok_id) + NEW.jumlah < -0.00001 BEGIN SELECT RAISE(ABORT, 'Stok barang tidak cukup'); END;",
      "CREATE TRIGGER IF NOT EXISTS trg_stok_hapus BEFORE DELETE ON stok_mutasi WHEN OLD.jumlah > 0 AND EXISTS (SELECT 1 FROM stok_barang WHERE id = OLD.stok_id) AND (SELECT COALESCE(SUM(jumlah), 0) FROM stok_mutasi WHERE stok_id = OLD.stok_id) - OLD.jumlah < -0.00001 BEGIN SELECT RAISE(ABORT, 'Barang ini sudah dipakai dari gudang'); END;",
      "CREATE TRIGGER IF NOT EXISTS trg_po_terima BEFORE INSERT ON po_terima WHEN COALESCE((SELECT json_extract(rincian, '$[' || NEW.baris || '].qty') FROM purchase_orders WHERE id = NEW.po_id AND status = 'disetujui'), 0) + 0.00001 < NEW.qty + (SELECT COALESCE(SUM(qty), 0) FROM po_terima WHERE po_id = NEW.po_id AND baris = NEW.baris) BEGIN SELECT RAISE(ABORT, 'Jumlah diterima melebihi pesanan'); END;",
      "CREATE TABLE IF NOT EXISTS kontrak_ubah (\n  id                TEXT PRIMARY KEY,\n  kontrak_id        TEXT NOT NULL REFERENCES kontrak_klien(id) ON DELETE CASCADE,\n  nomor             TEXT NOT NULL UNIQUE,\n  tanggal           TEXT NOT NULL,\n  judul             TEXT NOT NULL,\n  alasan            TEXT,\n  rincian           TEXT NOT NULL DEFAULT '[]',\n  nilai             INTEGER NOT NULL,\n  hari_tambah       INTEGER NOT NULL DEFAULT 0,\n  status            TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf', 'diajukan', 'disetujui', 'ditolak')),\n  penandatangan     TEXT,\n  tanda_tangan_url  TEXT,\n  ditandatangani_at TEXT,\n  catatan_klien     TEXT,\n  dibuat_oleh       TEXT REFERENCES employees(id) ON DELETE SET NULL,\n  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS idx_kontrak_ubah_kontrak ON kontrak_ubah(kontrak_id);",
      "CREATE TRIGGER IF NOT EXISTS trg_kontrak_ubah_nilai AFTER UPDATE OF status, nilai ON kontrak_ubah BEGIN UPDATE kontrak_klien SET nilai_ubah = (SELECT COALESCE(SUM(nilai), 0) FROM kontrak_ubah WHERE kontrak_id = NEW.kontrak_id AND status = 'disetujui') WHERE id = NEW.kontrak_id; END;",
      "CREATE TABLE IF NOT EXISTS vendor_nilai (\n  id          TEXT PRIMARY KEY,\n  po_id       TEXT NOT NULL UNIQUE REFERENCES purchase_orders(id) ON DELETE CASCADE,\n  vendor      TEXT NOT NULL,\n  harga       INTEGER NOT NULL CHECK (harga BETWEEN 1 AND 5),\n  waktu       INTEGER NOT NULL CHECK (waktu BETWEEN 1 AND 5),\n  mutu        INTEGER NOT NULL CHECK (mutu BETWEEN 1 AND 5),\n  catatan     TEXT,\n  dibuat_oleh TEXT REFERENCES employees(id) ON DELETE SET NULL,\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE TABLE IF NOT EXISTS klien_nilai (\n  id          TEXT PRIMARY KEY,\n  bast_id     TEXT NOT NULL UNIQUE REFERENCES bast_handovers(id) ON DELETE CASCADE,\n  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,\n  skor        INTEGER NOT NULL CHECK (skor BETWEEN 1 AND 5),\n  komentar    TEXT,\n  oleh        TEXT REFERENCES employees(id) ON DELETE SET NULL,\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE TABLE IF NOT EXISTS surat_karyawan (\n  id          TEXT PRIMARY KEY,\n  nomor       TEXT NOT NULL UNIQUE,\n  jenis       TEXT NOT NULL CHECK (jenis IN ('tugas', 'keterangan', 'peringatan')),\n  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,\n  tanggal     TEXT NOT NULL,\n  perihal     TEXT NOT NULL,\n  isi         TEXT,\n  tempat      TEXT,\n  mulai       TEXT,\n  sampai      TEXT,\n  tingkat     INTEGER CHECK (tingkat IS NULL OR tingkat BETWEEN 1 AND 3),\n  dibuat_oleh TEXT REFERENCES employees(id) ON DELETE SET NULL,\n  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))\n);",
      "CREATE INDEX IF NOT EXISTS idx_surat_karyawan_emp ON surat_karyawan(employee_id);"
    ]
  },
  {
    "id": "0017_profil_dari_invoice",
    "sql": [
      "INSERT INTO audit_log (aktor_id, aksi, tabel, data_baru) SELECT NULL, 'PROFIL_TTD', 'profil_perusahaan', json_object('path', 'profil/17d4d951-3df8-4f64-a97a-23b5a7df2532.png', 'sumber', 'dipasang dari invoice 161') FROM profil_perusahaan WHERE id = 1 AND COALESCE(TRIM(ttd_url), '') = '';",
      "UPDATE profil_perusahaan SET\n  ttd_url = COALESCE(NULLIF(TRIM(ttd_url), ''), 'profil/17d4d951-3df8-4f64-a97a-23b5a7df2532.png'),\n  alamat = COALESCE(NULLIF(TRIM(alamat), ''), 'Jl. Cangkuang Cikalong, Cangkuang, Kab. Bandung, Jawa Barat 40361'),\n  npwp = COALESCE(NULLIF(TRIM(npwp), ''), '0940013626445000'),\n  workshop = COALESCE(NULLIF(TRIM(workshop), ''), 'Jl. Masjid Arrohmah No.9 Pondok Melati, Bekasi 17414'),\n  bank_nama = COALESCE(NULLIF(TRIM(bank_nama), ''), 'BCA'),\n  bank_rekening = COALESCE(NULLIF(TRIM(bank_rekening), ''), '0083717391'),\n  bank_atas_nama = COALESCE(NULLIF(TRIM(bank_atas_nama), ''), 'PT MAGFLOW ELEKTRINDO PERSADA'),\n  bank_cabang = COALESCE(NULLIF(TRIM(bank_cabang), ''), 'KCU Asia Afrika'),\n  penandatangan_nama = COALESCE(NULLIF(TRIM(penandatangan_nama), ''), 'AZHARI'),\n  penandatangan_jabatan = COALESCE(NULLIF(TRIM(penandatangan_jabatan), ''), 'Direktur')\nWHERE id = 1;"
    ]
  },
  {
    "id": "0018_arsip_drive",
    "sql": [
      "CREATE TABLE IF NOT EXISTS drive_arsip (\n  kunci     TEXT PRIMARY KEY,\n  sidik     TEXT NOT NULL DEFAULT '',\n  status    TEXT NOT NULL DEFAULT 'proses' CHECK (status IN ('proses', 'selesai', 'gagal')),\n  berkas_id TEXT,\n  folder    TEXT NOT NULL DEFAULT '',\n  nama      TEXT NOT NULL DEFAULT '',\n  percobaan INTEGER NOT NULL DEFAULT 0,\n  pesan     TEXT,\n  waktu     TEXT NOT NULL\n);",
      "CREATE INDEX IF NOT EXISTS idx_drive_arsip_status ON drive_arsip(status, waktu);",
      "CREATE TABLE IF NOT EXISTS drive_folder (\n  jalur TEXT PRIMARY KEY,\n  id    TEXT NOT NULL\n);"
    ]
  }
];
