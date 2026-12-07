-- =====================================================================
-- PT. Magflow Elektrindo Persada
-- Migrasi 0009: Aplikasi Android native, pengetatan keamanan, tabel lapangan
-- yang belum ada, nomor dokumen berurutan, komponen gaji & rekap payroll nyata.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Idempotensi kiriman dari HP (antrean offline bisa terkirim dua kali)
-- ---------------------------------------------------------------------
create table if not exists hp_kiriman (
  id_klien     text primary key,
  employee_id  uuid not null references employees (id) on delete cascade,
  aksi         text not null,
  hasil        jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index if not exists hp_kiriman_emp_idx on hp_kiriman (employee_id, created_at desc);
alter table hp_kiriman enable row level security;
alter table hp_kiriman force row level security;
-- Hanya diakses server (service role).

-- ---------------------------------------------------------------------
-- 2. Jam kerja per site (dipakai shift, sisa jam, hitung lembur)
-- ---------------------------------------------------------------------
alter table sites
  add column if not exists jam_masuk  time not null default '07:30',
  add column if not exists jam_pulang time not null default '16:30';

-- ---------------------------------------------------------------------
-- 3. Tabel lapangan yang belum ada
-- ---------------------------------------------------------------------
create table if not exists inspections (
  id          uuid primary key default gen_random_uuid(),
  site_id     uuid not null references sites (id),
  jenis       text not null check (jenis in ('k3', 'tamu', 'limbah_b3')),
  butir       jsonb not null default '[]'::jsonb,   -- [{butir, ok, catatan}]
  catatan     text,
  foto_url    text[] not null default '{}',
  petugas_id  uuid not null references employees (id),
  created_at  timestamptz not null default now()
);
alter table inspections enable row level security;
alter table inspections force row level security;
create policy insp_select on inspections for select
  using (public.is_internal_project_member(public.site_project(site_id)));
create policy insp_insert on inspections for insert with check (
  petugas_id = public.me() and public.is_internal_project_member(public.site_project(site_id))
);

create table if not exists timesheets (
  id              uuid primary key default gen_random_uuid(),
  site_id         uuid not null references sites (id),
  tanggal         date not null default current_date,
  uraian          text not null,
  jam_mulai       time not null,
  jam_selesai     time not null,
  jumlah_personel smallint not null check (jumlah_personel > 0),
  pengawas_nama   text not null,
  ttd_url         text not null,
  dibuat_oleh     uuid not null references employees (id),
  created_at      timestamptz not null default now(),
  unique (site_id, tanggal)
);
alter table timesheets enable row level security;
alter table timesheets force row level security;
create policy ts_select on timesheets for select
  using (public.is_project_member(public.site_project(site_id)));
create policy ts_insert on timesheets for insert with check (
  dibuat_oleh = public.me()
  and public.has_project_role(public.site_project(site_id), array['site_lead','pm']::app_role[])
);

create table if not exists roof_surveys (
  id              uuid primary key default gen_random_uuid(),
  nama_lokasi     text not null,
  klien           text,
  lat             double precision,
  lng             double precision,
  luas_atap_m2    numeric(10,2) not null check (luas_atap_m2 > 0),
  jenis_atap      text not null,
  orientasi       text not null,
  kemiringan_deg  numeric(5,2) not null default 0,
  catatan         text,
  foto_url        text[] not null default '{}',
  surveyor_id     uuid not null references employees (id),
  created_at      timestamptz not null default now()
);
alter table roof_surveys enable row level security;
alter table roof_surveys force row level security;
create policy rs_select on roof_surveys for select using (public.is_internal());
create policy rs_insert on roof_surveys for insert with check (surveyor_id = public.me() and public.is_internal());

create table if not exists reimbursements (
  id           uuid primary key default gen_random_uuid(),
  employee_id  uuid not null references employees (id),
  project_id   uuid references projects (id),
  kategori     text not null check (kategori in ('transport', 'makan', 'penginapan', 'material', 'lainnya')),
  tanggal      date not null,
  nominal      bigint not null check (nominal > 0),
  keterangan   text not null,
  struk_url    text not null,
  status       status_persetujuan not null default 'menunggu',
  penyetuju_id uuid references employees (id),
  created_at   timestamptz not null default now()
);
alter table reimbursements enable row level security;
alter table reimbursements force row level security;
create policy rb_select on reimbursements for select using (
  employee_id = public.me() or public.is_office() or public.leads_employee(employee_id)
);
create policy rb_insert on reimbursements for insert with check (
  employee_id = public.me() and public.is_internal() and status = 'menunggu'
);
create policy rb_approve on reimbursements for update using (
  public.has_global_role(array['finance','direktur']::app_role[]) or public.leads_employee(employee_id)
);

-- Pengembalian alat: kondisi & foto serah terima
create table if not exists equipment_handovers (
  id          uuid primary key default gen_random_uuid(),
  asset_id    uuid not null references equipment_assets (id),
  employee_id uuid not null references employees (id),
  arah        text not null check (arah in ('pinjam', 'kembali')),
  kondisi     text not null default 'baik',
  foto_url    text,
  waktu       timestamptz not null default now()
);
alter table equipment_handovers enable row level security;
alter table equipment_handovers force row level security;
create policy eh_select on equipment_handovers for select using (public.is_internal());
create policy eh_insert on equipment_handovers for insert with check (employee_id = public.me() and public.is_internal());

-- Vektor wajah: ciri geometri wajah dari kontur ML Kit (bukan foto).
alter table face_templates add column if not exists versi text not null default 'kontur-v1';

-- ---------------------------------------------------------------------
-- 4. Nomor dokumen berurutan (menggantikan angka acak)
-- ---------------------------------------------------------------------
create table if not exists nomor_dokumen_urut (
  awalan  text not null,
  periode text not null,
  terakhir integer not null default 0,
  primary key (awalan, periode)
);
alter table nomor_dokumen_urut enable row level security;
alter table nomor_dokumen_urut force row level security;

create or replace function public.nomor_dokumen(p_awalan text) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_periode text := to_char(now() at time zone 'Asia/Jakarta', 'YYMM');
  v_no integer;
begin
  insert into nomor_dokumen_urut (awalan, periode, terakhir)
  values (p_awalan, v_periode, 1)
  on conflict (awalan, periode) do update set terakhir = nomor_dokumen_urut.terakhir + 1
  returning terakhir into v_no;
  return p_awalan || '/MEP/' || v_periode || '/' || lpad(v_no::text, 4, '0');
end $$;
revoke all on function public.nomor_dokumen(text) from public;
grant execute on function public.nomor_dokumen(text) to authenticated, service_role;

create or replace function public.bast_buat_draf_invoice() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into invoices (nomor, project_id, bast_id, keterangan, nominal, jatuh_tempo, status)
  values (
    public.nomor_dokumen('INV'),
    new.project_id,
    new.id,
    'Termin ' || new.judul || ' (' || new.termin_persen || '%) dari ' || new.nomor,
    new.nilai_termin,
    (current_date + interval '30 days')::date,
    'draf'
  );
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 5. Komponen gaji & baris payroll (menggantikan angka per jabatan di kode)
-- ---------------------------------------------------------------------
create table if not exists salary_components (
  employee_id              uuid primary key references employees (id) on delete cascade,
  gaji_pokok               bigint not null default 0 check (gaji_pokok >= 0),
  tunjangan_jabatan        bigint not null default 0 check (tunjangan_jabatan >= 0),
  tunjangan_site_harian    bigint not null default 0 check (tunjangan_site_harian >= 0),
  tarif_lembur_jam         bigint not null default 0 check (tarif_lembur_jam >= 0),
  uang_sppd_harian         bigint not null default 0 check (uang_sppd_harian >= 0),
  bpjs_persen_karyawan     numeric(5,2) not null default 4.00,
  diperbarui               timestamptz not null default now()
);
alter table salary_components enable row level security;
alter table salary_components force row level security;
create policy sc_select on salary_components for select using (
  employee_id = public.me() or public.has_global_role(array['hr','finance','direktur']::app_role[])
);
create policy sc_write on salary_components for all
  using (public.has_global_role(array['hr','direktur']::app_role[]))
  with check (public.has_global_role(array['hr','direktur']::app_role[]));

create table if not exists payroll_lines (
  id            uuid primary key default gen_random_uuid(),
  period_id     uuid not null references payroll_periods (id) on delete cascade,
  employee_id   uuid not null references employees (id),
  hari_masuk    smallint not null default 0,
  hari_di_site  smallint not null default 0,
  lembur_jam    numeric(6,2) not null default 0,
  hari_sppd     smallint not null default 0,
  gaji_pokok    bigint not null default 0,
  tunjangan     bigint not null default 0,
  lembur        bigint not null default 0,
  sppd          bigint not null default 0,
  potongan_bpjs bigint not null default 0,
  pph21         bigint not null default 0,
  potongan_lain bigint not null default 0,
  bersih        bigint not null default 0,
  unique (period_id, employee_id)
);
alter table payroll_lines enable row level security;
alter table payroll_lines force row level security;
create policy pl_select on payroll_lines for select using (
  employee_id = public.me() or public.has_global_role(array['hr','finance','direktur']::app_role[])
);
create policy pl_write on payroll_lines for all
  using (public.has_global_role(array['hr','finance','direktur']::app_role[]))
  with check (public.has_global_role(array['hr','finance','direktur']::app_role[]));

-- Baris periode terkunci tidak bisa diubah.
create or replace function public.payroll_lines_guard() returns trigger
language plpgsql as $$
declare v_status status_payroll;
begin
  select status into v_status from payroll_periods
   where id = coalesce(new.period_id, old.period_id);
  if v_status = 'dikunci' then
    raise exception 'Periode payroll sudah dikunci';
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists payroll_lines_guard on payroll_lines;
create trigger payroll_lines_guard before insert or update or delete on payroll_lines
  for each row execute function public.payroll_lines_guard();

-- Rekap payroll satu bulan dari absen & pengajuan yang disetujui.
create or replace function public.rekap_payroll(p_bulan date) returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_period payroll_periods%rowtype;
  v_awal date := date_trunc('month', p_bulan)::date;
  v_akhir date := (date_trunc('month', p_bulan) + interval '1 month')::date;
  v_jumlah integer := 0;
  r record;
begin
  if not public.has_global_role(array['hr','finance','direktur']::app_role[]) then
    raise exception 'Hanya HR, Finance, atau Direktur yang bisa merekap payroll';
  end if;
  insert into payroll_periods (bulan, status) values (v_awal, 'draf')
  on conflict (bulan) do nothing;
  select * into v_period from payroll_periods where bulan = v_awal;
  if v_period.status = 'dikunci' then
    raise exception 'Periode payroll sudah dikunci';
  end if;

  delete from payroll_lines where period_id = v_period.id;

  for r in
    select e.id,
           coalesce(sc.gaji_pokok, 0) gp,
           coalesce(sc.tunjangan_jabatan, 0) tj,
           coalesce(sc.tunjangan_site_harian, 0) tsh,
           coalesce(sc.tarif_lembur_jam, 0) tl,
           coalesce(sc.uang_sppd_harian, 0) us,
           coalesce(sc.bpjs_persen_karyawan, 4) bp,
           (select count(distinct (a.waktu_server at time zone 'Asia/Jakarta')::date)
              from attendance a
             where a.employee_id = e.id and a.jenis = 'masuk' and a.status = 'disetujui'
               and a.waktu_server >= v_awal and a.waktu_server < v_akhir) hari,
           (select count(distinct (a.waktu_server at time zone 'Asia/Jakarta')::date)
              from attendance a
             where a.employee_id = e.id and a.jenis = 'masuk' and a.status = 'disetujui' and a.dalam_area
               and a.waktu_server >= v_awal and a.waktu_server < v_akhir) hari_site,
           (select coalesce(sum(q.jam), 0) from requests q
             where q.employee_id = e.id and q.jenis = 'lembur' and q.status = 'disetujui'
               and q.mulai >= v_awal and q.mulai < v_akhir) lembur_jam,
           (select coalesce(sum(greatest(1, (coalesce(q.selesai, q.mulai)::date - q.mulai::date) + 1)), 0)
              from requests q
             where q.employee_id = e.id and q.jenis = 'sppd' and q.status = 'disetujui'
               and q.mulai >= v_awal and q.mulai < v_akhir) hari_sppd
      from employees e
      left join salary_components sc on sc.employee_id = e.id
     where e.aktif and e.jenis = 'internal'
  loop
    insert into payroll_lines (
      period_id, employee_id, hari_masuk, hari_di_site, lembur_jam, hari_sppd,
      gaji_pokok, tunjangan, lembur, sppd, potongan_bpjs, bersih
    ) values (
      v_period.id, r.id, r.hari, r.hari_site, r.lembur_jam, r.hari_sppd,
      r.gp, r.tj + r.tsh * r.hari_site, round(r.tl * r.lembur_jam), r.us * r.hari_sppd,
      round(r.gp * r.bp / 100),
      r.gp + r.tj + r.tsh * r.hari_site + round(r.tl * r.lembur_jam) + r.us * r.hari_sppd - round(r.gp * r.bp / 100)
    );
    v_jumlah := v_jumlah + 1;
  end loop;

  update payroll_periods set status = 'direkap' where id = v_period.id;
  return v_jumlah;
end $$;
grant execute on function public.rekap_payroll(date) to authenticated;

-- ---------------------------------------------------------------------
-- 6. Pengetatan keamanan
-- ---------------------------------------------------------------------
-- Snapshot ruang kerja hanya boleh ditulis staf kantor.
drop policy if exists workspace_snapshots_write on workspace_snapshots;
create policy workspace_snapshots_write on workspace_snapshots
  for all using (public.has_global_role(array['hr','finance','direktur']::app_role[]))
  with check (public.has_global_role(array['hr','finance','direktur']::app_role[]));
drop policy if exists workspace_snapshots_select on workspace_snapshots;
create policy workspace_snapshots_select on workspace_snapshots
  for select using (public.is_internal());

-- Bucket media lapangan privat; dibaca lewat URL bertanda tangan berbatas waktu.
insert into storage.buckets (id, name, public) values ('fieldops-media', 'fieldops-media', false)
on conflict (id) do update set public = false;

-- Foto absen dihapus otomatis setelah 90 hari (UU PDP).
create or replace function public.hapus_media_absen_lama() returns integer
language plpgsql security definer set search_path = public, storage as $$
declare v integer;
begin
  delete from storage.objects
   where bucket_id = 'fieldops-media'
     and name like 'absen/%'
     and created_at < now() - interval '90 days';
  get diagnostics v = row_count;
  update attendance set foto_url = null
   where foto_url is not null and created_at < now() - interval '90 days';
  return v;
end $$;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('hapus-media-absen-90-hari', '15 3 * * *', 'select public.hapus_media_absen_lama()');
  end if;
end $$;

-- Audit untuk tabel baru
create trigger inspections_audit after insert or update or delete on inspections
  for each row execute function public.tulis_audit();
create trigger timesheets_audit after insert or update or delete on timesheets
  for each row execute function public.tulis_audit();
create trigger reimbursements_audit after insert or update or delete on reimbursements
  for each row execute function public.tulis_audit();
create trigger salary_components_audit after insert or update or delete on salary_components
  for each row execute function public.tulis_audit();
create trigger payroll_lines_audit after insert or update or delete on payroll_lines
  for each row execute function public.tulis_audit();

-- ---------------------------------------------------------------------
-- 7. Template uji terstruktur (nominal, batas, satuan) agar form di HP
--    menghitung galat otomatis tanpa ubah kode.
-- ---------------------------------------------------------------------
update test_templates set kolom = '[
  {"kode":"fasa_r","label":"Rasio fasa R","satuan":"","jenis":"rasio","nominal":1500,"galatMaksPersen":0.5},
  {"kode":"fasa_s","label":"Rasio fasa S","satuan":"","jenis":"rasio","nominal":1500,"galatMaksPersen":0.5},
  {"kode":"fasa_t","label":"Rasio fasa T","satuan":"","jenis":"rasio","nominal":1500,"galatMaksPersen":0.5},
  {"kode":"polaritas","label":"Polaritas","jenis":"pilihan","pilihan":["Sesuai","Terbalik"],"lulusJika":"Sesuai"}
]'::jsonb where id = '00000000-0000-0000-0000-000000000901';

update test_templates set kolom = '[
  {"kode":"ttr_tap9","label":"TTR tap 9 (nominal)","jenis":"rasio","nominal":7.5,"galatMaksPersen":0.5},
  {"kode":"ir_hv_g","label":"Tahanan isolasi HV–G","satuan":"GΩ","jenis":"min","batas":1},
  {"kode":"ir_lv_g","label":"Tahanan isolasi LV–G","satuan":"GΩ","jenis":"min","batas":1},
  {"kode":"pi","label":"Indeks polarisasi","jenis":"min","batas":2}
]'::jsonb where id = '00000000-0000-0000-0000-000000000902';

update test_templates set kolom = '[
  {"kode":"pickup","label":"Arus pick-up I>","satuan":"A","jenis":"rasio","nominal":1,"galatMaksPersen":5},
  {"kode":"trip","label":"Waktu trip pada 2× I>","satuan":"ms","jenis":"rasio","nominal":1003,"galatMaksPersen":5},
  {"kode":"diff87","label":"Arus operasi diferensial 87T","satuan":"pu","jenis":"rasio","nominal":0.3,"galatMaksPersen":5}
]'::jsonb where id = '00000000-0000-0000-0000-000000000903';

-- ---------------------------------------------------------------------
-- 8. Kolom yang dipakai panel kantor/portal & nomor berurutan di trigger
-- ---------------------------------------------------------------------
alter table purchase_orders add column if not exists uraian text;
alter table purchase_orders add column if not exists dibuat_oleh uuid references employees (id);
alter table service_tickets add column if not exists project_id uuid references projects (id);
alter table service_tickets add column if not exists dibuat_oleh uuid references employees (id);

create or replace function public.mutasi_buat_surat_jalan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into delivery_notes (nomor, mutation_id, tujuan, isi, status)
  values (public.nomor_dokumen('SJ'), new.id, new.tujuan, new.isi_barang, 'draf');
  return new;
end $$;

create or replace function public.opname_buat_tagihan_subkon() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'disetujui' and old.status <> 'disetujui' then
    insert into vendor_bills (nomor, vendor, proyek_nama, nominal, jatuh_tempo, status)
    values (public.nomor_dokumen('OPN'), new.subkon, new.proyek_nama, new.nominal_termin,
            (current_date + interval '14 days')::date, 'terbuka');
  end if;
  return new;
end $$;
