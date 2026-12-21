import type { D1Database } from "@cloudflare/workers-types";

/**
 * Tugas terjadwal (Cron Trigger tiap jam, lihat cloudflare/worker.ts). Semua tugas idempoten:
 * aman bila jalan dua kali di jam yang sama.
 *
 * - Tiap jam: eskalasi tiket layanan yang melewati batas respons ke PM.
 * - 17.00 WIB: pengingat laporan harian bagi yang sudah absen tetapi belum melapor.
 * - 18.00 WIB: ringkasan harian untuk direktur (disimpan di daily_summaries).
 * - 07.00 WIB: perawatan terjadwal jatuh tempo menjadi tiket; sertifikat habis 30 hari masuk jadwal
 *   pelatihan; pengingat jaminan, kendaraan, dan tender.
 * - Senin 08.00 WIB: laporan mingguan otomatis untuk klien setiap proyek berjalan.
 *
 * Notifikasi masuk ke tabel `notifications` (tampil di aplikasi HP & panel). Bila WA_GATEWAY_URL dan
 * WA_GATEWAY_TOKEN diatur, pesan penting juga dikirim lewat WhatsApp gateway (format Fonnte: target, message).
 */

type Kategori = "persetujuan" | "k3" | "tugas" | "sistem";
interface Opsi {
  waUrl?: string;
  waToken?: string;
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

async function kabari(db: D1Database, ke: string[], kategori: Kategori, judul: string, isi: string, tautan: string | null = null) {
  const unik = [...new Set(ke)].filter(Boolean);
  for (const id of unik) {
    // Jangan kirim notifikasi berjudul sama dua kali di hari yang sama.
    const ada = await satu<{ n: number }>(db, "SELECT COUNT(*) AS n FROM notifications WHERE employee_id = ? AND judul = ? AND created_at >= ?", id, judul, awalHariUtc(wib().tanggal));
    if (Number(ada?.n ?? 0) > 0) continue;
    await db.prepare("INSERT INTO notifications (id, employee_id, kategori, judul, isi, tautan) VALUES (?, ?, ?, ?, ?, ?)").bind(crypto.randomUUID(), id, kategori, judul, isi, tautan).run();
  }
}

async function kirimWa(o: Opsi, noHp: string[], pesan: string) {
  if (!o.waUrl || !o.waToken || !noHp.length) return;
  const target = noHp.map((n) => n.replace(/^\+?62/, "0").replace(/\D/g, "")).join(",");
  try {
    const body = new URLSearchParams({ target, message: pesan, countryCode: "62" });
    await fetch(o.waUrl, { method: "POST", headers: { Authorization: o.waToken, "Content-Type": "application/x-www-form-urlencoded" }, body });
  } catch {
    /* gateway mati tidak boleh menggagalkan tugas lain */
  }
}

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
  await kabari(db, belum.map((b) => b.id), "tugas", "Laporan harian belum dikirim", "Kirim laporan harian sebelum pukul 18.00 dari menu Laporan.");
  for (const b of belum) await kirimWa(o, [b.no_hp], `Halo ${b.nama.split(" ")[0]}, laporan harian ${b.site} hari ini belum masuk. Mohon kirim dari aplikasi Magflow sebelum 18.00. Terima kasih.`);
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
  await kabari(db, dir.map((d) => d.id), "sistem", `Ringkasan harian ${tanggal}`, teks.split("\n").slice(1).join(" · "), "/kantor");
  await kirimWa(o, dir.map((d) => d.no_hp), `${teks}\n${o.siteUrl}/kantor`);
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
    "SELECT nopol, pajak_sampai, kir_sampai FROM vehicles WHERE (pajak_sampai IS NOT NULL AND pajak_sampai <= ?) OR (kir_sampai IS NOT NULL AND kir_sampai <= ?)",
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
  return { perawatan: rencana.length, pelatihan: sert.length };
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
  if (paksa === "mingguan" || (jam === 8 && hari === 1)) hasil.mingguan = await laporanMingguan(db, o);
  if (paksa === "pengingat" || jam === 17) hasil.pengingat = await pengingatLaporan(db, o);
  if (paksa === "ringkasan" || jam === 18) hasil.ringkasan = await ringkasanHarian(db, o);
  return hasil;
}
