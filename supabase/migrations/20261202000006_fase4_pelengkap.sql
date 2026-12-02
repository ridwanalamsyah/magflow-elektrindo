-- =====================================================================
-- PT. Magflow Elektrindo Persada · FieldOps
-- Migrasi 0006: Fase 4 — Pelengkap
-- (Rekonsiliasi bank otomatis, karier & tenaga harian, produksi PLTS
--  bulanan klien, sewa alat uji eksternal, absen tim oleh site lead)
-- =====================================================================

-- 1. Mutasi bank & rekonsiliasi otomatis (W-Akuntansi)
create table if not exists bank_transactions (
  id             uuid primary key default gen_random_uuid(),
  tanggal        date not null,
  keterangan     text not null,
  arah           text not null check (arah in ('masuk', 'keluar')),
  nominal        bigint not null check (nominal > 0),
  referensi_tipe text check (referensi_tipe in ('invoice', 'vendor_bill', 'biaya_bank', 'lainnya')),
  referensi_no   text,
  status         text not null default 'perlu_cek' check (status in ('cocok', 'perlu_cek', 'manual')),
  created_at     timestamptz not null default now()
);

-- 2. Lowongan & lamaran tenaga harian per proyek (P-Karier & W-SDM)
create table if not exists job_openings (
  id             uuid primary key default gen_random_uuid(),
  judul          text not null,
  lokasi         text not null,
  jenis_kontrak  text not null default 'Harian lepas',
  kuota          smallint not null default 1 check (kuota > 0),
  syarat_ak3     boolean not null default true,
  aktif          boolean not null default true,
  created_at     timestamptz not null default now()
);

create table if not exists daily_worker_applications (
  id             uuid primary key default gen_random_uuid(),
  opening_id     uuid references job_openings (id) on delete set null,
  nama           text not null,
  no_hp          text not null,
  domisili       text not null,
  pengalaman     text,
  punya_ak3      boolean not null default false,
  status         text not null default 'baru' check (status in ('baru', 'seleksi', 'diterima', 'ditolak')),
  created_at     timestamptz not null default now()
);

-- 3. Laporan produksi PLTS bulanan untuk klien (W-LapKlien & W-Klien)
create table if not exists plts_monthly_reports (
  id                 uuid primary key default gen_random_uuid(),
  project_id         uuid references projects (id) on delete cascade,
  bulan              date not null check (extract(day from bulan) = 1),
  produksi_kwh       integer not null check (produksi_kwh >= 0),
  target_kwh         integer not null check (target_kwh > 0),
  tarif_kwh          integer not null default 1441,
  penghematan_rp     bigint generated always as (produksi_kwh::bigint * tarif_kwh) stored,
  co2_ton            numeric(8,2) generated always as (round((produksi_kwh * 0.00085)::numeric, 2)) stored,
  dikirim_at         timestamptz,
  unique (project_id, bulan)
);

-- 4. Penyewaan alat uji ke pihak lain (W-Gudang2) — blokir bila lewat kalibrasi!
create table if not exists equipment_rentals (
  id             uuid primary key default gen_random_uuid(),
  asset_id       uuid not null references equipment_assets (id),
  penyewa        text not null,
  mulai          date not null,
  selesai        date not null,
  tarif_harian   bigint not null check (tarif_harian > 0),
  status         text not null default 'aktif' check (status in ('draf', 'aktif', 'kembali')),
  check (selesai >= mulai)
);

create or replace function public.cek_kalibrasi_sewa() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_kal date;
begin
  select kalibrasi_sampai into v_kal from equipment_assets where id = new.asset_id;
  if v_kal is not null and v_kal < current_date then
    raise exception 'Alat lewat kalibrasi tidak boleh disewakan ke pihak lain';
  end if;
  return new;
end $$;

create trigger equipment_rentals_bi_kal before insert or update on equipment_rentals
  for each row execute function public.cek_kalibrasi_sewa();

-- 5. Absen tim & mobilisasi oleh site lead saat sinyal sangat lemah (M-AbsenTim)
create table if not exists team_attendance_batches (
  id             uuid primary key default gen_random_uuid(),
  site_id        uuid not null references sites (id),
  site_lead_id   uuid not null references employees (id),
  jenis          text not null check (jenis in ('masuk', 'mobilisasi')),
  peserta_ids    uuid[] not null default '{}',
  waktu_hp       timestamptz not null,
  waktu_server   timestamptz not null default now(),
  lat            double precision,
  lng            double precision,
  ditandai_hr    boolean not null default true -- HR selalu melihat tanda absen oleh site lead
);

-- Aktifkan RLS
do $$
declare t text;
begin
  foreach t in array array[
    'bank_transactions','job_openings','daily_worker_applications',
    'plts_monthly_reports','equipment_rentals','team_attendance_batches'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
  end loop;
end $$;

create policy bank_tx_int on bank_transactions for all using (public.is_office()) with check (public.is_office());
create policy job_open_pub on job_openings for select using (aktif = true or public.is_internal());
create policy job_open_hr on job_openings for all using (public.has_global_role(array['hr','direktur']::app_role[])) with check (public.has_global_role(array['hr','direktur']::app_role[]));
-- Pelamar publik di /karier boleh mengirim lamaran; hanya HR/Direktur yang membaca.
create policy dw_app_insert_pub on daily_worker_applications for insert with check (status = 'baru');
create policy dw_app_hr on daily_worker_applications for all using (public.has_global_role(array['hr','direktur']::app_role[])) with check (public.has_global_role(array['hr','direktur']::app_role[]));
create policy plts_rep_sel on plts_monthly_reports for select using (public.is_project_member(project_id));
create policy plts_rep_int on plts_monthly_reports for all using (public.is_internal()) with check (public.is_internal());
create policy rental_int on equipment_rentals for all using (public.is_internal()) with check (public.is_internal());
create policy team_att_int on team_attendance_batches for all using (public.is_internal()) with check (public.is_internal());
