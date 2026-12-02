-- =====================================================================
-- PT. Magflow Elektrindo Persada · FieldOps
-- Migrasi 0007: Email akun kantor & klien + persisten cloud sync lintas perangkat
-- =====================================================================

-- 1. Tambah kolom email pada employees untuk login Panel Kantor & Portal Klien (/portal-masuk)
alter table employees
  add column if not exists email text unique;

-- Isi email resmi untuk akun seed yang sudah ada
update employees set email = 'direktur@magflow.co.id' where no_hp = '+6281100000001' and email is null;
update employees set email = 'rina@magflow.co.id', nama = 'Rina (HR)' where no_hp = '+6281100000002' and email is null;
update employees set email = 'hendra@magflow.co.id' where no_hp = '+6281100000003' and email is null;
update employees set email = 'hse@magflow.co.id' where no_hp = '+6281100000004' and email is null;
update employees set email = 'andi@magflow.co.id' where no_hp = '+6281234567890' and email is null;

-- Tambah akun PM, Finance, dan Klien resmi agar seluruh 8 peran PRD dapat masuk langsung
insert into employees (id, jenis, nik, nama, email, no_hp, jabatan, status_kontrak, bpjs_tk, rekening, sisa_cuti)
values
  ('00000000-0000-0000-0000-000000000006', 'internal', 'MEP-005', 'Budi Santoso', 'pm@magflow.co.id', '+6281100000005', 'Project Manager', 'tetap', '180200000005', 'BCA 1234560005', 12),
  ('00000000-0000-0000-0000-000000000007', 'internal', 'MEP-006', 'Sari Wulandari', 'finance@magflow.co.id', '+6281100000006', 'Finance', 'tetap', '180200000006', 'BCA 1234560006', 12),
  ('00000000-0000-0000-0000-000000000099', 'klien', 'KLN-001', 'Bu Lestari · PT Garmen Cikarang', 'lestari@garmencikarang.co.id', '+6281100000099', 'Perwakilan Klien', 'eksternal', null, null, 0)
on conflict (no_hp) do update
  set email = excluded.email,
      nama = excluded.nama,
      jabatan = excluded.jabatan,
      jenis = excluded.jenis;

insert into user_roles (employee_id, role, project_id)
values
  ('00000000-0000-0000-0000-000000000006', 'pm', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000000007', 'finance', null),
  ('00000000-0000-0000-0000-000000000099', 'klien', '00000000-0000-0000-0000-000000000101')
on conflict do nothing;

-- 2. Tabel persisten snapshot operasional lintas perangkat (HP <-> Web Kantor <-> Portal Klien <-> Website)
create table if not exists workspace_snapshots (
  key         text primary key check (key in ('fase1', 'fase23')),
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users (id) on delete set null
);

alter table workspace_snapshots enable row level security;
alter table workspace_snapshots force row level security;

drop policy if exists workspace_snapshots_select on workspace_snapshots;
create policy workspace_snapshots_select on workspace_snapshots
  for select using (auth.uid() is not null);

drop policy if exists workspace_snapshots_write on workspace_snapshots;
create policy workspace_snapshots_write on workspace_snapshots
  for all using (auth.uid() is not null) with check (auth.uid() is not null);
