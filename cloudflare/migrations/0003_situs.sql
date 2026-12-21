-- Konten situs publik yang bisa diedit dari Panel Kantor (CMS sederhana).
CREATE TABLE IF NOT EXISTS site_content (
  kunci       TEXT PRIMARY KEY,
  nilai       TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(nilai)),
  diubah_oleh TEXT REFERENCES employees(id),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS site_projects (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  kategori   TEXT NOT NULL DEFAULT 'hv' CHECK (kategori IN ('hv', 'solar', 'maint', 'install', 'ongoing')),
  judul_id   TEXT NOT NULL,
  judul_en   TEXT,
  desk_id    TEXT NOT NULL DEFAULT '',
  desk_en    TEXT,
  klien      TEXT NOT NULL DEFAULT '',
  tahun      TEXT NOT NULL DEFAULT '',
  label      TEXT NOT NULL DEFAULT '',
  tags       TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags) AND json_type(tags) = 'array'),
  foto_url   TEXT,
  urutan     INTEGER NOT NULL DEFAULT 0,
  tampil     INTEGER NOT NULL DEFAULT 1 CHECK (tampil IN (0, 1)),
  sorotan    INTEGER NOT NULL DEFAULT 0 CHECK (sorotan IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_site_projects_urutan ON site_projects (tampil, urutan);
