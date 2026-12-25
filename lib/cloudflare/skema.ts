/**
 * Registri metadata skema seluruh 69 tabel Cloudflare D1 (SQLite):
 * - Konversi otomatis boolean (`true`/`false` <-> `1`/`0`), JSON/array (`JSON.parse`/`stringify`),
 *   dan normalisasi `timestamptz` ke ISO-8601 UTC (`YYYY-MM-DDTHH:mm:ss.sssZ`).
 * - Peta relasi kunci asing (many-to-one & one-to-many) untuk embed `.select("..., tabel(...)")`.
 */

export interface MetaTabel {
  pk: string | string[];
  autoUuid?: boolean;
  booleans?: string[];
  jsons?: string[];
  timestamptz?: string[];
  generated?: string[];
  audit?: boolean;
}

export interface RelasiMeta {
  target: string;
  jenis: "m2o" | "o2m";
  kolomAsal: string;
  kolomTarget: string;
}

export const SKEMA_TABEL: Record<string, MetaTabel> = {
  auth_users: {
    pk: "id",
    autoUuid: true,
    jsons: ["user_metadata"],
    timestamptz: ["created_at", "updated_at"],
  },
  auth_sessions: {
    pk: "id",
    autoUuid: true,
    booleans: ["revoked"],
    timestamptz: ["created_at"],
  },
  employees: {
    pk: "id",
    autoUuid: true,
    booleans: ["aktif"],
    timestamptz: ["persetujuan_pdp_at", "created_at", "updated_at"],
    audit: true,
  },
  projects: {
    pk: "id",
    autoUuid: true,
    jsons: ["foto"],
    timestamptz: ["created_at"],
    audit: true,
  },
  user_roles: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["created_at"],
    audit: true,
  },
  devices: {
    pk: "id",
    autoUuid: true,
    booleans: ["aktif"],
    timestamptz: ["didaftarkan"],
    audit: true,
  },
  face_templates: {
    pk: "id",
    autoUuid: true,
    jsons: ["embedding"],
    timestamptz: ["dibuat"],
  },
  sites: {
    pk: "id",
    autoUuid: true,
    audit: true,
  },
  certificates: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["created_at"],
    audit: true,
  },
  assignments: {
    pk: "id",
    autoUuid: true,
    audit: true,
  },
  attendance: {
    pk: "id",
    autoUuid: true,
    booleans: ["dalam_area", "wajah_cocok", "apd_ok", "perlu_periksa_hr", "offline"],
    timestamptz: ["waktu_server", "waktu_hp", "created_at"],
    audit: true,
  },
  apd_checks: {
    pk: "id",
    autoUuid: true,
    booleans: ["ok"],
  },
  toolbox_meetings: {
    pk: "id",
    autoUuid: true,
    booleans: ["loto_terpasang", "pembumian_terpasang"],
    jsons: ["peserta"],
    timestamptz: ["created_at"],
  },
  work_permits: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["mulai", "selesai"],
    audit: true,
  },
  sos_events: {
    pk: "id",
    autoUuid: true,
    jsons: ["penerima"],
    timestamptz: ["waktu"],
  },
  incidents: {
    pk: "id",
    autoUuid: true,
    booleans: ["cedera"],
    jsons: ["foto_url"],
    timestamptz: ["created_at"],
    audit: true,
  },
  daily_reports: {
    pk: "id",
    autoUuid: true,
    jsons: ["foto_sebelum", "foto_progres", "foto_sesudah"],
    timestamptz: ["created_at"],
    audit: true,
  },
  requests: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["mulai", "selesai", "created_at"],
    audit: true,
  },
  approvals: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["waktu"],
    audit: true,
  },
  payroll_periods: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["dikunci_at"],
    audit: true,
  },
  audit_log: {
    pk: "id",
    autoUuid: false,
    jsons: ["data_lama", "data_baru"],
    timestamptz: ["waktu"],
  },
  employee_pins: {
    pk: "employee_id",
    autoUuid: false,
    timestamptz: ["diperbarui"],
    audit: true,
  },
  location_anomalies: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["waktu_server"],
    audit: true,
  },
  fit_to_work_checks: {
    pk: "id",
    autoUuid: true,
    booleans: ["tidur_cukup", "tidak_sakit", "tidak_obat_kantuk", "siap_ketinggian", "perlu_perhatian_hse"],
    generated: ["perlu_perhatian_hse"],
    timestamptz: ["created_at"],
  },
  notifications: {
    pk: "id",
    autoUuid: true,
    booleans: ["dibaca"],
    timestamptz: ["created_at"],
  },
  role_permissions: {
    pk: ["hak", "role"],
    autoUuid: false,
    booleans: ["diizinkan"],
    timestamptz: ["updated_at"],
    audit: true,
  },
  test_templates: {
    pk: "id",
    autoUuid: true,
    jsons: ["kolom"],
    timestamptz: ["created_at"],
  },
  test_records: {
    pk: "id",
    autoUuid: true,
    booleans: ["lulus"],
    jsons: ["hasil_json"],
    timestamptz: ["created_at", "ditinjau_at"],
  },
  itp_items: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["saksi_jadwal"],
  },
  bast_handovers: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["diajukan_at", "ditandatangani_at", "revisi_at"],
  },
  profil_perusahaan: {
    pk: "id",
    autoUuid: false,
    booleans: ["id"],
    timestamptz: ["updated_at"],
  },
  kontrak_klien: {
    pk: "id",
    autoUuid: true,
    booleans: ["langsung"],
    timestamptz: ["created_at"],
  },
  kontrak_item: {
    pk: "id",
    autoUuid: true,
  },
  invoices: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["batal_at", "created_at"],
  },
  arsip_dokumen: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["created_at"],
  },
  outage_windows: {
    pk: "id",
    autoUuid: true,
    booleans: ["siap_energize"],
    jsons: ["cek_orang_1", "cek_orang_2"],
    timestamptz: ["batas_padam", "dilaporkan_at"],
  },
  quality_findings: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["created_at"],
  },
  quotations: {
    pk: "id",
    autoUuid: true,
    booleans: ["perlu_direktur"],
    generated: ["perlu_direktur"],
    jsons: ["rincian"],
    timestamptz: ["created_at", "dikirim_at", "rab_at"],
  },
  prospects: {
    pk: "id",
    autoUuid: true,
    jsons: ["detail"],
    timestamptz: ["created_at"],
  },
  equipment_assets: {
    pk: "id",
    autoUuid: true,
  },
  stock_mutations: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["created_at"],
  },
  delivery_notes: {
    pk: "id",
    autoUuid: true,
    jsons: ["rincian"],
    timestamptz: ["created_at"],
  },
  purchase_orders: {
    pk: "id",
    autoUuid: true,
    booleans: ["perlu_direktur"],
    generated: ["perlu_direktur"],
    jsons: ["rincian"],
    timestamptz: ["created_at"],
  },
  vendor_bills: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["created_at"],
  },
  subcon_opnames: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["created_at"],
  },
  company_documents: {
    pk: "id",
    autoUuid: true,
  },
  service_tickets: {
    pk: "id",
    autoUuid: true,
    jsons: ["foto"],
    booleans: ["eskalasi_pm"],
    timestamptz: ["batas_respons", "created_at"],
  },
  disnaker_reports: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["batas_lapor", "created_at"],
  },
  bank_transactions: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["created_at"],
  },
  job_openings: {
    pk: "id",
    autoUuid: true,
    booleans: ["syarat_ak3", "aktif"],
    timestamptz: ["created_at"],
  },
  daily_worker_applications: {
    pk: "id",
    autoUuid: true,
    booleans: ["punya_ak3"],
    timestamptz: ["created_at"],
  },
  plts_monthly_reports: {
    pk: "id",
    autoUuid: true,
    generated: ["penghematan_rp", "co2_ton"],
    timestamptz: ["dikirim_at"],
  },
  equipment_rentals: {
    pk: "id",
    autoUuid: true,
  },
  team_attendance_batches: {
    pk: "id",
    autoUuid: true,
    booleans: ["ditandai_hr"],
    jsons: ["peserta_ids"],
    timestamptz: ["waktu_hp", "waktu_server"],
  },
  hp_kiriman: {
    pk: "id_klien",
    autoUuid: false,
    jsons: ["hasil"],
    timestamptz: ["created_at"],
  },
  inspections: {
    pk: "id",
    autoUuid: true,
    jsons: ["butir", "foto_url"],
    timestamptz: ["created_at"],
    audit: true,
  },
  timesheets: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["created_at"],
    audit: true,
  },
  roof_surveys: {
    pk: "id",
    autoUuid: true,
    jsons: ["foto_url"],
    timestamptz: ["created_at"],
  },
  reimbursements: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["created_at"],
    audit: true,
  },
  equipment_handovers: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["waktu"],
  },
  nomor_dokumen_urut: {
    pk: ["awalan", "periode"],
    autoUuid: false,
  },
  salary_components: {
    pk: "employee_id",
    autoUuid: false,
    timestamptz: ["diperbarui"],
    audit: true,
  },
  jurnal_manual: { pk: "id", autoUuid: true, jsons: ["baris"], timestamptz: ["created_at"], audit: true },
  buku_tutup: { pk: "bulan", autoUuid: false, jsons: ["isi"], timestamptz: ["ditutup_at"] },
  aset_tetap: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  pajak_potong: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  pajak_lapor: { pk: "id", autoUuid: true, timestamptz: ["diperbarui"], audit: true },
  pajak_tahunan: { pk: "tahun", autoUuid: false, timestamptz: ["diperbarui"], audit: true },
  bpjs_peserta: { pk: "employee_id", autoUuid: false, booleans: ["kes"], timestamptz: ["diperbarui"], audit: true },
  hak_gaji: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  gaji_awal: { pk: "employee_id", autoUuid: false, audit: true },
  payroll_lines: {
    pk: "id",
    autoUuid: true,
    audit: true,
  },
  payroll_line_sites: {
    pk: "id",
    autoUuid: true,
  },
  tarif_site: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["diperbarui"],
    audit: true,
  },
  absen_manual: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["created_at"],
    audit: true,
  },
  kasbon: {
    pk: "id",
    autoUuid: true,
    timestamptz: ["diputus_at", "created_at"],
    audit: true,
  },
  kasbon_potongan: {
    pk: ["kasbon_id", "period_id"],
    autoUuid: false,
  },
  dana_operasional: {
    pk: "id",
    autoUuid: true,
    jsons: ["rincian"],
    timestamptz: ["diputus_at", "dicairkan_at", "selesai_at", "created_at"],
    audit: true,
  },
  // --- 0016 barang, stok, dan perubahan kontrak ---
  stok_barang: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  stok_mutasi: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  po_terima: { pk: "id", autoUuid: true, booleans: ["ke_gudang"], timestamptz: ["created_at"], audit: true },
  kontrak_ubah: { pk: "id", autoUuid: true, jsons: ["rincian"], timestamptz: ["ditandatangani_at", "created_at"], audit: true },
  vendor_nilai: { pk: "id", autoUuid: true, timestamptz: ["created_at"] },
  klien_nilai: { pk: "id", autoUuid: true, timestamptz: ["created_at"] },
  surat_karyawan: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  // --- 0002 fitur lanjutan ---
  project_tasks: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  project_budget: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  meeting_minutes: { pk: "id", autoUuid: true, timestamptz: ["created_at"] },
  project_risks: { pk: "id", autoUuid: true, timestamptz: ["created_at"] },
  project_documents: { pk: "id", autoUuid: true, booleans: ["tampil_klien"], timestamptz: ["created_at"] },
  material_requests: { pk: "id", autoUuid: true, jsons: ["barang"], timestamptz: ["created_at"], audit: true },
  vendor_quotes: { pk: "id", autoUuid: true, booleans: ["dipilih"], jsons: ["rincian"], timestamptz: ["created_at"] },
  vehicles: { pk: "id", autoUuid: true, timestamptz: ["created_at"] },
  vehicle_logs: { pk: "id", autoUuid: true, timestamptz: ["created_at"] },
  guarantees: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  letter_numbers: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  maintenance_plans: { pk: "id", autoUuid: true, booleans: ["aktif"], timestamptz: ["created_at"] },
  client_assets: { pk: "id", autoUuid: true, timestamptz: ["created_at"] },
  asset_tests: { pk: ["asset_id", "test_record_id"], autoUuid: false },
  weekly_reports: { pk: ["project_id", "minggu"], autoUuid: false, timestamptz: ["dibuat_at"] },
  trainings: { pk: "id", autoUuid: true, timestamptz: ["created_at"] },
  performance_reviews: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  announcements: { pk: "id", autoUuid: true, booleans: ["penting"], timestamptz: ["created_at"] },
  tenders: { pk: "id", autoUuid: true, timestamptz: ["created_at"] },
  weekly_summaries: { pk: "minggu", autoUuid: false, jsons: ["isi"], timestamptz: ["dibuat_at"] },
  galat_log: { pk: "kunci", autoUuid: false, booleans: ["selesai"], timestamptz: ["pertama", "terakhir"] },
  daily_summaries: { pk: "tanggal", autoUuid: false, jsons: ["isi"], timestamptz: ["dibuat_at"] },
  employee_totp: { pk: "employee_id", autoUuid: false, jsons: ["kode_cadangan"], booleans: ["aktif"], timestamptz: ["created_at"], audit: true },
  investors: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  investor_deposits: { pk: "id", autoUuid: true, timestamptz: ["diputus_at", "created_at"], audit: true },
  investor_allocations: { pk: "id", autoUuid: true, timestamptz: ["diputus_at", "created_at"], audit: true },
  investor_payouts: { pk: "id", autoUuid: true, timestamptz: ["diputus_at", "created_at"], audit: true },
  investor_moves: { pk: "id", autoUuid: true, timestamptz: ["diputus_at", "investor_at", "created_at"], audit: true },
  investor_questions: { pk: "id", autoUuid: true, timestamptz: ["dijawab_at", "created_at"], audit: true },
  investor_news: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  investor_fund_use: { pk: "id", autoUuid: true, timestamptz: ["created_at"], audit: true },
  investor_project_hidden: { pk: "project_id", autoUuid: false, timestamptz: ["created_at"], audit: true },
  site_content: { pk: "kunci", autoUuid: false, jsons: ["nilai"], timestamptz: ["updated_at"], audit: true },
  site_isi: { pk: "id", autoUuid: true, booleans: ["tampil"], timestamptz: ["created_at"], audit: true },
  site_projects: { pk: "id", autoUuid: true, jsons: ["tags"], booleans: ["tampil", "sorotan"], timestamptz: ["created_at"], audit: true },
};

/** Peta relasi tabel asal -> nama relasi PostgREST -> definisi join. */
export const RELASI_TABEL: Record<string, Record<string, RelasiMeta>> = {
  employees: {
    user_roles: { target: "user_roles", jenis: "o2m", kolomAsal: "id", kolomTarget: "employee_id" },
    devices: { target: "devices", jenis: "o2m", kolomAsal: "id", kolomTarget: "employee_id" },
    certificates: { target: "certificates", jenis: "o2m", kolomAsal: "id", kolomTarget: "employee_id" },
    assignments: { target: "assignments", jenis: "o2m", kolomAsal: "id", kolomTarget: "employee_id" },
  },
  sites: {
    projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" },
  },
  projects: {
    sites: { target: "sites", jenis: "o2m", kolomAsal: "id", kolomTarget: "project_id" },
  },
  user_roles: {
    employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" },
    projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" },
  },
  assignments: {
    sites: { target: "sites", jenis: "m2o", kolomAsal: "site_id", kolomTarget: "id" },
    employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" },
  },
  attendance: {
    employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" },
    sites: { target: "sites", jenis: "m2o", kolomAsal: "site_id", kolomTarget: "id" },
  },
  daily_reports: {
    employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" },
    "employees!daily_reports_employee_id_fkey": {
      target: "employees",
      jenis: "m2o",
      kolomAsal: "employee_id",
      kolomTarget: "id",
    },
    sites: { target: "sites", jenis: "m2o", kolomAsal: "site_id", kolomTarget: "id" },
  },
  requests: {
    employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" },
  },
  reimbursements: {
    employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" },
    projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" },
  },
  test_records: {
    sites: { target: "sites", jenis: "m2o", kolomAsal: "site_id", kolomTarget: "id" },
    projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" },
    test_templates: { target: "test_templates", jenis: "m2o", kolomAsal: "template_id", kolomTarget: "id" },
  },
  outage_windows: {
    sites: { target: "sites", jenis: "m2o", kolomAsal: "site_id", kolomTarget: "id" },
  },
  equipment_rentals: {
    equipment_assets: { target: "equipment_assets", jenis: "m2o", kolomAsal: "asset_id", kolomTarget: "id" },
  },
  invoices: {
    projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" },
    kontrak_klien: { target: "kontrak_klien", jenis: "m2o", kolomAsal: "kontrak_id", kolomTarget: "id" },
    bast_handovers: { target: "bast_handovers", jenis: "m2o", kolomAsal: "bast_id", kolomTarget: "id" },
  },
  purchase_orders: {
    projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" },
    po_terima: { target: "po_terima", jenis: "o2m", kolomAsal: "id", kolomTarget: "po_id" },
  },
  kontrak_klien: {
    projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" },
    kontrak_item: { target: "kontrak_item", jenis: "o2m", kolomAsal: "id", kolomTarget: "kontrak_id" },
    kontrak_ubah: { target: "kontrak_ubah", jenis: "o2m", kolomAsal: "id", kolomTarget: "kontrak_id" },
    invoices: { target: "invoices", jenis: "o2m", kolomAsal: "id", kolomTarget: "kontrak_id" },
  },
  arsip_dokumen: {
    kontrak_klien: { target: "kontrak_klien", jenis: "m2o", kolomAsal: "kontrak_id", kolomTarget: "id" },
    invoices: { target: "invoices", jenis: "m2o", kolomAsal: "invoice_id", kolomTarget: "id" },
    projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" },
  },
  payroll_lines: {
    employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" },
    "employees!payroll_lines_employee_id_fkey": {
      target: "employees",
      jenis: "m2o",
      kolomAsal: "employee_id",
      kolomTarget: "id",
    },
    payroll_periods: { target: "payroll_periods", jenis: "m2o", kolomAsal: "period_id", kolomTarget: "id" },
  },
  payroll_periods: {
    payroll_lines: { target: "payroll_lines", jenis: "o2m", kolomAsal: "id", kolomTarget: "period_id" },
  },
  payroll_line_sites: {
    sites: { target: "sites", jenis: "m2o", kolomAsal: "site_id", kolomTarget: "id" },
    payroll_lines: { target: "payroll_lines", jenis: "m2o", kolomAsal: "line_id", kolomTarget: "id" },
  },
};

// Relasi tabel 0002 (digabung ke RELASI_TABEL di bawah).
const RELASI_0002: Record<string, Record<string, RelasiMeta>> = {
  material_requests: {
    projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" },
    sites: { target: "sites", jenis: "m2o", kolomAsal: "site_id", kolomTarget: "id" },
    employees: { target: "employees", jenis: "m2o", kolomAsal: "diminta_oleh", kolomTarget: "id" },
    vendor_quotes: { target: "vendor_quotes", jenis: "o2m", kolomAsal: "id", kolomTarget: "request_id" },
  },
  vehicle_logs: {
    vehicles: { target: "vehicles", jenis: "m2o", kolomAsal: "vehicle_id", kolomTarget: "id" },
    employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" },
    projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" },
  },
  vehicles: { employees: { target: "employees", jenis: "m2o", kolomAsal: "dipegang_oleh", kolomTarget: "id" } },
  guarantees: { projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" } },
  letter_numbers: { projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" } },
  salary_components: { employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" } },
  project_tasks: { projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" } },
  maintenance_plans: { projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" } },
  client_assets: { projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" } },
  trainings: { employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" } },
  certificates: { employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" } },
  performance_reviews: { employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" } },
  announcements: { projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" } },
  investors: { employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" } },
  quotations: { projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" } },
  stok_mutasi: {
    stok_barang: { target: "stok_barang", jenis: "m2o", kolomAsal: "stok_id", kolomTarget: "id" },
    projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" },
    delivery_notes: { target: "delivery_notes", jenis: "m2o", kolomAsal: "surat_jalan_id", kolomTarget: "id" },
    po_terima: { target: "po_terima", jenis: "m2o", kolomAsal: "po_terima_id", kolomTarget: "id" },
    employees: { target: "employees", jenis: "m2o", kolomAsal: "dibuat_oleh", kolomTarget: "id" },
  },
  stok_barang: { stok_mutasi: { target: "stok_mutasi", jenis: "o2m", kolomAsal: "id", kolomTarget: "stok_id" } },
  po_terima: {
    purchase_orders: { target: "purchase_orders", jenis: "m2o", kolomAsal: "po_id", kolomTarget: "id" },
    employees: { target: "employees", jenis: "m2o", kolomAsal: "dibuat_oleh", kolomTarget: "id" },
  },
  kontrak_ubah: { kontrak_klien: { target: "kontrak_klien", jenis: "m2o", kolomAsal: "kontrak_id", kolomTarget: "id" } },
  klien_nilai: {
    projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" },
    bast_handovers: { target: "bast_handovers", jenis: "m2o", kolomAsal: "bast_id", kolomTarget: "id" },
  },
  surat_karyawan: { employees: { target: "employees", jenis: "m2o", kolomAsal: "employee_id", kolomTarget: "id" } },
  delivery_notes: { projects: { target: "projects", jenis: "m2o", kolomAsal: "project_id", kolomTarget: "id" } },
  asset_tests: { test_records: { target: "test_records", jenis: "m2o", kolomAsal: "test_record_id", kolomTarget: "id" } },
};
Object.assign(RELASI_TABEL, RELASI_0002);

export function cariRelasi(tabelAsal: string, kunciRelasi: string): RelasiMeta | null {
  const peta = RELASI_TABEL[tabelAsal];
  if (!peta) return null;
  if (peta[kunciRelasi]) return peta[kunciRelasi];
  const dasar = kunciRelasi.split("!")[0];
  return peta[dasar] ?? null;
}

/** Normalisasi string ISO dengan offset (mis. `+07:00`) menjadi ISO-8601 UTC kanonis 24 karakter. */
export function normalisasiIsoUtc(nilai: unknown): unknown {
  if (typeof nilai !== "string" || !nilai) return nilai;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(nilai)) return nilai;
  const ms = Date.parse(nilai);
  if (!Number.isFinite(ms)) return nilai;
  return new Date(ms).toISOString();
}

/** Konversi nilai JS ke parameter bind SQLite sesuai tipe kolom tabel. */
export function keNilaiSqlite(tabel: string, kolom: string, nilai: unknown): unknown {
  if (nilai === undefined || nilai === null) return null;
  const meta = SKEMA_TABEL[tabel];
  if (meta?.booleans?.includes(kolom)) {
    return nilai ? 1 : 0;
  }
  if (meta?.jsons?.includes(kolom)) {
    return typeof nilai === "string" ? nilai : JSON.stringify(nilai);
  }
  if (meta?.timestamptz?.includes(kolom)) {
    return normalisasiIsoUtc(nilai);
  }
  if (typeof nilai === "boolean") return nilai ? 1 : 0;
  if (typeof nilai === "object") return JSON.stringify(nilai);
  return nilai;
}

/** Konversi satu baris mentah dari SQLite kembali ke bentuk JS (boolean `true`/`false` & objek/array JSON). */
export function hidrasiBaris(tabel: string, baris: Record<string, unknown>): Record<string, unknown> {
  const meta = SKEMA_TABEL[tabel];
  if (!meta) return baris;
  const hasil: Record<string, unknown> = { ...baris };
  if (meta.booleans) {
    for (const k of meta.booleans) {
      if (k in hasil && hasil[k] !== null && hasil[k] !== undefined) {
        hasil[k] = Boolean(Number(hasil[k]));
      }
    }
  }
  if (meta.jsons) {
    for (const k of meta.jsons) {
      if (k in hasil && typeof hasil[k] === "string") {
        try {
          hasil[k] = JSON.parse(hasil[k] as string);
        } catch {
          // Biarkan string asli jika bukan JSON valid
        }
      }
    }
  }
  return hasil;
}
