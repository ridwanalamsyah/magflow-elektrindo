-- =====================================================================
-- BAST dua langkah: PM mengajukan dari Panel Kantor, klien menandatangani
-- di Portal Klien. Draf invoice termin baru terbit saat BAST ditandatangani.
-- BAST yang ditandatangani langsung di HP (site lead + klien di lokasi)
-- tetap tercatat sebagai 'ditandatangani' sejak awal.
-- =====================================================================

alter table bast_handovers
  add column if not exists status text not null default 'ditandatangani'
    check (status in ('menunggu_ttd', 'ditandatangani'));
alter table bast_handovers alter column ditandatangani_at drop not null;
alter table bast_handovers alter column ditandatangani_at drop default;
alter table bast_handovers alter column penandatangan drop not null;
alter table bast_handovers add column if not exists diajukan_at timestamptz not null default now();

-- ---------------------------------------------------------------------
-- Perbaikan teks data awal yang tersimpan dengan pengodean ganda
-- (contoh "â€”" seharusnya "—"). Hanya baris yang memuat pola rusak.
-- ---------------------------------------------------------------------
create or replace function pg_temp.betulkan(t text) returns text language plpgsql as $$
begin
  if t is null or t !~ '(â€|Î©|Â·|â‰|Ã)' then return t; end if;
  return convert_from(convert_to(t, 'WIN1252'), 'UTF8');
exception when others then
  return t;
end $$;

do $$
declare
  r record;
begin
  for r in
    select c.table_name, c.column_name
    from information_schema.columns c
    join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name
    where c.table_schema = 'public' and t.table_type = 'BASE TABLE' and c.data_type = 'text'
  loop
    execute format(
      'update public.%I set %I = pg_temp.betulkan(%I) where %I ~ %L',
      r.table_name, r.column_name, r.column_name, r.column_name, '(â€|Î©|Â·|â‰|Ã)'
    );
  end loop;
end $$;

drop trigger if exists bast_ai_invoice on bast_handovers;
drop trigger if exists bast_au_invoice on bast_handovers;

create or replace function public.bast_buat_draf_invoice() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status <> 'ditandatangani' then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = 'ditandatangani' then
    return new;
  end if;
  if exists (select 1 from invoices where bast_id = new.id) then
    return new;
  end if;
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

create trigger bast_ai_invoice after insert on bast_handovers
  for each row execute function public.bast_buat_draf_invoice();
create trigger bast_au_invoice after update of status on bast_handovers
  for each row execute function public.bast_buat_draf_invoice();

-- BAST yang sudah ditandatangani tidak boleh diubah lagi.
create or replace function public.bast_kunci() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' and old.status = 'ditandatangani' then
    raise exception 'BAST sudah ditandatangani dan tidak dapat diubah.';
  end if;
  if new.status = 'ditandatangani' and (new.penandatangan is null or new.tanda_tangan_url is null) then
    raise exception 'Nama dan tanda tangan penandatangan wajib diisi.';
  end if;
  if new.status = 'ditandatangani' and new.ditandatangani_at is null then
    new.ditandatangani_at := now();
  end if;
  return new;
end $$;
drop trigger if exists bast_bu_kunci on bast_handovers;
create trigger bast_bu_kunci before insert or update on bast_handovers
  for each row execute function public.bast_kunci();

create index if not exists bast_project_status_idx on bast_handovers (project_id, status);

-- Satu BAST hanya boleh punya satu tagihan. Data awal sempat membuat draf ganda
-- (trigger + baris invoice yang diisi manual): hapus draf yang tertimpa tagihan resmi.
delete from invoices i
where i.status = 'draf'
  and i.bast_id is not null
  and exists (select 1 from invoices j where j.bast_id = i.bast_id and j.id <> i.id and j.status <> 'draf');
create unique index if not exists invoices_satu_per_bast on invoices (bast_id) where bast_id is not null;
