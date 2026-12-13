-- Data contoh untuk uji coba lokal (bukan data produksi).
-- Site uji coba Fase 1: GI 150 kV Sukarame. Koordinat di bawah adalah contoh,
-- ganti dengan titik pusat site sebenarnya sebelum uji coba.

insert into projects (id, kode, nama, klien, nilai_kontrak, mulai, status) values
  ('00000000-0000-0000-0000-000000000101', 'MEP-2026-014',
   'Testing dan commissioning GI 150 kV Sukarame', 'PT PLN (Persero) UIP', 4850000000,
   '2026-11-01', 'berjalan')
on conflict do nothing;

insert into sites (id, project_id, nama, lat, lng, radius_m, zona_waktu) values
  ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000101',
   'GI 150 kV Sukarame', -5.3794, 105.2953, 200, 'Asia/Jakarta')
on conflict do nothing;

insert into employees (id, nik, nama, no_hp, jabatan, status_kontrak, bpjs_tk, rekening, sisa_cuti) values
  ('00000000-0000-0000-0000-000000000001', 'MEP-001', 'Direktur Magflow', '+6281100000001', 'Direktur',   'tetap', '180200000001', 'BCA 1234560001', 12),
  ('00000000-0000-0000-0000-000000000002', 'MEP-002', 'Admin HR',         '+6281100000002', 'HR',         'tetap', '180200000002', 'BCA 1234560002', 12),
  ('00000000-0000-0000-0000-000000000003', 'MEP-003', 'Hendra',           '+6281100000003', 'Site lead',  'tetap', '180200000003', 'BCA 1234560003', 10),
  ('00000000-0000-0000-0000-000000000004', 'MEP-004', 'Wahyu',            '+6281100000004', 'HSE officer','tetap', '180200000004', 'BCA 1234560004', 11),
  ('00000000-0000-0000-0000-000000000005', 'MEP-0142','Andi Saputra',     '+6281234567890', 'Teknisi T&C','pkwt',  '180200000142', 'BCA 1234564471', 8)
on conflict do nothing;

insert into user_roles (employee_id, role, project_id) values
  ('00000000-0000-0000-0000-000000000001', 'direktur', null),
  ('00000000-0000-0000-0000-000000000002', 'hr',       null),
  ('00000000-0000-0000-0000-000000000003', 'site_lead','00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000000004', 'hse',      '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000000005', 'teknisi',  '00000000-0000-0000-0000-000000000101')
on conflict do nothing;

insert into certificates (employee_id, jenis, nomor, berlaku_sampai) values
  ('00000000-0000-0000-0000-000000000003', 'AK3 Listrik', 'AK3-0001', '2028-06-30'),
  ('00000000-0000-0000-0000-000000000005', 'AK3 Listrik', 'AK3-0002', '2027-03-31');

insert into assignments (employee_id, site_id, tanggal_mulai, shift) values
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000201', '2026-11-01', 'pagi'),
  ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000201', '2026-11-01', 'pagi'),
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000201', '2026-11-01', 'pagi');
