-- =====================================================================
-- PT. Magflow Elektrindo Persada · FieldOps
-- Cloudflare D1 (SQLite) — Data Awal / Uji Coba Idempoten (seed.sql)
-- Menggabungkan data seed.sql + migrasi 0007, 0008, dan 0009.
-- =====================================================================

-- 1. Proyek & Site
INSERT INTO projects (id, kode, nama, klien, nilai_kontrak, mulai, selesai, status) VALUES
  ('00000000-0000-0000-0000-000000000101', 'MEP-2026-014', 'Testing dan commissioning GI 150 kV Sukarame', 'PT PLN (Persero) UIP', 4850000000, '2026-11-01', NULL, 'berjalan'),
  ('00000000-0000-0000-0000-000000000102', 'MEP-2026-015', 'PLTS Atap 500 kWp PT Garmen Cikarang', 'PT Garmen Cikarang', 6400000000, '2026-10-01', '2027-01-31', 'berjalan'),
  ('00000000-0000-0000-0000-000000000103', 'MEP-2026-016', 'Testing & Commissioning GITET 275 kV Payakumbuh', 'PT Siemens Indonesia', 3950000000, '2026-09-15', '2027-02-28', 'berjalan'),
  ('00000000-0000-0000-0000-000000000104', 'MEP-2026-017', 'GI 150 kV Tanjung Sauh Batam', 'PT Siemens Energy Indonesia', 5200000000, '2026-11-10', '2027-05-30', 'berjalan')
ON CONFLICT DO NOTHING;

INSERT INTO sites (id, project_id, nama, lat, lng, radius_m, zona_waktu) VALUES
  ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000101', 'GI 150 kV Sukarame', -5.3794, 105.2953, 200, 'Asia/Jakarta'),
  ('00000000-0000-0000-0000-000000000202', '00000000-0000-0000-0000-000000000102', 'PLTS Atap PT Garmen Cikarang', -6.2869, 107.1524, 200, 'Asia/Jakarta'),
  ('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000103', 'GITET 275 kV Payakumbuh', -0.2202, 100.6317, 250, 'Asia/Jakarta'),
  ('00000000-0000-0000-0000-000000000204', '00000000-0000-0000-0000-000000000104', 'GI 150 kV Tanjung Sauh Batam', 1.0456, 104.1294, 250, 'Asia/Jakarta')
ON CONFLICT DO NOTHING;

-- 2. Karyawan & Perwakilan Klien (8 peran PRD + personel lapangan)
INSERT INTO employees (id, jenis, nik, nama, email, no_hp, jabatan, status_kontrak, kontrak_sampai, bpjs_tk, bpjs_kes, rekening, sisa_cuti) VALUES
  ('00000000-0000-0000-0000-000000000001', 'internal', 'MEP-001', 'Direktur Magflow', 'direktur@magflow.co.id', '+6281100000001', 'Direktur', 'tetap', NULL, '180200000001', NULL, 'BCA 1234560001', 12),
  ('00000000-0000-0000-0000-000000000002', 'internal', 'MEP-002', 'Rina (HR)', 'rina@magflow.co.id', '+6281100000002', 'HR', 'tetap', NULL, '180200000002', NULL, 'BCA 1234560002', 12),
  ('00000000-0000-0000-0000-000000000003', 'internal', 'MEP-003', 'Hendra', 'hendra@magflow.co.id', '+6281100000003', 'Site lead', 'tetap', NULL, '180200000003', NULL, 'BCA 1234560003', 10),
  ('00000000-0000-0000-0000-000000000004', 'internal', 'MEP-004', 'Wahyu', 'hse@magflow.co.id', '+6281100000004', 'HSE officer', 'tetap', NULL, '180200000004', NULL, 'BCA 1234560004', 11),
  ('00000000-0000-0000-0000-000000000005', 'internal', 'MEP-0142', 'Andi Saputra', 'andi@magflow.co.id', '+6281234567890', 'Teknisi T&C', 'pkwt', NULL, '180200000142', NULL, 'BCA 1234564471', 8),
  ('00000000-0000-0000-0000-000000000006', 'internal', 'MEP-005', 'Budi Santoso', 'pm@magflow.co.id', '+6281100000005', 'Project Manager', 'tetap', NULL, '180200000005', NULL, 'BCA 1234560005', 12),
  ('00000000-0000-0000-0000-000000000007', 'internal', 'MEP-006', 'Sari Wulandari', 'finance@magflow.co.id', '+6281100000006', 'Finance', 'tetap', NULL, '180200000006', NULL, 'BCA 1234560006', 12),
  ('00000000-0000-0000-0000-000000000008', 'internal', 'MEP-0124', 'Rudi Hartono', 'rudi@magflow.co.id', '+6281200000124', 'Teknisi', 'pkwt', '2027-04-30', '180200000124', '000100000124', 'Mandiri 1310008812', 10),
  ('00000000-0000-0000-0000-000000000009', 'internal', 'MEP-0118', 'Bayu Nugroho', 'bayu@magflow.co.id', '+6281200000118', 'Teknisi T&C', 'pkwt', '2027-06-15', '180200000118', '000100000118', 'BCA 5120002019', 9),
  ('00000000-0000-0000-0000-000000000010', 'internal', 'MEP-0131', 'Dedi Saputra', 'dedi@magflow.co.id', '+6281200000131', 'Teknisi T&C', 'pkwt', '2027-06-30', '180200000131', '000100000131', 'BNI 0845003190', 11),
  ('00000000-0000-0000-0000-000000000011', 'internal', 'MEP-0157', 'Fikri Ramadhan', 'fikri@magflow.co.id', '+6281200000157', 'Helper', 'harian', '2027-03-20', '180200000157', '000100000157', 'BRI 0091007751', 6),
  ('00000000-0000-0000-0000-000000000099', 'klien', 'KLN-001', 'Bu Lestari · PT Garmen Cikarang', 'lestari@garmencikarang.co.id', '+6281100000099', 'Perwakilan Klien', 'eksternal', NULL, NULL, NULL, NULL, 0)
ON CONFLICT DO NOTHING;

INSERT INTO user_roles (id, employee_id, role, project_id) VALUES
  ('00000000-0000-0000-0000-000000002001', '00000000-0000-0000-0000-000000000001', 'direktur', NULL),
  ('00000000-0000-0000-0000-000000002002', '00000000-0000-0000-0000-000000000002', 'hr', NULL),
  ('00000000-0000-0000-0000-000000002003', '00000000-0000-0000-0000-000000000003', 'site_lead', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000002004', '00000000-0000-0000-0000-000000000004', 'hse', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000002005', '00000000-0000-0000-0000-000000000005', 'teknisi', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000002006', '00000000-0000-0000-0000-000000000006', 'pm', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000002007', '00000000-0000-0000-0000-000000000007', 'finance', NULL),
  ('00000000-0000-0000-0000-000000002008', '00000000-0000-0000-0000-000000000008', 'teknisi', '00000000-0000-0000-0000-000000000102'),
  ('00000000-0000-0000-0000-000000002009', '00000000-0000-0000-0000-000000000009', 'teknisi', '00000000-0000-0000-0000-000000000103'),
  ('00000000-0000-0000-0000-000000002010', '00000000-0000-0000-0000-000000000010', 'teknisi', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000002011', '00000000-0000-0000-0000-000000000011', 'teknisi', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000002012', '00000000-0000-0000-0000-000000000099', 'klien', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000002013', '00000000-0000-0000-0000-000000000099', 'klien', '00000000-0000-0000-0000-000000000102')
ON CONFLICT DO NOTHING;

-- 3. Sertifikat & Penugasan (sertifikat diisi lebih dulu sebelum trigger assignments_ak3)
INSERT INTO certificates (id, employee_id, jenis, nomor, berlaku_sampai) VALUES
  ('00000000-0000-0000-0000-000000000300', '00000000-0000-0000-0000-000000000003', 'AK3 Listrik', 'AK3-0001', '2028-06-30'),
  ('00000000-0000-0000-0000-000000000305', '00000000-0000-0000-0000-000000000005', 'AK3 Listrik', 'AK3-0002', '2027-08-31'),
  ('00000000-0000-0000-0000-000000000301', '00000000-0000-0000-0000-000000000008', 'AK3 Listrik', 'AK3-0124', '2026-11-28'),
  ('00000000-0000-0000-0000-000000000302', '00000000-0000-0000-0000-000000000009', 'AK3 Listrik', 'AK3-0118', '2027-06-27'),
  ('00000000-0000-0000-0000-000000000303', '00000000-0000-0000-0000-000000000010', 'AK3 Listrik', 'AK3-0131', '2027-08-13'),
  ('00000000-0000-0000-0000-000000000304', '00000000-0000-0000-0000-000000000011', 'AK3 Umum', 'AK3-0157', '2027-09-30')
ON CONFLICT DO NOTHING;

INSERT INTO assignments (id, employee_id, site_id, tanggal_mulai, shift) VALUES
  ('00000000-0000-0000-0000-000000000400', '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000201', '2026-11-01', 'pagi'),
  ('00000000-0000-0000-0000-000000000404', '00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000201', '2026-11-01', 'pagi'),
  ('00000000-0000-0000-0000-000000000405', '00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000201', '2026-11-01', 'pagi'),
  ('00000000-0000-0000-0000-000000000401', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000201', '2026-11-01', 'pagi'),
  ('00000000-0000-0000-0000-000000000402', '00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000201', '2026-11-01', 'pagi'),
  ('00000000-0000-0000-0000-000000000403', '00000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000203', '2026-11-01', 'pagi')
ON CONFLICT DO NOTHING;

-- 4. Kehadiran, Laporan Harian, & Pengajuan
INSERT INTO attendance (id, employee_id, site_id, jenis, lat, lng, akurasi, jarak_m, dalam_area, wajah_cocok, skor_wajah, apd_ok, alasan_luar_area, status) VALUES
  ('00000000-0000-0000-0000-000000000501', '00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000201', 'masuk', -5.3794, 105.2953, 8.5, 14, 1, 1, 0.94, 1, NULL, 'disetujui'),
  ('00000000-0000-0000-0000-000000000502', '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000201', 'masuk', -5.3795, 105.2952, 7.2, 18, 1, 1, 0.96, 1, NULL, 'disetujui'),
  ('00000000-0000-0000-0000-000000000503', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000201', 'masuk', -5.3821, 105.2981, 16.0, 420, 0, 1, 0.91, 1, 'Mengambil material terminasi kabel di gudang proyek PLN dekat gerbang', 'menunggu')
ON CONFLICT DO NOTHING;

INSERT INTO daily_reports (id, employee_id, site_id, tanggal, progres_persen, uraian, status) VALUES
  ('00000000-0000-0000-0000-000000000601', '00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000201', date('now', '+7 hours'), 72, 'Pengujian rasio belitan trafo 60 MVA fasa R-S-T selesai (deviasi < 0,18%). Dilanjutkan uji tahanan isolasi bushing HV.', 'dikirim'),
  ('00000000-0000-0000-0000-000000000602', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000201', date('now', '+7 hours'), 68, 'Terminasi kabel kontrol proteksi diferensial 87T pada panel marshalling kiosk bay trafo 2.', 'diterima'),
  ('00000000-0000-0000-0000-000000000603', '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000202', date('now', '+7 hours'), 64, 'Pemasangan 910 modul surya atap gedung B selesai. Persiapan penarikan kabel DC string ke inverter 1–5.', 'diterima')
ON CONFLICT DO NOTHING;

INSERT INTO requests (id, employee_id, jenis, mulai, selesai, jam, alasan, status) VALUES
  ('00000000-0000-0000-0000-000000000701', '00000000-0000-0000-0000-000000000005', 'lembur', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+3 hours'), 3.0, 'Penyelesaian uji proteksi sebelum jendela padam UP2B pukul 21.00 WIB', 'menunggu'),
  ('00000000-0000-0000-0000-000000000702', '00000000-0000-0000-0000-000000000010', 'sppd', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+2 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+5 days'), NULL, 'Mobilisasi peralatan CPC 100 ke GITET 275 kV Payakumbuh', 'menunggu'),
  ('00000000-0000-0000-0000-000000000703', '00000000-0000-0000-0000-000000000011', 'cuti', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+7 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+8 days'), NULL, 'Keperluan keluarga di Bandung', 'disetujui')
ON CONFLICT DO NOTHING;

-- 5. K3 & Payroll Period
INSERT INTO toolbox_meetings (id, site_id, tanggal, topik, pemimpin_id, peserta, nomor_izin, loto_terpasang, pembumian_terpasang) VALUES
  ('00000000-0000-0000-0000-000000000801', '00000000-0000-0000-0000-000000000201', date('now', '+7 hours'), 'Prosedur LOTO & pembumian lokal area switchyard 150 kV sebelum injeksi arus primer', '00000000-0000-0000-0000-000000000004', '["00000000-0000-0000-0000-000000000003","00000000-0000-0000-0000-000000000005","00000000-0000-0000-0000-000000000010"]', 'PTW-2026-114', 1, 1)
ON CONFLICT DO NOTHING;

INSERT INTO work_permits (id, site_id, nomor, jenis, pemasang_id, mulai, status) VALUES
  ('00000000-0000-0000-0000-000000000811', '00000000-0000-0000-0000-000000000201', 'PTW-2026-114', 'Kerja Tegangan Tinggi & LOTO Bay Trafo 2', '00000000-0000-0000-0000-000000000005', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-2 hours'), 'aktif')
ON CONFLICT DO NOTHING;

INSERT INTO incidents (id, site_id, jenis, cedera, kronologi, tindakan_diambil, pelapor_id, status) VALUES
  ('00000000-0000-0000-0000-000000000821', '00000000-0000-0000-0000-000000000201', 'Hampir celaka (Near miss)', 0, 'Kabel uji sekunder CMC 356 melintang di jalur jalan teknisi tanpa pelindung ramp.', 'Langsung dipasang cable bridge & rambu kuning K3 di sekitar area panel kontrol.', '00000000-0000-0000-0000-000000000004', 'dilaporkan')
ON CONFLICT DO NOTHING;

INSERT INTO payroll_periods (id, bulan, status) VALUES
  ('00000000-0000-0000-0000-000000000831', '2026-11-01', 'direkap'),
  ('00000000-0000-0000-0000-000000000832', '2026-12-01', 'draf')
ON CONFLICT DO NOTHING;

-- 6. Template Uji Terstruktur (versi final migrasi 0009), Hasil Uji, ITP, & Temuan Mutu
INSERT INTO test_templates (id, nama, deskripsi, batas_galat, kolom, status, dipakai) VALUES
  ('00000000-0000-0000-0000-000000000901', 'Uji Rasio VT 150 kV (IEC 61869)', 'Pengujian akurasi rasio tegangan primer-sekunder VT 150 kV/100V', 0.500, '[{"kode":"fasa_r","label":"Rasio fasa R","satuan":"","jenis":"rasio","nominal":1500,"galatMaksPersen":0.5},{"kode":"fasa_s","label":"Rasio fasa S","satuan":"","jenis":"rasio","nominal":1500,"galatMaksPersen":0.5},{"kode":"fasa_t","label":"Rasio fasa T","satuan":"","jenis":"rasio","nominal":1500,"galatMaksPersen":0.5},{"kode":"polaritas","label":"Polaritas","jenis":"pilihan","pilihan":["Sesuai","Terbalik"],"lulusJika":"Sesuai"}]', 'aktif', 24),
  ('00000000-0000-0000-0000-000000000902', 'Uji Trafo Daya 60 MVA (TTR & Megger)', 'Rasio belitan, tahanan isolasi HV-LV-Ground, dan indeks polarisasi', 0.500, '[{"kode":"ttr_tap9","label":"TTR tap 9 (nominal)","jenis":"rasio","nominal":7.5,"galatMaksPersen":0.5},{"kode":"ir_hv_g","label":"Tahanan isolasi HV–G","satuan":"GΩ","jenis":"min","batas":1},{"kode":"ir_lv_g","label":"Tahanan isolasi LV–G","satuan":"GΩ","jenis":"min","batas":1},{"kode":"pi","label":"Indeks polarisasi","jenis":"min","batas":2}]', 'aktif', 18),
  ('00000000-0000-0000-0000-000000000903', 'Uji Relai Proteksi 50/51 & 87T (CMC 356)', 'Injeksi arus sekunder pick-up dan waktu trip relai proteksi', 5.000, '[{"kode":"pickup","label":"Arus pick-up I>","satuan":"A","jenis":"rasio","nominal":1,"galatMaksPersen":5},{"kode":"trip","label":"Waktu trip pada 2× I>","satuan":"ms","jenis":"rasio","nominal":1003,"galatMaksPersen":5},{"kode":"diff87","label":"Arus operasi diferensial 87T","satuan":"pu","jenis":"rasio","nominal":0.3,"galatMaksPersen":5}]', 'aktif', 31)
ON CONFLICT DO NOTHING;

INSERT INTO test_records (id, kode_verif, template_id, project_id, site_id, judul, alat_ukur, hasil_json, lulus, teknisi_id, saksi_klien, tanggal) VALUES
  ('00000000-0000-0000-0000-000000000911', 'UJI-2026-081', '00000000-0000-0000-0000-000000000902', '00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000201', 'Laporan uji trafo 60 MVA — GI 150 kV Sukarame', 'Omicron CPC 100 (MEP-AU-007 · Kalibrasi s.d. 14 Mar 2027)', '{"galat_maks":0.18,"pi_ratio":2.4}', 1, '00000000-0000-0000-0000-000000000005', 'Ir. Bayu Setiawan (PLN UPT)', '2026-11-30'),
  ('00000000-0000-0000-0000-000000000912', 'UJI-2026-082', '00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000201', 'Uji rasio VT bay trafo 2 — GI 150 kV Sukarame', 'Omicron CPC 100 (MEP-AU-007)', '{"fasa_r":0.12,"fasa_s":0.15,"fasa_t":0.14}', 1, '00000000-0000-0000-0000-000000000005', 'Ir. Bayu Setiawan (PLN UPT)', '2026-12-01'),
  ('00000000-0000-0000-0000-000000000913', 'UJI-2026-079', '00000000-0000-0000-0000-000000000903', '00000000-0000-0000-0000-000000000102', '00000000-0000-0000-0000-000000000202', 'Laporan uji inverter 1 sampai 5 — PLTS 500 kWp', 'Fluke 87V (MEP-AU-031)', '{"voc_v":942,"efisiensi":98.4}', 1, '00000000-0000-0000-0000-000000000003', 'Bu Lestari (PT Garmen Cikarang)', '2026-11-28')
ON CONFLICT DO NOTHING;

INSERT INTO itp_items (id, project_id, butir, standar, titik, kriteria, status) VALUES
  ('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000101', 'Uji Tahanan Isolasi Bushing 150 kV', 'IEC 60076 / SPLN', 'H', 'Min. 1000 MΩ @ 5 kV DC, PI ≥ 2.0', 'lulus'),
  ('00000000-0000-0000-0000-000000000922', '00000000-0000-0000-0000-000000000101', 'Uji Timing Buka/Tutup PMT 150 kV', 'IEC 62271-100', 'W', 'Selisih antar fasa ≤ 2,0 ms', 'menunggu_saksi'),
  ('00000000-0000-0000-0000-000000000923', '00000000-0000-0000-0000-000000000102', 'Uji IV-Curve & Isolasi String DC 1000V', 'IEC 62446', 'W', 'Deviasi Voc ≤ 3%, Riso > 1 MΩ', 'lulus')
ON CONFLICT DO NOTHING;

INSERT INTO quality_findings (id, project_id, nomor, kategori, judul, lokasi_bay, penanggung_jawab, batas_waktu, status) VALUES
  ('00000000-0000-0000-0000-000000000931', '00000000-0000-0000-0000-000000000101', 'NCR-2026-019', 'ncr', 'Label ferul kabel sekunder CT belum tahan UV pada marshalling kiosk', 'Bay Trafo 2', 'Hendra', '2026-12-08', 'terbuka'),
  ('00000000-0000-0000-0000-000000000932', '00000000-0000-0000-0000-000000000102', 'PL-2026-044', 'punch_list', 'Perapian tray kabel DC menuju combiner box gedung B', 'Atap Gedung B', 'Rudi Hartono', '2026-12-06', 'terbuka')
ON CONFLICT DO NOTHING;

-- 7. BAST, Tagihan, Hutang Vendor, PO, Opname Subkon, Penawaran, & Mutasi Bank
INSERT INTO bast_handovers (id, project_id, nomor, judul, termin_persen, nilai_termin, status, penandatangan, ditandatangani_at, dibuat_oleh) VALUES
  ('00000000-0000-0000-0000-000000001001', '00000000-0000-0000-0000-000000000101', 'BAST-2026-031', 'BAST Termin 1 — Pengujian Primer GI 150 kV Sukarame', 30, 1455000000, 'ditandatangani', 'Ir. Bayu Setiawan (PLN UIP)', '2026-11-28T09:00:00.000Z', '00000000-0000-0000-0000-000000000006')
ON CONFLICT DO NOTHING;

INSERT INTO invoices (id, nomor, project_id, bast_id, keterangan, nominal, jatuh_tempo, status) VALUES
  ('00000000-0000-0000-0000-000000001011', 'INV/2611/029', '00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000001001', 'Termin 1 T&C GI 150 kV Sukarame (30%)', 1455000000, '2026-12-15', 'terkirim'),
  ('00000000-0000-0000-0000-000000001012', 'INV/2611/032', '00000000-0000-0000-0000-000000000102', NULL, 'Material On Site PLTS 500 kWp (910 modul + 5 inverter)', 1920000000, '2026-12-20', 'draf')
ON CONFLICT DO NOTHING;

INSERT INTO vendor_bills (id, nomor, vendor, proyek_nama, nominal, jatuh_tempo, status) VALUES
  ('00000000-0000-0000-0000-000000001021', 'VB-2026-088', 'CV Mitra Teknik Kabel', 'GI 150 kV Sukarame', 25200000, '2026-12-10', 'terbuka'),
  ('00000000-0000-0000-0000-000000001022', 'VB-2026-091', 'PT Surya Panel Nusantara', 'PLTS Atap 500 kWp Cikarang', 415000000, '2026-12-18', 'dijadwalkan')
ON CONFLICT DO NOTHING;

INSERT INTO purchase_orders (id, nomor, vendor, project_id, nominal, status) VALUES
  ('00000000-0000-0000-0000-000000001031', 'PO-2026-112', 'PT Schneider Electric Indonesia', '00000000-0000-0000-0000-000000000101', 148000000, 'disetujui'),
  ('00000000-0000-0000-0000-000000001032', 'PO-2026-119', 'PT Inverter Daya Solusi', '00000000-0000-0000-0000-000000000102', 265000000, 'menunggu_direktur')
ON CONFLICT DO NOTHING;

INSERT INTO subcon_opnames (id, subkon, pekerjaan, proyek_nama, persen_opname, nominal_termin, status) VALUES
  ('00000000-0000-0000-0000-000000001041', 'CV Karya Sipil Elektro', 'Pemasangan struktur mounting atap gedung B', 'PLTS Atap 500 kWp Cikarang', 80, 118000000, 'menunggu'),
  ('00000000-0000-0000-0000-000000001042', 'PT Mandiri Grounding', 'Earthing grid switchyard 150 kV', 'GI 150 kV Tanjung Sauh Batam', 100, 92000000, 'disetujui')
ON CONFLICT DO NOTHING;

INSERT INTO quotations (id, nomor, klien, judul, subtotal, ppn, total, hpp, margin_persen, status) VALUES
  ('00000000-0000-0000-0000-000000001051', 'QT-2026-041', 'PT Industri Pangan Bekasi', 'PLTS Atap Industri 400 kWp On-Grid', 4400000000, 484000000, 4884000000, 3520000000, 20.00, 'dikirim'),
  ('00000000-0000-0000-0000-000000001052', 'QT-2026-042', 'PT Kertas Karawang', 'Preventive Maintenance GI 150/20 kV (3 Tahun)', 1250000000, 137500000, 1387500000, 1087500000, 13.00, 'menunggu_direktur')
ON CONFLICT DO NOTHING;

INSERT INTO bank_transactions (id, tanggal, keterangan, arah, nominal, referensi_tipe, referensi_no, status) VALUES
  ('00000000-0000-0000-0000-000000001061', '2026-11-28', 'Transfer masuk PLN UIT Termin 1', 'masuk', 1270000000, 'invoice', 'INV/2611/029', 'cocok'),
  ('00000000-0000-0000-0000-000000001062', '2026-11-27', 'Transfer ke CV Mitra Teknik Kabel', 'keluar', 25200000, 'vendor_bill', 'VB-2026-088', 'perlu_cek'),
  ('00000000-0000-0000-0000-000000001063', '2026-11-30', 'Biaya administrasi bank bulanan', 'keluar', 185000, 'biaya_bank', '6109', 'cocok')
ON CONFLICT DO NOTHING;

-- 8. Alat Uji, Surat Jalan, Sewa Alat, Dokumen Perusahaan, Tiket Layanan, PLTS Bulanan, Karier, & Notifikasi
INSERT INTO equipment_assets (id, kode_aset, nama, kalibrasi_sampai, dipegang_oleh, lokasi, status) VALUES
  ('00000000-0000-0000-0000-000000001101', 'MEP-AU-007', 'Omicron CPC 100 — Primary Injection', '2027-08-14', '00000000-0000-0000-0000-000000000005', 'GI 150 kV Sukarame', 'dipinjam'),
  ('00000000-0000-0000-0000-000000001102', 'MEP-AU-003', 'Omicron CMC 356 — Relay Tester', '2027-09-20', NULL, 'Gudang Bandung', 'tersedia'),
  ('00000000-0000-0000-0000-000000001103', 'MEP-AU-005', 'Kocos ACTAS P260 — CB Analyzer', '2027-08-10', NULL, 'Gudang Bandung', 'tersedia'),
  ('00000000-0000-0000-0000-000000001104', 'MEP-AU-012', 'Megger DLRO 200 — Micro Ohm Meter', '2026-11-15', NULL, 'Gudang Bandung', 'kalibrasi')
ON CONFLICT DO NOTHING;

INSERT INTO delivery_notes (id, nomor, tujuan, isi, status) VALUES
  ('00000000-0000-0000-0000-000000001111', 'SJ-2026-074', 'GI 150 kV Sukarame, Lampung', '1 unit Omicron CPC 100 + set kabel injeksi primer 2000A', 'diterima'),
  ('00000000-0000-0000-0000-000000001112', 'SJ-2026-079', 'GI 150 kV Tanjung Sauh, Batam', '120 m kabel kontrol NYYHY + 2 set grounding rod', 'dikirim')
ON CONFLICT DO NOTHING;

INSERT INTO equipment_rentals (id, asset_id, penyewa, mulai, selesai, tarif_harian, status) VALUES
  ('00000000-0000-0000-0000-000000001121', '00000000-0000-0000-0000-000000001102', 'PT Siemens Energy Indonesia', '2026-12-01', '2026-12-05', 5200000, 'aktif'),
  ('00000000-0000-0000-0000-000000001122', '00000000-0000-0000-0000-000000001103', 'PT Energi Mandiri Nusantara', '2026-11-25', '2026-11-30', 3500000, 'kembali')
ON CONFLICT DO NOTHING;

INSERT INTO company_documents (id, kategori, nama, nomor, berlaku_sampai) VALUES
  ('00000000-0000-0000-0000-000000001131', 'SBU', 'SBU Transmisi Tenaga Listrik EL004', 'SBU-EL004-2024', '2027-08-19'),
  ('00000000-0000-0000-0000-000000001132', 'ISO', 'Sertifikat ISO 9001:2015, 14001 & 45001', 'ISO-MEP-2025', '2027-06-25'),
  ('00000000-0000-0000-0000-000000001133', 'Bank Garansi', 'Jaminan Pelaksanaan GI 150 kV Sukarame', 'BG-BCA-2026-114', '2027-03-31')
ON CONFLICT DO NOTHING;

INSERT INTO service_tickets (id, klien, judul, project_id, batas_respons, eskalasi_pm, teknisi_nama, status) VALUES
  ('00000000-0000-0000-0000-000000001141', 'PT Garmen Cikarang', 'Pengecekan sinkronisasi monitoring inverter string #3', '00000000-0000-0000-0000-000000000102', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+4 hours'), 0, 'Hendra', 'terbuka'),
  ('00000000-0000-0000-0000-000000001142', 'PT Bekaert Karawang', 'Jadwal purifikasi minyak trafo semester II', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+48 hours'), 0, 'Dedi Saputra', 'ditangani')
ON CONFLICT DO NOTHING;

INSERT INTO plts_monthly_reports (id, project_id, bulan, produksi_kwh, target_kwh, tarif_kwh, dikirim_at) VALUES
  ('00000000-0000-0000-0000-000000001151', '00000000-0000-0000-0000-000000000102', '2026-09-01', 59800, 57500, 1441, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-60 days')),
  ('00000000-0000-0000-0000-000000001152', '00000000-0000-0000-0000-000000000102', '2026-10-01', 56100, 55000, 1441, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days')),
  ('00000000-0000-0000-0000-000000001153', '00000000-0000-0000-0000-000000000102', '2026-11-01', 53900, 52000, 1441, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-2 days'))
ON CONFLICT DO NOTHING;

INSERT INTO job_openings (id, judul, lokasi, jenis_kontrak, kuota, syarat_ak3, aktif) VALUES
  ('00000000-0000-0000-0000-000000001161', 'Helper Proyek GITET 275 kV Lampung', 'Lampung', 'Tenaga harian per proyek', 4, 1, 1),
  ('00000000-0000-0000-0000-000000001162', 'Teknisi Testing & Commissioning', 'Jawa & Sumatera', 'PKWT / Tetap', 3, 1, 1),
  ('00000000-0000-0000-0000-000000001163', 'Installer PLTS Atap Industri', 'Cikarang & Cikupa', 'Tenaga harian per proyek', 6, 1, 1),
  ('00000000-0000-0000-0000-000000001164', 'HSE Officer Lapangan', 'Lampung & Banten', 'PKWT', 2, 1, 1)
ON CONFLICT DO NOTHING;

INSERT INTO daily_worker_applications (id, opening_id, nama, no_hp, domisili, pengalaman, punya_ak3, status) VALUES
  ('00000000-0000-0000-0000-000000001171', '00000000-0000-0000-0000-000000001161', 'Bagus Pratama', '+6281377882104', 'Bandar Lampung', '[Helper Proyek GITET 275 kV Lampung] 2 tahun proyek GI & penarikan kabel kontrol', 1, 'seleksi'),
  ('00000000-0000-0000-0000-000000001172', '00000000-0000-0000-0000-000000001163', 'Arif Budiman', '+6285290124411', 'Tangerang', '[Installer PLTS Atap Industri] 3 tahun pemasangan struktur & modul surya', 1, 'baru')
ON CONFLICT DO NOTHING;

INSERT INTO notifications (id, employee_id, kategori, judul, isi, tautan, dibaca) VALUES
  ('00000000-0000-0000-0000-000000001181', '00000000-0000-0000-0000-000000000005', 'tugas', 'Laporan harian hari ini siap dikirim', 'Lengkapi progres & 3 foto berwatermark sebelum pukul 18.00 WIB.', '/laporan', 0),
  ('00000000-0000-0000-0000-000000001182', '00000000-0000-0000-0000-000000000002', 'sistem', 'AK3 Listrik Rudi Hartono habis masa berlaku', 'Penugasan ke site diblokir otomatis sampai perpanjangan diunggah.', '/kantor/tim', 0)
ON CONFLICT DO NOTHING;

-- 9. Akun masuk awal Panel Kantor & Portal Klien (segera ganti kata sandi lewat menu /kantor/akses)
INSERT INTO auth_users (id, email, password_hash, user_metadata, token_version) VALUES
  ('00000000-0000-0000-0000-000000009001', 'direktur@magflow.co.id', 'pbkdf2_sha256$100000$d9d05d58b44fe04e26ce0518dfa26549$7971bb8be4ee0ee1a89e724133f5a77b8c3e32adcdb3a663ebf71cd2f0ea0bc9', '{"nama":"Direktur Magflow"}', 1),
  ('00000000-0000-0000-0000-000000009002', 'rina@magflow.co.id', 'pbkdf2_sha256$100000$d9d05d58b44fe04e26ce0518dfa26549$7971bb8be4ee0ee1a89e724133f5a77b8c3e32adcdb3a663ebf71cd2f0ea0bc9', '{"nama":"Rina (HR)"}', 1),
  ('00000000-0000-0000-0000-000000009003', 'hendra@magflow.co.id', 'pbkdf2_sha256$100000$d9d05d58b44fe04e26ce0518dfa26549$7971bb8be4ee0ee1a89e724133f5a77b8c3e32adcdb3a663ebf71cd2f0ea0bc9', '{"nama":"Hendra"}', 1),
  ('00000000-0000-0000-0000-000000009004', 'hse@magflow.co.id', 'pbkdf2_sha256$100000$d9d05d58b44fe04e26ce0518dfa26549$7971bb8be4ee0ee1a89e724133f5a77b8c3e32adcdb3a663ebf71cd2f0ea0bc9', '{"nama":"Wahyu"}', 1),
  ('00000000-0000-0000-0000-000000009006', 'pm@magflow.co.id', 'pbkdf2_sha256$100000$d9d05d58b44fe04e26ce0518dfa26549$7971bb8be4ee0ee1a89e724133f5a77b8c3e32adcdb3a663ebf71cd2f0ea0bc9', '{"nama":"Budi Santoso"}', 1),
  ('00000000-0000-0000-0000-000000009007', 'finance@magflow.co.id', 'pbkdf2_sha256$100000$d9d05d58b44fe04e26ce0518dfa26549$7971bb8be4ee0ee1a89e724133f5a77b8c3e32adcdb3a663ebf71cd2f0ea0bc9', '{"nama":"Sari Wulandari"}', 1),
  ('00000000-0000-0000-0000-000000009099', 'lestari@garmencikarang.co.id', 'pbkdf2_sha256$100000$d9d05d58b44fe04e26ce0518dfa26549$7971bb8be4ee0ee1a89e724133f5a77b8c3e32adcdb3a663ebf71cd2f0ea0bc9', '{"nama":"Bu Lestari · PT Garmen Cikarang"}', 1)
ON CONFLICT DO NOTHING;

UPDATE employees SET auth_user_id = '00000000-0000-0000-0000-000000009001' WHERE id = '00000000-0000-0000-0000-000000000001' AND auth_user_id IS NULL;
UPDATE employees SET auth_user_id = '00000000-0000-0000-0000-000000009002' WHERE id = '00000000-0000-0000-0000-000000000002' AND auth_user_id IS NULL;
UPDATE employees SET auth_user_id = '00000000-0000-0000-0000-000000009003' WHERE id = '00000000-0000-0000-0000-000000000003' AND auth_user_id IS NULL;
UPDATE employees SET auth_user_id = '00000000-0000-0000-0000-000000009004' WHERE id = '00000000-0000-0000-0000-000000000004' AND auth_user_id IS NULL;
UPDATE employees SET auth_user_id = '00000000-0000-0000-0000-000000009006' WHERE id = '00000000-0000-0000-0000-000000000006' AND auth_user_id IS NULL;
UPDATE employees SET auth_user_id = '00000000-0000-0000-0000-000000009007' WHERE id = '00000000-0000-0000-0000-000000000007' AND auth_user_id IS NULL;
UPDATE employees SET auth_user_id = '00000000-0000-0000-0000-000000009099' WHERE id = '00000000-0000-0000-0000-000000000099' AND auth_user_id IS NULL;
