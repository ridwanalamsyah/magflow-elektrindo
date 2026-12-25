-- Data kop dari invoice perusahaan, atas permintaan pemilik. Hanya mengisi kolom yang masih kosong.
-- Gambar cap dan tanda tangan ada di penyimpanan privat, bukan di repositori.
INSERT INTO audit_log (aktor_id, aksi, tabel, data_baru) SELECT NULL, 'PROFIL_TTD', 'profil_perusahaan', json_object('path', 'profil/17d4d951-3df8-4f64-a97a-23b5a7df2532.png', 'sumber', 'dipasang dari invoice 161') FROM profil_perusahaan WHERE id = 1 AND COALESCE(TRIM(ttd_url), '') = '';
UPDATE profil_perusahaan SET
  ttd_url = COALESCE(NULLIF(TRIM(ttd_url), ''), 'profil/17d4d951-3df8-4f64-a97a-23b5a7df2532.png'),
  alamat = COALESCE(NULLIF(TRIM(alamat), ''), 'Jl. Cangkuang Cikalong, Cangkuang, Kab. Bandung, Jawa Barat 40361'),
  npwp = COALESCE(NULLIF(TRIM(npwp), ''), '0940013626445000'),
  workshop = COALESCE(NULLIF(TRIM(workshop), ''), 'Jl. Masjid Arrohmah No.9 Pondok Melati, Bekasi 17414'),
  bank_nama = COALESCE(NULLIF(TRIM(bank_nama), ''), 'BCA'),
  bank_rekening = COALESCE(NULLIF(TRIM(bank_rekening), ''), '0083717391'),
  bank_atas_nama = COALESCE(NULLIF(TRIM(bank_atas_nama), ''), 'PT MAGFLOW ELEKTRINDO PERSADA'),
  bank_cabang = COALESCE(NULLIF(TRIM(bank_cabang), ''), 'KCU Asia Afrika'),
  penandatangan_nama = COALESCE(NULLIF(TRIM(penandatangan_nama), ''), 'AZHARI'),
  penandatangan_jabatan = COALESCE(NULLIF(TRIM(penandatangan_jabatan), ''), 'Direktur')
WHERE id = 1;
