-- =====================================================================
-- PT. Magflow Elektrindo Persada · FieldOps
-- Migrasi 0001: Pondasi Fase 1 (tabel inti, RLS per peran, audit_log)
-- Sumber: PRD.md bagian "Model data inti" dan "Fase 1".
-- =====================================================================

-- gen_random_uuid() sudah tersedia bawaan sejak PostgreSQL 13.

-- ---------------------------------------------------------------------
-- Enum
-- ---------------------------------------------------------------------
create type app_role as enum (
  'teknisi',    -- teknisi dan helper
  'site_lead',
  'hse',
  'pm',         -- project manager
  'finance',
  'hr',
  'direktur',
  'klien'
);

create type jenis_absen        as enum ('masuk', 'pulang');
create type status_laporan     as enum ('dikirim', 'diterima', 'dikembalikan');
create type jenis_pengajuan    as enum ('izin', 'cuti', 'lembur', 'sppd');
create type status_persetujuan as enum ('menunggu', 'disetujui', 'ditolak', 'dibatalkan');
create type status_proyek      as enum ('rencana', 'berjalan', 'selesai', 'ditunda');
create type status_izin_kerja  as enum ('aktif', 'dicabut');
create type status_sos         as enum ('terkirim', 'dibatalkan', 'ditangani', 'selesai');
create type status_insiden     as enum ('draf', 'dilaporkan', 'diselidiki', 'ditutup');
create type status_payroll     as enum ('draf', 'direkap', 'dikunci');

-- ---------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------

-- Satu baris per karyawan. Akun klien juga disimpan di sini dengan
-- jenis = 'klien' agar user_roles cukup merujuk satu tabel.
create table employees (
  id              uuid primary key default gen_random_uuid(),
  auth_user_id    uuid unique references auth.users (id) on delete set null,
  jenis           text not null default 'internal' check (jenis in ('internal', 'klien')),
  nik             text unique,
  nama            text not null,
  no_hp           text not null unique,          -- format E.164, mis. +628123456790
  jabatan         text,
  status_kontrak  text check (status_kontrak in ('tetap', 'pkwt', 'harian', 'eksternal')),
  kontrak_sampai  date,
  bpjs_tk         text,
  bpjs_kes        text,
  rekening        text,
  aktif           boolean not null default true,
  persetujuan_pdp_at timestamptz,                 -- persetujuan data wajah & lokasi (UU PDP)
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table projects (
  id             uuid primary key default gen_random_uuid(),
  kode           text not null unique,
  nama           text not null,
  klien          text,
  nilai_kontrak  bigint check (nilai_kontrak >= 0),   -- Rupiah, tanpa desimal
  mulai          date,
  selesai        date,
  status         status_proyek not null default 'rencana',
  created_at     timestamptz not null default now()
);

-- Peran per proyek. project_id null = peran global (hr, finance, direktur).
create table user_roles (
  id           uuid primary key default gen_random_uuid(),
  employee_id  uuid not null references employees (id) on delete cascade,
  role         app_role not null,
  project_id   uuid references projects (id) on delete cascade,
  created_at   timestamptz not null default now(),
  unique nulls not distinct (employee_id, role, project_id)
);
create index on user_roles (employee_id);
create index on user_roles (project_id);

create table devices (
  id            uuid primary key default gen_random_uuid(),
  employee_id   uuid not null references employees (id) on delete cascade,
  device_id     text not null,
  didaftarkan   timestamptz not null default now(),
  aktif         boolean not null default false,
  disetujui_oleh uuid references employees (id),
  unique (employee_id, device_id)
);
-- Satu HP aktif per orang.
create unique index devices_satu_aktif on devices (employee_id) where aktif;

-- Hanya vektor wajah, bukan foto mentah.
create table face_templates (
  id           uuid primary key default gen_random_uuid(),
  employee_id  uuid not null references employees (id) on delete cascade,
  embedding    real[] not null,
  sudut        text not null check (sudut in ('depan', 'kiri', 'kanan')),
  dibuat       timestamptz not null default now(),
  unique (employee_id, sudut)
);

create table sites (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references projects (id) on delete cascade,
  nama        text not null,
  lat         double precision not null,
  lng         double precision not null,
  radius_m    integer not null default 150 check (radius_m between 10 and 5000),
  zona_waktu  text not null default 'Asia/Jakarta'
              check (zona_waktu in ('Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'))
);
create index on sites (project_id);

-- Sertifikat karyawan (dibutuhkan Fase 1, 1.7: AK3 kedaluwarsa memblokir penugasan).
create table certificates (
  id              uuid primary key default gen_random_uuid(),
  employee_id     uuid not null references employees (id) on delete cascade,
  jenis           text not null,                 -- mis. 'AK3 Listrik'
  nomor           text,
  berlaku_sampai  date,
  file_url        text,
  created_at      timestamptz not null default now()
);
create index on certificates (employee_id);

create table assignments (
  id               uuid primary key default gen_random_uuid(),
  employee_id      uuid not null references employees (id) on delete cascade,
  site_id          uuid not null references sites (id) on delete cascade,
  tanggal_mulai    date not null,
  tanggal_selesai  date,
  shift            text not null default 'pagi',
  check (tanggal_selesai is null or tanggal_selesai >= tanggal_mulai)
);
create index on assignments (employee_id);
create index on assignments (site_id);

create table attendance (
  id                uuid primary key default gen_random_uuid(),
  employee_id       uuid not null references employees (id),
  site_id           uuid not null references sites (id),
  jenis             jenis_absen not null,
  waktu_server      timestamptz not null default now(),  -- waktu resmi, selalu dari server
  waktu_hp          timestamptz,
  lat               double precision,
  lng               double precision,
  akurasi           real,
  jarak_m           real,          -- dihitung server
  dalam_area        boolean,       -- dihitung server
  wajah_cocok       boolean,
  skor_wajah        real,
  foto_url          text,
  apd_ok            boolean not null default false,
  alasan_luar_area  text,
  perlu_periksa_hr  boolean not null default false,
  status            status_persetujuan not null default 'disetujui',
  disetujui_oleh    uuid references employees (id),
  offline           boolean not null default false,
  created_at        timestamptz not null default now()
);
create index on attendance (employee_id, waktu_server desc);
create index on attendance (site_id, waktu_server desc);

create table apd_checks (
  id             uuid primary key default gen_random_uuid(),
  attendance_id  uuid not null references attendance (id) on delete cascade,
  item           text not null,     -- helm, rompi, sepatu, sarung tangan, ...
  ok             boolean not null
);
create index on apd_checks (attendance_id);

create table toolbox_meetings (
  id           uuid primary key default gen_random_uuid(),
  site_id      uuid not null references sites (id),
  tanggal      date not null default current_date,
  topik        text not null,
  pemimpin_id  uuid not null references employees (id),
  peserta      uuid[] not null default '{}',
  foto_url     text,
  created_at   timestamptz not null default now()
);

create table work_permits (
  id           uuid primary key default gen_random_uuid(),
  site_id      uuid not null references sites (id),
  nomor        text,
  jenis        text not null,               -- mis. 'LOTO PMT 150 kV'
  pemasang_id  uuid not null references employees (id),
  mulai        timestamptz not null default now(),
  selesai      timestamptz,
  status       status_izin_kerja not null default 'aktif'
);

create table sos_events (
  id           uuid primary key default gen_random_uuid(),
  employee_id  uuid not null references employees (id),
  site_id      uuid references sites (id),
  jenis        text,                        -- cedera, sengatan listrik, kebakaran, lainnya
  lat          double precision,
  lng          double precision,
  waktu        timestamptz not null default now(),
  penerima     uuid[] not null default '{}',
  status       status_sos not null default 'terkirim'
);

create table incidents (
  id          uuid primary key default gen_random_uuid(),
  site_id     uuid not null references sites (id),
  jenis       text not null,
  cedera      boolean not null default false,
  kronologi   text,
  foto_url    text[] not null default '{}',
  pelapor_id  uuid not null references employees (id),
  status      status_insiden not null default 'dilaporkan',
  ditutup_oleh uuid references employees (id),
  created_at  timestamptz not null default now()
);

create table daily_reports (
  id              uuid primary key default gen_random_uuid(),
  employee_id     uuid not null references employees (id),
  site_id         uuid not null references sites (id),
  tanggal         date not null default current_date,
  progres_persen  smallint not null check (progres_persen between 0 and 100),
  uraian          text not null,
  foto_sebelum    text[] not null default '{}',
  foto_progres    text[] not null default '{}',
  foto_sesudah    text[] not null default '{}',
  status          status_laporan not null default 'dikirim',
  alasan          text,
  diperiksa_oleh  uuid references employees (id),
  created_at      timestamptz not null default now(),
  unique (employee_id, site_id, tanggal)
);

create table requests (
  id            uuid primary key default gen_random_uuid(),
  employee_id   uuid not null references employees (id),
  jenis         jenis_pengajuan not null,
  mulai         timestamptz not null,
  selesai       timestamptz,
  jam           numeric(5,2),            -- jam lembur
  alasan        text,
  status        status_persetujuan not null default 'menunggu',
  penyetuju_id  uuid references employees (id),
  created_at    timestamptz not null default now()
);
create index on requests (employee_id);

-- Riwayat semua persetujuan (append-only).
create table approvals (
  id            uuid primary key default gen_random_uuid(),
  objek         text not null,           -- nama tabel, mis. 'requests'
  objek_id      uuid not null,
  penyetuju_id  uuid not null references employees (id),
  keputusan     status_persetujuan not null,
  catatan       text,
  waktu         timestamptz not null default now()
);
create index on approvals (objek, objek_id);

create table payroll_periods (
  id           uuid primary key default gen_random_uuid(),
  bulan        date not null unique check (extract(day from bulan) = 1),  -- tanggal 1 tiap bulan
  status       status_payroll not null default 'draf',
  dikunci_oleh uuid references employees (id),
  dikunci_at   timestamptz
);

-- Diisi trigger database; tidak bisa diubah atau dihapus dari aplikasi.
create table audit_log (
  id         bigint generated always as identity primary key,
  aktor_id   uuid,
  aksi       text not null,       -- INSERT, UPDATE, DELETE
  tabel      text not null,
  data_lama  jsonb,
  data_baru  jsonb,
  waktu      timestamptz not null default now()
);
create index on audit_log (tabel, waktu desc);

-- ---------------------------------------------------------------------
-- Fungsi bantu hak akses (security definer agar tidak memicu RLS rekursif)
-- ---------------------------------------------------------------------
create or replace function public.me() returns uuid
language sql stable security definer set search_path = public as $$
  select id from employees where auth_user_id = auth.uid() and aktif
$$;

create or replace function public.has_global_role(r app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from user_roles
    where employee_id = public.me() and role = any (r) and project_id is null
  )
$$;

create or replace function public.has_project_role(p uuid, r app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from user_roles
    where employee_id = public.me() and role = any (r)
      and (project_id = p or project_id is null)
  )
$$;

create or replace function public.site_project(s uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select project_id from sites where id = s
$$;

-- Anggota proyek (termasuk klien untuk akses baca proyeknya sendiri).
create or replace function public.is_project_member(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_global_role(array['direktur','hr','finance']::app_role[])
      or exists (select 1 from user_roles where employee_id = public.me() and project_id = p)
      or exists (
        select 1 from assignments a join sites s on s.id = a.site_id
        where a.employee_id = public.me() and s.project_id = p
          and (a.tanggal_selesai is null or a.tanggal_selesai >= current_date)
      )
$$;

-- Anggota internal proyek (bukan klien).
create or replace function public.is_internal_project_member(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_global_role(array['direktur','hr','finance']::app_role[])
      or exists (
        select 1 from user_roles
        where employee_id = public.me() and project_id = p and role <> 'klien'
      )
      or exists (
        select 1 from assignments a join sites s on s.id = a.site_id
        where a.employee_id = public.me() and s.project_id = p
          and (a.tanggal_selesai is null or a.tanggal_selesai >= current_date)
      )
$$;

create or replace function public.is_internal() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from employees where id = public.me() and jenis = 'internal'
  )
$$;

-- Saya memimpin (site lead / HSE / PM) proyek tempat karyawan ini ditugaskan.
create or replace function public.leads_employee(emp uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from assignments a join sites s on s.id = a.site_id
    where a.employee_id = emp
      and public.has_project_role(s.project_id, array['site_lead','hse','pm','direktur']::app_role[])
  )
$$;

create or replace function public.is_office() returns boolean
language sql stable as $$
  select public.has_global_role(array['direktur','hr','finance']::app_role[])
$$;

-- ---------------------------------------------------------------------
-- Trigger aturan bisnis
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger employees_updated_at before update on employees
  for each row execute function public.set_updated_at();

-- Absen: waktu resmi & geofence dihitung di server, tidak dipercaya dari HP.
create or replace function public.attendance_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  s sites%rowtype;
begin
  new.waktu_server := now();
  select * into s from sites where id = new.site_id;
  if new.lat is not null and new.lng is not null then
    -- haversine, meter
    new.jarak_m := 2 * 6371000 * asin(sqrt(
      power(sin(radians(new.lat - s.lat) / 2), 2) +
      cos(radians(s.lat)) * cos(radians(new.lat)) *
      power(sin(radians(new.lng - s.lng) / 2), 2)));
    new.dalam_area := new.jarak_m <= s.radius_m and coalesce(new.akurasi, 0) <= 100;
  else
    new.jarak_m := null;
    new.dalam_area := false;
  end if;

  if not new.dalam_area then
    if coalesce(trim(new.alasan_luar_area), '') = '' then
      raise exception 'Di luar area kerja: alasan wajib diisi';
    end if;
    new.status := 'menunggu';
  else
    new.status := 'disetujui';
  end if;

  if new.wajah_cocok is false then
    new.perlu_periksa_hr := true;
  end if;
  new.disetujui_oleh := null;
  return new;
end $$;
create trigger attendance_bi before insert on attendance
  for each row execute function public.attendance_before_insert();

-- Data absen inti tidak boleh diubah setelah tersimpan; hanya status persetujuan.
create or replace function public.attendance_guard_update() returns trigger
language plpgsql as $$
begin
  if (new.employee_id, new.site_id, new.jenis, new.waktu_server, new.waktu_hp,
      new.lat, new.lng, new.jarak_m, new.dalam_area, new.skor_wajah, new.offline)
     is distinct from
     (old.employee_id, old.site_id, old.jenis, old.waktu_server, old.waktu_hp,
      old.lat, old.lng, old.jarak_m, old.dalam_area, old.skor_wajah, old.offline) then
    raise exception 'Data absen tidak bisa diubah, hanya status persetujuannya';
  end if;
  return new;
end $$;
create trigger attendance_bu before update on attendance
  for each row execute function public.attendance_guard_update();

-- Sertifikat AK3 kedaluwarsa memblokir penugasan ke site.
create or replace function public.assignment_cek_ak3() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (
    select 1 from certificates
    where employee_id = new.employee_id and jenis ilike 'AK3%'
      and berlaku_sampai is not null and berlaku_sampai < current_date
  ) and not exists (
    select 1 from certificates
    where employee_id = new.employee_id and jenis ilike 'AK3%'
      and (berlaku_sampai is null or berlaku_sampai >= current_date)
  ) then
    raise exception 'Sertifikat AK3 kedaluwarsa, penugasan ke site diblokir';
  end if;
  return new;
end $$;
create trigger assignments_ak3 before insert or update on assignments
  for each row execute function public.assignment_cek_ak3();

-- Izin kerja / LOTO: hanya pemasang yang bisa menandai dicabut.
create or replace function public.work_permit_guard() returns trigger
language plpgsql as $$
begin
  if new.status = 'dicabut' and old.status <> 'dicabut' then
    if old.pemasang_id is distinct from public.me() then
      raise exception 'Hanya pemasang gembok yang bisa menandai dicabut';
    end if;
    new.selesai := coalesce(new.selesai, now());
  end if;
  new.pemasang_id := old.pemasang_id;
  return new;
end $$;
create trigger work_permits_bu before update on work_permits
  for each row execute function public.work_permit_guard();

-- Periode payroll yang dikunci tidak bisa diubah.
create or replace function public.payroll_guard() returns trigger
language plpgsql as $$
begin
  if old.status = 'dikunci' then
    raise exception 'Periode payroll sudah dikunci';
  end if;
  if new.status = 'dikunci' then
    new.dikunci_oleh := public.me();
    new.dikunci_at := now();
  end if;
  return new;
end $$;
create trigger payroll_bu before update on payroll_periods
  for each row execute function public.payroll_guard();
create trigger payroll_bd before delete on payroll_periods
  for each row execute function public.payroll_guard();

-- Peran direktur tidak bisa dicabut dari aplikasi.
create or replace function public.user_roles_guard() returns trigger
language plpgsql as $$
begin
  if old.role = 'direktur' then
    raise exception 'Peran direktur tidak bisa dicabut dari aplikasi';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger user_roles_bud before update or delete on user_roles
  for each row execute function public.user_roles_guard();

-- ---------------------------------------------------------------------
-- audit_log lewat trigger
-- ---------------------------------------------------------------------
create or replace function public.tulis_audit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log (aktor_id, aksi, tabel, data_lama, data_baru)
  values (
    public.me(), tg_op, tg_table_name,
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end
  );
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'employees','user_roles','devices','projects','sites','certificates','assignments',
    'attendance','work_permits','incidents','daily_reports','requests','approvals',
    'payroll_periods'
  ] loop
    execute format(
      'create trigger %I after insert or update or delete on %I
         for each row execute function public.tulis_audit()', t || '_audit', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'employees','projects','user_roles','devices','face_templates','sites','certificates',
    'assignments','attendance','apd_checks','toolbox_meetings','work_permits','sos_events',
    'incidents','daily_reports','requests','approvals','payroll_periods','audit_log'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
  end loop;
end $$;

-- employees
create policy employees_select on employees for select using (
  id = public.me() or public.is_office() or public.leads_employee(id)
);
create policy employees_write on employees for all
  using (public.has_global_role(array['hr','direktur']::app_role[]))
  with check (public.has_global_role(array['hr','direktur']::app_role[]));

-- user_roles
create policy user_roles_select on user_roles for select using (
  employee_id = public.me() or public.has_global_role(array['hr','direktur']::app_role[])
);
create policy user_roles_write on user_roles for all
  using (public.has_global_role(array['hr','direktur']::app_role[]))
  with check (public.has_global_role(array['hr','direktur']::app_role[]));

-- devices: karyawan mendaftarkan HP (nonaktif), HR yang mengaktifkan.
create policy devices_select on devices for select using (
  employee_id = public.me() or public.has_global_role(array['hr','direktur']::app_role[])
);
create policy devices_insert_self on devices for insert with check (
  employee_id = public.me() and aktif = false
);
create policy devices_hr on devices for all
  using (public.has_global_role(array['hr','direktur']::app_role[]))
  with check (public.has_global_role(array['hr','direktur']::app_role[]));

-- face_templates: hanya pemiliknya; bisa dihapus (persetujuan ditarik).
create policy face_self on face_templates for all
  using (employee_id = public.me())
  with check (employee_id = public.me());

-- projects
create policy projects_select on projects for select using (public.is_project_member(id));
create policy projects_insert on projects for insert
  with check (public.has_global_role(array['direktur']::app_role[]));
create policy projects_update on projects for update
  using (public.has_project_role(id, array['pm','direktur']::app_role[]));

-- sites
create policy sites_select on sites for select using (public.is_project_member(project_id));
create policy sites_write on sites for all
  using (public.has_project_role(project_id, array['pm','direktur']::app_role[]))
  with check (public.has_project_role(project_id, array['pm','direktur']::app_role[]));

-- certificates
create policy cert_select on certificates for select using (
  employee_id = public.me() or public.is_office() or public.leads_employee(employee_id)
);
create policy cert_write on certificates for all
  using (public.has_global_role(array['hr','direktur']::app_role[]))
  with check (public.has_global_role(array['hr','direktur']::app_role[]));

-- assignments
create policy assign_select on assignments for select using (
  employee_id = public.me() or public.is_office()
  or public.has_project_role(public.site_project(site_id), array['site_lead','hse','pm']::app_role[])
);
create policy assign_write on assignments for all
  using (public.has_global_role(array['hr','direktur']::app_role[])
      or public.has_project_role(public.site_project(site_id), array['site_lead','pm']::app_role[]))
  with check (public.has_global_role(array['hr','direktur']::app_role[])
      or public.has_project_role(public.site_project(site_id), array['site_lead','pm']::app_role[]));

-- attendance
create policy att_select on attendance for select using (
  employee_id = public.me() or public.is_office()
  or public.has_project_role(public.site_project(site_id), array['site_lead','hse','pm']::app_role[])
);
create policy att_insert_self on attendance for insert with check (
  employee_id = public.me() and public.is_internal()
);
create policy att_approve on attendance for update using (
  public.has_global_role(array['hr','direktur']::app_role[])
  or public.has_project_role(public.site_project(site_id), array['site_lead','pm']::app_role[])
);

-- apd_checks mengikuti absennya
create policy apd_select on apd_checks for select using (
  exists (select 1 from attendance a where a.id = attendance_id)
);
create policy apd_insert on apd_checks for insert with check (
  exists (select 1 from attendance a where a.id = attendance_id and a.employee_id = public.me())
);

-- toolbox_meetings
create policy tbm_select on toolbox_meetings for select
  using (public.is_internal_project_member(public.site_project(site_id)));
create policy tbm_write on toolbox_meetings for all
  using (public.has_project_role(public.site_project(site_id), array['hse','site_lead']::app_role[]))
  with check (public.has_project_role(public.site_project(site_id), array['hse','site_lead']::app_role[]));

-- work_permits
create policy wp_select on work_permits for select
  using (public.is_internal_project_member(public.site_project(site_id)));
create policy wp_insert on work_permits for insert with check (
  pemasang_id = public.me() and public.is_internal_project_member(public.site_project(site_id))
);
create policy wp_update on work_permits for update using (
  pemasang_id = public.me()
  or public.has_project_role(public.site_project(site_id), array['hse']::app_role[])
);

-- sos_events
create policy sos_select on sos_events for select using (
  employee_id = public.me() or public.me() = any (penerima)
  or public.has_global_role(array['direktur']::app_role[])
);
create policy sos_insert on sos_events for insert with check (
  employee_id = public.me() and public.is_internal()
);
create policy sos_update on sos_events for update using (
  employee_id = public.me() or public.me() = any (penerima)
);

-- incidents
create policy inc_select on incidents for select
  using (public.is_internal_project_member(public.site_project(site_id)));
create policy inc_insert on incidents for insert with check (
  pelapor_id = public.me() and public.is_internal_project_member(public.site_project(site_id))
);
create policy inc_update on incidents for update using (
  (pelapor_id = public.me() and status = 'draf')
  or public.has_project_role(public.site_project(site_id), array['hse']::app_role[])
);

-- daily_reports
create policy dr_select on daily_reports for select using (
  employee_id = public.me() or public.is_office()
  or public.has_project_role(public.site_project(site_id), array['site_lead','hse','pm']::app_role[])
);
create policy dr_insert on daily_reports for insert with check (
  employee_id = public.me() and public.is_internal()
);
create policy dr_update_self on daily_reports for update
  using (employee_id = public.me() and status = 'dikembalikan')
  with check (employee_id = public.me() and status = 'dikirim');
create policy dr_review on daily_reports for update using (
  public.has_project_role(public.site_project(site_id), array['site_lead','pm']::app_role[])
);

-- requests
create policy req_select on requests for select using (
  employee_id = public.me() or public.is_office() or public.leads_employee(employee_id)
);
create policy req_insert on requests for insert with check (
  employee_id = public.me() and public.is_internal() and status = 'menunggu'
);
create policy req_cancel_self on requests for update
  using (employee_id = public.me() and status = 'menunggu')
  with check (employee_id = public.me() and status in ('menunggu', 'dibatalkan'));
create policy req_approve on requests for update using (
  public.has_global_role(array['hr','direktur']::app_role[])
  or public.leads_employee(employee_id)
);

-- approvals: append-only
create policy appr_select on approvals for select using (
  penyetuju_id = public.me()
  or public.has_global_role(array['hr','direktur']::app_role[])
);
create policy appr_insert on approvals for insert with check (penyetuju_id = public.me());

-- payroll_periods
create policy pay_select on payroll_periods for select using (public.is_office());
create policy pay_write on payroll_periods for all
  using (public.has_global_role(array['hr','direktur']::app_role[]))
  with check (public.has_global_role(array['hr','direktur']::app_role[]));

-- audit_log: baca saja, tanpa policy tulis (hanya trigger security definer)
create policy audit_select on audit_log for select
  using (public.has_global_role(array['hr','direktur']::app_role[]));

-- ---------------------------------------------------------------------
-- Storage: bucket privat untuk foto (path diawali id karyawan)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public) values
  ('foto-absen', 'foto-absen', false),
  ('foto-laporan', 'foto-laporan', false),
  ('foto-insiden', 'foto-insiden', false)
on conflict (id) do nothing;

create policy foto_upload_self on storage.objects for insert to authenticated with check (
  bucket_id in ('foto-absen','foto-laporan','foto-insiden')
  and (storage.foldername(name))[1] = public.me()::text
);
create policy foto_read on storage.objects for select to authenticated using (
  bucket_id in ('foto-absen','foto-laporan','foto-insiden')
  and ((storage.foldername(name))[1] = public.me()::text
       or public.is_office()
       or public.leads_employee(((storage.foldername(name))[1])::uuid))
);

-- Foto absen disimpan 90 hari (jadwalkan dengan pg_cron di langkah berikutnya).
create or replace function public.hapus_foto_absen_lama() returns void
language sql security definer set search_path = public, storage as $$
  delete from storage.objects
  where bucket_id = 'foto-absen' and created_at < now() - interval '90 days';
$$;
