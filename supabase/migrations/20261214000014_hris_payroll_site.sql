-- HRIS: payroll per site, absen manual, kasbon, dana operasional site.
--
-- Tiap site punya tarif sendiri (upah harian, uang makan, transport,
-- tunjangan site, lembur), bisa dibedakan per jabatan. Rekap payroll
-- menghitung hari kerja per site dari absen yang sah ditambah absen
-- manual dari HR, lalu memotong cicilan kasbon.

-- ---------------------------------------------------------------------
-- 1. Pengaturan periode dan skema gaji
-- ---------------------------------------------------------------------
-- Tanggal mulai periode. 1 = bulan kalender; 21 = periode 21 bulan lalu s/d 20 bulan ini.
alter table profil_perusahaan add column if not exists payroll_mulai_tanggal smallint not null default 1
  check (payroll_mulai_tanggal between 1 and 28);

alter table salary_components add column if not exists skema text not null default 'bulanan'
  check (skema in ('bulanan', 'harian'));
-- Upah harian pribadi; bila nol dipakai upah harian dari tarif site.
alter table salary_components add column if not exists upah_harian bigint not null default 0 check (upah_harian >= 0);

-- ---------------------------------------------------------------------
-- 2. Tarif per site
-- ---------------------------------------------------------------------
create table if not exists tarif_site (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites(id) on delete cascade,
  -- Kosong = berlaku untuk semua jabatan di site ini.
  golongan text check (golongan is null or length(trim(golongan)) between 1 and 80),
  upah_harian bigint not null default 0 check (upah_harian >= 0),
  uang_makan bigint not null default 0 check (uang_makan >= 0),
  transport bigint not null default 0 check (transport >= 0),
  tunjangan_site bigint not null default 0 check (tunjangan_site >= 0),
  tarif_lembur_jam bigint not null default 0 check (tarif_lembur_jam >= 0),
  diperbarui timestamptz not null default now()
);
create unique index if not exists tarif_site_unik on tarif_site (site_id, lower(coalesce(golongan, '')));

alter table tarif_site enable row level security;
drop policy if exists tarif_site_sel on tarif_site;
create policy tarif_site_sel on tarif_site for select
  using (public.has_global_role(array['hr','finance','direktur']::app_role[]));
drop policy if exists tarif_site_tulis on tarif_site;
create policy tarif_site_tulis on tarif_site for all
  using (public.has_global_role(array['hr','direktur']::app_role[]))
  with check (public.has_global_role(array['hr','direktur']::app_role[]));
drop trigger if exists tarif_site_audit on tarif_site;
create trigger tarif_site_audit after insert or update or delete on tarif_site
  for each row execute function public.tulis_audit();

-- ---------------------------------------------------------------------
-- 3. Absen manual dari HR (lupa absen, HP rusak, data lama dari Excel)
-- ---------------------------------------------------------------------
create table if not exists absen_manual (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id) on delete cascade,
  site_id uuid not null references sites(id) on delete cascade,
  tanggal date not null,
  alasan text not null check (length(trim(alasan)) between 3 and 300),
  dibuat_oleh uuid references employees(id),
  created_at timestamptz not null default now(),
  unique (employee_id, tanggal)
);
alter table absen_manual enable row level security;
drop policy if exists absen_manual_sel on absen_manual;
create policy absen_manual_sel on absen_manual for select
  using (employee_id = public.me() or public.is_office()
         or public.has_project_role(public.site_project(site_id), array['site_lead','pm']::app_role[]));
drop policy if exists absen_manual_tulis on absen_manual;
create policy absen_manual_tulis on absen_manual for all
  using (public.has_global_role(array['hr','direktur']::app_role[]))
  with check (public.has_global_role(array['hr','direktur']::app_role[]));
drop trigger if exists absen_manual_audit on absen_manual;
create trigger absen_manual_audit after insert or update or delete on absen_manual
  for each row execute function public.tulis_audit();

-- ---------------------------------------------------------------------
-- 4. Kasbon
-- ---------------------------------------------------------------------
create table if not exists kasbon (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id) on delete cascade,
  tanggal date not null default current_date,
  nominal bigint not null check (nominal between 1 and 1000000000),
  tenor_bulan smallint not null default 1 check (tenor_bulan between 1 and 24),
  cicilan bigint not null check (cicilan > 0),
  alasan text not null check (length(trim(alasan)) between 3 and 500),
  status text not null default 'menunggu' check (status in ('menunggu','disetujui','ditolak','dibatalkan','lunas')),
  penyetuju_id uuid references employees(id),
  diputus_at timestamptz,
  catatan_penyetuju text,
  dibuat_oleh uuid references employees(id),
  created_at timestamptz not null default now()
);
create index if not exists kasbon_emp on kasbon (employee_id, status);

create table if not exists kasbon_potongan (
  kasbon_id uuid not null references kasbon(id) on delete cascade,
  period_id uuid not null references payroll_periods(id) on delete cascade,
  nominal bigint not null check (nominal > 0),
  primary key (kasbon_id, period_id)
);

alter table kasbon enable row level security;
alter table kasbon_potongan enable row level security;
drop policy if exists kasbon_sel on kasbon;
create policy kasbon_sel on kasbon for select
  using (employee_id = public.me() or public.is_office() or public.leads_employee(employee_id));
-- Karyawan mengajukan untuk dirinya sendiri; HR/Finance/Direktur boleh mencatat atas nama karyawan.
drop policy if exists kasbon_ins on kasbon;
create policy kasbon_ins on kasbon for insert
  with check (status = 'menunggu' and (
    (employee_id = public.me() and public.is_internal())
    or public.has_global_role(array['hr','finance','direktur']::app_role[])));
-- Keputusan hanya oleh HR/Finance/Direktur dan tidak untuk kasbon sendiri.
drop policy if exists kasbon_upd on kasbon;
create policy kasbon_upd on kasbon for update
  using (employee_id <> public.me() and public.has_global_role(array['hr','finance','direktur']::app_role[]));
drop policy if exists kasbon_batal on kasbon;
create policy kasbon_batal on kasbon for update
  using (employee_id = public.me() and status = 'menunggu')
  with check (employee_id = public.me() and status = 'dibatalkan');
drop policy if exists kasbon_potongan_sel on kasbon_potongan;
create policy kasbon_potongan_sel on kasbon_potongan for select
  using (exists (select 1 from kasbon k where k.id = kasbon_id
                 and (k.employee_id = public.me() or public.has_global_role(array['hr','finance','direktur']::app_role[]))));
drop trigger if exists kasbon_audit on kasbon;
create trigger kasbon_audit after insert or update or delete on kasbon
  for each row execute function public.tulis_audit();

create or replace function public.kasbon_sisa(k uuid) returns bigint
language sql stable security definer set search_path = public as $$
  select greatest(0, kb.nominal - coalesce((select sum(p.nominal) from kasbon_potongan p where p.kasbon_id = kb.id), 0))
    from kasbon kb where kb.id = k
$$;
grant execute on function public.kasbon_sisa(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 5. Dana operasional site
-- ---------------------------------------------------------------------
create table if not exists dana_operasional (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites(id) on delete cascade,
  diajukan_oleh uuid not null references employees(id),
  tanggal date not null default current_date,
  keperluan text not null check (length(trim(keperluan)) between 3 and 300),
  -- [{uraian, qty, satuan, harga}]
  rincian jsonb not null default '[]'::jsonb check (jsonb_typeof(rincian) = 'array'),
  nominal bigint not null check (nominal between 1 and 10000000000),
  status text not null default 'menunggu'
    check (status in ('menunggu','disetujui','ditolak','dibatalkan','dicairkan','selesai')),
  penyetuju_id uuid references employees(id),
  diputus_at timestamptz,
  catatan_penyetuju text,
  dicairkan_at timestamptz,
  realisasi bigint check (realisasi is null or realisasi >= 0),
  bukti_url text,
  created_at timestamptz not null default now()
);
create index if not exists dana_operasional_site on dana_operasional (site_id, status);

alter table dana_operasional enable row level security;
drop policy if exists dana_op_sel on dana_operasional;
create policy dana_op_sel on dana_operasional for select
  using (diajukan_oleh = public.me() or public.is_office()
         or public.has_project_role(public.site_project(site_id), array['site_lead','pm']::app_role[]));
drop policy if exists dana_op_ins on dana_operasional;
create policy dana_op_ins on dana_operasional for insert
  with check (status = 'menunggu' and diajukan_oleh = public.me()
              and public.is_internal_project_member(public.site_project(site_id)));
drop policy if exists dana_op_upd on dana_operasional;
create policy dana_op_upd on dana_operasional for update
  using (public.has_global_role(array['finance','direktur']::app_role[])
         or (diajukan_oleh <> public.me() and public.has_project_role(public.site_project(site_id), array['pm']::app_role[])));
drop trigger if exists dana_operasional_audit on dana_operasional;
create trigger dana_operasional_audit after insert or update or delete on dana_operasional
  for each row execute function public.tulis_audit();

-- ---------------------------------------------------------------------
-- 6. Rincian payroll per site + kolom baru
-- ---------------------------------------------------------------------
alter table payroll_lines add column if not exists uang_makan bigint not null default 0;
alter table payroll_lines add column if not exists transport bigint not null default 0;
alter table payroll_lines add column if not exists bonus bigint not null default 0;
alter table payroll_lines add column if not exists potongan_kasbon bigint not null default 0;
alter table payroll_lines add column if not exists catatan text;
alter table payroll_periods add column if not exists mulai date;
alter table payroll_periods add column if not exists sampai date;

create table if not exists payroll_line_sites (
  id uuid primary key default gen_random_uuid(),
  line_id uuid not null references payroll_lines(id) on delete cascade,
  site_id uuid references sites(id) on delete set null,
  hari smallint not null default 0,
  upah bigint not null default 0,
  uang_makan bigint not null default 0,
  transport bigint not null default 0,
  tunjangan_site bigint not null default 0,
  lembur_jam numeric(6,2) not null default 0,
  lembur bigint not null default 0
);
create index if not exists payroll_line_sites_line on payroll_line_sites (line_id);
alter table payroll_line_sites enable row level security;
drop policy if exists payroll_line_sites_sel on payroll_line_sites;
create policy payroll_line_sites_sel on payroll_line_sites for select
  using (exists (select 1 from payroll_lines l where l.id = line_id
                 and (l.employee_id = public.me() or public.has_global_role(array['hr','finance','direktur']::app_role[]))));

-- ---------------------------------------------------------------------
-- 7. Rekap payroll per site
-- ---------------------------------------------------------------------
create or replace function public.periode_payroll(p_bulan date, out mulai date, out sampai date)
language plpgsql stable security definer set search_path = public as $$
declare n smallint;
begin
  select coalesce((select payroll_mulai_tanggal from profil_perusahaan limit 1), 1) into n;
  if n <= 1 then
    mulai := date_trunc('month', p_bulan)::date;
    sampai := (date_trunc('month', p_bulan) + interval '1 month')::date;
  else
    mulai := (date_trunc('month', p_bulan) - interval '1 month')::date + (n - 1);
    sampai := date_trunc('month', p_bulan)::date + (n - 1);
  end if;
end $$;
grant execute on function public.periode_payroll(date) to authenticated;

create or replace function public.rekap_payroll(p_bulan date) returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_period payroll_periods%rowtype;
  v_bulan date := date_trunc('month', p_bulan)::date;
  v_awal date;
  v_akhir date;
  v_jumlah integer := 0;
  v_line uuid;
  e record;
  s record;
  k record;
  v_gp bigint; v_tun bigint; v_makan bigint; v_trans bigint; v_lembur bigint; v_lembur_jam numeric;
  v_sppd bigint; v_bpjs bigint; v_kasbon bigint; v_hari int; v_hari_sppd int; v_cicil bigint;
  v_bonus bigint; v_pph bigint; v_lain bigint; v_cat text;
begin
  if not public.has_global_role(array['hr','finance','direktur']::app_role[]) then
    raise exception 'Hanya HR, Finance, atau Direktur yang bisa merekap payroll';
  end if;
  select mulai, sampai into v_awal, v_akhir from public.periode_payroll(v_bulan);

  insert into payroll_periods (bulan, status) values (v_bulan, 'draf') on conflict (bulan) do nothing;
  select * into v_period from payroll_periods where bulan = v_bulan;
  if v_period.status = 'dikunci' then
    raise exception 'Periode payroll sudah dikunci';
  end if;

  -- Penyesuaian manual (bonus, PPh 21, potongan lain, catatan) dipertahankan saat rekap ulang.
  create temp table if not exists _penyesuaian (employee_id uuid primary key, bonus bigint, pph21 bigint, potongan_lain bigint, catatan text) on commit drop;
  delete from _penyesuaian where true;
  insert into _penyesuaian select employee_id, bonus, pph21, potongan_lain, catatan from payroll_lines where period_id = v_period.id;
  delete from kasbon_potongan where period_id = v_period.id;
  delete from payroll_lines where period_id = v_period.id;
  update payroll_periods set mulai = v_awal, sampai = v_akhir where id = v_period.id;

  -- Hari kerja: satu site per tanggal (absen masuk sah pertama hari itu), ditambah absen manual.
  create temp table if not exists _hari (employee_id uuid, tanggal date, site_id uuid, primary key (employee_id, tanggal)) on commit drop;
  delete from _hari where true;
  insert into _hari
  select distinct on (a.employee_id, (a.waktu_server at time zone coalesce(st.zona_waktu, 'Asia/Jakarta'))::date)
         a.employee_id, (a.waktu_server at time zone coalesce(st.zona_waktu, 'Asia/Jakarta'))::date, a.site_id
    from attendance a join sites st on st.id = a.site_id
   where a.jenis = 'masuk' and a.status = 'disetujui'
     and a.waktu_server >= (v_awal::timestamp at time zone 'Asia/Jakarta') - interval '2 hours'
     and a.waktu_server <  (v_akhir::timestamp at time zone 'Asia/Jakarta') + interval '2 hours'
   order by a.employee_id, (a.waktu_server at time zone coalesce(st.zona_waktu, 'Asia/Jakarta'))::date, a.waktu_server;
  delete from _hari where tanggal < v_awal or tanggal >= v_akhir;
  insert into _hari select m.employee_id, m.tanggal, m.site_id from absen_manual m
   where m.tanggal >= v_awal and m.tanggal < v_akhir
  on conflict (employee_id, tanggal) do nothing;

  for e in
    select em.id, em.jabatan,
           coalesce(sc.skema, 'bulanan') skema,
           coalesce(sc.gaji_pokok, 0) gp,
           coalesce(sc.upah_harian, 0) uh,
           coalesce(sc.tunjangan_jabatan, 0) tj,
           coalesce(sc.tunjangan_site_harian, 0) tsh,
           coalesce(sc.tarif_lembur_jam, 0) tl,
           coalesce(sc.uang_sppd_harian, 0) us,
           coalesce(sc.bpjs_persen_karyawan, 4) bp
      from employees em
      left join salary_components sc on sc.employee_id = em.id
     where em.aktif and em.jenis = 'internal'
  loop
    insert into payroll_lines (period_id, employee_id) values (v_period.id, e.id) returning id into v_line;
    v_gp := case when e.skema = 'bulanan' then e.gp else 0 end;
    v_tun := e.tj; v_makan := 0; v_trans := 0; v_lembur := 0; v_lembur_jam := 0;

    -- Per site: hari, upah, uang makan, transport, tunjangan site, lembur.
    for s in
      with hari as (
        select h.site_id, h.tanggal from _hari h where h.employee_id = e.id
      ), lembur as (
        select (select h.site_id from _hari h where h.employee_id = e.id
                  and h.tanggal = (q.mulai at time zone 'Asia/Jakarta')::date) site_id,
               q.jam
          from requests q
         where q.employee_id = e.id and q.jenis = 'lembur' and q.status = 'disetujui'
           and (q.mulai at time zone 'Asia/Jakarta')::date >= v_awal
           and (q.mulai at time zone 'Asia/Jakarta')::date < v_akhir
      ), situs as (
        select site_id from hari union select site_id from lembur
      )
      select x.site_id,
             (select count(*) from hari h where h.site_id is not distinct from x.site_id)::int hari,
             (select coalesce(sum(l.jam), 0) from lembur l where l.site_id is not distinct from x.site_id) jam,
             t.upah_harian t_uh, t.uang_makan t_um, t.transport t_tr, t.tunjangan_site t_ts, t.tarif_lembur_jam t_tl
        from situs x
        left join lateral (
          select * from tarif_site ts
           where ts.site_id = x.site_id
             and (ts.golongan is null or lower(trim(ts.golongan)) = lower(trim(coalesce(e.jabatan, ''))))
           order by ts.golongan is null
           limit 1
        ) t on true
    loop
      declare
        v_upah bigint := case when e.skema = 'harian' then coalesce(nullif(e.uh, 0), s.t_uh, 0) * s.hari else 0 end;
        v_um bigint := coalesce(s.t_um, 0) * s.hari;
        v_tr bigint := coalesce(s.t_tr, 0) * s.hari;
        v_ts bigint := coalesce(nullif(s.t_ts, 0), e.tsh) * s.hari;
        v_lb bigint := round(coalesce(nullif(s.t_tl, 0), e.tl) * s.jam);
      begin
        insert into payroll_line_sites (line_id, site_id, hari, upah, uang_makan, transport, tunjangan_site, lembur_jam, lembur)
        values (v_line, s.site_id, s.hari, v_upah, v_um, v_tr, v_ts, s.jam, v_lb);
        v_gp := v_gp + v_upah; v_makan := v_makan + v_um; v_trans := v_trans + v_tr;
        v_tun := v_tun + v_ts; v_lembur := v_lembur + v_lb; v_lembur_jam := v_lembur_jam + s.jam;
      end;
    end loop;

    select count(*) into v_hari from _hari where employee_id = e.id;
    select coalesce(sum(greatest(1, ((coalesce(q.selesai, q.mulai) at time zone 'Asia/Jakarta')::date
                                     - (q.mulai at time zone 'Asia/Jakarta')::date) + 1)), 0)
      into v_hari_sppd
      from requests q
     where q.employee_id = e.id and q.jenis = 'sppd' and q.status = 'disetujui'
       and (q.mulai at time zone 'Asia/Jakarta')::date >= v_awal
       and (q.mulai at time zone 'Asia/Jakarta')::date < v_akhir;
    v_sppd := e.us * v_hari_sppd;
    v_bpjs := round(v_gp * e.bp / 100);

    -- Cicilan kasbon yang sudah disetujui sebelum akhir periode.
    v_kasbon := 0;
    for k in
      select kb.id, kb.cicilan, public.kasbon_sisa(kb.id) sisa
        from kasbon kb
       where kb.employee_id = e.id and kb.status = 'disetujui' and kb.tanggal < v_akhir
       order by kb.tanggal, kb.created_at
    loop
      v_cicil := least(k.cicilan, k.sisa);
      if v_cicil > 0 then
        insert into kasbon_potongan (kasbon_id, period_id, nominal) values (k.id, v_period.id, v_cicil);
        v_kasbon := v_kasbon + v_cicil;
      end if;
    end loop;

    select coalesce(p.bonus, 0), coalesce(p.pph21, 0), coalesce(p.potongan_lain, 0), p.catatan
      into v_bonus, v_pph, v_lain, v_cat
      from (select 1) d left join _penyesuaian p on p.employee_id = e.id;

    update payroll_lines set
      hari_masuk = v_hari,
      hari_di_site = (select count(*) from _hari where employee_id = e.id and site_id is not null),
      lembur_jam = v_lembur_jam, hari_sppd = v_hari_sppd,
      gaji_pokok = v_gp, tunjangan = v_tun, uang_makan = v_makan, transport = v_trans,
      lembur = v_lembur, sppd = v_sppd, bonus = v_bonus,
      potongan_bpjs = v_bpjs, pph21 = v_pph, potongan_lain = v_lain, potongan_kasbon = v_kasbon,
      catatan = v_cat,
      bersih = v_gp + v_tun + v_makan + v_trans + v_lembur + v_sppd + v_bonus - v_bpjs - v_pph - v_lain - v_kasbon
     where id = v_line;
    v_jumlah := v_jumlah + 1;
  end loop;

  update payroll_periods set status = 'direkap' where id = v_period.id;
  return v_jumlah;
end $$;
grant execute on function public.rekap_payroll(date) to authenticated;

-- Saat periode dikunci, kasbon yang sisanya nol ditandai lunas.
create or replace function public.payroll_kunci_kasbon() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'dikunci' and old.status is distinct from 'dikunci' then
    update kasbon set status = 'lunas'
     where status = 'disetujui'
       and id in (select kasbon_id from kasbon_potongan where period_id = new.id)
       and public.kasbon_sisa(id) = 0;
  end if;
  return new;
end $$;
drop trigger if exists payroll_kunci_kasbon on payroll_periods;
create trigger payroll_kunci_kasbon after update on payroll_periods
  for each row execute function public.payroll_kunci_kasbon();
