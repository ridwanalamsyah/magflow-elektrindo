-- Verifikasi dua langkah wajib: status terverifikasi melekat pada sesi, plus kode cadangan bila HP hilang.
ALTER TABLE auth_sessions ADD COLUMN dua_langkah INTEGER NOT NULL DEFAULT 0;
ALTER TABLE employee_totp ADD COLUMN kode_cadangan TEXT NOT NULL DEFAULT '[]';
-- Foto pada tiket layanan dari Portal Klien.
ALTER TABLE service_tickets ADD COLUMN foto TEXT NOT NULL DEFAULT '[]';
-- Berkas yang sudah disalin ke penyimpanan cadangan di luar.
CREATE TABLE IF NOT EXISTS cadangan_luar (
  kunci   TEXT PRIMARY KEY,
  ukuran  INTEGER NOT NULL DEFAULT 0,
  waktu   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
-- Template uji berhitung. Tersimpan sebagai draf: engineer memeriksa batasnya dulu, lalu mengaktifkan.
INSERT OR IGNORE INTO test_templates (id, nama, deskripsi, batas_galat, kolom, status, dipakai) VALUES ('00000000-0000-0000-0000-000000000904', 'Tahanan isolasi trafo (IP dan koreksi suhu)', 'Indeks polarisasi dan tahanan isolasi yang dikoreksi ke 20 °C dihitung otomatis', 0.5, '[{"kode":"ip_hv","label":"Indeks polarisasi HV–G","jenis":"ip","batas":2,"satuan":""},{"kode":"ip_lv","label":"Indeks polarisasi LV–G","jenis":"ip","batas":2,"satuan":""},{"kode":"r20_hv","label":"Tahanan isolasi HV–G pada 20 °C","jenis":"isolasi_suhu","batas":1000,"satuan":"MΩ"},{"kode":"r20_lv","label":"Tahanan isolasi LV–G pada 20 °C","jenis":"isolasi_suhu","batas":1000,"satuan":"MΩ"}]', 'draf', 0);
INSERT OR IGNORE INTO test_templates (id, nama, deskripsi, batas_galat, kolom, status, dipakai) VALUES ('00000000-0000-0000-0000-000000000905', 'Rasio trafo per tap', 'Isi tegangan tiap tap dari pelat nama, galatnya dihitung otomatis', 0.5, '[{"kode":"tap_a","label":"Fasa A","jenis":"rasio_tap","batas":0.5,"satuan":""},{"kode":"tap_b","label":"Fasa B","jenis":"rasio_tap","batas":0.5,"satuan":""},{"kode":"tap_c","label":"Fasa C","jenis":"rasio_tap","batas":0.5,"satuan":""}]', 'draf', 0);
INSERT OR IGNORE INTO test_templates (id, nama, deskripsi, batas_galat, kolom, status, dipakai) VALUES ('00000000-0000-0000-0000-000000000906', 'Waktu trip relai arus lebih', 'Waktu seharusnya dihitung dari setelan dan kurva, lalu dibandingkan dengan hasil ukur', 5, '[{"kode":"trip_2x","label":"Uji pada 2× setelan","jenis":"waktu_rele","batas":5,"satuan":"s"},{"kode":"trip_5x","label":"Uji pada 5× setelan","jenis":"waktu_rele","batas":5,"satuan":"s"}]', 'draf', 0);
