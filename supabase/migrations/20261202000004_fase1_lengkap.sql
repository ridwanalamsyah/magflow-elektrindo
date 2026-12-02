-- =====================================================================
-- PT. Magflow Elektrindo Persada · FieldOps
-- Migrasi 0004: Pelengkap Fase 1 (langkah 4, 5, 6)
-- (Fit to work, TBM/LOTO, tindakan insiden, notifikasi, matriks hak akses)
-- =====================================================================

-- Kolom tambahan sesuai layar M-TBM dan M-Insiden
alter table toolbox_meetings
  add column if not exists nomor_izin text,
  add column if not exists loto_terpasang boolean not null default false,
  add column if not exists pembumian_terpasang boolean not null default false;

alter table incidents
  add column if not exists tindakan_diambil text;

-- ---------------------------------------------------------------------
-- Fit to work (M-JSA): 4 pertanyaan sebelum rapat pagi.
-- Jawaban tidak sesuai mengirim notifikasi ke HSE, bukan memblokir.
-- ---------------------------------------------------------------------
create table if not exists fit_to_work_checks (
  id                  uuid primary key default gen_random_uuid(),
  employee_id         uuid not null references employees (id) on delete cascade,
  site_id             uuid not null references sites (id) on delete cascade,
  tanggal             date not null default current_date,
  tidur_cukup         boolean not null,
  tidak_sakit         boolean not null,
  tidak_obat_kantuk   boolean not null,
  siap_ketinggian     boolean not null,
  perlu_perhatian_hse boolean generated always as (
    not (tidur_cukup and tidak_sakit and tidak_obat_kantuk and siap_ketinggian)
  ) stored,
  created_at          timestamptz not null default now(),
  unique (employee_id, site_id, tanggal)
);

alter table fit_to_work_checks enable row level security;
alter table fit_to_work_checks force row level security;

create policy ftw_select on fit_to_work_checks for select using (
  employee_id = public.me()
  or public.is_office()
  or public.has_project_role(public.site_project(site_id), array['hse','site_lead','pm']::app_role[])
);
create policy ftw_insert on fit_to_work_checks for insert with check (
  employee_id = public.me() and public.is_internal()
);
create policy ftw_update on fit_to_work_checks for update using (
  employee_id = public.me() and tanggal = current_date
);

-- ---------------------------------------------------------------------
-- Notifikasi (M-Notif)
-- ---------------------------------------------------------------------
create table if not exists notifications (
  id          uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees (id) on delete cascade,
  kategori    text not null check (kategori in ('persetujuan', 'k3', 'tugas', 'sistem')),
  judul       text not null,
  isi         text not null,
  tautan      text,
  dibaca      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists notifications_emp_idx on notifications (employee_id, created_at desc);

alter table notifications enable row level security;
alter table notifications force row level security;

create policy notif_select on notifications for select using (employee_id = public.me());
create policy notif_update on notifications for update
  using (employee_id = public.me())
  with check (employee_id = public.me());
create policy notif_insert on notifications for insert with check (
  public.is_internal()
);

-- ---------------------------------------------------------------------
-- Matriks hak akses peran (W-Akses): direktur tidak pernah bisa dicabut.
-- ---------------------------------------------------------------------
create table if not exists role_permissions (
  hak         text not null,
  role        app_role not null,
  diizinkan   boolean not null default false,
  updated_by  uuid references employees (id),
  updated_at  timestamptz not null default now(),
  primary key (hak, role)
);

alter table role_permissions enable row level security;
alter table role_permissions force row level security;

create policy rp_select on role_permissions for select using (public.is_internal());
create policy rp_write on role_permissions for all
  using (public.has_global_role(array['hr','direktur']::app_role[]))
  with check (public.has_global_role(array['hr','direktur']::app_role[]));

create or replace function public.role_permissions_guard() returns trigger
language plpgsql as $$
begin
  if new.role = 'direktur' and new.diizinkan = false then
    raise exception 'Hak akses direktur tidak bisa dicabut';
  end if;
  new.updated_by := public.me();
  new.updated_at := now();
  return new;
end $$;

create trigger role_permissions_bu before update on role_permissions
  for each row execute function public.role_permissions_guard();

create trigger role_permissions_audit after insert or update or delete on role_permissions
  for each row execute function public.tulis_audit();

-- Nilai bawaan sesuai kanvas W-Akses (hal-40)
insert into role_permissions (hak, role, diizinkan) values
  ('lihat_margin', 'direktur', true),  ('lihat_margin', 'pm', true),  ('lihat_margin', 'finance', true),
  ('setujui_lembur', 'direktur', true), ('setujui_lembur', 'pm', true), ('setujui_lembur', 'site_lead', true), ('setujui_lembur', 'hr', true),
  ('setujui_pr', 'direktur', true),    ('setujui_pr', 'pm', true),    ('setujui_pr', 'finance', true),
  ('terbitkan_tagihan', 'direktur', true), ('terbitkan_tagihan', 'finance', true),
  ('lihat_gaji', 'direktur', true),    ('lihat_gaji', 'finance', true), ('lihat_gaji', 'hr', true),
  ('tutup_insiden', 'direktur', true), ('tutup_insiden', 'hse', true),
  ('ubah_karyawan', 'direktur', true), ('ubah_karyawan', 'hr', true),
  ('ubah_hak_akses', 'direktur', true),('ubah_hak_akses', 'hr', true)
on conflict (hak, role) do nothing;
