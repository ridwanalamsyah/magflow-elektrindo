-- =====================================================================
-- PT. Magflow Elektrindo Persada · FieldOps
-- Migrasi 0003: Fase 1 langkah 3 — Absen masuk & pulang
-- (catatan lokasi palsu, jam server, dukungan simpan offline)
-- =====================================================================

-- Catatan deteksi lokasi palsu (aplikasi mock, akurasi > 100 m, loncatan lokasi).
create table if not exists location_anomalies (
  id           uuid primary key default gen_random_uuid(),
  employee_id  uuid not null references employees (id) on delete cascade,
  site_id      uuid references sites (id) on delete set null,
  alasan       text not null check (alasan in ('aplikasi_mock', 'akurasi_buruk', 'loncatan_lokasi')),
  lat          double precision,
  lng          double precision,
  akurasi      real,
  detail       text,
  waktu_server timestamptz not null default now()
);
create index if not exists location_anomalies_emp_idx on location_anomalies (employee_id, waktu_server desc);

alter table location_anomalies enable row level security;
alter table location_anomalies force row level security;

create policy loc_anom_select on location_anomalies for select using (
  employee_id = public.me()
  or public.is_office()
  or public.leads_employee(employee_id)
);
create policy loc_anom_insert on location_anomalies for insert with check (
  employee_id = public.me() and public.is_internal()
);

create trigger location_anomalies_audit after insert on location_anomalies
  for each row execute function public.tulis_audit();

-- RPC ringan untuk menyinkronkan jam server ke HP.
create or replace function public.jam_server() returns timestamptz
language sql stable security definer set search_path = public as $$
  select now()
$$;

grant execute on function public.jam_server() to authenticated;

-- Pastikan attendance_before_insert tetap mengizinkan data absen offline
-- masuk sambil menolak lokasi dengan akurasi > 100 m yang jelas palsu saat online.
create or replace function public.attendance_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  s sites%rowtype;
begin
  -- Waktu resmi selalu dari server (saat offline, waktu_hp tetap disimpan terpisah).
  new.waktu_server := now();

  if not coalesce(new.offline, false) and new.akurasi is not null and new.akurasi > 100 then
    raise exception 'Akurasi GPS terlalu rendah (> 100 m). Pindah ke area terbuka lalu coba lagi.';
  end if;

  select * into s from sites where id = new.site_id;
  if new.lat is not null and new.lng is not null and s.id is not null then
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
