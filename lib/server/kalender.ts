import { akhirBulan, geserBulan } from "@/lib/buku";
import { formatRupiahRingkas } from "@/lib/format";
import { HARI_RAYA, geserHari } from "@/lib/hak-kerja";
import type { Acara, JenisAcara } from "@/lib/kalender";
import { JENIS_LAPOR, tenggat, type JenisLapor } from "@/lib/pajak-masa";
import { muatPengingatErp } from "@/lib/server/pengingat-erp";
import { proyekSaya, punya, punyaGlobal } from "@/lib/server/kantor";
import type { Konteks } from "@/lib/server/konteks";

type R = Record<string, unknown>;
const LABEL_PENGAJUAN: Record<string, string> = { cuti: "Cuti", izin: "Izin", sppd: "Perjalanan dinas" };
const rel = (v: unknown) => ((Array.isArray(v) ? v[0] : v) ?? null) as R | null;
const tgl = (v: unknown) => {
  const s = String(v ?? "");
  return s.includes("T") ? new Date(Date.parse(s) + 7 * 3_600_000).toISOString().slice(0, 10) : s.slice(0, 10);
};

/** Jenis acara yang boleh dilihat peran ini; sama dengan halaman asal datanya. */
export function jenisUntuk(ctx: Konteks): JenisAcara[] {
  const ada: [JenisAcara, boolean][] = [
    ["proyek", punya(ctx, ["hse", "pm", "finance", "direktur"])],
    ["cuti", punya(ctx, ["pm", "hr", "direktur"])],
    ["kontrak", punyaGlobal(ctx, ["hr", "direktur"])],
    ["sertifikat", punya(ctx, ["pm", "hr", "hse", "direktur"])],
    ["pajak", punyaGlobal(ctx, ["finance", "direktur"])],
    ["alat", punya(ctx, ["pm", "finance", "hse", "direktur"])],
    ["layanan", punya(ctx, ["pm", "direktur"])],
    ["tagihan", punyaGlobal(ctx, ["finance", "direktur"])],
    ["dokumen", punya(ctx, ["pm", "finance", "direktur"])],
  ];
  return ada.filter(([, boleh]) => boleh).map(([j]) => j);
}

/** Acara antara dua tanggal, dibaca dengan hak akses pengguna. */
export async function muatKalender(ctx: Konteks, dari: string, sampai: string): Promise<Acara[]> {
  const boleh = new Set(jenisUntuk(ctx));
  const sb = ctx.sb;
  const kosong = Promise.resolve({ data: [] as R[] });
  const jika = <T,>(j: JenisAcara, q: () => PromiseLike<{ data: T }>) => (boleh.has(j) ? q() : kosong) as PromiseLike<{ data: R[] | null }>;
  const ids = proyekSaya(ctx);
  const pid = ids && !ids.length ? [""] : ids;
  const keuangan = punyaGlobal(ctx, ["finance", "direktur"]);

  const [proyek, tugas, cuti, kontrak, sert, latih, alat, kendaraan, rawat, inv, bill, jaminan, dok, tender, profil, emp, erp] = await Promise.all([
    jika("proyek", () => { const q = sb.from("projects").select("id, kode, nama, selesai").neq("status", "selesai").gte("selesai", dari).lte("selesai", sampai); return pid ? q.in("id", pid) : q; }),
    jika("proyek", () => { const q = sb.from("project_tasks").select("nama, mulai, selesai, progres, project_id, projects(kode)").lt("progres", 100).gte("selesai", dari).lte("selesai", sampai); return pid ? q.in("project_id", pid) : q; }),
    jika("cuti", () => sb.from("requests").select("employee_id, jenis, mulai, selesai").eq("status", "disetujui").in("jenis", ["cuti", "izin", "sppd"]).lte("mulai", `${sampai}T23:59:59+07:00`)),
    jika("kontrak", () => sb.from("employees").select("id, nama, status_kontrak, kontrak_sampai").eq("jenis", "internal").eq("aktif", true).in("status_kontrak", ["pkwt", "harian"]).gte("kontrak_sampai", dari).lte("kontrak_sampai", sampai)),
    jika("sertifikat", () => sb.from("certificates").select("employee_id, jenis, berlaku_sampai").gte("berlaku_sampai", dari).lte("berlaku_sampai", sampai)),
    jika("sertifikat", () => sb.from("trainings").select("employee_id, judul, jadwal").eq("status", "terjadwal").gte("jadwal", dari).lte("jadwal", `${sampai}T23:59:59+07:00`)),
    jika("alat", () => sb.from("equipment_assets").select("nama, kode_aset, kalibrasi_sampai").eq("arsip", 0).gte("kalibrasi_sampai", dari).lte("kalibrasi_sampai", sampai)),
    jika("alat", () => sb.from("vehicles").select("nama, nopol, pajak_sampai, kir_sampai").eq("arsip", 0)),
    jika("layanan", () => { const q = sb.from("maintenance_plans").select("judul, berikut, project_id, projects(klien)").eq("aktif", true).gte("berikut", dari).lte("berikut", sampai); return pid ? q.in("project_id", pid) : q; }),
    jika("tagihan", () => sb.from("invoices").select("nomor, nominal, jatuh_tempo, projects(klien), kontrak_klien(klien_nama)").in("status", ["terkirim", "lewat_tempo"]).gte("jatuh_tempo", dari).lte("jatuh_tempo", sampai)),
    jika("tagihan", () => sb.from("vendor_bills").select("nomor, vendor, nominal, jatuh_tempo").in("status", ["terbuka", "dijadwalkan"]).gte("jatuh_tempo", dari).lte("jatuh_tempo", sampai)),
    keuangan ? sb.from("guarantees").select("nomor, penerbit, sampai").eq("status", "aktif").gte("sampai", dari).lte("sampai", sampai) : kosong,
    jika("dokumen", () => sb.from("company_documents").select("nama, nomor, berlaku_sampai").gte("berlaku_sampai", dari).lte("berlaku_sampai", sampai)),
    jika("dokumen", () => sb.from("tenders").select("nama, pemberi, batas").in("status", ["pantau", "daftar"]).gte("batas", dari).lte("batas", `${sampai}T23:59:59+07:00`)),
    boleh.has("pajak") ? ctx.admin.from("profil_perusahaan").select("pajak_pkp").maybeSingle() : Promise.resolve({ data: null }),
    ctx.admin.from("employees").select("id, nama"),
    boleh.has("layanan") || boleh.has("tagihan") ? muatPengingatErp(ctx.admin.db) : null,
  ]);
  const nama = new Map((emp.data ?? []).map((e) => [e.id as string, e.nama as string]));
  const siapa = (id: unknown) => nama.get(String(id)) ?? "Karyawan";
  const hasil: Acara[] = [];
  const tambah = (jenis: JenisAcara, mulai: string, judul: string, ket?: string, href?: string, selesai = mulai) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(mulai) && mulai <= sampai && selesai >= dari) hasil.push({ jenis, judul, ket, mulai, selesai: selesai < mulai ? mulai : selesai, href });
  };

  for (const p of proyek.data ?? []) tambah("proyek", tgl(p.selesai), `Target selesai ${p.kode}`, String(p.nama), `/kantor/proyek/${p.id}`);
  for (const t of tugas.data ?? []) tambah("proyek", tgl(t.selesai), String(t.nama), `${rel(t.projects)?.kode ?? "Proyek"}, selesai ${t.progres}%`, `/kantor/proyek/${t.project_id}?tab=jadwal`);
  for (const c of cuti.data ?? []) tambah("cuti", tgl(c.mulai), siapa(c.employee_id), LABEL_PENGAJUAN[String(c.jenis)], "/kantor/tim?tab=pengajuan", c.selesai ? tgl(c.selesai) : tgl(c.mulai));
  for (const k of kontrak.data ?? []) tambah("kontrak", tgl(k.kontrak_sampai), `Kontrak ${k.nama} berakhir`, k.status_kontrak === "pkwt" ? "PKWT" : "Harian", `/kantor/tim/${k.id}`);
  for (const s of sert.data ?? []) tambah("sertifikat", tgl(s.berlaku_sampai), `${s.jenis} ${siapa(s.employee_id)} habis`, "Sertifikat", `/kantor/tim/${s.employee_id}`);
  for (const l of latih.data ?? []) tambah("sertifikat", tgl(l.jadwal), String(l.judul), `Pelatihan ${siapa(l.employee_id)}`, "/kantor/tim?tab=pelatihan");
  for (const a of alat.data ?? []) tambah("alat", tgl(a.kalibrasi_sampai), `Kalibrasi ${a.nama} habis`, String(a.kode_aset), "/kantor/gudang");
  for (const k of kendaraan.data ?? []) {
    if (k.pajak_sampai) tambah("alat", tgl(k.pajak_sampai), `Pajak ${k.nopol} habis`, String(k.nama), "/kantor/gudang?tab=kendaraan");
    if (k.kir_sampai) tambah("alat", tgl(k.kir_sampai), `KIR ${k.nopol} habis`, String(k.nama), "/kantor/gudang?tab=kendaraan");
  }
  for (const m of rawat.data ?? []) tambah("layanan", tgl(m.berikut), String(m.judul), String(rel(m.projects)?.klien ?? "Klien"), "/kantor/layanan");
  for (const i of inv.data ?? []) tambah("tagihan", tgl(i.jatuh_tempo), `${rel(i.kontrak_klien)?.klien_nama ?? rel(i.projects)?.klien ?? i.nomor} membayar`, `${i.nomor}, ${formatRupiahRingkas(Number(i.nominal))}`, "/kantor/keuangan?saring=belum");
  for (const b of bill.data ?? []) tambah("tagihan", tgl(b.jatuh_tempo), `Bayar ${b.vendor}`, `${b.nomor}, ${formatRupiahRingkas(Number(b.nominal))}`, "/kantor/keuangan?tab=hutang");
  for (const j of jaminan.data ?? []) tambah("dokumen", tgl(j.sampai), `Jaminan ${j.nomor} berakhir`, String(j.penerbit), "/kantor/keuangan?tab=jaminan");
  for (const d of dok.data ?? []) tambah("dokumen", tgl(d.berlaku_sampai), `${d.nama} habis`, String(d.nomor), "/kantor/dokumen");
  for (const t of tender.data ?? []) tambah("dokumen", tgl(t.batas), `Batas tender ${t.nama}`, String(t.pemberi), "/kantor/penjualan?tab=tender");

  if (erp) {
    const pegang = (id: string | null) => !ids || (id !== null && ids.includes(id));
    if (boleh.has("tagihan")) for (const r of erp.retensi) tambah("tagihan", r.sampai, `Retensi ${r.klien} bisa ditagih`, `${r.nomorPo}, ${formatRupiahRingkas(r.nilai)}`, `/kantor/keuangan/kontrak/${r.kontrakId}`);
    for (const q of erp.penawaran) tambah("dokumen", q.tanggal, `Tanyakan penawaran ${q.klien}`, `${q.nomor}, ${q.judul}`, "/kantor/penjualan?tab=penawaran");
    for (const p of erp.po) if (pegang(p.projectId)) tambah("alat", p.tanggal, `Barang ${p.vendor} harus datang`, p.nomor, "/kantor/keuangan?tab=po&saring=barang");
    if (boleh.has("layanan")) for (const u of erp.uji) if (pegang(u.projectId)) tambah("layanan", u.tanggal, `Uji ulang ${u.nama}`, u.klien, "/kantor/layanan?tab=aset");
  }

  if (boleh.has("pajak")) {
    const pkp = Number(profil.data?.pajak_pkp ?? 1) === 1;
    // Masa sebuah bulan jatuh tempo di bulan sesudahnya.
    for (let m = geserBulan(dari.slice(0, 7), -2); m <= sampai.slice(0, 7); m = geserBulan(m, 1)) {
      for (const j of ["pph21", "unifikasi", "ppn"] as JenisLapor[]) {
        if (j === "ppn" && !pkp) continue;
        const t = tenggat(m, j);
        const ke = `/kantor/keuangan?tab=pajak&bulan=${m}`;
        if (t.lapor === t.setor) tambah("pajak", t.setor, `Setor dan lapor ${JENIS_LAPOR[j]}`, `Masa ${m.slice(5)}/${m.slice(0, 4)}`, ke);
        else {
          tambah("pajak", t.setor, `Setor ${JENIS_LAPOR[j]}`, `Masa ${m.slice(5)}/${m.slice(0, 4)}`, ke);
          if (t.lapor) tambah("pajak", t.lapor, `Lapor ${JENIS_LAPOR[j]}`, `Masa ${m.slice(5)}/${m.slice(0, 4)}`, ke);
        }
      }
    }
  }
  if (boleh.has("kontrak")) for (const h of HARI_RAYA) tambah("kontrak", geserHari(h.tanggal, -7), `Batas bayar THR ${h.nama}`, undefined, `/kantor/payroll?tab=hak&raya=${h.tanggal}`);
  return hasil.sort((a, b) => a.mulai.localeCompare(b.mulai) || a.jenis.localeCompare(b.jenis) || a.judul.localeCompare(b.judul));
}
export const batasBulan = (bulan: string) => ({ dari: `${bulan}-01`, sampai: akhirBulan(bulan) });
