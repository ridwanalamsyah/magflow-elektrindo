-- Kunci verifikasi dua langkah pernah ikut tersalin ke catatan perubahan; dihapus dari catatan lama.
UPDATE audit_log SET data_lama = json_remove(data_lama, '$.rahasia', '$.kode_cadangan'), data_baru = json_remove(data_baru, '$.rahasia', '$.kode_cadangan') WHERE tabel = 'employee_totp';

-- Pelamar dan prospek yang sudah dihapus tidak menyisakan nama dan kontak di catatan perubahan.
UPDATE audit_log SET data_baru = json_remove(data_baru, '$.nama', '$.no_hp', '$.domisili', '$.pengalaman') WHERE aksi = 'PELAMAR_HAPUS';

UPDATE audit_log SET data_baru = json_remove(data_baru, '$.nama', '$.perusahaan', '$.no_hp', '$.email', '$.ringkasan') WHERE aksi = 'PROSPEK_HAPUS';
