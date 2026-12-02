-- =====================================================================
-- PT. Magflow Elektrindo Persada · FieldOps
-- Migrasi 0005: Fase 2 & Fase 3
-- (Pengujian, BAST -> Invoice otomatis, Jendela Padam 2 orang, Mutu,
--  Penjualan/RAB margin, Gudang/Kalibrasi/Surat Jalan, Subkon Opname,
--  Brankas Dokumen, Layanan SLA, Pelatihan, Laporan Disnaker)
-- =====================================================================

-- 1. Template & hasil form uji digital (terbit tanpa ubah kode + QR publik)
create table if not exists test_templates (
  id          uuid primary key default gen_random_uuid(),
  nama        text not null,
  deskripsi   text,
  batas_galat numeric(6,3) not null default 0.5,
  kolom       jsonb not null default '[]'::jsonb,
  status      text not null default 'draf' check (status in ('draf', 'aktif')),
  dipakai     integer not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists test_records (
  id           uuid primary key default gen_random_uuid(),
  kode_verif   text not null unique,
  template_id  uuid references test_templates (id),
  project_id   uuid references projects (id),
  site_id      uuid references sites (id),
  judul        text not null,
  alat_ukur    text,
  hasil_json   jsonb not null default '{}'::jsonb,
  lulus        boolean not null default true,
  teknisi_id   uuid references employees (id),
  saksi_klien  text,
  tanggal      date not null default current_date,
  created_at   timestamptz not null default now()
);

-- 2. ITP & saksi PLN
create table if not exists itp_items (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid references projects (id) on delete cascade,
  butir       text not null,
  standar     text,
  titik       text not null check (titik in ('H', 'W')),
  kriteria    text not null,
  status      text not null default 'belum' check (status in ('belum', 'menunggu_saksi', 'lulus', 'gagal')),
  saksi_jadwal timestamptz
);

-- 3. BAST di HP -> draf invoice termin otomatis lewat trigger
create table if not exists bast_handovers (
  id               uuid primary key default gen_random_uuid(),
  project_id       uuid references projects (id) on delete cascade,
  nomor            text not null unique,
  judul            text not null,
  termin_persen    smallint not null check (termin_persen between 1 and 100),
  nilai_termin     bigint not null check (nilai_termin >= 0),
  penandatangan    text not null,
  tanda_tangan_url text,
  ditandatangani_at timestamptz not null default now(),
  dibuat_oleh      uuid references employees (id)
);

create table if not exists invoices (
  id             uuid primary key default gen_random_uuid(),
  nomor          text not null unique,
  project_id     uuid references projects (id),
  bast_id        uuid references bast_handovers (id),
  keterangan     text not null,
  nominal        bigint not null check (nominal >= 0),
  jatuh_tempo    date not null,
  status         text not null default 'draf' check (status in ('draf', 'terkirim', 'lunas', 'lewat_tempo')),
  created_at     timestamptz not null default now()
);

create or replace function public.bast_buat_draf_invoice() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into invoices (nomor, project_id, bast_id, keterangan, nominal, jatuh_tempo, status)
  values (
    'INV/MEP/' || to_char(now(), 'YYMM') || '/' || lpad((floor(random() * 900 + 100))::int::text, 3, '0'),
    new.project_id,
    new.id,
    'Termin ' || new.judul || ' (' || new.termin_persen || '%) — otomatis dari BAST ' || new.nomor,
    new.nilai_termin,
    (current_date + interval '30 days')::date,
    'draf'
  );
  return new;
end $$;

create trigger bast_ai_invoice after insert on bast_handovers
  for each row execute function public.bast_buat_draf_invoice();

-- 4. Jendela padam & cek dua orang
create table if not exists outage_windows (
  id             uuid primary key default gen_random_uuid(),
  site_id        uuid references sites (id),
  nomor_izin     text not null,
  batas_padam    timestamptz not null,
  cek_orang_1    jsonb not null default '[]'::jsonb,
  cek_orang_2    jsonb not null default '[]'::jsonb,
  siap_energize  boolean not null default false,
  dilaporkan_at  timestamptz
);

-- 5. Mutu: NCR, Pengajuan, RFI, Punch list (wajib penanggung jawab & batas waktu)
create table if not exists quality_findings (
  id                uuid primary key default gen_random_uuid(),
  project_id        uuid references projects (id),
  nomor             text not null,
  kategori          text not null check (kategori in ('ncr', 'pengajuan', 'rfi', 'punch_list', 'hambatan')),
  judul             text not null,
  lokasi_bay        text,
  penanggung_jawab  text not null,
  batas_waktu       date not null,
  status            text not null default 'terbuka' check (status in ('terbuka', 'selesai')),
  akar_masalah      text,
  created_at        timestamptz not null default now()
);

-- 6. Penjualan & Penawaran RAB (margin < 15% wajib persetujuan direktur)
create table if not exists quotations (
  id                uuid primary key default gen_random_uuid(),
  nomor             text not null unique,
  klien             text not null,
  judul             text not null,
  subtotal          bigint not null,
  ppn               bigint not null,
  total             bigint not null,
  hpp               bigint not null,
  margin_persen     numeric(5,2) not null,
  perlu_direktur    boolean generated always as (margin_persen < 15.0) stored,
  status            text not null default 'draf' check (status in ('draf', 'menunggu_direktur', 'dikirim', 'menang', 'kalah')),
  created_at        timestamptz not null default now()
);

-- 7. Alat uji & kalibrasi (alat lewat kalibrasi TIDAK bisa dipinjam!)
create table if not exists equipment_assets (
  id                uuid primary key default gen_random_uuid(),
  kode_aset         text not null unique,
  nama              text not null,
  kalibrasi_sampai  date not null,
  dipegang_oleh     uuid references employees (id),
  lokasi            text not null default 'Gudang Tangerang',
  status            text not null default 'tersedia' check (status in ('tersedia', 'dipinjam', 'kalibrasi'))
);

create or replace function public.cek_kalibrasi_alat() returns trigger
language plpgsql as $$
begin
  if new.status = 'dipinjam' and new.kalibrasi_sampai < current_date then
    raise exception 'Alat lewat kalibrasi tidak bisa dipinjam';
  end if;
  return new;
end $$;

create trigger equipment_bu_kalibrasi before insert or update on equipment_assets
  for each row execute function public.cek_kalibrasi_alat();

-- 8. Mutasi stok & Surat jalan otomatis
create table if not exists stock_mutations (
  id          uuid primary key default gen_random_uuid(),
  tujuan      text not null,
  isi_barang  text not null,
  dibuat_oleh uuid references employees (id),
  created_at  timestamptz not null default now()
);

create table if not exists delivery_notes (
  id          uuid primary key default gen_random_uuid(),
  nomor       text not null unique,
  mutation_id uuid references stock_mutations (id),
  tujuan      text not null,
  isi         text not null,
  status      text not null default 'draf' check (status in ('draf', 'dikirim', 'diterima')),
  created_at  timestamptz not null default now()
);

create or replace function public.mutasi_buat_surat_jalan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into delivery_notes (nomor, mutation_id, tujuan, isi, status)
  values (
    'SJ-' || to_char(now(), 'YYYY') || '-' || lpad((floor(random() * 900 + 100))::int::text, 3, '0'),
    new.id,
    new.tujuan,
    new.isi_barang,
    'draf'
  );
  return new;
end $$;

create trigger stock_mutations_ai_sj after insert on stock_mutations
  for each row execute function public.mutasi_buat_surat_jalan();

-- 9. Purchase Order (PO > Rp200 jt wajib persetujuan direktur)
create table if not exists purchase_orders (
  id             uuid primary key default gen_random_uuid(),
  nomor          text not null unique,
  vendor         text not null,
  project_id     uuid references projects (id),
  nominal        bigint not null check (nominal >= 0),
  perlu_direktur boolean generated always as (nominal > 200000000) stored,
  status         text not null default 'menunggu' check (status in ('menunggu', 'menunggu_direktur', 'disetujui', 'ditolak')),
  created_at     timestamptz not null default now()
);

-- 10. Subkon opname -> tagihan subkon (vendor_bills) otomatis saat disetujui PM
create table if not exists vendor_bills (
  id           uuid primary key default gen_random_uuid(),
  nomor        text not null,
  vendor       text not null,
  proyek_nama  text not null,
  nominal      bigint not null check (nominal >= 0),
  jatuh_tempo  date not null,
  status       text not null default 'terbuka' check (status in ('terbuka', 'dijadwalkan', 'lunas')),
  created_at   timestamptz not null default now()
);

create table if not exists subcon_opnames (
  id             uuid primary key default gen_random_uuid(),
  subkon         text not null,
  pekerjaan      text not null,
  proyek_nama    text not null,
  persen_opname  smallint not null check (persen_opname between 0 and 100),
  nominal_termin bigint not null check (nominal_termin >= 0),
  status         text not null default 'menunggu' check (status in ('menunggu', 'disetujui', 'lunas')),
  disetujui_oleh uuid references employees (id),
  created_at     timestamptz not null default now()
);

create or replace function public.opname_buat_tagihan_subkon() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'disetujui' and old.status <> 'disetujui' then
    insert into vendor_bills (nomor, vendor, proyek_nama, nominal, jatuh_tempo, status)
    values (
      'OPN/' || to_char(now(), 'YYMM') || '/' || lpad((floor(random() * 900 + 100))::int::text, 3, '0'),
      new.subkon,
      new.proyek_nama,
      new.nominal_termin,
      (current_date + interval '14 days')::date,
      'terbuka'
    );
  end if;
  return new;
end $$;

create trigger subcon_opname_au_bill after update on subcon_opnames
  for each row execute function public.opname_buat_tagihan_subkon();

-- 11. Brankas dokumen, layanan tiket SLA, laporan Disnaker
create table if not exists company_documents (
  id             uuid primary key default gen_random_uuid(),
  kategori       text not null,
  nama           text not null,
  nomor          text not null,
  berlaku_sampai date,
  file_url       text
);

create table if not exists service_tickets (
  id            uuid primary key default gen_random_uuid(),
  klien         text not null,
  judul         text not null,
  batas_respons timestamptz not null,
  eskalasi_pm   boolean not null default false,
  teknisi_nama  text,
  status        text not null default 'terbuka' check (status in ('terbuka', 'ditangani', 'selesai')),
  created_at    timestamptz not null default now()
);

create table if not exists disnaker_reports (
  id                 uuid primary key default gen_random_uuid(),
  incident_id        uuid references incidents (id),
  korban             text not null,
  jenis_cedera       text not null,
  tempat             text not null,
  hari_kerja_hilang  smallint not null default 0,
  kronologi          text not null,
  tindakan_perbaikan text,
  batas_lapor        timestamptz not null, -- 2 x 24 jam dari kejadian
  status             text not null default 'draf' check (status in ('draf', 'dikirim')),
  created_at         timestamptz not null default now()
);

-- Aktifkan RLS di semua tabel baru + RPC verifikasi publik QR laporan uji
do $$
declare t text;
begin
  foreach t in array array[
    'test_templates','test_records','itp_items','bast_handovers','invoices','outage_windows',
    'quality_findings','quotations','equipment_assets','stock_mutations','delivery_notes',
    'purchase_orders','vendor_bills','subcon_opnames','company_documents','service_tickets',
    'disnaker_reports'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format('create policy %I on %I for select using (public.is_internal())', t || '_sel_int', t);
    execute format('create policy %I on %I for all using (public.is_internal()) with check (public.is_internal())', t || '_all_int', t);
  end loop;
end $$;

-- Klien tetap bisa membaca invoice & BAST proyeknya sendiri
create policy bast_klien_sel on bast_handovers for select using (public.is_project_member(project_id));
create policy inv_klien_sel on invoices for select using (public.is_project_member(project_id));

-- RPC verifikasi QR publik untuk laporan uji & dokumen PDF
create or replace function public.verifikasi_dokumen_publik(p_kode text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'kode', r.kode_verif,
    'judul', r.judul,
    'tanggal', r.tanggal,
    'alat_ukur', r.alat_ukur,
    'lulus', r.lulus,
    'saksi_klien', r.saksi_klien
  )
  from test_records r
  where r.kode_verif = p_kode
$$;

grant execute on function public.verifikasi_dokumen_publik(text) to anon, authenticated;
