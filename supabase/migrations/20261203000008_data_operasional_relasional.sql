-- =====================================================================
-- PT. Magflow Elektrindo Persada Â· FieldOps
-- Migrasi 0008: Populasi Data Operasional Relasional Nyata (Seluruh 30+ Tabel)
-- =====================================================================

-- 1. Proyek & Site aktif PT. Magflow Elektrindo Persada
insert into projects (id, kode, nama, klien, nilai_kontrak, mulai, selesai, status) values
  ('00000000-0000-0000-0000-000000000102', 'MEP-2026-015', 'PLTS Atap 500 kWp PT Garmen Cikarang', 'PT Garmen Cikarang', 6400000000, '2026-10-01', '2027-01-31', 'berjalan'),
  ('00000000-0000-0000-0000-000000000103', 'MEP-2026-016', 'Testing & Commissioning GITET 275 kV Payakumbuh', 'PT Siemens Indonesia', 3950000000, '2026-09-15', '2027-02-28', 'berjalan'),
  ('00000000-0000-0000-0000-000000000104', 'MEP-2026-017', 'GI 150 kV Tanjung Sauh Batam', 'PT Siemens Energy Indonesia', 5200000000, '2026-11-10', '2027-05-30', 'berjalan')
on conflict do nothing;

insert into sites (id, project_id, nama, lat, lng, radius_m, zona_waktu) values
  ('00000000-0000-0000-0000-000000000202', '00000000-0000-0000-0000-000000000102', 'PLTS Atap PT Garmen Cikarang', -6.2869, 107.1524, 200, 'Asia/Jakarta'),
  ('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000103', 'GITET 275 kV Payakumbuh', -0.2202, 100.6317, 250, 'Asia/Jakarta'),
  ('00000000-0000-0000-0000-000000000204', '00000000-0000-0000-0000-000000000104', 'GI 150 kV Tanjung Sauh Batam', 1.0456, 104.1294, 250, 'Asia/Jakarta')
on conflict do nothing;

-- 2. Tambahan personel lapangan (termasuk kasus AK3 habis untuk uji blokir penugasan!)
insert into employees (id, jenis, nik, nama, email, no_hp, jabatan, status_kontrak, kontrak_sampai, bpjs_tk, bpjs_kes, rekening, sisa_cuti) values
  ('00000000-0000-0000-0000-000000000008', 'internal', 'MEP-0124', 'Rudi Hartono', 'rudi@magflow.co.id', '+6281200000124', 'Teknisi', 'pkwt', '2027-04-30', '180200000124', '000100000124', 'Mandiri 1310008812', 10),
  ('00000000-0000-0000-0000-000000000009', 'internal', 'MEP-0118', 'Bayu Nugroho', 'bayu@magflow.co.id', '+6281200000118', 'Teknisi T&C', 'pkwt', '2026-12-15', '180200000118', '000100000118', 'BCA 5120002019', 9),
  ('00000000-0000-0000-0000-000000000010', 'internal', 'MEP-0131', 'Dedi Saputra', 'dedi@magflow.co.id', '+6281200000131', 'Teknisi T&C', 'pkwt', '2027-06-30', '180200000131', '000100000131', 'BNI 0845003190', 11),
  ('00000000-0000-0000-0000-000000000011', 'internal', 'MEP-0157', 'Fikri Ramadhan', 'fikri@magflow.co.id', '+6281200000157', 'Helper', 'harian', '2026-12-20', '180200000157', '000100000157', 'BRI 0091007751', 6)
on conflict do nothing;

insert into user_roles (employee_id, role, project_id) values
  ('00000000-0000-0000-0000-000000000008', 'teknisi', '00000000-0000-0000-0000-000000000102'),
  ('00000000-0000-0000-0000-000000000009', 'teknisi', '00000000-0000-0000-0000-000000000103'),
  ('00000000-0000-0000-0000-000000000010', 'teknisi', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000000011', 'teknisi', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000000099', 'klien', '00000000-0000-0000-0000-000000000102')
on conflict do nothing;

insert into certificates (id, employee_id, jenis, nomor, berlaku_sampai) values
  ('00000000-0000-0000-0000-000000000301', '00000000-0000-0000-0000-000000000008', 'AK3 Listrik', 'AK3-0124', '2026-11-28'),
  ('00000000-0000-0000-0000-000000000302', '00000000-0000-0000-0000-000000000009', 'AK3 Listrik', 'AK3-0118', '2026-12-27'),
  ('00000000-0000-0000-0000-000000000303', '00000000-0000-0000-0000-000000000010', 'AK3 Listrik', 'AK3-0131', '2027-01-13'),
  ('00000000-0000-0000-0000-000000000304', '00000000-0000-0000-0000-000000000011', 'AK3 Umum', 'AK3-0157', '2027-09-30')
on conflict do nothing;

insert into assignments (id, employee_id, site_id, tanggal_mulai, shift) values
  ('00000000-0000-0000-0000-000000000401', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000201', '2026-11-01', 'pagi'),
  ('00000000-0000-0000-0000-000000000402', '00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000201', '2026-11-01', 'pagi'),
  ('00000000-0000-0000-0000-000000000403', '00000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000203', '2026-11-01', 'pagi')
on conflict do nothing;

-- 3. Kehadiran (attendance) & Laporan Harian (daily_reports) & Pengajuan (requests)
insert into attendance (id, employee_id, site_id, jenis, lat, lng, akurasi, jarak_m, dalam_area, wajah_cocok, skor_wajah, apd_ok, alasan_luar_area, status) values
  ('00000000-0000-0000-0000-000000000501', '00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000201', 'masuk', -5.3794, 105.2953, 8.5, 14, true, true, 0.94, true, null, 'disetujui'),
  ('00000000-0000-0000-0000-000000000502', '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000201', 'masuk', -5.3795, 105.2952, 7.2, 18, true, true, 0.96, true, null, 'disetujui'),
  ('00000000-0000-0000-0000-000000000503', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000201', 'masuk', -5.3821, 105.2981, 16.0, 420, false, true, 0.91, true, 'Mengambil material terminasi kabel di gudang proyek PLN dekat gerbang', 'menunggu')
on conflict do nothing;

insert into daily_reports (id, employee_id, site_id, tanggal, progres_persen, uraian, status) values
  ('00000000-0000-0000-0000-000000000601', '00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000201', current_date, 72, 'Pengujian rasio belitan trafo 60 MVA fasa R-S-T selesai (deviasi < 0,18%). Dilanjutkan uji tahanan isolasi bushing HV.', 'dikirim'),
  ('00000000-0000-0000-0000-000000000602', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000201', current_date, 68, 'Terminasi kabel kontrol proteksi diferensial 87T pada panel marshalling kiosk bay trafo 2.', 'diterima'),
  ('00000000-0000-0000-0000-000000000603', '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000202', current_date, 64, 'Pemasangan 910 modul surya atap gedung B selesai. Persiapan penarikan kabel DC string ke inverter 1â€“5.', 'diterima')
on conflict do nothing;

insert into requests (id, employee_id, jenis, mulai, selesai, jam, alasan, status) values
  ('00000000-0000-0000-0000-000000000701', '00000000-0000-0000-0000-000000000005', 'lembur', now(), now() + interval '3 hours', 3.0, 'Penyelesaian uji proteksi sebelum jendela padam UP2B pukul 21.00 WIB', 'menunggu'),
  ('00000000-0000-0000-0000-000000000702', '00000000-0000-0000-0000-000000000010', 'sppd', now() + interval '2 days', now() + interval '5 days', null, 'Mobilisasi peralatan CPC 100 ke GITET 275 kV Payakumbuh', 'menunggu'),
  ('00000000-0000-0000-0000-000000000703', '00000000-0000-0000-0000-000000000011', 'cuti', now() + interval '7 days', now() + interval '8 days', null, 'Keperluan keluarga di Bandung', 'disetujui')
on conflict do nothing;

-- 4. K3 (TBM, Work Permits / LOTO, Incidents) & Payroll Period
insert into toolbox_meetings (id, site_id, tanggal, topik, pemimpin_id, peserta, nomor_izin, loto_terpasang, pembumian_terpasang) values
  ('00000000-0000-0000-0000-000000000801', '00000000-0000-0000-0000-000000000201', current_date, 'Prosedur LOTO & pembumian lokal area switchyard 150 kV sebelum injeksi arus primer', '00000000-0000-0000-0000-000000000004', array['00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000010']::uuid[], 'PTW-2026-114', true, true)
on conflict do nothing;

insert into work_permits (id, site_id, nomor, jenis, pemasang_id, mulai, status) values
  ('00000000-0000-0000-0000-000000000811', '00000000-0000-0000-0000-000000000201', 'PTW-2026-114', 'Kerja Tegangan Tinggi & LOTO Bay Trafo 2', '00000000-0000-0000-0000-000000000005', now() - interval '2 hours', 'aktif')
on conflict do nothing;

insert into incidents (id, site_id, jenis, cedera, kronologi, tindakan_diambil, pelapor_id, status) values
  ('00000000-0000-0000-0000-000000000821', '00000000-0000-0000-0000-000000000201', 'Hampir celaka (Near miss)', false, 'Kabel uji sekunder CMC 356 melintang di jalur jalan teknisi tanpa pelindung ramp.', 'Langsung dipasang cable bridge & rambu kuning K3 di sekitar area panel kontrol.', '00000000-0000-0000-0000-000000000004', 'dilaporkan')
on conflict do nothing;

insert into payroll_periods (id, bulan, status) values
  ('00000000-0000-0000-0000-000000000831', '2026-11-01', 'direkap'),
  ('00000000-0000-0000-0000-000000000832', '2026-12-01', 'draf')
on conflict do nothing;

-- 5. Pengujian (test_templates, test_records, itp_items, quality_findings)
insert into test_templates (id, nama, deskripsi, batas_galat, kolom, status, dipakai) values
  ('00000000-0000-0000-0000-000000000901', 'Uji Rasio VT 150 kV (IEC 61869)', 'Pengujian akurasi rasio tegangan primer-sekunder VT 150 kV/100V', 0.500, '["Fasa R","Fasa S","Fasa T","Polaritas"]'::jsonb, 'aktif', 24),
  ('00000000-0000-0000-0000-000000000902', 'Uji Trafo Daya 60 MVA (TTR & Megger)', 'Rasio belitan, tahanan isolasi HV-LV-Ground, dan indeks polarisasi', 0.500, '["TTR Tap 1-17","IR HV-G","IR LV-G","PI Ratio"]'::jsonb, 'aktif', 18),
  ('00000000-0000-0000-0000-000000000903', 'Uji Relai Proteksi 50/51 & 87T (CMC 356)', 'Injeksi arus sekunder pick-up dan waktu trip relai proteksi', 5.000, '["Pick-up I>","Waktu Trip","Diferensial 87T"]'::jsonb, 'aktif', 31)
on conflict do nothing;

insert into test_records (id, kode_verif, template_id, project_id, site_id, judul, alat_ukur, hasil_json, lulus, teknisi_id, saksi_klien, tanggal) values
  ('00000000-0000-0000-0000-000000000911', 'UJI-2026-081', '00000000-0000-0000-0000-000000000902', '00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000201', 'Laporan uji trafo 60 MVA â€” GI 150 kV Sukarame', 'Omicron CPC 100 (MEP-AU-007 Â· Kalibrasi s.d. 14 Mar 2027)', '{"galat_maks":0.18,"pi_ratio":2.4}'::jsonb, true, '00000000-0000-0000-0000-000000000005', 'Ir. Bayu Setiawan (PLN UPT)', '2026-11-30'),
  ('00000000-0000-0000-0000-000000000912', 'UJI-2026-082', '00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000201', 'Uji rasio VT bay trafo 2 â€” GI 150 kV Sukarame', 'Omicron CPC 100 (MEP-AU-007)', '{"fasa_r":0.12,"fasa_s":0.15,"fasa_t":0.14}'::jsonb, true, '00000000-0000-0000-0000-000000000005', 'Ir. Bayu Setiawan (PLN UPT)', '2026-12-01'),
  ('00000000-0000-0000-0000-000000000913', 'UJI-2026-079', '00000000-0000-0000-0000-000000000903', '00000000-0000-0000-0000-000000000102', '00000000-0000-0000-0000-000000000202', 'Laporan uji inverter 1 sampai 5 â€” PLTS 500 kWp', 'Fluke 87V (MEP-AU-031)', '{"voc_v":942,"efisiensi":98.4}'::jsonb, true, '00000000-0000-0000-0000-000000000003', 'Bu Lestari (PT Garmen Cikarang)', '2026-11-28')
on conflict do nothing;

insert into itp_items (id, project_id, butir, standar, titik, kriteria, status) values
  ('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000101', 'Uji Tahanan Isolasi Bushing 150 kV', 'IEC 60076 / SPLN', 'H', 'Min. 1000 MÎ© @ 5 kV DC, PI â‰¥ 2.0', 'lulus'),
  ('00000000-0000-0000-0000-000000000922', '00000000-0000-0000-0000-000000000101', 'Uji Timing Buka/Tutup PMT 150 kV', 'IEC 62271-100', 'W', 'Selisih antar fasa â‰¤ 2,0 ms', 'menunggu_saksi'),
  ('00000000-0000-0000-0000-000000000923', '00000000-0000-0000-0000-000000000102', 'Uji IV-Curve & Isolasi String DC 1000V', 'IEC 62446', 'W', 'Deviasi Voc â‰¤ 3%, Riso > 1 MÎ©', 'lulus')
on conflict do nothing;

insert into quality_findings (id, project_id, nomor, kategori, judul, lokasi_bay, penanggung_jawab, batas_waktu, status) values
  ('00000000-0000-0000-0000-000000000931', '00000000-0000-0000-0000-000000000101', 'NCR-2026-019', 'ncr', 'Label ferul kabel sekunder CT belum tahan UV pada marshalling kiosk', 'Bay Trafo 2', 'Hendra', '2026-12-08', 'terbuka'),
  ('00000000-0000-0000-0000-000000000932', '00000000-0000-0000-0000-000000000102', 'PL-2026-044', 'punch_list', 'Perapian tray kabel DC menuju combiner box gedung B', 'Atap Gedung B', 'Rudi Hartono', '2026-12-06', 'terbuka')
on conflict do nothing;

-- 6. BAST, Invoices, Vendor Bills, Purchase Orders, Subcon Opnames, Quotations, Bank Transactions
insert into bast_handovers (id, project_id, nomor, judul, termin_persen, nilai_termin, penandatangan, dibuat_oleh) values
  ('00000000-0000-0000-0000-000000001001', '00000000-0000-0000-0000-000000000101', 'BAST-2026-031', 'BAST Termin 1 â€” Pengujian Primer GI 150 kV Sukarame', 30, 1455000000, 'Ir. Bayu Setiawan (PLN UIP)', '00000000-0000-0000-0000-000000000006')
on conflict do nothing;

insert into invoices (id, nomor, project_id, bast_id, keterangan, nominal, jatuh_tempo, status) values
  ('00000000-0000-0000-0000-000000001011', 'INV/2611/029', '00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000001001', 'Termin 1 T&C GI 150 kV Sukarame (30%)', 1455000000, '2026-12-15', 'terkirim'),
  ('00000000-0000-0000-0000-000000001012', 'INV/2611/032', '00000000-0000-0000-0000-000000000102', null, 'Material On Site PLTS 500 kWp (910 modul + 5 inverter)', 1920000000, '2026-12-20', 'draf')
on conflict do nothing;

insert into vendor_bills (id, nomor, vendor, proyek_nama, nominal, jatuh_tempo, status) values
  ('00000000-0000-0000-0000-000000001021', 'VB-2026-088', 'CV Mitra Teknik Kabel', 'GI 150 kV Sukarame', 25200000, '2026-12-10', 'terbuka'),
  ('00000000-0000-0000-0000-000000001022', 'VB-2026-091', 'PT Surya Panel Nusantara', 'PLTS Atap 500 kWp Cikarang', 415000000, '2026-12-18', 'dijadwalkan')
on conflict do nothing;

insert into purchase_orders (id, nomor, vendor, project_id, nominal, status) values
  ('00000000-0000-0000-0000-000000001031', 'PO-2026-112', 'PT Schneider Electric Indonesia', '00000000-0000-0000-0000-000000000101', 148000000, 'disetujui'),
  ('00000000-0000-0000-0000-000000001032', 'PO-2026-119', 'PT Inverter Daya Solusi', '00000000-0000-0000-0000-000000000102', 265000000, 'menunggu_direktur')
on conflict do nothing;

insert into subcon_opnames (id, subkon, pekerjaan, proyek_nama, persen_opname, nominal_termin, status) values
  ('00000000-0000-0000-0000-000000001041', 'CV Karya Sipil Elektro', 'Pemasangan struktur mounting atap gedung B', 'PLTS Atap 500 kWp Cikarang', 80, 118000000, 'menunggu'),
  ('00000000-0000-0000-0000-000000001042', 'PT Mandiri Grounding', 'Earthing grid switchyard 150 kV', 'GI 150 kV Tanjung Sauh Batam', 100, 92000000, 'disetujui')
on conflict do nothing;

insert into quotations (id, nomor, klien, judul, subtotal, ppn, total, hpp, margin_persen, status) values
  ('00000000-0000-0000-0000-000000001051', 'QT-2026-041', 'PT Industri Pangan Bekasi', 'PLTS Atap Industri 400 kWp On-Grid', 4400000000, 484000000, 4884000000, 3520000000, 20.00, 'dikirim'),
  ('00000000-0000-0000-0000-000000001052', 'QT-2026-042', 'PT Kertas Karawang', 'Preventive Maintenance GI 150/20 kV (3 Tahun)', 1250000000, 137500000, 1387500000, 1087500000, 13.00, 'menunggu_direktur')
on conflict do nothing;

insert into bank_transactions (id, tanggal, keterangan, arah, nominal, referensi_tipe, referensi_no, status) values
  ('00000000-0000-0000-0000-000000001061', '2026-11-28', 'Transfer masuk PLN UIT Termin 1', 'masuk', 1270000000, 'invoice', 'INV/2611/029', 'cocok'),
  ('00000000-0000-0000-0000-000000001062', '2026-11-27', 'Transfer ke CV Mitra Teknik Kabel', 'keluar', 25200000, 'vendor_bill', 'VB-2026-088', 'perlu_cek'),
  ('00000000-0000-0000-0000-000000001063', '2026-11-30', 'Biaya administrasi bank bulanan', 'keluar', 185000, 'biaya_bank', '6109', 'cocok')
on conflict do nothing;

-- 7. Alat Uji, Surat Jalan, Sewa Alat, Dokumen Perusahaan, Layanan Klien, PLTS Bulanan, & Karier
insert into equipment_assets (id, kode_aset, nama, kalibrasi_sampai, dipegang_oleh, lokasi, status) values
  ('00000000-0000-0000-0000-000000001101', 'MEP-AU-007', 'Omicron CPC 100 â€” Primary Injection', '2027-03-14', '00000000-0000-0000-0000-000000000005', 'GI 150 kV Sukarame', 'dipinjam'),
  ('00000000-0000-0000-0000-000000001102', 'MEP-AU-003', 'Omicron CMC 356 â€” Relay Tester', '2027-05-20', null, 'Gudang Bandung', 'tersedia'),
  ('00000000-0000-0000-0000-000000001103', 'MEP-AU-005', 'Kocos ACTAS P260 â€” CB Analyzer', '2027-04-10', null, 'Gudang Bandung', 'tersedia'),
  ('00000000-0000-0000-0000-000000001104', 'MEP-AU-012', 'Megger DLRO 200 â€” Micro Ohm Meter', '2026-11-15', null, 'Gudang Bandung', 'kalibrasi')
on conflict do nothing;

insert into delivery_notes (id, nomor, tujuan, isi, status) values
  ('00000000-0000-0000-0000-000000001111', 'SJ-2026-074', 'GI 150 kV Sukarame, Lampung', '1 unit Omicron CPC 100 + set kabel injeksi primer 2000A', 'diterima'),
  ('00000000-0000-0000-0000-000000001112', 'SJ-2026-079', 'GI 150 kV Tanjung Sauh, Batam', '120 m kabel kontrol NYYHY + 2 set grounding rod', 'dikirim')
on conflict do nothing;

insert into equipment_rentals (id, asset_id, penyewa, mulai, selesai, tarif_harian, status) values
  ('00000000-0000-0000-0000-000000001121', '00000000-0000-0000-0000-000000001102', 'PT Siemens Energy Indonesia', '2026-12-01', '2026-12-05', 5200000, 'aktif'),
  ('00000000-0000-0000-0000-000000001122', '00000000-0000-0000-0000-000000001103', 'PT Energi Mandiri Nusantara', '2026-11-25', '2026-11-30', 3500000, 'kembali')
on conflict do nothing;

insert into company_documents (id, kategori, nama, nomor, berlaku_sampai) values
  ('00000000-0000-0000-0000-000000001131', 'SBU', 'SBU Transmisi Tenaga Listrik EL004', 'SBU-EL004-2024', '2027-08-19'),
  ('00000000-0000-0000-0000-000000001132', 'ISO', 'Sertifikat ISO 9001:2015, 14001 & 45001', 'ISO-MEP-2025', '2027-01-25'),
  ('00000000-0000-0000-0000-000000001133', 'Bank Garansi', 'Jaminan Pelaksanaan GI 150 kV Sukarame', 'BG-BCA-2026-114', '2027-03-31')
on conflict do nothing;

insert into service_tickets (id, klien, judul, batas_respons, eskalasi_pm, teknisi_nama, status) values
  ('00000000-0000-0000-0000-000000001141', 'PT Garmen Cikarang', 'Pengecekan sinkronisasi monitoring inverter string #3', now() + interval '4 hours', false, 'Hendra', 'terbuka'),
  ('00000000-0000-0000-0000-000000001142', 'PT Bekaert Karawang', 'Jadwal purifikasi minyak trafo semester II', now() + interval '48 hours', false, 'Dedi Saputra', 'ditangani')
on conflict do nothing;

insert into plts_monthly_reports (id, project_id, bulan, produksi_kwh, target_kwh, tarif_kwh, dikirim_at) values
  ('00000000-0000-0000-0000-000000001151', '00000000-0000-0000-0000-000000000102', '2026-09-01', 59800, 57500, 1441, now() - interval '60 days'),
  ('00000000-0000-0000-0000-000000001152', '00000000-0000-0000-0000-000000000102', '2026-10-01', 56100, 55000, 1441, now() - interval '30 days'),
  ('00000000-0000-0000-0000-000000001153', '00000000-0000-0000-0000-000000000102', '2026-11-01', 53900, 52000, 1441, now() - interval '2 days')
on conflict do nothing;

insert into job_openings (id, judul, lokasi, jenis_kontrak, kuota, syarat_ak3, aktif) values
  ('00000000-0000-0000-0000-000000001161', 'Helper Proyek GITET 275 kV Lampung', 'Lampung', 'Tenaga harian per proyek', 4, true, true),
  ('00000000-0000-0000-0000-000000001162', 'Teknisi Testing & Commissioning', 'Jawa & Sumatera', 'PKWT / Tetap', 3, true, true),
  ('00000000-0000-0000-0000-000000001163', 'Installer PLTS Atap Industri', 'Cikarang & Cikupa', 'Tenaga harian per proyek', 6, true, true),
  ('00000000-0000-0000-0000-000000001164', 'HSE Officer Lapangan', 'Lampung & Banten', 'PKWT', 2, true, true)
on conflict do nothing;

insert into daily_worker_applications (id, opening_id, nama, no_hp, domisili, pengalaman, punya_ak3, status) values
  ('00000000-0000-0000-0000-000000001171', '00000000-0000-0000-0000-000000001161', 'Bagus Pratama', '+6281377882104', 'Bandar Lampung', '[Helper Proyek GITET 275 kV Lampung] 2 tahun proyek GI & penarikan kabel kontrol', true, 'seleksi'),
  ('00000000-0000-0000-0000-000000001172', '00000000-0000-0000-0000-000000001163', 'Arif Budiman', '+6285290124411', 'Tangerang', '[Installer PLTS Atap Industri] 3 tahun pemasangan struktur & modul surya', true, 'baru')
on conflict do nothing;

insert into notifications (id, employee_id, kategori, judul, isi, tautan, dibaca) values
  ('00000000-0000-0000-0000-000000001181', '00000000-0000-0000-0000-000000000005', 'tugas', 'Laporan harian hari ini siap dikirim', 'Lengkapi progres & 3 foto berwatermark sebelum pukul 18.00 WIB.', '/laporan', false),
  ('00000000-0000-0000-0000-000000001182', '00000000-0000-0000-0000-000000000002', 'sistem', 'AK3 Listrik Rudi Hartono habis masa berlaku', 'Penugasan ke site diblokir otomatis sampai perpanjangan diunggah.', '/kantor/tim', false)
on conflict do nothing;

