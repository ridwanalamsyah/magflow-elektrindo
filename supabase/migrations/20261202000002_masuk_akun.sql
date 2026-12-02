-- =====================================================================
-- PT. Magflow Elektrindo Persada · FieldOps
-- Migrasi 0002: Fase 1 langkah 2 — Masuk dan akun
-- (PIN 6 angka, satu HP per akun + persetujuan HR, UU PDP, kartu QR)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Kolom tambahan pada employees dan devices
-- ---------------------------------------------------------------------
alter table employees
  add column if not exists sisa_cuti smallint not null default 12 check (sisa_cuti >= 0);

alter table devices
  add column if not exists nama_perangkat text,
  add column if not exists alasan_pindah text,
  add column if not exists status text not null default 'menunggu'
    check (status in ('menunggu', 'aktif', 'ditolak', 'nonaktif'));

-- Pastikan baris devices lama yang aktif ikut berstatus 'aktif'.
update devices set status = 'aktif' where aktif = true and status = 'menunggu';

-- Tabel terpisah untuk hash PIN agar tidak pernah ikut terbaca saat query employees.
create table if not exists employee_pins (
  employee_id  uuid primary key references employees (id) on delete cascade,
  pin_hash     text not null,
  pin_salt     text not null,
  diperbarui   timestamptz not null default now()
);

alter table employee_pins enable row level security;
alter table employee_pins force row level security;
-- Tidak ada policy select/update langsung dari client; semua lewat RPC security definer.

create trigger employee_pins_audit after insert or update or delete on employee_pins
  for each row execute function public.tulis_audit();

-- ---------------------------------------------------------------------
-- RPC: cek nomor HP terdaftar sebelum kirim OTP (dipakai dari layar masuk)
-- Hanya mengembalikan boolean agar data karyawan tidak bocor.
-- ---------------------------------------------------------------------
create or replace function public.nomor_hp_terdaftar(p_no_hp text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from employees where no_hp = p_no_hp and aktif = true
  )
$$;

-- ---------------------------------------------------------------------
-- RPC: PIN 6 angka (simpan, cek status, verifikasi)
-- Hash dihitung di client/server dengan PBKDF2-SHA256 + salt acak.
-- ---------------------------------------------------------------------
create or replace function public.status_pin() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select jsonb_build_object('sudah_ada', true, 'salt', pin_salt, 'diperbarui', diperbarui)
     from employee_pins where employee_id = public.me()),
    jsonb_build_object('sudah_ada', false)
  )
$$;

create or replace function public.simpan_pin(p_hash text, p_salt text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := public.me();
begin
  if v_me is null then
    raise exception 'Belum masuk';
  end if;
  if coalesce(length(p_hash), 0) < 32 or coalesce(length(p_salt), 0) < 16 then
    raise exception 'Format PIN tidak valid';
  end if;
  insert into employee_pins (employee_id, pin_hash, pin_salt, diperbarui)
  values (v_me, p_hash, p_salt, now())
  on conflict (employee_id) do update
    set pin_hash = excluded.pin_hash,
        pin_salt = excluded.pin_salt,
        diperbarui = now();
end $$;

create or replace function public.verifikasi_pin(p_hash text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from employee_pins
    where employee_id = public.me() and pin_hash = p_hash
  )
$$;

-- ---------------------------------------------------------------------
-- RPC: Persetujuan UU PDP No. 27 Tahun 2022 (beri / tarik)
-- Menarik persetujuan otomatis menghapus seluruh vektor wajah karyawan.
-- ---------------------------------------------------------------------
create or replace function public.atur_persetujuan_pdp(p_setuju boolean) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := public.me();
  v_waktu timestamptz := case when p_setuju then now() else null end;
begin
  if v_me is null then
    raise exception 'Belum masuk';
  end if;
  update employees set persetujuan_pdp_at = v_waktu where id = v_me;
  if not p_setuju then
    delete from face_templates where employee_id = v_me;
  end if;
  return v_waktu;
end $$;

-- ---------------------------------------------------------------------
-- RPC: Satu HP aktif per akun & permintaan pindah HP ke HR
-- ---------------------------------------------------------------------
create or replace function public.daftarkan_perangkat(
  p_device_id text,
  p_nama_perangkat text default null,
  p_alasan text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := public.me();
  v_aktif devices%rowtype;
  v_row devices%rowtype;
begin
  if v_me is null then
    raise exception 'Belum masuk';
  end if;

  select * into v_aktif from devices
  where employee_id = v_me and aktif = true limit 1;

  -- Perangkat ini memang sudah aktif.
  if v_aktif.id is not null and v_aktif.device_id = p_device_id then
    if p_nama_perangkat is not null and v_aktif.nama_perangkat is distinct from p_nama_perangkat then
      update devices set nama_perangkat = p_nama_perangkat where id = v_aktif.id;
    end if;
    return jsonb_build_object(
      'status', 'aktif',
      'perangkat_id', v_aktif.id,
      'didaftarkan', v_aktif.didaftarkan
    );
  end if;

  -- Belum ada HP aktif sama sekali (buka pertama): langsung aktifkan.
  if v_aktif.id is null then
    insert into devices (employee_id, device_id, nama_perangkat, aktif, status, didaftarkan)
    values (v_me, p_device_id, coalesce(p_nama_perangkat, 'HP ini'), true, 'aktif', now())
    on conflict (employee_id, device_id) do update
      set aktif = true, status = 'aktif',
          nama_perangkat = coalesce(excluded.nama_perangkat, devices.nama_perangkat),
          didaftarkan = now()
    returning * into v_row;

    return jsonb_build_object(
      'status', 'aktif',
      'perangkat_id', v_row.id,
      'didaftarkan', v_row.didaftarkan
    );
  end if;

  -- Sudah ada HP aktif lain: buat permintaan pindah HP untuk disetujui HR.
  insert into devices (employee_id, device_id, nama_perangkat, alasan_pindah, aktif, status, didaftarkan)
  values (v_me, p_device_id, coalesce(p_nama_perangkat, 'HP baru'), p_alasan, false, 'menunggu', now())
  on conflict (employee_id, device_id) do update
    set status = 'menunggu',
        aktif = false,
        nama_perangkat = coalesce(excluded.nama_perangkat, devices.nama_perangkat),
        alasan_pindah = coalesce(excluded.alasan_pindah, devices.alasan_pindah),
        didaftarkan = now()
  returning * into v_row;

  return jsonb_build_object(
    'status', 'menunggu_hr',
    'perangkat_id', v_row.id,
    'hp_lama', coalesce(v_aktif.nama_perangkat, 'HP sebelumnya')
  );
end $$;

-- HR atau Direktur menyetujui / menolak pindah HP.
-- Jika disetujui, HP lama langsung nonaktif dan keluar otomatis.
create or replace function public.setujui_pindah_hp(
  p_device_row_id uuid,
  p_setuju boolean,
  p_catatan text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := public.me();
  v_target devices%rowtype;
begin
  if not public.has_global_role(array['hr', 'direktur']::app_role[]) then
    raise exception 'Hanya HR atau Direktur yang bisa menyetujui pindah HP';
  end if;

  select * into v_target from devices where id = p_device_row_id;
  if v_target.id is null then
    raise exception 'Permintaan perangkat tidak ditemukan';
  end if;

  if p_setuju then
    -- Nonaktifkan HP lama terlebih dahulu agar unique index devices_satu_aktif terpenuhi.
    update devices
      set aktif = false, status = 'nonaktif'
      where employee_id = v_target.employee_id and aktif = true and id <> v_target.id;

    update devices
      set aktif = true, status = 'aktif', disetujui_oleh = v_me, didaftarkan = now()
      where id = v_target.id;
  else
    update devices
      set aktif = false, status = 'ditolak', disetujui_oleh = v_me
      where id = v_target.id;
  end if;

  insert into approvals (objek, objek_id, penyetuju_id, keputusan, catatan)
  values (
    'devices', v_target.id, v_me,
    case when p_setuju then 'disetujui'::status_persetujuan else 'ditolak'::status_persetujuan end,
    p_catatan
  );

  return jsonb_build_object('ok', true, 'status', case when p_setuju then 'aktif' else 'ditolak' end);
end $$;

-- ---------------------------------------------------------------------
-- RPC publik (hanya info kartu identitas gardu, tanpa data sensitif)
-- ---------------------------------------------------------------------
create or replace function public.kartu_identitas_publik(p_nik text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'nik', e.nik,
    'nama', e.nama,
    'jabatan', e.jabatan,
    'aktif', e.aktif,
    'sertifikat', coalesce((
      select jsonb_agg(jsonb_build_object(
        'jenis', c.jenis,
        'nomor', c.nomor,
        'berlaku_sampai', c.berlaku_sampai,
        'berlaku', (c.berlaku_sampai is null or c.berlaku_sampai >= current_date)
      ) order by c.berlaku_sampai asc nulls last)
      from certificates c where c.employee_id = e.id
    ), '[]'::jsonb),
    'proyek_hari_ini', (
      select jsonb_build_object(
        'proyek', p.nama,
        'kode', p.kode,
        'klien', p.klien,
        'site', s.nama,
        'shift', a.shift
      )
      from assignments a
      join sites s on s.id = a.site_id
      join projects p on p.id = s.project_id
      where a.employee_id = e.id
        and a.tanggal_mulai <= current_date
        and (a.tanggal_selesai is null or a.tanggal_selesai >= current_date)
      order by a.tanggal_mulai desc
      limit 1
    )
  )
  from employees e
  where e.nik = p_nik and e.aktif = true
$$;

grant execute on function public.nomor_hp_terdaftar(text) to anon, authenticated;
grant execute on function public.kartu_identitas_publik(text) to anon, authenticated;
grant execute on function public.status_pin() to authenticated;
grant execute on function public.simpan_pin(text, text) to authenticated;
grant execute on function public.verifikasi_pin(text) to authenticated;
grant execute on function public.atur_persetujuan_pdp(boolean) to authenticated;
grant execute on function public.daftarkan_perangkat(text, text, text) to authenticated;
grant execute on function public.setujui_pindah_hp(uuid, boolean, text) to authenticated;
