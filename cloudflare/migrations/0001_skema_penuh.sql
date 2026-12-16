-- =====================================================================
-- PT. Magflow Elektrindo Persada · FieldOps
-- Cloudflare D1 (SQLite) — Migrasi 0001: Skema Penuh (67 Tabel Aplikasi + 2 Tabel Auth)
-- Menggantikan seluruh migrasi PostgreSQL/Supabase 0001 s.d. 0014.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Autentikasi Internal D1 (pengganti Supabase Auth / auth.users)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS auth_users (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  email          TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash  TEXT NOT NULL,
  user_metadata  TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(user_metadata)),
  token_version  INTEGER NOT NULL DEFAULT 1,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  id                 TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  user_id            TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  refresh_token_hash TEXT NOT NULL UNIQUE,
  expires_at         INTEGER NOT NULL,
  revoked            INTEGER NOT NULL DEFAULT 0 CHECK (revoked IN (0, 1)),
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS auth_sessions_user_idx ON auth_sessions(user_id);

-- ---------------------------------------------------------------------
-- 1. Identitas, Proyek, Site, Peran, Perangkat, Wajah, Sertifikat
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS employees (
  id                 TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  auth_user_id       TEXT UNIQUE REFERENCES auth_users(id) ON DELETE SET NULL,
  jenis              TEXT NOT NULL DEFAULT 'internal' CHECK (jenis IN ('internal', 'klien')),
  nik                TEXT UNIQUE,
  nama               TEXT NOT NULL,
  email              TEXT UNIQUE COLLATE NOCASE,
  no_hp              TEXT NOT NULL UNIQUE,
  jabatan            TEXT,
  status_kontrak     TEXT CHECK (status_kontrak IN ('tetap', 'pkwt', 'harian', 'eksternal')),
  kontrak_sampai     TEXT,
  bpjs_tk            TEXT,
  bpjs_kes           TEXT,
  rekening           TEXT,
  sisa_cuti          INTEGER NOT NULL DEFAULT 12 CHECK (sisa_cuti >= 0),
  aktif              INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0, 1)),
  persetujuan_pdp_at TEXT,
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS projects (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  kode          TEXT NOT NULL UNIQUE,
  nama          TEXT NOT NULL,
  klien         TEXT,
  nilai_kontrak INTEGER CHECK (nilai_kontrak IS NULL OR nilai_kontrak >= 0),
  mulai         TEXT,
  selesai       TEXT,
  status        TEXT NOT NULL DEFAULT 'rencana' CHECK (status IN ('rencana', 'berjalan', 'selesai', 'ditunda')),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS user_roles (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('teknisi', 'site_lead', 'hse', 'pm', 'finance', 'hr', 'direktur', 'klien')),
  project_id  TEXT REFERENCES projects(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS user_roles_unik ON user_roles (employee_id, role, COALESCE(project_id, ''));
CREATE INDEX IF NOT EXISTS user_roles_employee_idx ON user_roles (employee_id);
CREATE INDEX IF NOT EXISTS user_roles_project_idx ON user_roles (project_id);

CREATE TABLE IF NOT EXISTS devices (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id    TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  device_id      TEXT NOT NULL,
  nama_perangkat TEXT,
  alasan_pindah  TEXT,
  didaftarkan    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  aktif          INTEGER NOT NULL DEFAULT 0 CHECK (aktif IN (0, 1)),
  status         TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'aktif', 'ditolak', 'nonaktif')),
  disetujui_oleh TEXT REFERENCES employees(id),
  UNIQUE (employee_id, device_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS devices_satu_aktif ON devices (employee_id) WHERE aktif = 1;

CREATE TABLE IF NOT EXISTS face_templates (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  embedding   TEXT NOT NULL CHECK (json_valid(embedding) AND json_type(embedding) = 'array'),
  sudut       TEXT NOT NULL CHECK (sudut IN ('depan', 'kiri', 'kanan')),
  versi       TEXT NOT NULL DEFAULT 'kontur-v1',
  dibuat      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (employee_id, sudut)
);

CREATE TABLE IF NOT EXISTS sites (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  nama       TEXT NOT NULL,
  lat        REAL NOT NULL,
  lng        REAL NOT NULL,
  radius_m   INTEGER NOT NULL DEFAULT 150 CHECK (radius_m BETWEEN 10 AND 5000),
  zona_waktu TEXT NOT NULL DEFAULT 'Asia/Jakarta' CHECK (zona_waktu IN ('Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura')),
  jam_masuk  TEXT NOT NULL DEFAULT '07:30',
  jam_pulang TEXT NOT NULL DEFAULT '16:30'
);
CREATE INDEX IF NOT EXISTS sites_project_idx ON sites (project_id);

CREATE TABLE IF NOT EXISTS certificates (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id    TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  jenis          TEXT NOT NULL,
  nomor          TEXT,
  berlaku_sampai TEXT,
  file_url       TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS certificates_employee_idx ON certificates (employee_id);

CREATE TABLE IF NOT EXISTS assignments (
  id              TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id     TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  site_id         TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  tanggal_mulai   TEXT NOT NULL,
  tanggal_selesai TEXT,
  shift           TEXT NOT NULL DEFAULT 'pagi',
  CHECK (tanggal_selesai IS NULL OR tanggal_selesai >= tanggal_mulai)
);
CREATE INDEX IF NOT EXISTS assignments_employee_idx ON assignments (employee_id);
CREATE INDEX IF NOT EXISTS assignments_site_idx ON assignments (site_id);

-- ---------------------------------------------------------------------
-- 2. Absensi, K3, Laporan Harian, Pengajuan, Persetujuan, Audit
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attendance (
  id               TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id      TEXT NOT NULL REFERENCES employees(id),
  site_id          TEXT NOT NULL REFERENCES sites(id),
  jenis            TEXT NOT NULL CHECK (jenis IN ('masuk', 'pulang')),
  waktu_server     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  waktu_hp         TEXT,
  lat              REAL,
  lng              REAL,
  akurasi          REAL,
  jarak_m          REAL,
  dalam_area       INTEGER CHECK (dalam_area IS NULL OR dalam_area IN (0, 1)),
  wajah_cocok      INTEGER CHECK (wajah_cocok IS NULL OR wajah_cocok IN (0, 1)),
  skor_wajah       REAL,
  foto_url         TEXT,
  apd_ok           INTEGER NOT NULL DEFAULT 0 CHECK (apd_ok IN (0, 1)),
  alasan_luar_area TEXT,
  perlu_periksa_hr INTEGER NOT NULL DEFAULT 0 CHECK (perlu_periksa_hr IN (0, 1)),
  status           TEXT NOT NULL DEFAULT 'disetujui' CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'dibatalkan')),
  disetujui_oleh   TEXT REFERENCES employees(id),
  offline          INTEGER NOT NULL DEFAULT 0 CHECK (offline IN (0, 1)),
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS attendance_emp_waktu_idx ON attendance (employee_id, waktu_server DESC);
CREATE INDEX IF NOT EXISTS attendance_site_waktu_idx ON attendance (site_id, waktu_server DESC);

CREATE TABLE IF NOT EXISTS apd_checks (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  attendance_id TEXT NOT NULL REFERENCES attendance(id) ON DELETE CASCADE,
  item          TEXT NOT NULL,
  ok            INTEGER NOT NULL CHECK (ok IN (0, 1))
);
CREATE INDEX IF NOT EXISTS apd_checks_att_idx ON apd_checks (attendance_id);

CREATE TABLE IF NOT EXISTS toolbox_meetings (
  id                  TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  site_id             TEXT NOT NULL REFERENCES sites(id),
  tanggal             TEXT NOT NULL DEFAULT (date('now', '+7 hours')),
  topik               TEXT NOT NULL,
  pemimpin_id         TEXT NOT NULL REFERENCES employees(id),
  peserta             TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(peserta) AND json_type(peserta) = 'array'),
  foto_url            TEXT,
  nomor_izin          TEXT,
  loto_terpasang      INTEGER NOT NULL DEFAULT 0 CHECK (loto_terpasang IN (0, 1)),
  pembumian_terpasang INTEGER NOT NULL DEFAULT 0 CHECK (pembumian_terpasang IN (0, 1)),
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS work_permits (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  site_id     TEXT NOT NULL REFERENCES sites(id),
  nomor       TEXT,
  jenis       TEXT NOT NULL,
  pemasang_id TEXT NOT NULL REFERENCES employees(id),
  mulai       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  selesai     TEXT,
  status      TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'dicabut'))
);

CREATE TABLE IF NOT EXISTS sos_events (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id TEXT NOT NULL REFERENCES employees(id),
  site_id     TEXT REFERENCES sites(id),
  jenis       TEXT,
  lat         REAL,
  lng         REAL,
  waktu       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  penerima    TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(penerima) AND json_type(penerima) = 'array'),
  status      TEXT NOT NULL DEFAULT 'terkirim' CHECK (status IN ('terkirim', 'dibatalkan', 'ditangani', 'selesai'))
);

CREATE TABLE IF NOT EXISTS incidents (
  id               TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  site_id          TEXT NOT NULL REFERENCES sites(id),
  jenis            TEXT NOT NULL,
  cedera           INTEGER NOT NULL DEFAULT 0 CHECK (cedera IN (0, 1)),
  kronologi        TEXT,
  tindakan_diambil TEXT,
  foto_url         TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(foto_url) AND json_type(foto_url) = 'array'),
  pelapor_id       TEXT NOT NULL REFERENCES employees(id),
  status           TEXT NOT NULL DEFAULT 'dilaporkan' CHECK (status IN ('draf', 'dilaporkan', 'diselidiki', 'ditutup')),
  ditutup_oleh     TEXT REFERENCES employees(id),
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS daily_reports (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id    TEXT NOT NULL REFERENCES employees(id),
  site_id        TEXT NOT NULL REFERENCES sites(id),
  tanggal        TEXT NOT NULL DEFAULT (date('now', '+7 hours')),
  progres_persen INTEGER NOT NULL CHECK (progres_persen BETWEEN 0 AND 100),
  uraian         TEXT NOT NULL,
  foto_sebelum   TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(foto_sebelum) AND json_type(foto_sebelum) = 'array'),
  foto_progres   TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(foto_progres) AND json_type(foto_progres) = 'array'),
  foto_sesudah   TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(foto_sesudah) AND json_type(foto_sesudah) = 'array'),
  status         TEXT NOT NULL DEFAULT 'dikirim' CHECK (status IN ('dikirim', 'diterima', 'dikembalikan')),
  alasan         TEXT,
  diperiksa_oleh TEXT REFERENCES employees(id),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (employee_id, site_id, tanggal)
);

CREATE TABLE IF NOT EXISTS requests (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id  TEXT NOT NULL REFERENCES employees(id),
  jenis        TEXT NOT NULL CHECK (jenis IN ('izin', 'cuti', 'lembur', 'sppd')),
  mulai        TEXT NOT NULL,
  selesai      TEXT,
  jam          REAL,
  alasan       TEXT,
  status       TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'dibatalkan')),
  penyetuju_id TEXT REFERENCES employees(id),
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS requests_employee_idx ON requests (employee_id);

CREATE TABLE IF NOT EXISTS approvals (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  objek        TEXT NOT NULL,
  objek_id     TEXT NOT NULL,
  penyetuju_id TEXT NOT NULL REFERENCES employees(id),
  keputusan    TEXT NOT NULL CHECK (keputusan IN ('menunggu', 'disetujui', 'ditolak', 'dibatalkan')),
  catatan      TEXT,
  waktu        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS approvals_objek_idx ON approvals (objek, objek_id);

CREATE TABLE IF NOT EXISTS payroll_periods (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  bulan        TEXT NOT NULL UNIQUE CHECK (substr(bulan, 9, 2) = '01'),
  mulai        TEXT,
  sampai       TEXT,
  status       TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf', 'direkap', 'dikunci')),
  dikunci_oleh TEXT REFERENCES employees(id),
  dikunci_at   TEXT
);

CREATE TABLE IF NOT EXISTS audit_log (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  aktor_id  TEXT,
  aksi      TEXT NOT NULL,
  tabel     TEXT NOT NULL,
  data_lama TEXT CHECK (data_lama IS NULL OR json_valid(data_lama)),
  data_baru TEXT CHECK (data_baru IS NULL OR json_valid(data_baru)),
  waktu     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS audit_log_tabel_waktu_idx ON audit_log (tabel, waktu DESC);

CREATE TABLE IF NOT EXISTS employee_pins (
  employee_id TEXT PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,
  pin_hash    TEXT NOT NULL,
  pin_salt    TEXT NOT NULL,
  diperbarui  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS location_anomalies (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id  TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  site_id      TEXT REFERENCES sites(id) ON DELETE SET NULL,
  alasan       TEXT NOT NULL CHECK (alasan IN ('aplikasi_mock', 'akurasi_buruk', 'loncatan_lokasi')),
  lat          REAL,
  lng          REAL,
  akurasi      REAL,
  detail       TEXT,
  waktu_server TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS location_anomalies_emp_idx ON location_anomalies (employee_id, waktu_server DESC);

CREATE TABLE IF NOT EXISTS fit_to_work_checks (
  id                  TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id         TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  site_id             TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  tanggal             TEXT NOT NULL DEFAULT (date('now', '+7 hours')),
  tidur_cukup         INTEGER NOT NULL CHECK (tidur_cukup IN (0, 1)),
  tidak_sakit         INTEGER NOT NULL CHECK (tidak_sakit IN (0, 1)),
  tidak_obat_kantuk   INTEGER NOT NULL CHECK (tidak_obat_kantuk IN (0, 1)),
  siap_ketinggian     INTEGER NOT NULL CHECK (siap_ketinggian IN (0, 1)),
  perlu_perhatian_hse INTEGER GENERATED ALWAYS AS (
    CASE WHEN (tidur_cukup = 1 AND tidak_sakit = 1 AND tidak_obat_kantuk = 1 AND siap_ketinggian = 1) THEN 0 ELSE 1 END
  ) STORED,
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (employee_id, site_id, tanggal)
);

CREATE TABLE IF NOT EXISTS notifications (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  kategori    TEXT NOT NULL CHECK (kategori IN ('persetujuan', 'k3', 'tugas', 'sistem')),
  judul       TEXT NOT NULL,
  isi         TEXT NOT NULL,
  tautan      TEXT,
  dibaca      INTEGER NOT NULL DEFAULT 0 CHECK (dibaca IN (0, 1)),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS notifications_emp_idx ON notifications (employee_id, created_at DESC);

CREATE TABLE IF NOT EXISTS role_permissions (
  hak        TEXT NOT NULL,
  role       TEXT NOT NULL CHECK (role IN ('teknisi', 'site_lead', 'hse', 'pm', 'finance', 'hr', 'direktur', 'klien')),
  diizinkan  INTEGER NOT NULL DEFAULT 0 CHECK (diizinkan IN (0, 1)),
  updated_by TEXT REFERENCES employees(id),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (hak, role)
);

INSERT INTO role_permissions (hak, role, diizinkan) VALUES
  ('lihat_margin', 'direktur', 1), ('lihat_margin', 'pm', 1), ('lihat_margin', 'finance', 1),
  ('setujui_lembur', 'direktur', 1), ('setujui_lembur', 'pm', 1), ('setujui_lembur', 'site_lead', 1), ('setujui_lembur', 'hr', 1),
  ('setujui_pr', 'direktur', 1), ('setujui_pr', 'pm', 1), ('setujui_pr', 'finance', 1),
  ('terbitkan_tagihan', 'direktur', 1), ('terbitkan_tagihan', 'finance', 1),
  ('lihat_gaji', 'direktur', 1), ('lihat_gaji', 'finance', 1), ('lihat_gaji', 'hr', 1),
  ('tutup_insiden', 'direktur', 1), ('tutup_insiden', 'hse', 1),
  ('ubah_karyawan', 'direktur', 1), ('ubah_karyawan', 'hr', 1),
  ('ubah_hak_akses', 'direktur', 1), ('ubah_hak_akses', 'hr', 1)
ON CONFLICT (hak, role) DO NOTHING;

-- ---------------------------------------------------------------------
-- 3. Pengujian, Mutu, BAST, Kontrak Klien, Tagihan, & Penjualan
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS test_templates (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  nama        TEXT NOT NULL,
  deskripsi   TEXT,
  batas_galat REAL NOT NULL DEFAULT 0.5,
  kolom       TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(kolom)),
  status      TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf', 'aktif')),
  dipakai     INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS test_records (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  kode_verif  TEXT NOT NULL UNIQUE,
  template_id TEXT REFERENCES test_templates(id),
  project_id  TEXT REFERENCES projects(id),
  site_id     TEXT REFERENCES sites(id),
  judul       TEXT NOT NULL,
  alat_ukur   TEXT,
  hasil_json  TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(hasil_json)),
  lulus       INTEGER NOT NULL DEFAULT 1 CHECK (lulus IN (0, 1)),
  teknisi_id  TEXT REFERENCES employees(id),
  saksi_klien TEXT,
  tanggal     TEXT NOT NULL DEFAULT (date('now', '+7 hours')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS itp_items (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  project_id   TEXT REFERENCES projects(id) ON DELETE CASCADE,
  butir        TEXT NOT NULL,
  standar      TEXT,
  titik        TEXT NOT NULL CHECK (titik IN ('H', 'W')),
  kriteria     TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'belum' CHECK (status IN ('belum', 'menunggu_saksi', 'lulus', 'gagal')),
  saksi_jadwal TEXT
);

CREATE TABLE IF NOT EXISTS bast_handovers (
  id                TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  project_id        TEXT REFERENCES projects(id) ON DELETE CASCADE,
  nomor             TEXT NOT NULL UNIQUE,
  judul             TEXT NOT NULL,
  termin_persen     INTEGER NOT NULL CHECK (termin_persen BETWEEN 1 AND 100),
  nilai_termin      INTEGER NOT NULL CHECK (nilai_termin >= 0),
  status            TEXT NOT NULL DEFAULT 'ditandatangani' CHECK (status IN ('menunggu_ttd', 'ditandatangani')),
  penandatangan     TEXT,
  tanda_tangan_url  TEXT,
  diajukan_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ditandatangani_at TEXT,
  dibuat_oleh       TEXT REFERENCES employees(id)
);
CREATE INDEX IF NOT EXISTS bast_project_status_idx ON bast_handovers (project_id, status);

CREATE TABLE IF NOT EXISTS profil_perusahaan (
  id                    INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  nama                  TEXT NOT NULL,
  tagline               TEXT,
  alamat                TEXT,
  email                 TEXT,
  telepon               TEXT,
  npwp                  TEXT,
  workshop              TEXT,
  kota_surat            TEXT NOT NULL DEFAULT 'Bandung',
  bank_nama             TEXT,
  bank_rekening         TEXT,
  bank_atas_nama        TEXT,
  bank_cabang           TEXT,
  penandatangan_nama    TEXT,
  penandatangan_jabatan TEXT,
  ttd_url               TEXT,
  payroll_mulai_tanggal INTEGER NOT NULL DEFAULT 1 CHECK (payroll_mulai_tanggal BETWEEN 1 AND 28),
  updated_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT INTO profil_perusahaan (
  id, nama, tagline, alamat, email, npwp, workshop, kota_surat,
  bank_nama, bank_rekening, bank_atas_nama, bank_cabang, penandatangan_nama, penandatangan_jabatan
) VALUES (
  1,
  'PT. MAGFLOW ELEKTRINDO PERSADA',
  'ELECTRICAL TECHNICAL TESTING AND COMMISSIONING',
  'Jl. Cangkuang Cikalong, Cangkuang, Kab. Bandung, Jawa Barat 40361',
  'magflowpersada@gmail.com',
  '0940013626445000',
  'Jl. Masjid Arrohmah No.9 Pondok Melati, Bekasi 17414',
  'Bandung',
  'BCA',
  '0083717391',
  'PT MAGFLOW ELEKTRINDO PERSADA',
  'KCU Asia Afrika',
  'AZHARI',
  'Direktur'
) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS kontrak_klien (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  project_id    TEXT REFERENCES projects(id),
  klien_nama    TEXT NOT NULL,
  klien_kode    TEXT NOT NULL CHECK (length(klien_kode) BETWEEN 2 AND 10 AND klien_kode NOT GLOB '*[^A-Z0-9]*'),
  klien_alamat  TEXT NOT NULL,
  klien_npwp    TEXT,
  kontak_nama   TEXT,
  kontak_hp     TEXT,
  nomor_po      TEXT NOT NULL,
  tanggal_po    TEXT NOT NULL,
  judul         TEXT NOT NULL,
  pekerjaan     TEXT NOT NULL,
  lokasi        TEXT,
  ppn_persen    REAL NOT NULL DEFAULT 12 CHECK (ppn_persen BETWEEN 0 AND 100),
  dpp_pembilang INTEGER NOT NULL DEFAULT 11 CHECK (dpp_pembilang > 0),
  dpp_penyebut  INTEGER NOT NULL DEFAULT 12 CHECK (dpp_penyebut > 0),
  termin_hari   INTEGER NOT NULL DEFAULT 30 CHECK (termin_hari BETWEEN 0 AND 365),
  status        TEXT NOT NULL DEFAULT 'berjalan' CHECK (status IN ('berjalan', 'selesai')),
  dibuat_oleh   TEXT REFERENCES employees(id),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (klien_kode, nomor_po)
);
CREATE INDEX IF NOT EXISTS kontrak_klien_project_idx ON kontrak_klien (project_id);

CREATE TABLE IF NOT EXISTS kontrak_item (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  kontrak_id   TEXT NOT NULL REFERENCES kontrak_klien(id) ON DELETE CASCADE,
  urut         INTEGER NOT NULL,
  judul        TEXT NOT NULL,
  uraian       TEXT,
  qty          REAL NOT NULL CHECK (qty > 0),
  satuan       TEXT NOT NULL,
  harga_satuan INTEGER NOT NULL CHECK (harga_satuan >= 0)
);
CREATE INDEX IF NOT EXISTS kontrak_item_kontrak_idx ON kontrak_item (kontrak_id, urut);

CREATE TABLE IF NOT EXISTS invoices (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  nomor         TEXT NOT NULL UNIQUE,
  project_id    TEXT REFERENCES projects(id),
  bast_id       TEXT REFERENCES bast_handovers(id),
  kontrak_id    TEXT REFERENCES kontrak_klien(id) ON DELETE CASCADE,
  progres_ke    INTEGER,
  persen        REAL,
  nilai_progres INTEGER,
  dpp           INTEGER,
  ppn           INTEGER,
  tanggal       TEXT,
  nomor_faktur  TEXT,
  keterangan    TEXT NOT NULL,
  nominal       INTEGER NOT NULL CHECK (nominal >= 0),
  jatuh_tempo   TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf', 'terkirim', 'lunas', 'lewat_tempo')),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS invoices_satu_per_bast ON invoices (bast_id) WHERE bast_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS invoices_termin_unik ON invoices (kontrak_id, progres_ke) WHERE kontrak_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS arsip_dokumen (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  kontrak_id  TEXT REFERENCES kontrak_klien(id) ON DELETE CASCADE,
  invoice_id  TEXT REFERENCES invoices(id) ON DELETE CASCADE,
  project_id  TEXT REFERENCES projects(id),
  jenis       TEXT NOT NULL CHECK (jenis IN ('po_klien', 'faktur_pajak', 'bapp', 'progres', 'bukti_transfer', 'kontrak', 'surat', 'lainnya')),
  judul       TEXT NOT NULL,
  nomor       TEXT,
  tanggal     TEXT,
  file_url    TEXT NOT NULL,
  mime        TEXT NOT NULL,
  ukuran      INTEGER NOT NULL CHECK (ukuran > 0),
  dibuat_oleh TEXT REFERENCES employees(id),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS arsip_dokumen_kontrak_idx ON arsip_dokumen (kontrak_id);
CREATE INDEX IF NOT EXISTS arsip_dokumen_invoice_idx ON arsip_dokumen (invoice_id);

CREATE TABLE IF NOT EXISTS outage_windows (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  site_id       TEXT REFERENCES sites(id),
  nomor_izin    TEXT NOT NULL,
  batas_padam   TEXT NOT NULL,
  cek_orang_1   TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(cek_orang_1)),
  cek_orang_2   TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(cek_orang_2)),
  siap_energize INTEGER NOT NULL DEFAULT 0 CHECK (siap_energize IN (0, 1)),
  dilaporkan_at TEXT
);

CREATE TABLE IF NOT EXISTS quality_findings (
  id               TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  project_id       TEXT REFERENCES projects(id),
  nomor            TEXT NOT NULL,
  kategori         TEXT NOT NULL CHECK (kategori IN ('ncr', 'pengajuan', 'rfi', 'punch_list', 'hambatan')),
  judul            TEXT NOT NULL,
  lokasi_bay       TEXT,
  penanggung_jawab TEXT NOT NULL,
  batas_waktu      TEXT NOT NULL,
  status           TEXT NOT NULL DEFAULT 'terbuka' CHECK (status IN ('terbuka', 'selesai')),
  akar_masalah     TEXT,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS quotations (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  nomor          TEXT NOT NULL UNIQUE,
  klien          TEXT NOT NULL,
  judul          TEXT NOT NULL,
  subtotal       INTEGER NOT NULL,
  ppn            INTEGER NOT NULL,
  total          INTEGER NOT NULL,
  hpp            INTEGER NOT NULL,
  margin_persen  REAL NOT NULL,
  perlu_direktur INTEGER GENERATED ALWAYS AS (CASE WHEN margin_persen < 15.0 THEN 1 ELSE 0 END) STORED,
  status         TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf', 'menunggu_direktur', 'dikirim', 'menang', 'kalah')),
  prospect_id    TEXT REFERENCES prospects(id),
  dibuat_oleh    TEXT REFERENCES employees(id),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS prospects (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  sumber         TEXT NOT NULL CHECK (sumber IN ('kontak', 'kalkulator_plts', 'estimator_tc')),
  nama           TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 120),
  perusahaan     TEXT,
  no_hp          TEXT NOT NULL,
  email          TEXT,
  layanan        TEXT,
  ringkasan      TEXT NOT NULL,
  estimasi_nilai INTEGER CHECK (estimasi_nilai IS NULL OR estimasi_nilai >= 0),
  detail         TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(detail)),
  status         TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru', 'dihubungi', 'penawaran', 'batal')),
  ditangani_oleh TEXT REFERENCES employees(id),
  quotation_id   TEXT REFERENCES quotations(id),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS prospects_status_idx ON prospects (status, created_at DESC);

-- ---------------------------------------------------------------------
-- 4. Gudang, Alat Ukur, Pengadaan, Vendor, Subkon, Dokumen, & Layanan
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS equipment_assets (
  id               TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  kode_aset        TEXT NOT NULL UNIQUE,
  nama             TEXT NOT NULL,
  kalibrasi_sampai TEXT NOT NULL,
  dipegang_oleh    TEXT REFERENCES employees(id),
  lokasi           TEXT NOT NULL DEFAULT 'Gudang Tangerang',
  status           TEXT NOT NULL DEFAULT 'tersedia' CHECK (status IN ('tersedia', 'dipinjam', 'kalibrasi'))
);

CREATE TABLE IF NOT EXISTS stock_mutations (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  tujuan      TEXT NOT NULL,
  isi_barang  TEXT NOT NULL,
  dibuat_oleh TEXT REFERENCES employees(id),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS delivery_notes (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  nomor       TEXT NOT NULL UNIQUE,
  mutation_id TEXT REFERENCES stock_mutations(id),
  tujuan      TEXT NOT NULL,
  isi         TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf', 'dikirim', 'diterima')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  nomor          TEXT NOT NULL UNIQUE,
  vendor         TEXT NOT NULL,
  project_id     TEXT REFERENCES projects(id),
  nominal        INTEGER NOT NULL CHECK (nominal >= 0),
  uraian         TEXT,
  dibuat_oleh    TEXT REFERENCES employees(id),
  perlu_direktur INTEGER GENERATED ALWAYS AS (CASE WHEN nominal > 200000000 THEN 1 ELSE 0 END) STORED,
  status         TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'menunggu_direktur', 'disetujui', 'ditolak')),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS vendor_bills (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  nomor       TEXT NOT NULL,
  vendor      TEXT NOT NULL,
  proyek_nama TEXT NOT NULL,
  nominal     INTEGER NOT NULL CHECK (nominal >= 0),
  jatuh_tempo TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'terbuka' CHECK (status IN ('terbuka', 'dijadwalkan', 'lunas')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS subcon_opnames (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  subkon         TEXT NOT NULL,
  pekerjaan      TEXT NOT NULL,
  proyek_nama    TEXT NOT NULL,
  persen_opname  INTEGER NOT NULL CHECK (persen_opname BETWEEN 0 AND 100),
  nominal_termin INTEGER NOT NULL CHECK (nominal_termin >= 0),
  status         TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'lunas')),
  disetujui_oleh TEXT REFERENCES employees(id),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS company_documents (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  kategori       TEXT NOT NULL,
  nama           TEXT NOT NULL,
  nomor          TEXT NOT NULL,
  berlaku_sampai TEXT,
  file_url       TEXT
);

CREATE TABLE IF NOT EXISTS service_tickets (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  klien         TEXT NOT NULL,
  judul         TEXT NOT NULL,
  project_id    TEXT REFERENCES projects(id),
  dibuat_oleh   TEXT REFERENCES employees(id),
  batas_respons TEXT NOT NULL,
  eskalasi_pm   INTEGER NOT NULL DEFAULT 0 CHECK (eskalasi_pm IN (0, 1)),
  teknisi_nama  TEXT,
  status        TEXT NOT NULL DEFAULT 'terbuka' CHECK (status IN ('terbuka', 'ditangani', 'selesai')),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS disnaker_reports (
  id                 TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  incident_id        TEXT REFERENCES incidents(id),
  korban             TEXT NOT NULL,
  jenis_cedera       TEXT NOT NULL,
  tempat             TEXT NOT NULL,
  hari_kerja_hilang  INTEGER NOT NULL DEFAULT 0,
  kronologi          TEXT NOT NULL,
  tindakan_perbaikan TEXT,
  batas_lapor        TEXT NOT NULL,
  status             TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf', 'dikirim')),
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ---------------------------------------------------------------------
-- 5. Rekonsiliasi Bank, Karier, Laporan PLTS, Sewa Alat, & Operasi HP
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bank_transactions (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  tanggal        TEXT NOT NULL,
  keterangan     TEXT NOT NULL,
  arah           TEXT NOT NULL CHECK (arah IN ('masuk', 'keluar')),
  nominal        INTEGER NOT NULL CHECK (nominal > 0),
  referensi_tipe TEXT CHECK (referensi_tipe IN ('invoice', 'vendor_bill', 'biaya_bank', 'lainnya')),
  referensi_no   TEXT,
  status         TEXT NOT NULL DEFAULT 'perlu_cek' CHECK (status IN ('cocok', 'perlu_cek', 'manual')),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS job_openings (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  judul         TEXT NOT NULL,
  lokasi        TEXT NOT NULL,
  jenis_kontrak TEXT NOT NULL DEFAULT 'Harian lepas',
  kuota         INTEGER NOT NULL DEFAULT 1 CHECK (kuota > 0),
  syarat_ak3    INTEGER NOT NULL DEFAULT 1 CHECK (syarat_ak3 IN (0, 1)),
  aktif         INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0, 1)),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS daily_worker_applications (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  opening_id TEXT REFERENCES job_openings(id) ON DELETE SET NULL,
  nama       TEXT NOT NULL,
  no_hp      TEXT NOT NULL,
  domisili   TEXT NOT NULL,
  pengalaman TEXT,
  punya_ak3  INTEGER NOT NULL DEFAULT 0 CHECK (punya_ak3 IN (0, 1)),
  status     TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru', 'seleksi', 'diterima', 'ditolak')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS plts_monthly_reports (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  project_id     TEXT REFERENCES projects(id) ON DELETE CASCADE,
  bulan          TEXT NOT NULL CHECK (substr(bulan, 9, 2) = '01'),
  produksi_kwh   INTEGER NOT NULL CHECK (produksi_kwh >= 0),
  target_kwh     INTEGER NOT NULL CHECK (target_kwh > 0),
  tarif_kwh      INTEGER NOT NULL DEFAULT 1441,
  penghematan_rp INTEGER GENERATED ALWAYS AS (produksi_kwh * tarif_kwh) STORED,
  co2_ton        REAL GENERATED ALWAYS AS (round(produksi_kwh * 0.00085, 2)) STORED,
  dikirim_at     TEXT,
  UNIQUE (project_id, bulan)
);

CREATE TABLE IF NOT EXISTS equipment_rentals (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  asset_id     TEXT NOT NULL REFERENCES equipment_assets(id),
  penyewa      TEXT NOT NULL,
  mulai        TEXT NOT NULL,
  selesai      TEXT NOT NULL,
  tarif_harian INTEGER NOT NULL CHECK (tarif_harian > 0),
  status       TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('draf', 'aktif', 'kembali')),
  CHECK (selesai >= mulai)
);

CREATE TABLE IF NOT EXISTS team_attendance_batches (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  site_id      TEXT NOT NULL REFERENCES sites(id),
  site_lead_id TEXT NOT NULL REFERENCES employees(id),
  jenis        TEXT NOT NULL CHECK (jenis IN ('masuk', 'mobilisasi')),
  peserta_ids  TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(peserta_ids) AND json_type(peserta_ids) = 'array'),
  waktu_hp     TEXT NOT NULL,
  waktu_server TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  lat          REAL,
  lng          REAL,
  ditandai_hr  INTEGER NOT NULL DEFAULT 1 CHECK (ditandai_hr IN (0, 1))
);

CREATE TABLE IF NOT EXISTS hp_kiriman (
  id_klien    TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  aksi        TEXT NOT NULL,
  hasil       TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(hasil)),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS hp_kiriman_emp_idx ON hp_kiriman (employee_id, created_at DESC);

CREATE TABLE IF NOT EXISTS inspections (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  site_id    TEXT NOT NULL REFERENCES sites(id),
  jenis      TEXT NOT NULL CHECK (jenis IN ('k3', 'tamu', 'limbah_b3')),
  butir      TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(butir)),
  catatan    TEXT,
  foto_url   TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(foto_url) AND json_type(foto_url) = 'array'),
  petugas_id TEXT NOT NULL REFERENCES employees(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS timesheets (
  id              TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  site_id         TEXT NOT NULL REFERENCES sites(id),
  tanggal         TEXT NOT NULL DEFAULT (date('now', '+7 hours')),
  uraian          TEXT NOT NULL,
  jam_mulai       TEXT NOT NULL,
  jam_selesai     TEXT NOT NULL,
  jumlah_personel INTEGER NOT NULL CHECK (jumlah_personel > 0),
  pengawas_nama   TEXT NOT NULL,
  ttd_url         TEXT NOT NULL,
  dibuat_oleh     TEXT NOT NULL REFERENCES employees(id),
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (site_id, tanggal)
);

CREATE TABLE IF NOT EXISTS roof_surveys (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  nama_lokasi    TEXT NOT NULL,
  klien          TEXT,
  lat            REAL,
  lng            REAL,
  luas_atap_m2   REAL NOT NULL CHECK (luas_atap_m2 > 0),
  jenis_atap     TEXT NOT NULL,
  orientasi      TEXT NOT NULL,
  kemiringan_deg REAL NOT NULL DEFAULT 0,
  catatan        TEXT,
  foto_url       TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(foto_url) AND json_type(foto_url) = 'array'),
  surveyor_id    TEXT NOT NULL REFERENCES employees(id),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS reimbursements (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id  TEXT NOT NULL REFERENCES employees(id),
  project_id   TEXT REFERENCES projects(id),
  kategori     TEXT NOT NULL CHECK (kategori IN ('transport', 'makan', 'penginapan', 'material', 'lainnya')),
  tanggal      TEXT NOT NULL,
  nominal      INTEGER NOT NULL CHECK (nominal > 0),
  keterangan   TEXT NOT NULL,
  struk_url    TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'dibatalkan')),
  penyetuju_id TEXT REFERENCES employees(id),
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS equipment_handovers (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  asset_id    TEXT NOT NULL REFERENCES equipment_assets(id),
  employee_id TEXT NOT NULL REFERENCES employees(id),
  arah        TEXT NOT NULL CHECK (arah IN ('pinjam', 'kembali')),
  kondisi     TEXT NOT NULL DEFAULT 'baik',
  foto_url    TEXT,
  waktu       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS nomor_dokumen_urut (
  awalan   TEXT NOT NULL,
  periode  TEXT NOT NULL,
  terakhir INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (awalan, periode)
);

-- ---------------------------------------------------------------------
-- 6. HRIS, Payroll, Tarif Site, Absen Manual, Kasbon, Dana Operasional
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS salary_components (
  employee_id           TEXT PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,
  skema                 TEXT NOT NULL DEFAULT 'bulanan' CHECK (skema IN ('bulanan', 'harian')),
  gaji_pokok            INTEGER NOT NULL DEFAULT 0 CHECK (gaji_pokok >= 0),
  upah_harian           INTEGER NOT NULL DEFAULT 0 CHECK (upah_harian >= 0),
  tunjangan_jabatan     INTEGER NOT NULL DEFAULT 0 CHECK (tunjangan_jabatan >= 0),
  tunjangan_site_harian INTEGER NOT NULL DEFAULT 0 CHECK (tunjangan_site_harian >= 0),
  tarif_lembur_jam      INTEGER NOT NULL DEFAULT 0 CHECK (tarif_lembur_jam >= 0),
  uang_sppd_harian      INTEGER NOT NULL DEFAULT 0 CHECK (uang_sppd_harian >= 0),
  bpjs_persen_karyawan  REAL NOT NULL DEFAULT 4.0,
  diperbarui            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS payroll_lines (
  id              TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  period_id       TEXT NOT NULL REFERENCES payroll_periods(id) ON DELETE CASCADE,
  employee_id     TEXT NOT NULL REFERENCES employees(id),
  hari_masuk      INTEGER NOT NULL DEFAULT 0,
  hari_di_site    INTEGER NOT NULL DEFAULT 0,
  lembur_jam      REAL NOT NULL DEFAULT 0,
  hari_sppd       INTEGER NOT NULL DEFAULT 0,
  gaji_pokok      INTEGER NOT NULL DEFAULT 0,
  tunjangan       INTEGER NOT NULL DEFAULT 0,
  uang_makan      INTEGER NOT NULL DEFAULT 0,
  transport       INTEGER NOT NULL DEFAULT 0,
  lembur          INTEGER NOT NULL DEFAULT 0,
  sppd            INTEGER NOT NULL DEFAULT 0,
  bonus           INTEGER NOT NULL DEFAULT 0,
  potongan_bpjs   INTEGER NOT NULL DEFAULT 0,
  pph21           INTEGER NOT NULL DEFAULT 0,
  potongan_lain   INTEGER NOT NULL DEFAULT 0,
  potongan_kasbon INTEGER NOT NULL DEFAULT 0,
  catatan         TEXT,
  bersih          INTEGER NOT NULL DEFAULT 0,
  UNIQUE (period_id, employee_id)
);

CREATE TABLE IF NOT EXISTS payroll_line_sites (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  line_id        TEXT NOT NULL REFERENCES payroll_lines(id) ON DELETE CASCADE,
  site_id        TEXT REFERENCES sites(id) ON DELETE SET NULL,
  hari           INTEGER NOT NULL DEFAULT 0,
  upah           INTEGER NOT NULL DEFAULT 0,
  uang_makan     INTEGER NOT NULL DEFAULT 0,
  transport      INTEGER NOT NULL DEFAULT 0,
  tunjangan_site INTEGER NOT NULL DEFAULT 0,
  lembur_jam     REAL NOT NULL DEFAULT 0,
  lembur         INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS payroll_line_sites_line_idx ON payroll_line_sites (line_id);

CREATE TABLE IF NOT EXISTS tarif_site (
  id               TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  site_id          TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  golongan         TEXT CHECK (golongan IS NULL OR length(trim(golongan)) BETWEEN 1 AND 80),
  upah_harian      INTEGER NOT NULL DEFAULT 0 CHECK (upah_harian >= 0),
  uang_makan       INTEGER NOT NULL DEFAULT 0 CHECK (uang_makan >= 0),
  transport        INTEGER NOT NULL DEFAULT 0 CHECK (transport >= 0),
  tunjangan_site   INTEGER NOT NULL DEFAULT 0 CHECK (tunjangan_site >= 0),
  tarif_lembur_jam INTEGER NOT NULL DEFAULT 0 CHECK (tarif_lembur_jam >= 0),
  diperbarui       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS tarif_site_unik ON tarif_site (site_id, lower(COALESCE(golongan, '')));

CREATE TABLE IF NOT EXISTS absen_manual (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  site_id     TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  tanggal     TEXT NOT NULL,
  alasan      TEXT NOT NULL CHECK (length(trim(alasan)) BETWEEN 3 AND 300),
  dibuat_oleh TEXT REFERENCES employees(id),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (employee_id, tanggal)
);

CREATE TABLE IF NOT EXISTS kasbon (
  id                TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  employee_id       TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  tanggal           TEXT NOT NULL DEFAULT (date('now', '+7 hours')),
  nominal           INTEGER NOT NULL CHECK (nominal BETWEEN 1 AND 1000000000),
  tenor_bulan       INTEGER NOT NULL DEFAULT 1 CHECK (tenor_bulan BETWEEN 1 AND 24),
  cicilan           INTEGER NOT NULL CHECK (cicilan > 0),
  alasan            TEXT NOT NULL CHECK (length(trim(alasan)) BETWEEN 3 AND 500),
  status            TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'dibatalkan', 'lunas')),
  penyetuju_id      TEXT REFERENCES employees(id),
  diputus_at        TEXT,
  catatan_penyetuju TEXT,
  dibuat_oleh       TEXT REFERENCES employees(id),
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS kasbon_emp_status_idx ON kasbon (employee_id, status);

CREATE TABLE IF NOT EXISTS kasbon_potongan (
  kasbon_id TEXT NOT NULL REFERENCES kasbon(id) ON DELETE CASCADE,
  period_id TEXT NOT NULL REFERENCES payroll_periods(id) ON DELETE CASCADE,
  nominal   INTEGER NOT NULL CHECK (nominal > 0),
  PRIMARY KEY (kasbon_id, period_id)
);

CREATE TABLE IF NOT EXISTS dana_operasional (
  id                TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  site_id           TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  diajukan_oleh     TEXT NOT NULL REFERENCES employees(id),
  tanggal           TEXT NOT NULL DEFAULT (date('now', '+7 hours')),
  keperluan         TEXT NOT NULL CHECK (length(trim(keperluan)) BETWEEN 3 AND 300),
  rincian           TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(rincian) AND json_type(rincian) = 'array'),
  nominal           INTEGER NOT NULL CHECK (nominal BETWEEN 1 AND 10000000000),
  status            TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'dibatalkan', 'dicairkan', 'selesai')),
  penyetuju_id      TEXT REFERENCES employees(id),
  diputus_at        TEXT,
  catatan_penyetuju TEXT,
  dicairkan_at      TEXT,
  realisasi         INTEGER CHECK (realisasi IS NULL OR realisasi >= 0),
  bukti_url         TEXT,
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS dana_operasional_site_idx ON dana_operasional (site_id, status);

-- ---------------------------------------------------------------------
-- 7. Trigger Penjaga Integritas Database SQLite (Lapisan Pertahanan Kedua)
-- ---------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS user_roles_guard_upd
BEFORE UPDATE ON user_roles
FOR EACH ROW WHEN OLD.role = 'direktur'
BEGIN
  SELECT RAISE(ABORT, 'Peran direktur tidak bisa dicabut dari aplikasi');
END;

CREATE TRIGGER IF NOT EXISTS user_roles_guard_del
BEFORE DELETE ON user_roles
FOR EACH ROW WHEN OLD.role = 'direktur'
BEGIN
  SELECT RAISE(ABORT, 'Peran direktur tidak bisa dicabut dari aplikasi');
END;

CREATE TRIGGER IF NOT EXISTS role_permissions_guard_upd
BEFORE UPDATE ON role_permissions
FOR EACH ROW WHEN NEW.role = 'direktur' AND NEW.diizinkan = 0
BEGIN
  SELECT RAISE(ABORT, 'Hak akses direktur tidak bisa dicabut');
END;

CREATE TRIGGER IF NOT EXISTS attendance_guard_upd
BEFORE UPDATE ON attendance
FOR EACH ROW
WHEN NEW.employee_id IS NOT OLD.employee_id
  OR NEW.site_id IS NOT OLD.site_id
  OR NEW.jenis IS NOT OLD.jenis
  OR NEW.waktu_server IS NOT OLD.waktu_server
  OR NEW.waktu_hp IS NOT OLD.waktu_hp
  OR NEW.lat IS NOT OLD.lat
  OR NEW.lng IS NOT OLD.lng
  OR NEW.jarak_m IS NOT OLD.jarak_m
  OR NEW.dalam_area IS NOT OLD.dalam_area
  OR NEW.skor_wajah IS NOT OLD.skor_wajah
  OR NEW.offline IS NOT OLD.offline
BEGIN
  SELECT RAISE(ABORT, 'Data absen tidak bisa diubah, hanya status persetujuannya');
END;

CREATE TRIGGER IF NOT EXISTS assignments_ak3_ins
BEFORE INSERT ON assignments
FOR EACH ROW
WHEN EXISTS (
  SELECT 1 FROM certificates c
  WHERE c.employee_id = NEW.employee_id
    AND c.jenis LIKE 'AK3%'
    AND c.berlaku_sampai IS NOT NULL
    AND c.berlaku_sampai < date('now', '+7 hours')
) AND NOT EXISTS (
  SELECT 1 FROM certificates c
  WHERE c.employee_id = NEW.employee_id
    AND c.jenis LIKE 'AK3%'
    AND (c.berlaku_sampai IS NULL OR c.berlaku_sampai >= date('now', '+7 hours'))
)
BEGIN
  SELECT RAISE(ABORT, 'Sertifikat AK3 kedaluwarsa, penugasan ke site diblokir');
END;

CREATE TRIGGER IF NOT EXISTS assignments_ak3_upd
BEFORE UPDATE ON assignments
FOR EACH ROW
WHEN EXISTS (
  SELECT 1 FROM certificates c
  WHERE c.employee_id = NEW.employee_id
    AND c.jenis LIKE 'AK3%'
    AND c.berlaku_sampai IS NOT NULL
    AND c.berlaku_sampai < date('now', '+7 hours')
) AND NOT EXISTS (
  SELECT 1 FROM certificates c
  WHERE c.employee_id = NEW.employee_id
    AND c.jenis LIKE 'AK3%'
    AND (c.berlaku_sampai IS NULL OR c.berlaku_sampai >= date('now', '+7 hours'))
)
BEGIN
  SELECT RAISE(ABORT, 'Sertifikat AK3 kedaluwarsa, penugasan ke site diblokir');
END;

CREATE TRIGGER IF NOT EXISTS bast_kunci_upd
BEFORE UPDATE ON bast_handovers
FOR EACH ROW WHEN OLD.status = 'ditandatangani'
BEGIN
  SELECT RAISE(ABORT, 'BAST sudah ditandatangani dan tidak dapat diubah.');
END;

CREATE TRIGGER IF NOT EXISTS equipment_kalibrasi_ins
BEFORE INSERT ON equipment_assets
FOR EACH ROW WHEN NEW.status = 'dipinjam' AND NEW.kalibrasi_sampai < date('now', '+7 hours')
BEGIN
  SELECT RAISE(ABORT, 'Alat lewat kalibrasi tidak bisa dipinjam');
END;

CREATE TRIGGER IF NOT EXISTS equipment_kalibrasi_upd
BEFORE UPDATE ON equipment_assets
FOR EACH ROW WHEN NEW.status = 'dipinjam' AND NEW.kalibrasi_sampai < date('now', '+7 hours')
BEGIN
  SELECT RAISE(ABORT, 'Alat lewat kalibrasi tidak bisa dipinjam');
END;

CREATE TRIGGER IF NOT EXISTS equipment_rentals_kalibrasi_ins
BEFORE INSERT ON equipment_rentals
FOR EACH ROW WHEN EXISTS (
  SELECT 1 FROM equipment_assets a
  WHERE a.id = NEW.asset_id AND a.kalibrasi_sampai < date('now', '+7 hours')
)
BEGIN
  SELECT RAISE(ABORT, 'Alat lewat kalibrasi tidak boleh disewakan ke pihak lain');
END;

CREATE TRIGGER IF NOT EXISTS payroll_guard_upd
BEFORE UPDATE ON payroll_periods
FOR EACH ROW WHEN OLD.status = 'dikunci'
BEGIN
  SELECT RAISE(ABORT, 'Periode payroll sudah dikunci');
END;

CREATE TRIGGER IF NOT EXISTS payroll_guard_del
BEFORE DELETE ON payroll_periods
FOR EACH ROW WHEN OLD.status = 'dikunci'
BEGIN
  SELECT RAISE(ABORT, 'Periode payroll sudah dikunci');
END;

CREATE TRIGGER IF NOT EXISTS payroll_lines_guard_ins
BEFORE INSERT ON payroll_lines
FOR EACH ROW WHEN EXISTS (
  SELECT 1 FROM payroll_periods p WHERE p.id = NEW.period_id AND p.status = 'dikunci'
)
BEGIN
  SELECT RAISE(ABORT, 'Periode payroll sudah dikunci');
END;

CREATE TRIGGER IF NOT EXISTS payroll_lines_guard_upd
BEFORE UPDATE ON payroll_lines
FOR EACH ROW WHEN EXISTS (
  SELECT 1 FROM payroll_periods p WHERE p.id = NEW.period_id AND p.status = 'dikunci'
)
BEGIN
  SELECT RAISE(ABORT, 'Periode payroll sudah dikunci');
END;

CREATE TRIGGER IF NOT EXISTS payroll_lines_guard_del
BEFORE DELETE ON payroll_lines
FOR EACH ROW WHEN EXISTS (
  SELECT 1 FROM payroll_periods p WHERE p.id = OLD.period_id AND p.status = 'dikunci'
)
BEGIN
  SELECT RAISE(ABORT, 'Periode payroll sudah dikunci');
END;
