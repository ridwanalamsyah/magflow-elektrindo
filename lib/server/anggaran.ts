import type { D1Database } from "@cloudflare/workers-types";
import { cocokProyek, type AnggaranProyek } from "../anggaran.ts";

/**
 * Total biaya dan RAB semua proyek yang belum selesai dalam satu kali baca. Sumber biayanya sama dengan
 * `muatBiayaProyek` (halaman Biaya proyek); keduanya dijaga tetap sama oleh pengujian.
 */
export async function muatAnggaran(db: D1Database): Promise<AnggaranProyek[]> {
  const semua = async <T,>(sql: string) => ((await db.prepare(sql).all<T>()).results ?? []) as T[];
  type Jumlah = { project_id: string; n: number };
  // Satu kueri per sumber: Durable Object menolak UNION lebih dari lima bagian.
  const [proyek, rab, opname, ...sumber] = await Promise.all([
    semua<{ id: string; kode: string; nama: string }>("SELECT id, kode, nama FROM projects WHERE status IN ('berjalan', 'ditunda') ORDER BY kode"),
    semua<Jumlah>("SELECT project_id, SUM(nilai) AS n FROM project_budget GROUP BY project_id"),
    semua<{ proyek_nama: string; n: number }>("SELECT proyek_nama, SUM(nominal_termin) AS n FROM subcon_opnames WHERE status IN ('disetujui', 'lunas') GROUP BY proyek_nama"),
    semua<Jumlah>("SELECT project_id, SUM(nominal) AS n FROM purchase_orders WHERE status = 'disetujui' AND project_id IS NOT NULL GROUP BY project_id"),
    semua<Jumlah>("SELECT s.project_id, SUM(l.upah + l.uang_makan + l.transport + l.tunjangan_site + l.lembur + l.bpjs) AS n FROM payroll_line_sites l JOIN sites s ON s.id = l.site_id GROUP BY s.project_id"),
    semua<Jumlah>("SELECT s.project_id, SUM(CASE WHEN d.status = 'selesai' AND d.realisasi IS NOT NULL THEN d.realisasi ELSE d.nominal END) AS n FROM dana_operasional d JOIN sites s ON s.id = d.site_id WHERE d.status IN ('dicairkan', 'selesai') GROUP BY s.project_id"),
    semua<Jumlah>("SELECT project_id, SUM(nominal) AS n FROM reimbursements WHERE status = 'disetujui' AND project_id IS NOT NULL GROUP BY project_id"),
    semua<Jumlah>("SELECT project_id, SUM(bbm_rp) AS n FROM vehicle_logs WHERE bbm_rp > 0 AND project_id IS NOT NULL GROUP BY project_id"),
    semua<Jumlah>("SELECT project_id, SUM(ROUND(-jumlah * harga)) AS n FROM stok_mutasi WHERE harga > 0 AND project_id IS NOT NULL GROUP BY project_id"),
  ]);
  const dari = (x: Jumlah[], id: string) => Number(x.find((j) => j.project_id === id)?.n ?? 0);
  return proyek.map((p) => ({
    ...p,
    rab: dari(rab, p.id),
    biaya: sumber.reduce((n, x) => n + dari(x, p.id), 0) + opname.filter((o) => cocokProyek(o.proyek_nama, p)).reduce((s, o) => s + Number(o.n ?? 0), 0),
  }));
}
