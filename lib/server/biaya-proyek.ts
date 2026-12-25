import { cocokProyek } from "../anggaran.ts";
import { tulisQty } from "../barang.ts";
import type { KlienCloudflare } from "@/lib/cloudflare/client";

/**
 * RAB vs realisasi dan laba rugi berjalan satu proyek. Realisasi diambil otomatis tanpa input ulang:
 * - material : PO proyek yang disetujui (komitmen biaya ke vendor)
 *              dan barang stok gudang yang dibawa ke proyek
 * - subkon   : opname subkon disetujui/lunas yang nama proyeknya cocok
 * - upah     : biaya site di payroll (upah + makan + transport + tunjangan site + lembur)
 * - operasional : dana operasional site yang dicairkan (realisasi bila sudah ditutup),
 *                 reimburse yang disetujui, dan BBM kendaraan yang dipakai untuk proyek
 */

export const KATEGORI_BIAYA = ["material", "upah", "subkon", "alat", "operasional", "lainnya"] as const;
export type KategoriBiaya = (typeof KATEGORI_BIAYA)[number];
export const LABEL_KATEGORI: Record<KategoriBiaya, string> = {
  material: "Material",
  upah: "Upah & tunjangan",
  subkon: "Subkon",
  alat: "Alat & sewa",
  operasional: "Operasional site",
  lainnya: "Lainnya",
};

export interface RincianRealisasi {
  kategori: KategoriBiaya;
  sumber: string;
  uraian: string;
  tanggal: string;
  nilai: number;
}

export interface BiayaProyek {
  rab: { id: string; kategori: KategoriBiaya; uraian: string; nilai: number }[];
  rabPer: Record<KategoriBiaya, number>;
  realPer: Record<KategoriBiaya, number>;
  rincian: RincianRealisasi[];
  totalRab: number;
  totalReal: number;
  nilaiKontrak: number;
  tertagih: number;
  diterima: number;
  labaBerjalan: number;
  labaRencana: number;
}

const n = (v: unknown) => Number(v ?? 0) || 0;
const nol = () => Object.fromEntries(KATEGORI_BIAYA.map((k) => [k, 0])) as Record<KategoriBiaya, number>;

export async function muatBiayaProyek(db: KlienCloudflare, projectId: string): Promise<BiayaProyek> {
  const { data: p } = await db.from("projects").select("kode, nama, nilai_kontrak").eq("id", projectId).maybeSingle();
  const { data: sites } = await db.from("sites").select("id").eq("project_id", projectId);
  const siteIds = (sites ?? []).map((s) => s.id as string).concat("00000000-0000-0000-0000-000000000000");
  const cocokNama = (t: unknown) => !!p && cocokProyek(t, { kode: String(p.kode), nama: String(p.nama) });

  const [rab, po, opn, pls, dana, rb, bbm, inv, stok] = await Promise.all([
    db.from("project_budget").select("id, kategori, uraian, nilai").eq("project_id", projectId).order("kategori").order("created_at"),
    db.from("purchase_orders").select("nomor, vendor, uraian, nominal, created_at").eq("project_id", projectId).eq("status", "disetujui"),
    db.from("subcon_opnames").select("subkon, pekerjaan, proyek_nama, nominal_termin, status, created_at").in("status", ["disetujui", "lunas"]),
    db.from("payroll_line_sites").select("site_id, upah, uang_makan, transport, tunjangan_site, lembur, bpjs, payroll_lines(payroll_periods(bulan))").in("site_id", siteIds),
    db.from("dana_operasional").select("keperluan, nominal, realisasi, status, tanggal").in("site_id", siteIds).in("status", ["dicairkan", "selesai"]),
    db.from("reimbursements").select("kategori, keterangan, nominal, tanggal").eq("project_id", projectId).eq("status", "disetujui"),
    db.from("vehicle_logs").select("tujuan, bbm_rp, tanggal").eq("project_id", projectId).gt("bbm_rp", 0),
    db.from("invoices").select("nominal, status").eq("project_id", projectId).neq("status", "draf"),
    db.from("stok_mutasi").select("jumlah, harga, tanggal, stok_barang(nama, satuan)").eq("project_id", projectId).gt("harga", 0),
  ]);

  const rincian: RincianRealisasi[] = [];
  for (const x of po.data ?? []) {
    const alat = /sewa|alat|rental/i.test(String(x.uraian ?? ""));
    rincian.push({ kategori: alat ? "alat" : "material", sumber: `PO ${x.nomor}`, uraian: `${x.vendor}${x.uraian ? ` · ${x.uraian}` : ""}`, tanggal: String(x.created_at).slice(0, 10), nilai: n(x.nominal) });
  }
  for (const x of opn.data ?? []) {
    if (!cocokNama(x.proyek_nama)) continue;
    rincian.push({ kategori: "subkon", sumber: "Opname subkon", uraian: `${x.subkon} · ${x.pekerjaan}`, tanggal: String(x.created_at).slice(0, 10), nilai: n(x.nominal_termin) });
  }
  const upahBulan = new Map<string, number>();
  for (const x of (pls.data ?? []) as Record<string, unknown>[]) {
    const line = (Array.isArray(x.payroll_lines) ? x.payroll_lines[0] : x.payroll_lines) as Record<string, unknown> | null;
    const per = (line && (Array.isArray(line.payroll_periods) ? line.payroll_periods[0] : line.payroll_periods)) as Record<string, unknown> | null;
    const bulan = String(per?.bulan ?? "").slice(0, 7) || "-";
    upahBulan.set(bulan, (upahBulan.get(bulan) ?? 0) + n(x.upah) + n(x.uang_makan) + n(x.transport) + n(x.tunjangan_site) + n(x.lembur) + n(x.bpjs));
  }
  for (const [bulan, nilai] of upahBulan) rincian.push({ kategori: "upah", sumber: "Payroll", uraian: `Biaya tenaga kerja site ${bulan}`, tanggal: `${bulan}-01`, nilai });
  for (const x of dana.data ?? []) {
    rincian.push({ kategori: "operasional", sumber: "Dana operasional", uraian: String(x.keperluan), tanggal: String(x.tanggal), nilai: x.status === "selesai" && x.realisasi != null ? n(x.realisasi) : n(x.nominal) });
  }
  for (const x of rb.data ?? []) {
    rincian.push({ kategori: x.kategori === "material" ? "material" : "operasional", sumber: "Reimburse", uraian: String(x.keterangan), tanggal: String(x.tanggal), nilai: n(x.nominal) });
  }
  for (const x of bbm.data ?? []) rincian.push({ kategori: "operasional", sumber: "BBM kendaraan", uraian: String(x.tujuan), tanggal: String(x.tanggal), nilai: n(x.bbm_rp) });
  // Barang gudang yang dibawa ke proyek; yang dikembalikan mengurangi.
  for (const x of (stok.data ?? []) as Record<string, unknown>[]) {
    const b = (Array.isArray(x.stok_barang) ? x.stok_barang[0] : x.stok_barang) as Record<string, unknown> | null;
    rincian.push({ kategori: "material", sumber: "Stok gudang", uraian: `${tulisQty(Math.abs(n(x.jumlah)))} ${b?.satuan ?? ""} ${b?.nama ?? "Barang"}${n(x.jumlah) > 0 ? " (dikembalikan)" : ""}`, tanggal: String(x.tanggal), nilai: -Math.sign(n(x.jumlah)) * Math.round(Math.abs(n(x.jumlah)) * n(x.harga)) });
  }
  rincian.sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  const rabPer = nol();
  const realPer = nol();
  const rabRows = (rab.data ?? []).map((r) => ({ id: r.id as string, kategori: r.kategori as KategoriBiaya, uraian: r.uraian as string, nilai: n(r.nilai) }));
  for (const r of rabRows) rabPer[r.kategori] += r.nilai;
  for (const r of rincian) realPer[r.kategori] += r.nilai;
  const totalRab = rabRows.reduce((s, r) => s + r.nilai, 0);
  const totalReal = rincian.reduce((s, r) => s + r.nilai, 0);
  const tertagih = (inv.data ?? []).reduce((s, i) => s + n(i.nominal), 0);
  const diterima = (inv.data ?? []).filter((i) => i.status === "lunas").reduce((s, i) => s + n(i.nominal), 0);
  const nilaiKontrak = n(p?.nilai_kontrak);
  return { rab: rabRows, rabPer, realPer, rincian, totalRab, totalReal, nilaiKontrak, tertagih, diterima, labaBerjalan: tertagih - totalReal, labaRencana: nilaiKontrak - totalRab };
}

// ------------------------------------------------------------------ jadwal

export interface Tugas {
  id: string;
  nama: string;
  mulai: string;
  selesai: string;
  bobot: number;
  progres: number;
  urutan: number;
}

const hariMs = 86_400_000;
const tMs = (s: string) => Date.parse(`${s}T00:00:00Z`);

/** Rencana kumulatif (%) pada tanggal t: bobot tiap pekerjaan tersebar rata di durasinya. */
export function rencanaPada(tugas: Tugas[], t: string): number {
  const total = tugas.reduce((s, x) => s + x.bobot, 0);
  if (!total) return 0;
  const tt = tMs(t);
  let nilai = 0;
  for (const x of tugas) {
    const a = tMs(x.mulai);
    const b = tMs(x.selesai) + hariMs;
    const f = tt <= a ? 0 : tt >= b ? 1 : (tt - a) / (b - a);
    nilai += x.bobot * f;
  }
  return (nilai / total) * 100;
}

/** Realisasi tertimbang saat ini dari progres tiap pekerjaan. */
export function realisasiJadwal(tugas: Tugas[]): number {
  const total = tugas.reduce((s, x) => s + x.bobot, 0);
  return total ? tugas.reduce((s, x) => s + x.bobot * x.progres, 0) / total : 0;
}

/**
 * Titik kurva S mingguan: rencana dari jadwal, realisasi dari laporan harian diterima
 * (progres proyek = rata-rata progres terakhir tiap site sampai tanggal itu).
 */
export function kurvaS(tugas: Tugas[], laporan: { tanggal: string; site_id: string; progres: number }[], hariIni: string) {
  if (!tugas.length) return [];
  const awal = tugas.reduce((m, x) => (x.mulai < m ? x.mulai : m), tugas[0].mulai);
  const akhir = tugas.reduce((m, x) => (x.selesai > m ? x.selesai : m), tugas[0].selesai);
  const lap = laporan.slice().sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const titik: { tanggal: string; rencana: number; realisasi: number | null }[] = [];
  const langkah = Math.max(1, Math.ceil((tMs(akhir) - tMs(awal)) / hariMs / 40));
  for (let t = tMs(awal); t <= tMs(akhir) + hariMs * langkah; t += hariMs * langkah) {
    const tgl = new Date(t).toISOString().slice(0, 10);
    let realisasi: number | null = null;
    if (tgl <= hariIni) {
      const terakhir = new Map<string, number>();
      for (const l of lap) if (l.tanggal <= tgl) terakhir.set(l.site_id, l.progres);
      realisasi = terakhir.size ? [...terakhir.values()].reduce((a, b) => a + b, 0) / terakhir.size : 0;
    }
    titik.push({ tanggal: tgl, rencana: rencanaPada(tugas, tgl), realisasi });
    if (tgl > akhir) break;
  }
  return titik;
}
