import type { D1Database } from "@cloudflare/workers-types";
import { kirimWa as kirimPesanWa, type KonfigWa } from "./wa.ts";

/**
 * Tugas terjadwal (Cron Trigger tiap jam, lihat cloudflare/worker.ts). Semua tugas idempoten:
 * aman bila jalan dua kali di jam yang sama.
 *
 * - Tiap jam: eskalasi tiket layanan yang melewati batas respons ke PM.
 * - 17.00 WIB: pengingat laporan harian bagi yang sudah absen tetapi belum melapor.
 * - 18.00 WIB: ringkasan harian untuk direktur (disimpan di daily_summaries).
 * - 07.00 WIB: perawatan terjadwal jatuh tempo menjadi tiket; sertifikat habis 30 hari masuk jadwal
 *   pelatihan; pengingat jaminan, kendaraan, tender, tagihan klien, dan hutang vendor; gangguan sistem baru.
 * - Senin 08.00 WIB: laporan mingguan otomatis untuk klien setiap proyek berjalan dan ringkasan
 *   minggu lalu untuk direktur (disimpan di weekly_summaries).
 *
 * Notifikasi masuk ke tabel `notifications` (tampil di aplikasi HP & panel). Bila token gateway
 * WhatsApp diatur (lihat lib/server/wa.ts), pesan penting juga dikirim lewat WhatsApp.
 */

import { geserBulan } from "../buku.ts";
import { berkontrak, geserHari, HARI_RAYA, ingatKontrak } from "../hak-kerja.ts";
import { JENIS_LAPOR, tenggat } from "../pajak-masa.ts";
import { persenSerapan, tingkatAnggaran } from "../anggaran.ts";
import { muatAnggaran } from "./anggaran.ts";
import { muatPengingatErp } from "./pengingat-erp.ts";

type Kategori = "persetujuan" | "k3" | "tugas" | "sistem";
interface Opsi {
  wa?: KonfigWa | null;
  siteUrl: string;
}

const UUID0 = "00000000-0000-0000-0000-000000000000";

function wib(d = new Date()) {
  const s = new Date(d.getTime() + 7 * 3600_000).toISOString();
  return { tanggal: s.slice(0, 10), jam: Number(s.slice(11, 13)), hari: new Date(d.getTime() + 7 * 3600_000).getUTCDay() };
}

/** Awal hari WIB dalam UTC ISO. */
function awalHariUtc(tanggal: string) {
  return new Date(Date.parse(`${tanggal}T00:00:00+07:00`)).toISOString();
}

async function semua<T>(db: D1Database, sql: string, ...p: unknown[]): Promise<T[]> {
  const r = await db.prepare(sql).bind(...p).all<T>();
  return (r.results ?? []) as T[];
}

async function satu<T>(db: D1Database, sql: string, ...p: unknown[]): Promise<T | null> {
  return (await db.prepare(sql).bind(...p).first<T>()) ?? null;
}

/** Mengirim notifikasi dan mengembalikan siapa yang baru saja diberi tahu; yang sudah menerima hari ini dilewati. */
async function kabari(db: D1Database, ke: string[], kategori: Kategori, judul: string, isi: string, tautan: string | null = null): Promise<Set<string>> {
  const baru = new Set<string>();
  for (const id of new Set(ke.filter(Boolean))) {
    // Diperiksa dan disimpan dalam satu perintah, jadi tugas yang berjalan dua kali tidak mengirim dua kali.
    const r = await db
      .prepare(
        `INSERT INTO notifications (id, employee_id, kategori, judul, isi, tautan)
         SELECT ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE employee_id = ? AND judul = ? AND created_at >= ?)`,
      )
      .bind(crypto.randomUUID(), id, kategori, judul, isi, tautan, id, judul, awalHariUtc(wib().tanggal))
      .run();
    if (r.meta?.changes) baru.add(id);
  }
  return baru;
}

const kirimWa = (o: Opsi, noHp: string[], pesan: string) => kirimPesanWa(o.wa ?? null, noHp, pesan);

async function peran(db: D1Database, daftar: string[], projectId: string | null = null): Promise<{ id: string; no_hp: string }[]> {
  const tanda = daftar.map(() => "?").join(",");
  return semua<{ id: string; no_hp: string }>(
    db,
    `SELECT DISTINCT e.id, e.no_hp FROM user_roles r JOIN employees e ON e.id = r.employee_id
     WHERE e.aktif = 1 AND r.role IN (${tanda}) AND (r.project_id IS NULL OR r.project_id = ?)`,
    ...daftar,
    projectId ?? UUID0,
  );
}

const rp = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;

// ---------------------------------------------------------------- tugas

export async function eskalasiTiket(db: D1Database) {
  const nowIso = new Date().toISOString();
  const tiket = await semua<{ id: string; judul: string; klien: string; project_id: string | null }>(
    db,
    "SELECT id, judul, klien, project_id FROM service_tickets WHERE status = 'terbuka' AND eskalasi_pm = 0 AND batas_respons < ?",
    nowIso,
  );
  for (const t of tiket) {
    await db.prepare("UPDATE service_tickets SET eskalasi_pm = 1 WHERE id = ? AND eskalasi_pm = 0").bind(t.id).run();
    const pm = await peran(db, ["pm", "direktur"], t.project_id);
    await kabari(db, pm.map((p) => p.id), "tugas", `Tiket lewat batas respons: ${t.judul}`.slice(0, 160), `${t.klien} belum ditangani sampai batas respons. Tunjuk teknisi sekarang.`, "/kantor/layanan");
  }
  return tiket.length;
}

export async function pengingatLaporan(db: D1Database, o: Opsi) {
  const { tanggal } = wib();
  const belum = await semua<{ id: string; nama: string; no_hp: string; site: string }>(
    db,
    `SELECT DISTINCT e.id, e.nama, e.no_hp, s.nama AS site FROM attendance a
       JOIN employees e ON e.id = a.employee_id
       JOIN sites s ON s.id = a.site_id
     WHERE a.jenis = 'masuk' AND a.status IN ('disetujui', 'menunggu') AND a.waktu_server >= ?
       AND NOT EXISTS (SELECT 1 FROM daily_reports d WHERE d.employee_id = a.employee_id AND d.site_id = a.site_id AND d.tanggal = ?)`,
    awalHariUtc(tanggal),
    tanggal,
  );
  const baru = await kabari(db, belum.map((b) => b.id), "tugas", "Laporan harian belum dikirim", "Kirim laporan harian sebelum pukul 18.00 dari menu Laporan.");
  for (const b of belum) if (baru.has(b.id)) await kirimWa(o, [b.no_hp], `Halo ${b.nama.split(" ")[0]}, laporan harian ${b.site} hari ini belum masuk. Mohon kirim dari aplikasi Magflow sebelum 18.00. Terima kasih.`);
  return belum.length;
}

export async function ringkasanHarian(db: D1Database, o: Opsi) {
  const { tanggal } = wib();
  const awal = awalHariUtc(tanggal);
  const n = async (sql: string, ...p: unknown[]) => Number((await satu<{ n: number }>(db, sql, ...p))?.n ?? 0);
  const isi = {
    hadir: await n("SELECT COUNT(DISTINCT employee_id) AS n FROM attendance WHERE jenis = 'masuk' AND status = 'disetujui' AND waktu_server >= ?", awal),
    laporan: await n("SELECT COUNT(*) AS n FROM daily_reports WHERE tanggal = ?", tanggal),
    laporanMenunggu: await n("SELECT COUNT(*) AS n FROM daily_reports WHERE status = 'dikirim'"),
    insiden: await n("SELECT COUNT(*) AS n FROM incidents WHERE created_at >= ?", awal),
    cedera: await n("SELECT COUNT(*) AS n FROM incidents WHERE created_at >= ? AND cedera = 1", awal),
    sos: await n("SELECT COUNT(*) AS n FROM sos_events WHERE waktu >= ?", awal),
    pengajuan: await n("SELECT COUNT(*) AS n FROM requests WHERE status = 'menunggu'"),
    poMenunggu: await n("SELECT COUNT(*) AS n FROM purchase_orders WHERE status IN ('menunggu', 'menunggu_direktur')"),
    permintaanBarang: await n("SELECT COUNT(*) AS n FROM material_requests WHERE status = 'menunggu'"),
    tiketTerbuka: await n("SELECT COUNT(*) AS n FROM service_tickets WHERE status = 'terbuka'"),
    piutangLewat: await n("SELECT COALESCE(SUM(nominal), 0) AS n FROM invoices WHERE status = 'lewat_tempo' OR (status = 'terkirim' AND jatuh_tempo < ?)", tanggal),
    kasMasuk: await n("SELECT COALESCE(SUM(nominal), 0) AS n FROM bank_transactions WHERE arah = 'masuk' AND tanggal = ?", tanggal),
    kasKeluar: await n("SELECT COALESCE(SUM(nominal), 0) AS n FROM bank_transactions WHERE arah = 'keluar' AND tanggal = ?", tanggal),
  };
  await db.prepare("INSERT OR REPLACE INTO daily_summaries (tanggal, isi, dibuat_at) VALUES (?, ?, ?)").bind(tanggal, JSON.stringify(isi), new Date().toISOString()).run();
  const teks = [
    `Ringkasan Magflow ${tanggal}`,
    `Hadir ${isi.hadir} orang · laporan ${isi.laporan} (menunggu diperiksa ${isi.laporanMenunggu})`,
    `K3: ${isi.insiden} insiden${isi.cedera ? ` (${isi.cedera} cedera)` : ""}, ${isi.sos} SOS`,
    `Menunggu keputusan: ${isi.pengajuan} pengajuan, ${isi.poMenunggu} PO, ${isi.permintaanBarang} permintaan barang`,
    `Tiket terbuka ${isi.tiketTerbuka} · piutang lewat tempo ${rp(isi.piutangLewat)}`,
    `Kas hari ini: masuk ${rp(isi.kasMasuk)}, keluar ${rp(isi.kasKeluar)}`,
  ].join("\n");
  const dir = await peran(db, ["direktur"]);
  const baru = await kabari(db, dir.map((d) => d.id), "sistem", `Ringkasan harian ${tanggal}`, teks.split("\n").slice(1).join(" · "), "/kantor");
  await kirimWa(o, dir.filter((d) => baru.has(d.id)).map((d) => d.no_hp), `${teks}\n${o.siteUrl}/kantor`);
  return isi;
}

function tambahBulan(tgl: string, n: number) {
  const [y, m, d] = tgl.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  const akhir = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(d, akhir));
  return t.toISOString().slice(0, 10);
}

export async function tugasPagi(db: D1Database) {
  const { tanggal } = wib();
  const dalam = (hari: number) => new Date(Date.parse(`${tanggal}T00:00:00Z`) + hari * 86_400_000).toISOString().slice(0, 10);

  // 1. Perawatan terjadwal: buat tiket 7 hari sebelum kunjungan.
  const rencana = await semua<{ id: string; project_id: string; judul: string; interval_bulan: number; berikut: string; sampai: string | null; klien: string }>(
    db,
    "SELECT m.id, m.project_id, m.judul, m.interval_bulan, m.berikut, m.sampai, p.klien FROM maintenance_plans m JOIN projects p ON p.id = m.project_id WHERE m.aktif = 1 AND m.berikut <= ?",
    dalam(7),
  );
  for (const r of rencana) {
    await db
      .prepare("INSERT INTO service_tickets (id, klien, judul, project_id, batas_respons) VALUES (?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), r.klien ?? "Klien", `Perawatan terjadwal: ${r.judul} (${r.berikut})`, r.project_id, new Date(Date.parse(`${r.berikut}T17:00:00+07:00`)).toISOString())
      .run();
    const lanjut = tambahBulan(r.berikut, r.interval_bulan);
    const selesai = r.sampai && lanjut > r.sampai;
    await db.prepare("UPDATE maintenance_plans SET berikut = ?, aktif = ? WHERE id = ?").bind(lanjut, selesai ? 0 : 1, r.id).run();
    const pm = await peran(db, ["pm"], r.project_id);
    await kabari(db, pm.map((p) => p.id), "tugas", `Kunjungan perawatan ${r.berikut}`, `${r.judul} untuk ${r.klien}. Tiket layanan sudah dibuat, tunjuk teknisi.`, "/kantor/layanan");
  }

  // 2. Sertifikat habis <= 30 hari tanpa rencana pelatihan: buat rencana otomatis.
  const sert = await semua<{ id: string; employee_id: string; jenis: string; berlaku_sampai: string; nama: string }>(
    db,
    `SELECT c.id, c.employee_id, c.jenis, c.berlaku_sampai, e.nama FROM certificates c JOIN employees e ON e.id = c.employee_id
     WHERE e.aktif = 1 AND c.berlaku_sampai IS NOT NULL AND c.berlaku_sampai <= ?
       AND NOT EXISTS (SELECT 1 FROM trainings t WHERE t.certificate_id = c.id AND t.status IN ('direncanakan', 'terjadwal', 'selesai') AND t.created_at >= date(c.berlaku_sampai, '-120 days'))`,
    dalam(30),
  );
  for (const c of sert) {
    await db
      .prepare("INSERT OR IGNORE INTO trainings (id, employee_id, judul, certificate_id, sumber, status) VALUES (?, ?, ?, ?, 'otomatis', 'direncanakan')")
      .bind(crypto.randomUUID(), c.employee_id, `Perpanjangan ${c.jenis}`, c.id)
      .run();
  }
  if (sert.length) {
    const hr = await peran(db, ["hr"]);
    await kabari(db, hr.map((h) => h.id), "tugas", `${sert.length} sertifikat perlu pelatihan ulang`, sert.slice(0, 5).map((c) => `${c.nama} (${c.jenis}, ${c.berlaku_sampai})`).join(", "), "/kantor/tim?tab=pelatihan");
  }

  // 3. Jaminan/asuransi habis <= 30 hari.
  const jam = await semua<{ jenis: string; nomor: string; sampai: string }>(db, "SELECT jenis, nomor, sampai FROM guarantees WHERE status = 'aktif' AND sampai <= ?", dalam(30));
  if (jam.length) {
    const fin = await peran(db, ["finance", "direktur"]);
    await kabari(db, fin.map((f) => f.id), "tugas", `${jam.length} jaminan/asuransi segera berakhir`, jam.slice(0, 5).map((j) => `${j.nomor} (${j.sampai})`).join(", "), "/kantor/keuangan?tab=jaminan");
  }

  // 4. Pajak/KIR kendaraan habis <= 14 hari.
  const ken = await semua<{ nopol: string; pajak_sampai: string | null; kir_sampai: string | null }>(
    db,
    "SELECT nopol, pajak_sampai, kir_sampai FROM vehicles WHERE arsip = 0 AND ((pajak_sampai IS NOT NULL AND pajak_sampai <= ?) OR (kir_sampai IS NOT NULL AND kir_sampai <= ?))",
    dalam(14),
    dalam(14),
  );
  if (ken.length) {
    const fin = await peran(db, ["finance"]);
    await kabari(db, fin.map((f) => f.id), "tugas", `${ken.length} kendaraan perlu perpanjang pajak/KIR`, ken.map((k) => k.nopol).join(", "), "/kantor/gudang?tab=kendaraan");
  }

  // 5. Batas dokumen tender <= 3 hari.
  const tdr = await semua<{ nama: string; batas: string }>(db, "SELECT nama, batas FROM tenders WHERE status IN ('pantau', 'daftar') AND batas IS NOT NULL AND batas BETWEEN ? AND ?", tanggal, dalam(3));
  if (tdr.length) {
    const org = await peran(db, ["direktur", "pm"]);
    await kabari(db, org.map((x) => x.id), "tugas", `${tdr.length} tender ditutup dalam 3 hari`, tdr.map((t) => `${t.nama} (${t.batas})`).join(", "), "/kantor/penjualan?tab=tender");
  }
  // 6. Tagihan klien dan hutang vendor yang mendekati atau lewat jatuh tempo.
  const tagihan = await pengingatTagihan(db, tanggal);
  await pengingatPajak(db, tanggal);
  await pengingatKaryawan(db, tanggal);
  await pengingatAnggaran(db);
  await pengingatErp(db, tanggal);

  // 7. Jenis gangguan baru sejak kemarin (rinciannya di panel, tab Gangguan).
  const galat = Number((await satu<{ n: number }>(db, "SELECT COUNT(*) AS n FROM galat_log WHERE selesai = 0 AND pertama >= ?", new Date(Date.now() - 86_400_000).toISOString()))?.n ?? 0);
  if (galat) {
    const dir = await peran(db, ["direktur"]);
    await kabari(db, dir.map((d) => d.id), "sistem", `${galat} gangguan sistem baru tercatat`, "Lihat rinciannya di Akun dan akses, tab Gangguan.", "/kantor/akses?tab=gangguan");
  }
  return { perawatan: rencana.length, pelatihan: sert.length, tagihan, galat };
}

/** Hari pengingat: 7 dan 3 hari sebelum, hari-H, sehari sesudah, lalu tiap 7 hari selama belum dibayar. */
export function saatnyaDiingatkan(sisaHari: number) {
  return [7, 3, 0, -1].includes(sisaHari) || (sisaHari < 0 && sisaHari % 7 === 0);
}

const sisaHari = (jatuhTempo: string, tanggal: string) => Math.round((Date.parse(`${jatuhTempo}T00:00:00Z`) - Date.parse(`${tanggal}T00:00:00Z`)) / 86_400_000);
const kapan = (sisa: number) => (sisa > 0 ? `${sisa} hari lagi` : sisa === 0 ? "hari ini" : `lewat ${-sisa} hari`);

/** Biaya proyek menyentuh 80% RAB, lalu sekali lagi saat melewatinya. Tiap tingkat hanya dikabarkan sekali per orang. */
export async function pengingatAnggaran(db: D1Database) {
  for (const a of await muatAnggaran(db)) {
    const t = tingkatAnggaran(a);
    if (t === "aman") continue;
    const judul = t === "lewat" ? `Biaya ${a.kode} melewati RAB` : `Biaya ${a.kode} mendekati batas RAB`;
    const sudah = new Set((await semua<{ employee_id: string }>(db, "SELECT employee_id FROM notifications WHERE judul = ?", judul)).map((x) => x.employee_id));
    const ke = (await peran(db, ["pm", "finance", "direktur"], a.id)).map((x) => x.id).filter((id) => !sudah.has(id));
    if (ke.length) await kabari(db, ke, "tugas", judul, `${a.nama}: terpakai ${rp(a.biaya)} dari RAB ${rp(a.rab)} (${persenSerapan(a)}%).`, `/kantor/proyek/${a.id}?tab=biaya`);
  }
}

/** Kontrak yang akan berakhir, tenggat THR, dan jatah cuti awal tahun. */
async function pengingatKaryawan(db: D1Database, tanggal: string) {
  const senin = new Date(`${tanggal}T00:00:00Z`).getUTCDay() === 1;
  const kontrak = (
    await semua<{ nama: string; status_kontrak: string; kontrak_sampai: string }>(
      db,
      "SELECT nama, status_kontrak, kontrak_sampai FROM employees WHERE jenis = 'internal' AND aktif = 1 AND kontrak_sampai IS NOT NULL AND kontrak_sampai <= ? ORDER BY kontrak_sampai",
      geserHari(tanggal, 30),
    )
  ).filter((k) => berkontrak(k.status_kontrak) && ingatKontrak(sisaHari(k.kontrak_sampai, tanggal), senin));
  const hr = kontrak.length || tanggal.endsWith("-01-02") || HARI_RAYA.some((h) => [30, 14].includes(sisaHari(h.tanggal, tanggal))) ? await peran(db, ["hr", "direktur"]) : [];
  if (kontrak.length)
    await kabari(
      db, hr.map((h) => h.id), "tugas", `${kontrak.length} kontrak karyawan perlu diputuskan`,
      `${kontrak.slice(0, 5).map((k) => `${k.nama} (${kapan(sisaHari(k.kontrak_sampai, tanggal))})`).join(", ")}. Perpanjang atau akhiri, dan bayar uang kompensasinya.`, "/kantor/payroll?tab=hak",
    );
  for (const h of HARI_RAYA) {
    if (![30, 14].includes(sisaHari(h.tanggal, tanggal))) continue;
    await kabari(db, hr.map((x) => x.id), "tugas", `THR ${h.nama} dibayar paling lambat ${geserHari(h.tanggal, -7)}`, "Hitung dan masukkan ke payroll di tab THR dan kontrak.", `/kantor/payroll?tab=hak&raya=${h.tanggal}`);
  }
  if (tanggal.endsWith("-01-02")) await kabari(db, hr.map((h) => h.id), "tugas", `Jatah cuti ${tanggal.slice(0, 4)} belum diberikan`, "Buka Cuti dan izin, lalu tekan Beri jatah.", "/kantor/tim?tab=pengajuan");
}

/** Lima dan satu hari sebelum tenggat setor dan lapor pajak bulan lalu; berhenti setelah dicatat selesai. */
async function pengingatPajak(db: D1Database, tanggal: string) {
  const masa = geserBulan(tanggal.slice(0, 7), -1);
  const p = await satu<{ buku_mulai: string | null; pajak_pkp: number }>(db, "SELECT buku_mulai, pajak_pkp FROM profil_perusahaan LIMIT 1");
  // Perusahaan yang belum memakai pembukuan di panel tidak perlu diingatkan.
  if (!p?.buku_mulai) return;
  const catatan = await semua<{ jenis: string; setor_tanggal: string | null; lapor_tanggal: string | null }>(db, "SELECT jenis, setor_tanggal, lapor_tanggal FROM pajak_lapor WHERE masa = ?", masa);
  const isi: string[] = [];
  for (const j of ["pph21", "unifikasi", "ppn"] as const) {
    if (j === "ppn" && !p.pajak_pkp) continue;
    const c = catatan.find((x) => x.jenis === j);
    const t = tenggat(masa, j);
    if (c?.lapor_tanggal) continue;
    if (!c?.setor_tanggal && [5, 1].includes(sisaHari(t.setor, tanggal))) isi.push(`setor ${JENIS_LAPOR[j]} ${kapan(sisaHari(t.setor, tanggal))}`);
    if (t.lapor && t.lapor !== t.setor && [5, 1].includes(sisaHari(t.lapor, tanggal))) isi.push(`lapor ${JENIS_LAPOR[j]} ${kapan(sisaHari(t.lapor, tanggal))}`);
  }
  if (isi.length) await kabari(db, (await peran(db, ["finance", "direktur"])).map((f) => f.id), "tugas", "Tenggat pajak mendekat", isi.join("; "), `/kantor/keuangan?tab=pajak&bulan=${masa}`);
}

/** Pengadaan dan kontrak: tiap pagi untuk yang jatuh hari ini, tiap Senin untuk yang masih menunggu. */
export async function pengingatErp(db: D1Database, tanggal: string) {
  const senin = new Date(`${tanggal}T00:00:00Z`).getUTCDay() === 1;
  const e = await muatPengingatErp(db);
  const saat = <T extends { tanggal: string }>(r: T[], maju: number[] = [0]) => r.filter((x) => maju.includes(sisaHari(x.tanggal, tanggal)) || (senin && x.tanggal < tanggal));
  const daftar = (x: string[]) => x.slice(0, 4).join("; ") + (x.length > 4 ? `, dan ${x.length - 4} lainnya` : "");
  const retensi = saat(e.retensi.map((r) => ({ ...r, tanggal: r.sampai })), [14, 0]);
  const tanya = saat(e.penawaran);
  const uji = saat(e.uji, [30, 7]);
  const po = saat(e.po, [-1]);
  if (!retensi.length && !tanya.length && !uji.length && !po.length && !(senin && e.stok.length)) return;
  const [fin, pm] = await Promise.all([peran(db, ["finance", "direktur"]), peran(db, ["pm", "direktur"])]);
  if (retensi.length) await kabari(db, fin.map((x) => x.id), "tugas", `Retensi ${retensi.length} kontrak perlu ditagih`, daftar(retensi.map((r) => `${r.klien} ${rp(r.nilai)}, ${kapan(sisaHari(r.tanggal, tanggal))}`)), "/kantor/keuangan?tab=kontrak");
  if (tanya.length) await kabari(db, pm.map((x) => x.id), "tugas", `Tanyakan kabar ${tanya.length} penawaran`, daftar(tanya.map((q) => `${q.klien} (${q.judul})`)), "/kantor/penjualan?tab=penawaran");
  if (senin && e.stok.length) await kabari(db, [...pm, ...fin].map((x) => x.id), "tugas", `Stok ${e.stok.length} barang menipis`, daftar(e.stok.map((s) => `${s.nama} sisa ${s.sisa.toLocaleString("id-ID")} ${s.satuan}`)), "/kantor/gudang?tab=stok&saring=menipis");
  // Per proyek, supaya PM hanya menerima proyeknya sendiri.
  for (const p of po) await kabari(db, (await peran(db, ["pm", "finance", "direktur"], p.projectId)).map((x) => x.id), "tugas", `Barang ${p.nomor} terlambat`, `${p.vendor} seharusnya mengirim tanggal ${p.tanggal.split("-").reverse().join("/")}. Hubungi vendor atau catat barang yang sudah datang.`, "/kantor/keuangan?tab=po&saring=barang");
  for (const u of uji) await kabari(db, (await peran(db, ["pm", "direktur"], u.projectId)).map((x) => x.id), "tugas", `Uji ulang ${u.nama} ${kapan(sisaHari(u.tanggal, tanggal))}`.slice(0, 160), `${u.klien}. Tawarkan jadwal pengujiannya.`, "/kantor/layanan?tab=aset");
}

/** Pengingat untuk bagian keuangan. Klien tidak dihubungi otomatis; pesannya dikirim orang dari halaman Tagihan. */
async function pengingatTagihan(db: D1Database, tanggal: string) {
  const inv = (
    await semua<{ nomor: string; nominal: number; jatuh_tempo: string; klien: string | null }>(
      db,
      `SELECT i.nomor, i.nominal, i.jatuh_tempo, COALESCE(k.klien_nama, p.klien) AS klien FROM invoices i
       LEFT JOIN kontrak_klien k ON k.id = i.kontrak_id LEFT JOIN projects p ON p.id = i.project_id
       WHERE i.status IN ('terkirim', 'lewat_tempo') ORDER BY i.jatuh_tempo`,
    )
  )
    .map((i) => ({ ...i, sisa: sisaHari(i.jatuh_tempo, tanggal) }))
    .filter((i) => saatnyaDiingatkan(i.sisa));
  const bill = (await semua<{ nomor: string; nominal: number; jatuh_tempo: string; vendor: string }>(db, "SELECT nomor, nominal, jatuh_tempo, vendor FROM vendor_bills WHERE status <> 'lunas' ORDER BY jatuh_tempo"))
    .map((b) => ({ ...b, sisa: sisaHari(b.jatuh_tempo, tanggal) }))
    .filter((b) => saatnyaDiingatkan(b.sisa));
  const lebih = (n: number) => (n > 4 ? `, dan ${n - 4} lainnya` : "");
  const fin = inv.length || bill.length ? (await peran(db, ["finance", "direktur"])).map((f) => f.id) : [];
  if (inv.length)
    await kabari(db, fin, "tugas", `${inv.length} tagihan klien perlu ditindaklanjuti`, inv.slice(0, 4).map((i) => `${i.klien ?? i.nomor} ${rp(i.nominal)}, ${kapan(i.sisa)}`).join("; ") + lebih(inv.length), "/kantor/keuangan");
  if (bill.length)
    await kabari(db, fin, "tugas", `${bill.length} hutang vendor perlu dibayar`, bill.slice(0, 4).map((b) => `${b.vendor} ${rp(b.nominal)}, ${kapan(b.sisa)}`).join("; ") + lebih(bill.length), "/kantor/keuangan?tab=hutang");
  return inv.length + bill.length;
}

export interface RingkasanMingguan {
  mulai: string;
  sampai: string;
  orangHari: number;
  orangHariLalu: number;
  laporan: number;
  insiden: number;
  cedera: number;
  sos: number;
  kasMasuk: number;
  kasKeluar: number;
  tagihanTerbit: number;
  piutangLewat: number;
  menungguLewat: { nomor: string; klien: string; nominal: number; hari: number }[];
  tempoDepan: number;
  tempoDepanJumlah: number;
  hutangDepan: number;
  prospekBaru: number;
  keputusan: number;
  proyek: { id: string; kode: string; nama: string; progres: number | null; naik: number | null; terlambat: number }[];
}

/** Senin pagi: rekap Senin sampai Minggu yang baru lewat untuk direktur. Dibuat sekali per minggu. */
export async function ringkasanMingguan(db: D1Database, o: Opsi): Promise<RingkasanMingguan> {
  const kini = wib();
  const geser = (t: string, n: number) => new Date(Date.parse(`${t}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
  const seninIni = geser(kini.tanggal, -((kini.hari + 6) % 7));
  const mulai = geser(seninIni, -7);
  const sampai = geser(seninIni, -1);
  const a = awalHariUtc(mulai);
  const b = awalHariUtc(seninIni);
  const n = async (sql: string, ...p: unknown[]) => Number((await satu<{ n: number }>(db, sql, ...p))?.n ?? 0);
  const orangHari = (dari: string, ke: string) =>
    n("SELECT COUNT(*) AS n FROM (SELECT DISTINCT employee_id, date(waktu_server, '+7 hours') FROM attendance WHERE jenis = 'masuk' AND status = 'disetujui' AND waktu_server >= ? AND waktu_server < ?)", dari, ke);
  const kas = (arah: string) => n("SELECT COALESCE(SUM(nominal), 0) AS n FROM bank_transactions WHERE arah = ? AND tanggal BETWEEN ? AND ?", arah, mulai, sampai);

  const lewat = await semua<{ nomor: string; klien: string | null; nominal: number; jatuh_tempo: string }>(
    db,
    `SELECT i.nomor, i.nominal, i.jatuh_tempo, COALESCE(k.klien_nama, p.klien) AS klien FROM invoices i
     LEFT JOIN kontrak_klien k ON k.id = i.kontrak_id LEFT JOIN projects p ON p.id = i.project_id
     WHERE i.status IN ('terkirim', 'lewat_tempo') AND i.jatuh_tempo < ? ORDER BY i.jatuh_tempo`,
    kini.tanggal,
  );
  const depan = await satu<{ n: number; j: number }>(db, "SELECT COALESCE(SUM(nominal), 0) AS n, COUNT(*) AS j FROM invoices WHERE status IN ('terkirim', 'lewat_tempo') AND jatuh_tempo BETWEEN ? AND ?", kini.tanggal, geser(kini.tanggal, 7));

  // Progres proyek = rata-rata laporan diterima terakhir tiap site, sama dengan angka di Portal Klien.
  const progres = (batas: string) =>
    semua<{ project_id: string; p: number }>(
      db,
      `SELECT s.project_id, AVG((SELECT d.progres_persen FROM daily_reports d WHERE d.site_id = s.id AND d.status = 'diterima' AND d.tanggal <= ? ORDER BY d.tanggal DESC, d.created_at DESC LIMIT 1)) AS p
       FROM sites s GROUP BY s.project_id`,
      batas,
    );
  const [akhir, awal] = await Promise.all([progres(sampai), progres(geser(mulai, -1))]);
  const nilai = (d: { project_id: string; p: number | null }[], id: string) => {
    const x = d.find((r) => r.project_id === id)?.p;
    return x === null || x === undefined ? null : Math.round(Number(x));
  };
  const proyek = (
    await semua<{ id: string; kode: string; nama: string; terlambat: number }>(
      db,
      "SELECT p.id, p.kode, p.nama, (SELECT COUNT(*) FROM project_tasks t WHERE t.project_id = p.id AND t.selesai < ? AND t.progres < 100) AS terlambat FROM projects p WHERE p.status = 'berjalan' ORDER BY p.kode",
      kini.tanggal,
    )
  ).map((p) => {
    const k = nilai(akhir, p.id);
    return { id: p.id, kode: p.kode, nama: p.nama, progres: k, naik: k === null ? null : k - (nilai(awal, p.id) ?? 0), terlambat: Number(p.terlambat) };
  });

  const isi: RingkasanMingguan = {
    mulai,
    sampai,
    orangHari: await orangHari(a, b),
    orangHariLalu: await orangHari(awalHariUtc(geser(mulai, -7)), a),
    laporan: await n("SELECT COUNT(*) AS n FROM daily_reports WHERE tanggal BETWEEN ? AND ?", mulai, sampai),
    insiden: await n("SELECT COUNT(*) AS n FROM incidents WHERE created_at >= ? AND created_at < ?", a, b),
    cedera: await n("SELECT COUNT(*) AS n FROM incidents WHERE created_at >= ? AND created_at < ? AND cedera = 1", a, b),
    sos: await n("SELECT COUNT(*) AS n FROM sos_events WHERE waktu >= ? AND waktu < ?", a, b),
    kasMasuk: await kas("masuk"),
    kasKeluar: await kas("keluar"),
    tagihanTerbit: await n("SELECT COALESCE(SUM(nominal), 0) AS n FROM invoices WHERE status <> 'draf' AND COALESCE(tanggal, date(created_at, '+7 hours')) BETWEEN ? AND ?", mulai, sampai),
    piutangLewat: lewat.reduce((s, i) => s + Number(i.nominal), 0),
    menungguLewat: lewat.slice(0, 5).map((i) => ({ nomor: i.nomor, klien: i.klien ?? "Klien", nominal: Number(i.nominal), hari: -sisaHari(i.jatuh_tempo, kini.tanggal) })),
    tempoDepan: Number(depan?.n ?? 0),
    tempoDepanJumlah: Number(depan?.j ?? 0),
    hutangDepan: await n("SELECT COALESCE(SUM(nominal), 0) AS n FROM vendor_bills WHERE status <> 'lunas' AND jatuh_tempo <= ?", geser(kini.tanggal, 7)),
    prospekBaru: await n("SELECT COUNT(*) AS n FROM prospects WHERE created_at >= ? AND created_at < ?", a, b),
    keputusan:
      (await n("SELECT COUNT(*) AS n FROM requests WHERE status = 'menunggu'")) +
      (await n("SELECT COUNT(*) AS n FROM purchase_orders WHERE status IN ('menunggu', 'menunggu_direktur')")) +
      (await n("SELECT COUNT(*) AS n FROM material_requests WHERE status = 'menunggu'")),
    proyek,
  };
  await db.prepare("INSERT OR REPLACE INTO weekly_summaries (minggu, isi, dibuat_at) VALUES (?, ?, ?)").bind(mulai, JSON.stringify(isi), new Date().toISOString()).run();
  const dir = await peran(db, ["direktur"]);
  const pokok = [
    `Kas masuk ${rp(isi.kasMasuk)}, keluar ${rp(isi.kasKeluar)}`,
    `piutang lewat tempo ${rp(isi.piutangLewat)}`,
    `${isi.orangHari} orang-hari kerja, ${isi.laporan} laporan`,
    isi.insiden ? `${isi.insiden} insiden K3` : "tanpa insiden K3",
  ].join("; ");
  const baru = await kabari(db, dir.map((d) => d.id), "sistem", `Ringkasan minggu ${mulai}`, `${pokok}.`, `/kantor/mingguan?minggu=${mulai}`);
  await kirimWa(o, dir.filter((d) => baru.has(d.id)).map((d) => d.no_hp), `Ringkasan Magflow ${mulai} sampai ${sampai}\n${pokok}.\n${o.siteUrl}/kantor/mingguan?minggu=${mulai}`);
  return isi;
}

/** Senin pagi: catat laporan mingguan dan beri tahu akun klien tiap proyek berjalan. */
export async function laporanMingguan(db: D1Database, o: Opsi) {
  const { tanggal } = wib();
  const senin = new Date(Date.parse(`${tanggal}T00:00:00Z`) - 7 * 86_400_000).toISOString().slice(0, 10);
  const proyek = await semua<{ id: string; kode: string; nama: string }>(db, "SELECT id, kode, nama FROM projects WHERE status = 'berjalan'");
  let n = 0;
  for (const p of proyek) {
    const r = await db.prepare("INSERT OR IGNORE INTO weekly_reports (project_id, minggu) VALUES (?, ?)").bind(p.id, senin).run();
    if (!r.meta?.changes) continue;
    n++;
    const klien = await semua<{ id: string; no_hp: string }>(
      db,
      "SELECT DISTINCT e.id, e.no_hp FROM user_roles r JOIN employees e ON e.id = r.employee_id WHERE r.role = 'klien' AND r.project_id = ? AND e.aktif = 1",
      p.id,
    );
    const tautan = `/api/dokumen/proyek/${p.id}?minggu=${senin}`;
    await kabari(db, klien.map((k) => k.id), "sistem", `Laporan mingguan ${p.kode}`, `Laporan kemajuan ${p.nama} minggu ${senin} sudah tersedia di Portal Klien.`, tautan);
    await kirimWa(o, klien.map((k) => k.no_hp), `Laporan mingguan ${p.nama} (minggu ${senin}) sudah tersedia: ${o.siteUrl}/portal?proyek=${p.id}`);
  }
  return n;
}

/** Dipanggil tiap jam oleh cron; memilih tugas sesuai jam WIB. */
export async function jalankanTugasJam(db: D1Database, o: Opsi, paksa?: string) {
  const { jam, hari } = wib();
  const hasil: Record<string, unknown> = { eskalasi: await eskalasiTiket(db) };
  if (paksa === "pagi" || jam === 7) hasil.pagi = await tugasPagi(db);
  if (paksa === "mingguan" || (jam === 8 && hari === 1)) {
    hasil.mingguan = await laporanMingguan(db, o);
    hasil.ringkasanMingguan = await ringkasanMingguan(db, o);
  }
  if (paksa === "ringkasan-mingguan") hasil.ringkasanMingguan = await ringkasanMingguan(db, o);
  if (paksa === "pengingat" || jam === 17) hasil.pengingat = await pengingatLaporan(db, o);
  if (paksa === "ringkasan" || jam === 18) hasil.ringkasan = await ringkasanHarian(db, o);
  return hasil;
}
