-- Kepesertaan BPJS per orang (bisa dinyalakan dan dimatikan) serta iuran bagian perusahaan.
CREATE TABLE IF NOT EXISTS bpjs_peserta (
  employee_id TEXT PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,
  tk_program  TEXT NOT NULL DEFAULT 'tidak' CHECK (tk_program IN ('tidak', 'jkk_jkm', 'jht', 'lengkap')),
  kes         INTEGER NOT NULL DEFAULT 0,
  upah        INTEGER NOT NULL DEFAULT 0 CHECK (upah >= 0),
  diperbarui  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
-- Isi awal dari nomor dan persen potongan yang sudah ada; tanpa nomor berarti belum ikut.
INSERT OR IGNORE INTO bpjs_peserta (employee_id, tk_program, kes)
SELECT e.id,
  CASE WHEN trim(coalesce(e.bpjs_tk, '')) = '' THEN 'tidak' WHEN coalesce(s.bpjs_persen_karyawan, 4) >= 3 THEN 'lengkap' WHEN coalesce(s.bpjs_persen_karyawan, 4) >= 2 THEN 'jht' ELSE 'tidak' END,
  CASE WHEN trim(coalesce(e.bpjs_kes, '')) <> '' AND (coalesce(s.bpjs_persen_karyawan, 4) >= 4 OR coalesce(s.bpjs_persen_karyawan, 4) = 1) THEN 1 ELSE 0 END
FROM employees e LEFT JOIN salary_components s ON s.employee_id = e.id WHERE e.jenis = 'internal';
ALTER TABLE profil_perusahaan ADD COLUMN bpjs_jkk_persen REAL;
ALTER TABLE profil_perusahaan ADD COLUMN bpjs_batas_jp INTEGER NOT NULL DEFAULT 11086300;
ALTER TABLE profil_perusahaan ADD COLUMN bpjs_batas_kes INTEGER NOT NULL DEFAULT 12000000;
ALTER TABLE profil_perusahaan ADD COLUMN bpjs_upah_min INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payroll_lines ADD COLUMN bpjs_dasar INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payroll_lines ADD COLUMN bpjs_jht INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payroll_lines ADD COLUMN bpjs_jp INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payroll_lines ADD COLUMN bpjs_kes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payroll_lines ADD COLUMN bpjs_jht_p INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payroll_lines ADD COLUMN bpjs_jp_p INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payroll_lines ADD COLUMN bpjs_kes_p INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payroll_lines ADD COLUMN bpjs_jkk_p INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payroll_lines ADD COLUMN bpjs_jkm_p INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payroll_line_sites ADD COLUMN bpjs INTEGER NOT NULL DEFAULT 0;
