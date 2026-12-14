-- =====================================================================
-- PT. Magflow Elektrindo Persada · FieldOps
-- Migrasi 0013: Penagihan klien (kontrak/PO klien, termin progres, arsip dokumen)
-- =====================================================================
-- Alur: PO/SPK/WO dari klien dicatat sebagai kontrak beserta item tagihnya. Tiap
-- termin menghitung nilai progres, DPP, PPN, dan grand total, lalu menerbitkan
-- dokumen milik Magflow: Invoice, Surat Permohonan Pembayaran, dan Payment Receipt.
-- Dokumen berformat pihak lain (PO bertanda tangan, Faktur Pajak dari Coretax, BAPP
-- dan lembar progres yang sudah diteken) tidak dibuat sistem: diunggah ke arsip dan
-- ikut digabung ke paket PDF.

-- ---------------------------------------------------------------------
-- 1. Profil kop surat (satu baris)
-- ---------------------------------------------------------------------
create table if not exists profil_perusahaan (
  id                    boolean primary key default true check (id),
  nama                  text not null,
  tagline               text,
  alamat                text,
  email                 text,
  telepon               text,
  npwp                  text,
  workshop              text,
  kota_surat            text not null default 'Bandung',
  bank_nama             text,
  bank_rekening         text,
  bank_atas_nama        text,
  bank_cabang           text,
  penandatangan_nama    text,
  penandatangan_jabatan text,
  ttd_url               text,
  updated_at            timestamptz not null default now()
);

insert into profil_perusahaan (id, nama, tagline, alamat, email, npwp, workshop, kota_surat, bank_nama, bank_rekening, bank_atas_nama, bank_cabang, penandatangan_nama, penandatangan_jabatan)
values (
  true,
  'PT. MAGFLOW ELEKTRINDO PERSADA',
  'ELECTRICAL TECHNICAL TESTING AND COMMISSIONING',
  'Jl. Cangkuang Cikalong, Cangkuang, Kab. Bandung, Jawa Barat 40361',
  'magflowpersada@gmail.com',
  '0940013626445000',
  'Jl. Masjid Arrohmah No.9 Pondok Melati, Bekasi 17414',
  'Bandung',
  'BCA',
  '0083717391',
  'PT MAGFLOW ELEKTRINDO PERSADA',
  'KCU Asia Afrika',
  'AZHARI',
  'Direktur'
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 2. Kontrak / PO klien
-- ---------------------------------------------------------------------
create table if not exists kontrak_klien (
  id             uuid primary key default gen_random_uuid(),
  project_id     uuid references projects (id),
  klien_nama     text not null,
  klien_kode     text not null check (klien_kode ~ '^[A-Z0-9]{2,10}$'),
  klien_alamat   text not null,
  klien_npwp     text,
  kontak_nama    text,
  kontak_hp      text,
  nomor_po       text not null,
  tanggal_po     date not null,
  judul          text not null,
  pekerjaan      text not null,
  lokasi         text,
  ppn_persen     numeric(5, 2) not null default 12 check (ppn_persen between 0 and 100),
  dpp_pembilang  smallint not null default 11 check (dpp_pembilang > 0),
  dpp_penyebut   smallint not null default 12 check (dpp_penyebut > 0),
  termin_hari    smallint not null default 30 check (termin_hari between 0 and 365),
  status         text not null default 'berjalan' check (status in ('berjalan', 'selesai')),
  dibuat_oleh    uuid references employees (id),
  created_at     timestamptz not null default now(),
  unique (klien_kode, nomor_po)
);
create index if not exists kontrak_klien_proyek on kontrak_klien (project_id);

-- Item tagih sesuai PO (baris invoice).
create table if not exists kontrak_item (
  id            uuid primary key default gen_random_uuid(),
  kontrak_id    uuid not null references kontrak_klien (id) on delete cascade,
  urut          smallint not null,
  judul         text not null,
  uraian        text,
  qty           numeric(14, 2) not null check (qty > 0),
  satuan        text not null,
  harga_satuan  bigint not null check (harga_satuan >= 0)
);
create index if not exists kontrak_item_kontrak on kontrak_item (kontrak_id, urut);

-- ---------------------------------------------------------------------
-- 3. Termin pada tabel invoices yang sudah ada
-- ---------------------------------------------------------------------
alter table invoices add column if not exists kontrak_id uuid references kontrak_klien (id) on delete cascade;
alter table invoices add column if not exists progres_ke smallint;
alter table invoices add column if not exists persen numeric(9, 5);
alter table invoices add column if not exists nilai_progres bigint;
alter table invoices add column if not exists dpp bigint;
alter table invoices add column if not exists ppn bigint;
alter table invoices add column if not exists tanggal date;
alter table invoices add column if not exists nomor_faktur text;
create unique index if not exists invoices_termin_unik on invoices (kontrak_id, progres_ke) where kontrak_id is not null;

-- ---------------------------------------------------------------------
-- 4. Arsip dokumen (PO bertanda tangan, faktur pajak, BAPP diteken, bukti transfer, dll)
-- ---------------------------------------------------------------------
create table if not exists arsip_dokumen (
  id          uuid primary key default gen_random_uuid(),
  kontrak_id  uuid references kontrak_klien (id) on delete cascade,
  invoice_id  uuid references invoices (id) on delete cascade,
  project_id  uuid references projects (id),
  jenis       text not null check (jenis in ('po_klien', 'faktur_pajak', 'bapp', 'progres', 'bukti_transfer', 'kontrak', 'surat', 'lainnya')),
  judul       text not null,
  nomor       text,
  tanggal     date,
  file_url    text not null,
  mime        text not null,
  ukuran      integer not null check (ukuran > 0),
  dibuat_oleh uuid references employees (id),
  created_at  timestamptz not null default now()
);
create index if not exists arsip_dokumen_kontrak on arsip_dokumen (kontrak_id);
create index if not exists arsip_dokumen_invoice on arsip_dokumen (invoice_id);

-- ---------------------------------------------------------------------
-- 5. RLS: baca PM/finance/direktur, tulis finance/direktur.
--    Panel kantor menulis lewat service role setelah peran dicek di server.
-- ---------------------------------------------------------------------
alter table profil_perusahaan enable row level security;
alter table kontrak_klien enable row level security;
alter table kontrak_item enable row level security;
alter table arsip_dokumen enable row level security;

drop policy if exists profil_sel on profil_perusahaan;
create policy profil_sel on profil_perusahaan for select using (public.punya_peran(array['pm','finance','direktur','hr']::app_role[]));
drop policy if exists profil_tulis on profil_perusahaan;
create policy profil_tulis on profil_perusahaan for all
  using (public.punya_peran(array['finance','direktur']::app_role[]))
  with check (public.punya_peran(array['finance','direktur']::app_role[]));

do $$
declare t text;
begin
  foreach t in array array['kontrak_klien', 'kontrak_item', 'arsip_dokumen'] loop
    execute format('drop policy if exists %I on %I', t || '_sel', t);
    execute format('create policy %I on %I for select using (public.punya_peran(array[''pm'',''finance'',''direktur'']::app_role[]))', t || '_sel', t);
    execute format('drop policy if exists %I on %I', t || '_tulis', t);
    execute format('create policy %I on %I for all using (public.punya_peran(array[''finance'',''direktur'']::app_role[])) with check (public.punya_peran(array[''finance'',''direktur'']::app_role[]))', t || '_tulis', t);
  end loop;
end $$;
