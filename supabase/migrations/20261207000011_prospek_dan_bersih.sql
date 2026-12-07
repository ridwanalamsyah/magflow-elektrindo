-- =====================================================================
-- Prospek dari website (formulir kontak, kalkulator PLTS, estimator T&C)
-- tersimpan sebagai prospek berkontak, bukan penawaran ber-HPP karangan.
-- Snapshot cache lama (workspace_snapshots) tidak dipakai lagi.
-- =====================================================================

create table if not exists prospects (
  id             uuid primary key default gen_random_uuid(),
  sumber         text not null check (sumber in ('kontak', 'kalkulator_plts', 'estimator_tc')),
  nama           text not null check (length(nama) between 2 and 120),
  perusahaan     text,
  no_hp          text not null,
  email          text,
  layanan        text,
  ringkasan      text not null,
  estimasi_nilai bigint check (estimasi_nilai is null or estimasi_nilai >= 0),
  detail         jsonb not null default '{}'::jsonb,
  status         text not null default 'baru' check (status in ('baru', 'dihubungi', 'penawaran', 'batal')),
  ditangani_oleh uuid references employees (id),
  quotation_id   uuid references quotations (id),
  created_at     timestamptz not null default now()
);
create index if not exists prospects_status_idx on prospects (status, created_at desc);

alter table prospects enable row level security;
alter table prospects force row level security;
-- Ditulis hanya oleh server (service role) dari formulir publik; dibaca tim penjualan.
create policy prospects_select on prospects for select
  using (public.has_global_role(array['direktur','finance']::app_role[]) or exists (
    select 1 from user_roles r where r.employee_id = public.me() and r.role = 'pm'
  ));

-- Penawaran yang dibuat dari prospek: kontak tersimpan di penawaran.
alter table quotations add column if not exists prospect_id uuid references prospects (id);
alter table quotations add column if not exists dibuat_oleh uuid references employees (id);

-- Penawaran "QT-WEB-…" lama berasal dari kalkulator dengan HPP tebakan 78%: jadikan prospek.
insert into prospects (sumber, nama, no_hp, ringkasan, estimasi_nilai, status, created_at)
select 'kalkulator_plts', 'Pengunjung website', '-', q.judul, q.subtotal, 'baru', q.created_at
from quotations q where q.nomor like 'QT-WEB-%';
delete from quotations where nomor like 'QT-WEB-%';

drop table if exists workspace_snapshots;
