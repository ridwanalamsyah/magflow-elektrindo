import type { Peran } from "../peran.ts";

/**
 * Konteks aktor untuk penegakan kontrol akses baris (pengganti Row-Level Security PostgreSQL)
 * ketika query dijalankan melalui client berlingkup pengguna (`ctx.sb`).
 * Client `admin` melewatkan filter ini karena sudah diotorisasi secara eksplisit di route handler.
 */
export interface KonteksAktor {
  employeeId: string;
  jenis: "internal" | "klien";
  peran: { role: Peran; project_id: string | null }[];
}

export interface KlausaAkses {
  sql: string;
  params: unknown[];
}

export function adaPeranGlobal(aktor: KonteksAktor, daftar: Peran[]): boolean {
  return aktor.peran.some((p) => p.project_id === null && daftar.includes(p.role));
}

export function adaPeran(aktor: KonteksAktor, daftar: Peran[], projectId?: string | null): boolean {
  return aktor.peran.some(
    (p) =>
      daftar.includes(p.role) &&
      (p.project_id === null || projectId === undefined || p.project_id === projectId),
  );
}

export function isOffice(aktor: KonteksAktor): boolean {
  return adaPeranGlobal(aktor, ["direktur", "hr", "finance"]);
}

function daftarProyekPeran(aktor: KonteksAktor, daftar: Peran[]): string[] {
  return [...new Set(aktor.peran.filter((p) => p.project_id && daftar.includes(p.role)).map((p) => p.project_id as string))];
}

function semuaProyekPeran(aktor: KonteksAktor, kecualikanKlien = false): string[] {
  return [
    ...new Set(
      aktor.peran
        .filter((p) => p.project_id && (!kecualikanKlien || p.role !== "klien"))
        .map((p) => p.project_id as string),
    ),
  ];
}

function ekspresiIn(kolom: string, nilai: string[]): KlausaAkses {
  if (nilai.length === 0) return { sql: "0 = 1", params: [] };
  return {
    sql: `${kolom} IN (${nilai.map(() => "?").join(", ")})`,
    params: [...nilai],
  };
}

/** Subquery SQL: karyawan `kolomEmp` pernah ditugaskan ke site dari proyek yang dipimpin aktor. */
function klausaLeadsEmployee(aktor: KonteksAktor, kolomEmp: string): KlausaAkses {
  if (adaPeranGlobal(aktor, ["site_lead", "hse", "pm", "direktur"])) {
    return { sql: "1 = 1", params: [] };
  }
  const proyek = daftarProyekPeran(aktor, ["site_lead", "hse", "pm", "direktur"]);
  if (proyek.length === 0) return { sql: "0 = 1", params: [] };
  return {
    sql: `EXISTS (SELECT 1 FROM assignments _a JOIN sites _s ON _s.id = _a.site_id WHERE _a.employee_id = ${kolomEmp} AND _s.project_id IN (${proyek.map(() => "?").join(", ")}))`,
    params: proyek,
  };
}

/** Subquery SQL: proyek `kolomProj` dapat dilihat anggota proyek (termasuk penugasan aktif). */
function klausaAnggotaProyek(aktor: KonteksAktor, kolomProj: string, kecualikanKlien: boolean): KlausaAkses {
  if (isOffice(aktor)) return { sql: "1 = 1", params: [] };
  if (kecualikanKlien && aktor.jenis !== "internal") return { sql: "0 = 1", params: [] };

  const bagian: string[] = [];
  const params: unknown[] = [];

  const proyekPeran = semuaProyekPeran(aktor, kecualikanKlien);
  if (proyekPeran.length > 0) {
    bagian.push(`${kolomProj} IN (${proyekPeran.map(() => "?").join(", ")})`);
    params.push(...proyekPeran);
  }

  bagian.push(
    `EXISTS (SELECT 1 FROM assignments _a JOIN sites _s ON _s.id = _a.site_id WHERE _a.employee_id = ? AND _s.project_id = ${kolomProj} AND (_a.tanggal_selesai IS NULL OR _a.tanggal_selesai >= date('now', '+7 hours')))`,
  );
  params.push(aktor.employeeId);

  return { sql: `(${bagian.join(" OR ")})`, params };
}

/** Subquery SQL: site `kolomSite` berada pada proyek di mana aktor memegang salah satu `peran`. */
function klausaPeranSite(aktor: KonteksAktor, kolomSite: string, peran: Peran[]): KlausaAkses {
  if (adaPeranGlobal(aktor, peran)) return { sql: "1 = 1", params: [] };
  const proyek = daftarProyekPeran(aktor, peran);
  if (proyek.length === 0) return { sql: "0 = 1", params: [] };
  return {
    sql: `${kolomSite} IN (SELECT id FROM sites WHERE project_id IN (${proyek.map(() => "?").join(", ")}))`,
    params: proyek,
  };
}

/** Subquery SQL: site `kolomSite` berada pada proyek yang aktor ikuti. */
function klausaAnggotaSite(aktor: KonteksAktor, kolomSite: string, kecualikanKlien: boolean): KlausaAkses {
  if (isOffice(aktor)) return { sql: "1 = 1", params: [] };
  const sub = klausaAnggotaProyek(aktor, "_st.project_id", kecualikanKlien);
  return {
    sql: `EXISTS (SELECT 1 FROM sites _st WHERE _st.id = ${kolomSite} AND ${sub.sql})`,
    params: sub.params,
  };
}

/**
 * Menghasilkan klausa `WHERE` keamanan untuk pembacaan (`SELECT`) pada `ctx.sb`.
 * Mengembalikan `null` bila aktor punya akses penuh ke tabel tersebut.
 */
export function filterBacaTabel(tabel: string, aktor: KonteksAktor | null): KlausaAkses | null {
  // Tanpa sesi (anonim): hanya tabel publik tertentu yang terbuka.
  if (!aktor) {
    if (tabel === "job_openings") return { sql: "aktif = 1", params: [] };
    return { sql: "0 = 1", params: [] };
  }

  const internal = aktor.jenis === "internal";
  const me = aktor.employeeId;

  switch (tabel) {
    case "employee_pins":
    case "hp_kiriman":
    case "nomor_dokumen_urut":
    case "auth_users":
    case "auth_sessions":
    case "employee_totp":
      return { sql: "0 = 1", params: [] };

    // Fitur lanjutan (0002): data uang dan kontrak hanya untuk PM/finance/direktur.
    case "project_budget":
    case "guarantees":
    case "tenders":
    case "maintenance_plans":
    case "vendor_quotes":
    case "kontrak_ubah":
    case "vendor_nilai":
      return internal && adaPeran(aktor, ["pm", "finance", "direktur"]) ? null : { sql: "0 = 1", params: [] };

    // Data investor: finance dan direktur saja. Portal Investor membaca lewat lib/server/investor.ts.
    case "jurnal_manual":
    case "buku_tutup":
    case "aset_tetap":
    case "pajak_potong":
    case "pajak_lapor":
    case "pajak_tahunan":
    case "investors":
    case "investor_deposits":
    case "investor_allocations":
    case "investor_moves":
    case "investor_payouts":
    case "investor_questions":
    case "investor_news":
    case "investor_fund_use":
    case "investor_project_hidden":
      return internal && adaPeranGlobal(aktor, ["finance", "direktur"]) ? null : { sql: "0 = 1", params: [] };

    case "weekly_summaries":
    case "galat_log":
      return internal && adaPeranGlobal(aktor, ["direktur"]) ? null : { sql: "0 = 1", params: [] };

    case "daily_summaries":
      return internal && adaPeranGlobal(aktor, ["direktur", "finance", "hr"]) ? null : { sql: "0 = 1", params: [] };

    case "performance_reviews":
      if (!internal) return { sql: "0 = 1", params: [] };
      if (adaPeranGlobal(aktor, ["hr", "direktur"]) || adaPeran(aktor, ["pm"])) return null;
      return { sql: "employee_id = ?", params: [me] };

    case "trainings":
      if (!internal) return { sql: "0 = 1", params: [] };
      if (adaPeranGlobal(aktor, ["hr", "direktur"]) || adaPeran(aktor, ["hse", "pm"])) return null;
      return { sql: "employee_id = ?", params: [me] };

    case "material_requests":
      if (!internal) return { sql: "0 = 1", params: [] };
      if (adaPeran(aktor, ["pm", "finance", "direktur", "site_lead", "hse"])) return null;
      return { sql: "diminta_oleh = ?", params: [me] };

    case "employees": {
      if (isOffice(aktor)) return null;
      const leads = klausaLeadsEmployee(aktor, "employees.id");
      return { sql: `(employees.id = ? OR ${leads.sql})`, params: [me, ...leads.params] };
    }

    case "user_roles":
      if (adaPeranGlobal(aktor, ["hr", "direktur"])) return null;
      return { sql: "employee_id = ?", params: [me] };

    case "devices":
      if (adaPeranGlobal(aktor, ["hr", "direktur"])) return null;
      return { sql: "employee_id = ?", params: [me] };

    case "face_templates":
    case "notifications":
      return { sql: "employee_id = ?", params: [me] };

    case "certificates": {
      if (isOffice(aktor)) return null;
      const leads = klausaLeadsEmployee(aktor, "certificates.employee_id");
      return { sql: `(certificates.employee_id = ? OR ${leads.sql})`, params: [me, ...leads.params] };
    }

    case "audit_log":
      return adaPeranGlobal(aktor, ["hr", "direktur"]) ? null : { sql: "0 = 1", params: [] };

    case "projects":
      return klausaAnggotaProyek(aktor, "projects.id", false);

    case "sites":
      return klausaAnggotaProyek(aktor, "sites.project_id", false);

    case "assignments":
    case "attendance":
    case "daily_reports": {
      if (isOffice(aktor)) return null;
      const ps = klausaPeranSite(aktor, `${tabel}.site_id`, ["site_lead", "hse", "pm"]);
      return { sql: `(${tabel}.employee_id = ? OR ${ps.sql})`, params: [me, ...ps.params] };
    }

    case "absen_manual": {
      if (isOffice(aktor)) return null;
      const ps = klausaPeranSite(aktor, "absen_manual.site_id", ["site_lead", "pm"]);
      return { sql: `(absen_manual.employee_id = ? OR ${ps.sql})`, params: [me, ...ps.params] };
    }

    case "fit_to_work_checks": {
      if (isOffice(aktor)) return null;
      const ps = klausaPeranSite(aktor, "fit_to_work_checks.site_id", ["hse", "site_lead", "pm"]);
      return { sql: `(fit_to_work_checks.employee_id = ? OR ${ps.sql})`, params: [me, ...ps.params] };
    }

    case "apd_checks": {
      if (isOffice(aktor)) return null;
      const ps = klausaPeranSite(aktor, "_at.site_id", ["site_lead", "hse", "pm"]);
      return {
        sql: `EXISTS (SELECT 1 FROM attendance _at WHERE _at.id = apd_checks.attendance_id AND (_at.employee_id = ? OR ${ps.sql}))`,
        params: [me, ...ps.params],
      };
    }

    case "location_anomalies":
    case "requests":
    case "reimbursements":
    case "kasbon": {
      if (isOffice(aktor)) return null;
      const leads = klausaLeadsEmployee(aktor, `${tabel}.employee_id`);
      return { sql: `(${tabel}.employee_id = ? OR ${leads.sql})`, params: [me, ...leads.params] };
    }

    case "kasbon_potongan": {
      if (adaPeranGlobal(aktor, ["hr", "finance", "direktur"])) return null;
      return {
        sql: "EXISTS (SELECT 1 FROM kasbon _k WHERE _k.id = kasbon_potongan.kasbon_id AND _k.employee_id = ?)",
        params: [me],
      };
    }

    case "dana_operasional": {
      if (isOffice(aktor)) return null;
      const ps = klausaPeranSite(aktor, "dana_operasional.site_id", ["site_lead", "pm"]);
      return { sql: `(dana_operasional.diajukan_oleh = ? OR ${ps.sql})`, params: [me, ...ps.params] };
    }

    case "toolbox_meetings":
    case "work_permits":
    case "incidents":
    case "inspections":
      return klausaAnggotaSite(aktor, `${tabel}.site_id`, true);

    case "timesheets":
      return klausaAnggotaSite(aktor, "timesheets.site_id", false);

    case "sos_events": {
      if (adaPeranGlobal(aktor, ["direktur"])) return null;
      return {
        sql: `(sos_events.employee_id = ? OR EXISTS (SELECT 1 FROM json_each(sos_events.penerima) WHERE value = ?))`,
        params: [me, me],
      };
    }

    case "salary_components":
    case "bpjs_peserta":
    case "hak_gaji":
    case "gaji_awal":
    case "payroll_lines":
      if (adaPeranGlobal(aktor, ["hr", "finance", "direktur"])) return null;
      return { sql: "employee_id = ?", params: [me] };

    case "payroll_line_sites":
      if (adaPeranGlobal(aktor, ["hr", "finance", "direktur"])) return null;
      return {
        sql: "EXISTS (SELECT 1 FROM payroll_lines _pl WHERE _pl.id = payroll_line_sites.line_id AND _pl.employee_id = ?)",
        params: [me],
      };

    case "surat_karyawan":
      return internal && adaPeranGlobal(aktor, ["hr", "direktur"]) ? null : { sql: "employee_id = ?", params: [me] };

    case "tarif_site":
      return adaPeranGlobal(aktor, ["hr", "finance", "direktur"]) ? null : { sql: "0 = 1", params: [] };

    case "payroll_periods":
      if (isOffice(aktor)) return null;
      return internal ? { sql: "status = 'dikunci'", params: [] } : { sql: "0 = 1", params: [] };

    case "approvals":
      if (adaPeranGlobal(aktor, ["hr", "direktur"])) return null;
      return { sql: "penyetuju_id = ?", params: [me] };

    case "bast_handovers":
    case "plts_monthly_reports":
      if (internal) return null;
      return klausaAnggotaProyek(aktor, `${tabel}.project_id`, false);

    case "invoices":
      if (adaPeran(aktor, ["pm", "finance", "direktur"])) return null;
      return klausaAnggotaProyek(aktor, "invoices.project_id", false);

    case "profil_perusahaan":
      return adaPeran(aktor, ["pm", "finance", "direktur", "hr"]) ? null : { sql: "0 = 1", params: [] };

    case "kontrak_klien":
    case "kontrak_item":
    case "arsip_dokumen":
    case "quotations":
    case "purchase_orders":
    case "vendor_bills":
    case "subcon_opnames":
      return adaPeran(aktor, ["pm", "finance", "direktur"]) ? null : { sql: "0 = 1", params: [] };

    case "prospects":
      if (adaPeranGlobal(aktor, ["direktur", "finance"]) || adaPeran(aktor, ["pm"])) return null;
      return { sql: "0 = 1", params: [] };

    case "bank_transactions":
      return adaPeran(aktor, ["finance", "direktur"]) ? null : { sql: "0 = 1", params: [] };

    case "job_openings":
      return internal ? null : { sql: "aktif = 1", params: [] };

    case "daily_worker_applications":
      return adaPeranGlobal(aktor, ["hr", "direktur"]) ? null : { sql: "0 = 1", params: [] };

    default:
      // Tabel internal lainnya (role_permissions, test_templates, test_records, itp_items,
      // outage_windows, quality_findings, equipment_assets, stock_mutations, delivery_notes,
      // company_documents, service_tickets, disnaker_reports, equipment_rentals,
      // team_attendance_batches, roof_surveys, equipment_handovers).
      return internal ? null : { sql: "0 = 1", params: [] };
  }
}

/**
 * Pemeriksaan izin tulis (`INSERT` / `UPDATE` / `DELETE`) untuk client berlingkup pengguna (`ctx.sb`).
 * Melempar kode `"42501"` bila melanggar aturan peran atau larangan menyetujui pengajuan milik sendiri.
 */
export function cekIzinTulis(
  tabel: string,
  operasi: "INSERT" | "UPDATE" | "DELETE",
  aktor: KonteksAktor | null,
  barisBaru?: Record<string, unknown>,
  barisLama?: Record<string, unknown>,
): { boleh: boolean; pesan?: string } {
  if (!aktor) {
    if (tabel === "daily_worker_applications" && operasi === "INSERT") return { boleh: true };
    return { boleh: false };
  }

  const me = aktor.employeeId;
  const internal = aktor.jenis === "internal";

  switch (tabel) {
    case "audit_log":
    case "auth_users":
    case "auth_sessions":
    case "employee_totp":
    case "daily_summaries":
    case "weekly_summaries":
    case "galat_log":
    case "jurnal_manual":
    case "buku_tutup":
    case "aset_tetap":
    case "pajak_potong":
    case "pajak_lapor":
    case "pajak_tahunan":
    case "investors":
    case "investor_deposits":
    case "investor_allocations":
    case "investor_moves":
    case "investor_payouts":
    case "investor_questions":
    case "investor_news":
    case "investor_fund_use":
    case "investor_project_hidden":
    case "site_content":
    case "site_projects":
    case "site_isi":
    case "stok_barang":
    case "stok_mutasi":
    case "po_terima":
    case "kontrak_ubah":
    case "vendor_nilai":
    case "klien_nilai":
    case "surat_karyawan":
      return { boleh: false };

    case "employees":
    case "user_roles":
    case "certificates":
    case "role_permissions":
    case "tarif_site":
    case "absen_manual":
    case "job_openings":
    case "daily_worker_applications":
      return { boleh: adaPeranGlobal(aktor, ["hr", "direktur"]) };

    case "payroll_periods":
    case "payroll_lines":
      return { boleh: adaPeranGlobal(aktor, ["hr", "finance", "direktur"]) };

    case "face_templates":
      return {
        boleh:
          internal &&
          (operasi === "DELETE"
            ? barisLama?.employee_id === me
            : (barisBaru?.employee_id ?? barisLama?.employee_id) === me),
      };

    case "notifications":
      return { boleh: operasi === "UPDATE" && barisLama?.employee_id === me };

    case "attendance":
      if (operasi === "INSERT") return { boleh: internal && barisBaru?.employee_id === me };
      if (operasi === "UPDATE") {
        if (barisLama?.employee_id === me && !adaPeranGlobal(aktor, ["direktur"])) return { boleh: false, pesan: "Tidak bisa menyetujui absen sendiri." };
        return { boleh: internal && (adaPeranGlobal(aktor, ["hr", "direktur"]) || adaPeran(aktor, ["site_lead", "pm"])) };
      }
      return { boleh: false };

    case "requests":
      if (operasi === "INSERT") return { boleh: internal && barisBaru?.employee_id === me };
      if (operasi === "UPDATE") {
        // Direktur tidak punya atasan, jadi boleh memutuskan pengajuannya sendiri; tetap tercatat.
        if (barisLama?.employee_id === me && !adaPeranGlobal(aktor, ["direktur"])) {
          return { boleh: barisLama?.status === "menunggu" && barisBaru?.status === "dibatalkan" };
        }
        return { boleh: internal && (adaPeranGlobal(aktor, ["hr", "direktur"]) || adaPeran(aktor, ["site_lead", "hse", "pm", "direktur"])) };
      }
      return { boleh: false };

    case "reimbursements":
      if (operasi === "INSERT") return { boleh: internal && barisBaru?.employee_id === me };
      if (operasi === "UPDATE") {
        if (barisLama?.employee_id === me && !adaPeranGlobal(aktor, ["direktur"])) return { boleh: false };
        return { boleh: internal && (adaPeranGlobal(aktor, ["finance", "direktur"]) || adaPeran(aktor, ["site_lead", "hse", "pm", "direktur"])) };
      }
      return { boleh: false };

    case "daily_reports":
      if (operasi === "INSERT") return { boleh: internal && barisBaru?.employee_id === me };
      if (operasi === "UPDATE") {
        if (barisLama?.employee_id === me) {
          return { boleh: barisLama?.status === "dikembalikan" && barisBaru?.status === "dikirim" };
        }
        return { boleh: internal && (adaPeranGlobal(aktor, ["direktur", "hr", "finance"]) || adaPeran(aktor, ["site_lead", "pm"])) };
      }
      return { boleh: false };

    case "kasbon":
      if (operasi === "INSERT") {
        return {
          boleh:
            (internal && barisBaru?.employee_id === me && (barisBaru?.status ?? "menunggu") === "menunggu") ||
            adaPeranGlobal(aktor, ["hr", "finance", "direktur"]),
        };
      }
      if (operasi === "UPDATE") {
        if (barisLama?.employee_id === me) {
          return { boleh: barisLama?.status === "menunggu" && barisBaru?.status === "dibatalkan" };
        }
        return { boleh: adaPeranGlobal(aktor, ["hr", "finance", "direktur"]) };
      }
      return { boleh: false };

    case "dana_operasional":
      if (operasi === "INSERT") return { boleh: internal && barisBaru?.diajukan_oleh === me };
      if (operasi === "UPDATE") {
        if (adaPeranGlobal(aktor, ["finance", "direktur"])) return { boleh: true };
        if (barisLama?.diajukan_oleh === me) {
          return { boleh: barisLama?.status === "menunggu" && barisBaru?.status === "dibatalkan" };
        }
        return { boleh: adaPeran(aktor, ["pm"]) };
      }
      return { boleh: false };

    case "work_permits":
      if (operasi === "INSERT") return { boleh: internal && barisBaru?.pemasang_id === me };
      if (operasi === "UPDATE") {
        return { boleh: internal && (barisLama?.pemasang_id === me || adaPeran(aktor, ["hse", "direktur"])) };
      }
      return { boleh: false };

    case "approvals":
      return { boleh: operasi === "INSERT" && internal && barisBaru?.penyetuju_id === me };

    default:
      return { boleh: internal };
  }
}

export { ekspresiIn };
