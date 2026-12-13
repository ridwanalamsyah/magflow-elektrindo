-- =====================================================================
-- PT. Magflow Elektrindo Persada · FieldOps
-- Migrasi 0012: Perketat hak tulis dan baca (temuan uji penetrasi 13 Des 2026)
-- =====================================================================
-- Sebelumnya banyak tabel memakai kebijakan `for all using (is_internal())`.
-- Kunci anon Supabase memang publik (tertanam di situs), jadi karyawan mana pun
-- yang punya akun aplikasi bisa langsung memanggil REST Supabase dan:
--   * menyetujui PO, mengubah penawaran, menghapus invoice dan dokumen perusahaan;
--   * mengubah atau menghapus hasil uji yang diverifikasi publik lewat QR;
--   * membaca seluruh penawaran (termasuk margin), PO, dan tagihan vendor;
--   * mengirim notifikasi palsu ke siapa pun;
--   * menyetujui absen luar area, cuti, atau reimburse miliknya sendiri (site lead).
-- Panel kantor menulis lewat service role setelah peran dicek di server; aplikasi HP
-- menulis memakai sesi pengguna. Kebijakan baru mengikuti peran yang dicek di kode.

-- Peran di proyek mana pun (atau global). Untuk tabel yang tidak punya kolom proyek.
create or replace function public.punya_peran(r app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where employee_id = public.me() and role = any (r))
$$;
revoke execute on function public.punya_peran(app_role[]) from anon;

-- ---------------------------------------------------------------------
-- 1. Komersial: hanya PM, finance, direktur yang membaca dan menulis
-- ---------------------------------------------------------------------
drop policy if exists invoices_all_int on invoices;
drop policy if exists invoices_sel_int on invoices;
drop policy if exists invoices_sel on invoices;
create policy invoices_sel on invoices for select using (public.punya_peran(array['pm','finance','direktur']::app_role[]));
drop policy if exists invoices_tulis on invoices;
create policy invoices_tulis on invoices for all
  using (public.punya_peran(array['finance','direktur']::app_role[]))
  with check (public.punya_peran(array['finance','direktur']::app_role[]));

drop policy if exists quotations_all_int on quotations;
drop policy if exists quotations_sel_int on quotations;
drop policy if exists quotations_sel on quotations;
create policy quotations_sel on quotations for select using (public.punya_peran(array['pm','finance','direktur']::app_role[]));
drop policy if exists quotations_tulis on quotations;
create policy quotations_tulis on quotations for all
  using (public.punya_peran(array['pm','finance','direktur']::app_role[]))
  with check (public.punya_peran(array['pm','finance','direktur']::app_role[]));

drop policy if exists purchase_orders_all_int on purchase_orders;
drop policy if exists purchase_orders_sel_int on purchase_orders;
drop policy if exists po_sel on purchase_orders;
create policy po_sel on purchase_orders for select using (public.punya_peran(array['pm','finance','direktur']::app_role[]));
drop policy if exists po_tulis on purchase_orders;
create policy po_tulis on purchase_orders for all
  using (public.punya_peran(array['pm','finance','direktur']::app_role[]))
  with check (public.punya_peran(array['pm','finance','direktur']::app_role[]));

drop policy if exists vendor_bills_all_int on vendor_bills;
drop policy if exists vendor_bills_sel_int on vendor_bills;
drop policy if exists vb_sel on vendor_bills;
create policy vb_sel on vendor_bills for select using (public.punya_peran(array['pm','finance','direktur']::app_role[]));
drop policy if exists vb_tulis on vendor_bills;
create policy vb_tulis on vendor_bills for all
  using (public.punya_peran(array['pm','finance','direktur']::app_role[]))
  with check (public.punya_peran(array['pm','finance','direktur']::app_role[]));

drop policy if exists subcon_opnames_all_int on subcon_opnames;
drop policy if exists subcon_opnames_sel_int on subcon_opnames;
drop policy if exists so_sel on subcon_opnames;
create policy so_sel on subcon_opnames for select using (public.punya_peran(array['pm','finance','direktur']::app_role[]));
drop policy if exists so_tulis on subcon_opnames;
create policy so_tulis on subcon_opnames for all
  using (public.punya_peran(array['pm','direktur']::app_role[]))
  with check (public.punya_peran(array['pm','direktur']::app_role[]));

drop policy if exists rental_int on equipment_rentals;
drop policy if exists rental_sel on equipment_rentals;
create policy rental_sel on equipment_rentals for select using (public.is_internal());
drop policy if exists rental_tulis on equipment_rentals;
create policy rental_tulis on equipment_rentals for all
  using (public.punya_peran(array['pm','finance','direktur']::app_role[]))
  with check (public.punya_peran(array['pm','finance','direktur']::app_role[]));

-- ---------------------------------------------------------------------
-- 2. Dokumen, gudang, layanan, mutu: semua internal membaca, peran terkait menulis
-- ---------------------------------------------------------------------
drop policy if exists company_documents_all_int on company_documents;
drop policy if exists cd_tulis on company_documents;
create policy cd_tulis on company_documents for all
  using (public.punya_peran(array['hse','finance','hr','direktur']::app_role[]))
  with check (public.punya_peran(array['hse','finance','hr','direktur']::app_role[]));

drop policy if exists disnaker_reports_all_int on disnaker_reports;
drop policy if exists disnaker_tulis on disnaker_reports;
create policy disnaker_tulis on disnaker_reports for all
  using (public.punya_peran(array['hse','hr','direktur']::app_role[]))
  with check (public.punya_peran(array['hse','hr','direktur']::app_role[]));

drop policy if exists delivery_notes_all_int on delivery_notes;
drop policy if exists dn_tulis on delivery_notes;
create policy dn_tulis on delivery_notes for all
  using (public.punya_peran(array['pm','site_lead','finance','direktur']::app_role[]))
  with check (public.punya_peran(array['pm','site_lead','finance','direktur']::app_role[]));

-- Mutasi barang dibuat dari lapangan; ubah dan hapus hanya kantor.
drop policy if exists stock_mutations_all_int on stock_mutations;
drop policy if exists sm_insert on stock_mutations;
create policy sm_insert on stock_mutations for insert with check (public.is_internal() and dibuat_oleh = public.me());
drop policy if exists sm_ubah on stock_mutations;
create policy sm_ubah on stock_mutations for update using (public.punya_peran(array['pm','finance','direktur']::app_role[]));
drop policy if exists sm_hapus on stock_mutations;
create policy sm_hapus on stock_mutations for delete using (public.punya_peran(array['pm','finance','direktur']::app_role[]));

drop policy if exists service_tickets_all_int on service_tickets;
drop policy if exists st_tulis on service_tickets;
create policy st_tulis on service_tickets for all
  using (public.has_project_role(project_id, array['pm','direktur']::app_role[]))
  with check (public.has_project_role(project_id, array['pm','direktur']::app_role[]));

drop policy if exists itp_items_all_int on itp_items;
drop policy if exists itp_tulis on itp_items;
create policy itp_tulis on itp_items for all
  using (public.has_project_role(project_id, array['pm','site_lead','direktur']::app_role[]))
  with check (public.has_project_role(project_id, array['pm','site_lead','direktur']::app_role[]));

drop policy if exists plts_rep_int on plts_monthly_reports;
drop policy if exists plts_rep_sel on plts_monthly_reports;
create policy plts_rep_sel on plts_monthly_reports for select using (public.is_internal() or public.is_project_member(project_id));
drop policy if exists plts_rep_tulis on plts_monthly_reports;
create policy plts_rep_tulis on plts_monthly_reports for all
  using (public.has_project_role(project_id, array['pm','direktur']::app_role[]))
  with check (public.has_project_role(project_id, array['pm','direktur']::app_role[]));

-- Temuan mutu: anggota proyek internal boleh membuat dan menutup; hapus hanya PM/direktur.
drop policy if exists quality_findings_all_int on quality_findings;
drop policy if exists qf_insert on quality_findings;
create policy qf_insert on quality_findings for insert with check (public.is_internal_project_member(project_id));
drop policy if exists qf_ubah on quality_findings;
create policy qf_ubah on quality_findings for update using (public.is_internal_project_member(project_id));
drop policy if exists qf_hapus on quality_findings;
create policy qf_hapus on quality_findings for delete using (public.has_project_role(project_id, array['pm','direktur']::app_role[]));

-- ---------------------------------------------------------------------
-- 3. Hasil uji: diverifikasi publik lewat QR, jadi tidak boleh diubah teknisi
-- ---------------------------------------------------------------------
drop policy if exists test_records_all_int on test_records;
drop policy if exists tr_insert on test_records;
create policy tr_insert on test_records for insert
  with check (teknisi_id = public.me() and public.is_internal_project_member(project_id));
drop policy if exists tr_ubah on test_records;
create policy tr_ubah on test_records for update using (public.has_project_role(project_id, array['pm','direktur']::app_role[]));
drop policy if exists tr_hapus on test_records;
create policy tr_hapus on test_records for delete using (public.has_global_role(array['direktur']::app_role[]));

drop policy if exists test_templates_all_int on test_templates;
drop policy if exists tt_tulis on test_templates;
create policy tt_tulis on test_templates for all
  using (public.punya_peran(array['pm','direktur']::app_role[]))
  with check (public.punya_peran(array['pm','direktur']::app_role[]));

-- ---------------------------------------------------------------------
-- 4. Lapangan: alat, jendela padam, BAST, absen tim
-- ---------------------------------------------------------------------
-- Pinjam/kembali alat dari HP mengubah status; buat dan hapus hanya kantor.
drop policy if exists equipment_assets_all_int on equipment_assets;
drop policy if exists ea_ubah on equipment_assets;
create policy ea_ubah on equipment_assets for update using (public.is_internal());
drop policy if exists ea_insert on equipment_assets;
create policy ea_insert on equipment_assets for insert with check (public.punya_peran(array['pm','hse','finance','direktur']::app_role[]));
drop policy if exists ea_hapus on equipment_assets;
create policy ea_hapus on equipment_assets for delete using (public.punya_peran(array['pm','hse','finance','direktur']::app_role[]));

drop policy if exists outage_windows_all_int on outage_windows;
drop policy if exists ow_ubah on outage_windows;
create policy ow_ubah on outage_windows for update using (public.is_internal_project_member(public.site_project(site_id)));
drop policy if exists ow_insert on outage_windows;
create policy ow_insert on outage_windows for insert
  with check (public.has_project_role(public.site_project(site_id), array['pm','site_lead','hse','direktur']::app_role[]));
drop policy if exists ow_hapus on outage_windows;
create policy ow_hapus on outage_windows for delete
  using (public.has_project_role(public.site_project(site_id), array['pm','direktur']::app_role[]));

drop policy if exists bast_handovers_all_int on bast_handovers;
drop policy if exists bast_insert on bast_handovers;
create policy bast_insert on bast_handovers for insert
  with check (public.has_project_role(project_id, array['pm','site_lead','direktur']::app_role[]));
drop policy if exists bast_ubah on bast_handovers;
create policy bast_ubah on bast_handovers for update using (public.has_project_role(project_id, array['pm','direktur']::app_role[]));
drop policy if exists bast_hapus on bast_handovers;
create policy bast_hapus on bast_handovers for delete using (public.has_project_role(project_id, array['pm','direktur']::app_role[]));

drop policy if exists team_att_int on team_attendance_batches;
drop policy if exists tab_sel on team_attendance_batches;
create policy tab_sel on team_attendance_batches for select using (public.is_internal());
drop policy if exists tab_insert on team_attendance_batches;
create policy tab_insert on team_attendance_batches for insert
  with check (site_lead_id = public.me() and public.has_project_role(public.site_project(site_id), array['site_lead']::app_role[]));
drop policy if exists tab_ubah on team_attendance_batches;
create policy tab_ubah on team_attendance_batches for update using (public.has_global_role(array['hr','direktur']::app_role[]));

-- ---------------------------------------------------------------------
-- 5. Notifikasi dibuat server (service role), bukan langsung oleh pengguna
-- ---------------------------------------------------------------------
drop policy if exists notif_insert on notifications;

-- ---------------------------------------------------------------------
-- 6. Tidak ada yang menyetujui pengajuannya sendiri
-- ---------------------------------------------------------------------
drop policy if exists att_approve on attendance;
create policy att_approve on attendance for update using (
  employee_id <> public.me() and (
    public.has_global_role(array['hr','direktur']::app_role[])
    or public.has_project_role(public.site_project(site_id), array['site_lead','pm']::app_role[])
  )
);

drop policy if exists req_approve on requests;
create policy req_approve on requests for update using (
  employee_id <> public.me() and (public.has_global_role(array['hr','direktur']::app_role[]) or public.leads_employee(employee_id))
);

drop policy if exists rb_approve on reimbursements;
create policy rb_approve on reimbursements for update using (
  employee_id <> public.me() and (public.has_global_role(array['finance','direktur']::app_role[]) or public.leads_employee(employee_id))
);

-- Laporan harian diperiksa orang lain, bukan pembuatnya.
drop policy if exists dr_review on daily_reports;
create policy dr_review on daily_reports for update using (
  employee_id <> public.me()
  and public.has_project_role(public.site_project(site_id), array['site_lead','pm']::app_role[])
);
