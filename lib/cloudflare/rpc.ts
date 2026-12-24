import type { D1Database } from "@cloudflare/workers-types";
import { hitungJarakMeter } from "../lokasi.ts";
import { hitungPph21, iuranPengurang, statusPtkpSah, type TahunBerjalan } from "../pajak.ts";
import { pajakAkhir } from "../hak-kerja.ts";
import { bacaSetelanBpjs, hitungBpjs, iuranObjekPajak, iuranPerusahaan, potonganKaryawan, programTkSah } from "../bpjs.ts";
import { tanggalLokal } from "../salat.ts";
import { adaPeranGlobal, type KonteksAktor } from "./akses.ts";
import { SKEMA_TABEL } from "./skema.ts";

export class AturanBisnisError extends Error {
  public readonly code = "P0001";
  constructor(message: string) {
    super(message);
  }
}

export class AksesDitolakError extends Error {
  public readonly code = "42501";
  constructor(message = "row-level security policy violation") {
    super(message);
  }
}

function tanggalWibHariIni(): string {
  return tanggalLokal("Asia/Jakarta");
}

function tambahHari(ymd: string, hari: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + hari));
  return dt.toISOString().slice(0, 10);
}

/** `nomor_dokumen(p_awalan)` — penomoran dokumen atomik bulanan (`AWALAN/MEP/YYMM/0001`). */
export async function nomorDokumen(db: D1Database, awalan: string): Promise<string> {
  const ymd = tanggalWibHariIni(); // YYYY-MM-DD
  const periode = `${ymd.slice(2, 4)}${ymd.slice(5, 7)}`; // YYMM
  const row = await db
    .prepare(
      `INSERT INTO nomor_dokumen_urut (awalan, periode, terakhir)
       VALUES (?, ?, 1)
       ON CONFLICT (awalan, periode) DO UPDATE SET terakhir = nomor_dokumen_urut.terakhir + 1
       RETURNING terakhir`,
    )
    .bind(awalan, periode)
    .first<{ terakhir: number }>();
  const urut = Number(row?.terakhir ?? 1);
  return `${awalan}/MEP/${periode}/${String(urut).padStart(4, "0")}`;
}

/** `periode_payroll(p_bulan)` — rentang `[mulai, sampai)` berdasarkan tanggal gajian profil perusahaan. */
export async function periodePayroll(
  db: D1Database,
  pBulan: string,
): Promise<{ mulai: string; sampai: string }> {
  const [yStr, mStr] = pBulan.slice(0, 10).split("-");
  const y = Number(yStr);
  const m = Number(mStr); // 1..12
  const profil = await db
    .prepare("SELECT payroll_mulai_tanggal FROM profil_perusahaan WHERE id = 1")
    .first<{ payroll_mulai_tanggal: number }>();
  const n = Math.min(28, Math.max(1, Number(profil?.payroll_mulai_tanggal ?? 1)));

  const fmt = (dt: Date) => dt.toISOString().slice(0, 10);
  if (n <= 1) {
    const mulai = fmt(new Date(Date.UTC(y, m - 1, 1)));
    const sampai = fmt(new Date(Date.UTC(y, m, 1)));
    return { mulai, sampai };
  }
  const mulai = fmt(new Date(Date.UTC(y, m - 2, n)));
  const sampai = fmt(new Date(Date.UTC(y, m - 1, n)));
  return { mulai, sampai };
}

/** `kasbon_sisa(k)` — sisa saldo kasbon dikurangi seluruh potongan payroll. */
export async function kasbonSisa(db: D1Database, kasbonId: string): Promise<number> {
  const row = await db
    .prepare(
      `SELECT kb.nominal - COALESCE((SELECT SUM(p.nominal) FROM kasbon_potongan p WHERE p.kasbon_id = kb.id), 0) AS sisa
       FROM kasbon kb WHERE kb.id = ?`,
    )
    .bind(kasbonId)
    .first<{ sisa: number }>();
  return Math.max(0, Number(row?.sisa ?? 0));
}

/** `daftarkan_perangkat` — aturan satu HP aktif per akun; HP kedua masuk antrean persetujuan HR. */
export async function daftarkanPerangkat(
  db: D1Database,
  employeeId: string,
  args: { p_device_id: string; p_nama_perangkat?: string | null; p_alasan?: string | null },
): Promise<Record<string, unknown>> {
  const kini = new Date().toISOString();
  const aktif = await db
    .prepare("SELECT id, device_id, nama_perangkat, didaftarkan FROM devices WHERE employee_id = ? AND aktif = 1 LIMIT 1")
    .bind(employeeId)
    .first<{ id: string; device_id: string; nama_perangkat: string | null; didaftarkan: string }>();

  if (aktif && aktif.device_id === args.p_device_id) {
    if (args.p_nama_perangkat && args.p_nama_perangkat !== aktif.nama_perangkat) {
      await db.prepare("UPDATE devices SET nama_perangkat = ? WHERE id = ?").bind(args.p_nama_perangkat, aktif.id).run();
    }
    return { status: "aktif", perangkat_id: aktif.id, didaftarkan: aktif.didaftarkan };
  }

  if (!aktif) {
    const id = crypto.randomUUID();
    const row = await db
      .prepare(
        `INSERT INTO devices (id, employee_id, device_id, nama_perangkat, aktif, status, didaftarkan)
         VALUES (?, ?, ?, ?, 1, 'aktif', ?)
         ON CONFLICT (employee_id, device_id) DO UPDATE SET
           nama_perangkat = CASE WHEN excluded.nama_perangkat IN ('HP ini', 'HP baru') THEN COALESCE(devices.nama_perangkat, excluded.nama_perangkat) ELSE excluded.nama_perangkat END,
           aktif = 1,
           status = 'aktif',
           didaftarkan = excluded.didaftarkan
         RETURNING id, didaftarkan`,
      )
      .bind(id, employeeId, args.p_device_id, args.p_nama_perangkat ?? "HP ini", kini)
      .first<{ id: string; didaftarkan: string }>();
    return { status: "aktif", perangkat_id: row?.id ?? id, didaftarkan: row?.didaftarkan ?? kini };
  }

  const idBaru = crypto.randomUUID();
  const row = await db
    .prepare(
      `INSERT INTO devices (id, employee_id, device_id, nama_perangkat, alasan_pindah, aktif, status, didaftarkan)
       VALUES (?, ?, ?, ?, ?, 0, 'menunggu', ?)
       ON CONFLICT (employee_id, device_id) DO UPDATE SET
         nama_perangkat = CASE WHEN excluded.nama_perangkat IN ('HP ini', 'HP baru') THEN COALESCE(devices.nama_perangkat, excluded.nama_perangkat) ELSE excluded.nama_perangkat END,
         alasan_pindah = COALESCE(excluded.alasan_pindah, devices.alasan_pindah),
         aktif = 0,
         status = 'menunggu',
         didaftarkan = excluded.didaftarkan
       RETURNING id`,
    )
    .bind(idBaru, employeeId, args.p_device_id, args.p_nama_perangkat ?? "HP baru", args.p_alasan ?? null, kini)
    .first<{ id: string }>();

  return {
    status: "menunggu_hr",
    perangkat_id: row?.id ?? idBaru,
    hp_lama: aktif.nama_perangkat ?? "HP sebelumnya",
  };
}

/** `setujui_pindah_hp` — persetujuan HR/Direktur untuk pemindahan perangkat HP karyawan. */
export async function setujuiPindahHp(
  db: D1Database,
  aktor: KonteksAktor,
  args: { p_device_row_id: string; p_setuju: boolean; p_catatan?: string | null },
): Promise<Record<string, unknown>> {
  if (!adaPeranGlobal(aktor, ["hr", "direktur"])) {
    throw new AturanBisnisError("Hanya HR atau Direktur yang bisa menyetujui pindah HP");
  }
  const target = await db
    .prepare("SELECT id, employee_id FROM devices WHERE id = ?")
    .bind(args.p_device_row_id)
    .first<{ id: string; employee_id: string }>();
  if (!target) {
    throw new AturanBisnisError("Permintaan perangkat tidak ditemukan");
  }
  const kini = new Date().toISOString();
  if (args.p_setuju) {
    await db
      .prepare("UPDATE devices SET aktif = 0, status = 'nonaktif' WHERE employee_id = ? AND aktif = 1 AND id <> ?")
      .bind(target.employee_id, target.id)
      .run();
    await db
      .prepare("UPDATE devices SET aktif = 1, status = 'aktif', disetujui_oleh = ?, didaftarkan = ? WHERE id = ?")
      .bind(aktor.employeeId, kini, target.id)
      .run();
  } else {
    await db
      .prepare("UPDATE devices SET aktif = 0, status = 'ditolak', disetujui_oleh = ? WHERE id = ?")
      .bind(aktor.employeeId, target.id)
      .run();
  }
  await db
    .prepare(
      "INSERT INTO approvals (id, objek, objek_id, penyetuju_id, keputusan, catatan, waktu) VALUES (?, 'devices', ?, ?, ?, ?, ?)",
    )
    .bind(
      crypto.randomUUID(),
      target.id,
      aktor.employeeId,
      args.p_setuju ? "disetujui" : "ditolak",
      args.p_catatan ?? null,
      kini,
    )
    .run();
  return { ok: true, status: args.p_setuju ? "aktif" : "ditolak" };
}

/** `atur_persetujuan_pdp` — catat/cabut persetujuan UU PDP; bila dicabut, hapus seluruh template wajah. */
export async function aturPersetujuanPdp(
  db: D1Database,
  employeeId: string,
  setuju: boolean,
): Promise<string | null> {
  const waktu = setuju ? new Date().toISOString() : null;
  await db
    .prepare("UPDATE employees SET persetujuan_pdp_at = ?, updated_at = ? WHERE id = ?")
    .bind(waktu, new Date().toISOString(), employeeId)
    .run();
  if (!setuju) {
    await db.prepare("DELETE FROM face_templates WHERE employee_id = ?").bind(employeeId).run();
  }
  return waktu;
}

/** `kartu_identitas_publik(p_nik)` — verifikasi kartu identitas QR personel gardu induk. */
export async function kartuIdentitasPublik(
  db: D1Database,
  nik: string,
): Promise<Record<string, unknown> | null> {
  const emp = await db
    .prepare("SELECT id, nik, nama, jabatan, aktif FROM employees WHERE nik = ? AND aktif = 1 LIMIT 1")
    .bind(nik)
    .first<{ id: string; nik: string; nama: string; jabatan: string | null; aktif: number }>();
  if (!emp) return null;

  const hariIni = tanggalWibHariIni();
  const [{ results: certs }, penugasan] = await Promise.all([
    db
      .prepare(
        `SELECT jenis, nomor, berlaku_sampai
         FROM certificates
         WHERE employee_id = ?
         ORDER BY CASE WHEN berlaku_sampai IS NULL THEN 1 ELSE 0 END, berlaku_sampai ASC`,
      )
      .bind(emp.id)
      .all<{ jenis: string; nomor: string | null; berlaku_sampai: string | null }>(),
    db
      .prepare(
        `SELECT p.nama AS proyek, p.kode AS kode, COALESCE(p.klien, '-') AS klien, s.nama AS site, a.shift AS shift
         FROM assignments a
         JOIN sites s ON s.id = a.site_id
         JOIN projects p ON p.id = s.project_id
         WHERE a.employee_id = ?
           AND a.tanggal_mulai <= ?
           AND (a.tanggal_selesai IS NULL OR a.tanggal_selesai >= ?)
         ORDER BY a.tanggal_mulai DESC
         LIMIT 1`,
      )
      .bind(emp.id, hariIni, hariIni)
      .first<{ proyek: string; kode: string; klien: string; site: string; shift: string }>(),
  ]);

  return {
    nik: emp.nik,
    nama: emp.nama,
    jabatan: emp.jabatan ?? "Personel Lapangan",
    aktif: true,
    sertifikat: (certs ?? []).map((c) => ({
      jenis: c.jenis,
      nomor: c.nomor,
      berlaku_sampai: c.berlaku_sampai,
      berlaku: !c.berlaku_sampai || c.berlaku_sampai >= hariIni,
    })),
    proyek_hari_ini: penugasan ?? null,
  };
}

/** Bruto, iuran pengurang, dan pajak Januari sampai November tahun yang sama; hanya dibutuhkan untuk hitungan Desember. */
async function pajakTahunBerjalan(db: D1Database, employeeId: string, bulan: string): Promise<{ tahun: TahunBerjalan; akhir: { terakhir: boolean; lengkap: boolean } }> {
  const tahunIni = Number(bulan.slice(0, 4));
  const e = await db
    .prepare(
      `SELECT e.mulai_kerja, e.berhenti, e.status_kontrak, s.skema, s.bpjs_persen_karyawan AS persen_lama, g.mulai_bulan, g.sampai_bulan, g.gaji + g.lain + g.bonus + g.asuransi AS bruto, g.iuran, g.pajak,
              (SELECT payroll_mulai_tanggal FROM profil_perusahaan LIMIT 1) AS mulai_tanggal
       FROM employees e LEFT JOIN salary_components s ON s.employee_id = e.id LEFT JOIN gaji_awal g ON g.employee_id = e.id AND g.tahun = ? WHERE e.id = ?`,
    )
    .bind(tahunIni, employeeId)
    .first<Record<string, unknown>>();
  const dasar = {
    bulan,
    mulaiKerja: (e?.mulai_kerja as string | null) ?? null,
    berhenti: (e?.berhenti as string | null) ?? null,
    mulaiTanggal: Number(e?.mulai_tanggal ?? 1) || 1,
    tidakTetap: e?.skema === "harian" || e?.status_kontrak === "harian",
  };
  const kosong = { bulan: 0, bruto: 0, iuran: 0, pajak: 0 };
  if (!pajakAkhir({ ...dasar, tercatat: [] }).terakhir) return { tahun: kosong, akhir: { terakhir: false, lengkap: false } };
  const sampaiAwal = Number(e?.sampai_bulan ?? 0);
  const { results } = await db
    .prepare(
      `SELECT CAST(substr(p.bulan, 6, 2) AS INTEGER) AS ke, l.gaji_pokok + l.tunjangan + l.uang_makan + l.transport + l.lembur + l.sppd + l.bonus + l.bpjs_kes_p + l.bpjs_jkk_p + l.bpjs_jkm_p AS bruto,
              l.bpjs_jht + l.bpjs_jp AS iuran, l.pph21 AS pajak, CASE WHEN l.bpjs_jht + l.bpjs_jp + l.bpjs_kes = 0 THEN l.potongan_bpjs ELSE 0 END AS bpjs_lama
       FROM payroll_lines l JOIN payroll_periods p ON p.id = l.period_id WHERE l.employee_id = ? AND p.bulan >= ? AND p.bulan < ?`,
    )
    .bind(employeeId, `${tahunIni}-01-01`, bulan)
    .all<{ ke: number; bruto: number; iuran: number; pajak: number; bpjs_lama: number }>();
  // Bulan yang sudah tercakup isian awal tidak dihitung dua kali.
  const baris = (results ?? []).filter((b) => b.ke > sampaiAwal);
  const tercatat = baris.map((b) => b.ke);
  for (let b = Number(e?.mulai_bulan ?? 1); b <= sampaiAwal; b++) tercatat.push(b);
  const a = pajakAkhir({ ...dasar, tercatat });
  const tahun = baris.reduce<TahunBerjalan>(
    // Periode sebelum iuran dirinci hanya menyimpan satu angka potongan.
    (t, b) => ({ ...t, bruto: t.bruto + Number(b.bruto), iuran: t.iuran + Number(b.iuran) + iuranPengurang(Number(b.bpjs_lama), Number(e?.persen_lama ?? 4)), pajak: t.pajak + Number(b.pajak) }),
    { bulan: Number(bulan.slice(5, 7)) - a.bulanMulai, bruto: Number(e?.bruto ?? 0), iuran: Number(e?.iuran ?? 0), pajak: Number(e?.pajak ?? 0) },
  );
  return { tahun, akhir: { terakhir: true, lengkap: a.kurang.length === 0 } };
}

/** Hitung ulang PPh 21 otomatis satu baris gaji setelah bonus berubah atau isian manual dilepas. */
export async function hitungUlangPph(db: D1Database, lineId: string): Promise<void> {
  const l = await db
    .prepare(
      `SELECT l.*, p.bulan, p.status AS status_periode, s.status_ptkp, s.bpjs_persen_karyawan
       FROM payroll_lines l JOIN payroll_periods p ON p.id = l.period_id LEFT JOIN salary_components s ON s.employee_id = l.employee_id WHERE l.id = ?`,
    )
    .bind(lineId)
    .first<Record<string, unknown>>();
  if (!l || l.status_periode === "dikunci" || Number(l.pph21_manual)) return;
  const n = (k: string) => Number(l[k] ?? 0);
  const bruto = n("gaji_pokok") + n("tunjangan") + n("uang_makan") + n("transport") + n("lembur") + n("sppd") + n("bonus");
  const rinci = n("bpjs_jht") + n("bpjs_jp") + n("bpjs_kes") > 0;
  const bulan = String(l.bulan);
  const h = statusPtkpSah(l.status_ptkp)
    ? hitungPph21({
        status: l.status_ptkp,
        bulanKe: Number(bulan.slice(5, 7)),
        bruto: bruto + n("bpjs_kes_p") + n("bpjs_jkk_p") + n("bpjs_jkm_p"),
        iuran: rinci ? n("bpjs_jht") + n("bpjs_jp") : iuranPengurang(n("potongan_bpjs"), n("bpjs_persen_karyawan")),
        ...(await pajakTahunBerjalan(db, String(l.employee_id), bulan)),
      })
    : { pajak: 0, dasar: null };
  const bersih = bruto - n("potongan_bpjs") - h.pajak - n("potongan_lain") - n("potongan_kasbon");
  await db.prepare("UPDATE payroll_lines SET pph21 = ?, pph21_dasar = ?, bersih = ? WHERE id = ?").bind(h.pajak, h.dasar, bersih, lineId).run();
}

/** `rekap_payroll(p_bulan)` — perhitungan lengkap payroll bulanan/harian, tarif site, lembur, SPPD, BPJS, & kasbon. */
export async function rekapPayroll(
  db: D1Database,
  aktor: KonteksAktor | null,
  pBulan: string,
  modeAdmin = false,
): Promise<number> {
  if (!modeAdmin && (!aktor || !adaPeranGlobal(aktor, ["hr", "finance", "direktur"]))) {
    throw new AturanBisnisError("Hanya HR, Finance, atau Direktur yang bisa merekap payroll");
  }

  const vBulan = `${pBulan.slice(0, 7)}-01`;
  const { mulai: vAwal, sampai: vAkhir } = await periodePayroll(db, vBulan);

  let period = await db
    .prepare("SELECT id, status FROM payroll_periods WHERE bulan = ?")
    .bind(vBulan)
    .first<{ id: string; status: string }>();
  if (!period) {
    const pid = crypto.randomUUID();
    await db
      .prepare("INSERT INTO payroll_periods (id, bulan, mulai, sampai, status) VALUES (?, ?, ?, ?, 'draf')")
      .bind(pid, vBulan, vAwal, vAkhir)
      .run();
    period = { id: pid, status: "draf" };
  }
  if (period.status === "dikunci") {
    throw new AturanBisnisError("Periode payroll sudah dikunci");
  }

  // Simpan penyesuaian manual (bonus, PPh21, potongan lain, catatan) sebelum hitung ulang.
  const { results: manualRows } = await db
    .prepare("SELECT employee_id, bonus - thr - kompensasi AS bonus, pph21, pph21_manual, potongan_lain, catatan FROM payroll_lines WHERE period_id = ?")
    .bind(period.id)
    .all<{ employee_id: string; bonus: number; pph21: number; pph21_manual: number; potongan_lain: number; catatan: string | null }>();
  const manualMap = new Map((manualRows ?? []).map((r) => [r.employee_id, r]));
  const { results: hakRows } = await db.prepare("SELECT employee_id, jenis, SUM(nominal) AS nominal FROM hak_gaji WHERE bulan = ? GROUP BY employee_id, jenis").bind(vBulan).all<{ employee_id: string; jenis: string; nominal: number }>();
  const hakMap = new Map((hakRows ?? []).map((h) => [`${h.employee_id}|${h.jenis}`, Number(h.nominal)]));

  await db.prepare("DELETE FROM kasbon_potongan WHERE period_id = ?").bind(period.id).run();
  await db.prepare("DELETE FROM payroll_lines WHERE period_id = ?").bind(period.id).run();
  await db
    .prepare("UPDATE payroll_periods SET mulai = ?, sampai = ? WHERE id = ?")
    .bind(vAwal, vAkhir, period.id)
    .run();

  // Muat seluruh site, tarif_site, kehadiran masuk, absen_manual, lembur, sppd, kasbon, dan karyawan aktif.
  const awalUtc = new Date(`${vAwal}T00:00:00+09:00`);
  awalUtc.setUTCDate(awalUtc.getUTCDate() - 1);
  const akhirUtc = new Date(`${vAkhir}T23:59:59+07:00`);
  akhirUtc.setUTCDate(akhirUtc.getUTCDate() + 1);

  const [
    { results: siteRows },
    { results: tarifRows },
    { results: attRows },
    { results: manualAttRows },
    { results: reqRows },
    { results: empRows },
    { results: scRows },
    { results: kasbonRows },
  ] = await Promise.all([
    db.prepare("SELECT id, zona_waktu FROM sites").all<{ id: string; zona_waktu: string }>(),
    db
      .prepare(
        "SELECT site_id, golongan, upah_harian, uang_makan, transport, tunjangan_site, tarif_lembur_jam FROM tarif_site",
      )
      .all<{
        site_id: string;
        golongan: string | null;
        upah_harian: number;
        uang_makan: number;
        transport: number;
        tunjangan_site: number;
        tarif_lembur_jam: number;
      }>(),
    db
      .prepare(
        `SELECT employee_id, site_id, waktu_server
         FROM attendance
         WHERE jenis = 'masuk' AND status = 'disetujui'
           AND waktu_server >= ? AND waktu_server <= ?
         ORDER BY waktu_server ASC`,
      )
      .bind(awalUtc.toISOString(), akhirUtc.toISOString())
      .all<{ employee_id: string; site_id: string; waktu_server: string }>(),
    db
      .prepare("SELECT employee_id, site_id, tanggal FROM absen_manual WHERE tanggal >= ? AND tanggal < ?")
      .bind(vAwal, vAkhir)
      .all<{ employee_id: string; site_id: string; tanggal: string }>(),
    db
      .prepare(
        `SELECT employee_id, jenis, mulai, selesai, jam
         FROM requests
         WHERE status = 'disetujui' AND jenis IN ('lembur', 'sppd')`,
      )
      .all<{ employee_id: string; jenis: string; mulai: string; selesai: string | null; jam: number | null }>(),
    db
      .prepare(
        `SELECT e.id, e.jabatan, e.aktif, trim(coalesce(e.bpjs_tk, '')) AS no_tk, trim(coalesce(e.bpjs_kes, '')) AS no_kes, b.tk_program, b.kes, b.upah AS upah_lapor
         FROM employees e LEFT JOIN bpjs_peserta b ON b.employee_id = e.id WHERE e.jenis = 'internal'`,
      )
      .all<{ id: string; jabatan: string | null; aktif: number; no_tk: string; no_kes: string; tk_program: string | null; kes: number | null; upah_lapor: number | null }>(),
    db.prepare("SELECT * FROM salary_components").all<Record<string, unknown>>(),
    db
      .prepare(
        "SELECT id, employee_id, nominal, cicilan, tanggal, created_at FROM kasbon WHERE status = 'disetujui' AND tanggal < ? ORDER BY tanggal ASC, created_at ASC",
      )
      .bind(vAkhir)
      .all<{ id: string; employee_id: string; nominal: number; cicilan: number; tanggal: string; created_at: string }>(),
  ]);

  const zonaSite = new Map((siteRows ?? []).map((s) => [s.id, s.zona_waktu || "Asia/Jakarta"]));
  // Peta hadir: `${employee_id}|${tanggal}` -> site_id
  const hariHadir = new Map<string, { employee_id: string; tanggal: string; site_id: string }>();
  for (const a of attRows ?? []) {
    const zona = zonaSite.get(a.site_id) ?? "Asia/Jakarta";
    const tgl = tanggalLokal(zona, new Date(a.waktu_server));
    if (tgl < vAwal || tgl >= vAkhir) continue;
    const kunci = `${a.employee_id}|${tgl}`;
    if (!hariHadir.has(kunci)) {
      hariHadir.set(kunci, { employee_id: a.employee_id, tanggal: tgl, site_id: a.site_id });
    }
  }
  for (const m of manualAttRows ?? []) {
    const kunci = `${m.employee_id}|${m.tanggal}`;
    if (!hariHadir.has(kunci)) {
      hariHadir.set(kunci, { employee_id: m.employee_id, tanggal: m.tanggal, site_id: m.site_id });
    }
  }

  const setelanBpjs = bacaSetelanBpjs(
    await db.prepare("SELECT bpjs_jkk_persen, bpjs_batas_jp, bpjs_batas_kes, bpjs_upah_min FROM profil_perusahaan WHERE id = 1").first<Record<string, unknown>>(),
  );
  const pernahHadir = new Set([...hariHadir.values()].map((h) => h.employee_id));
  const scMap = new Map((scRows ?? []).map((s) => [String(s.employee_id), s]));

  function cariTarifSite(siteId: string, jabatan: string | null) {
    const jab = (jabatan ?? "").trim().toLowerCase();
    const kandidat = (tarifRows ?? []).filter((t) => {
      if (t.site_id !== siteId) return false;
      if (t.golongan === null || t.golongan === "") return true;
      return t.golongan.trim().toLowerCase() === jab;
    });
    kandidat.sort((a, b) => (a.golongan ? 0 : 1) - (b.golongan ? 0 : 1));
    return kandidat[0] ?? null;
  }

  let jumlah = 0;
  for (const emp of empRows ?? []) {
    const sc = scMap.get(emp.id);
    const skema = String(sc?.skema ?? "bulanan");
    // Pekerja harian yang kontraknya berhenti di tengah periode tetap dibayar untuk hari kerjanya.
    // Begitu juga yang sudah nonaktif tetapi THR atau kompensasi kontraknya dimasukkan ke bulan ini.
    const hanyaHak = !emp.aktif && skema !== "harian" && (hakMap.has(`${emp.id}|thr`) || hakMap.has(`${emp.id}|kompensasi`));
    if (!emp.aktif && !hanyaHak && !(skema === "harian" && (pernahHadir.has(emp.id) || hakMap.has(`${emp.id}|kompensasi`)))) continue;
    const gpDasar = hanyaHak ? 0 : Number(sc?.gaji_pokok ?? 0);
    const upahHarianSc = Number(sc?.upah_harian ?? 0);
    const tunjJabatan = hanyaHak ? 0 : Number(sc?.tunjangan_jabatan ?? 0);
    const tunjSiteSc = Number(sc?.tunjangan_site_harian ?? 0);
    const lemburSc = Number(sc?.tarif_lembur_jam ?? 0);
    const sppdHarian = Number(sc?.uang_sppd_harian ?? 0);

    // Kelompokkan hari hadir & jam lembur per site (null jika lembur di tanggal tanpa absen site).
    const perSite = new Map<string | null, { hari: number; jam: number }>();
    let totalHari = 0;
    for (const h of hariHadir.values()) {
      if (h.employee_id !== emp.id) continue;
      totalHari += 1;
      const entri = perSite.get(h.site_id) ?? { hari: 0, jam: 0 };
      entri.hari += 1;
      perSite.set(h.site_id, entri);
    }

    let totalJamLembur = 0;
    let hariSppd = 0;
    for (const rq of reqRows ?? []) {
      if (rq.employee_id !== emp.id) continue;
      const tglMulai = tanggalLokal("Asia/Jakarta", new Date(rq.mulai));
      if (tglMulai < vAwal || tglMulai >= vAkhir) continue;
      if (rq.jenis === "lembur") {
        const jam = Number(rq.jam ?? 0);
        totalJamLembur += jam;
        const siteHariItu = hariHadir.get(`${emp.id}|${tglMulai}`)?.site_id ?? null;
        const entri = perSite.get(siteHariItu) ?? { hari: 0, jam: 0 };
        entri.jam += jam;
        perSite.set(siteHariItu, entri);
      } else if (rq.jenis === "sppd") {
        const tglSelesai = rq.selesai ? tanggalLokal("Asia/Jakarta", new Date(rq.selesai)) : tglMulai;
        const selisih = Math.floor((Date.parse(tglSelesai) - Date.parse(tglMulai)) / 86_400_000) + 1;
        hariSppd += Math.max(1, selisih);
      }
    }

    let vGp = skema === "bulanan" ? gpDasar : 0;
    let vTun = tunjJabatan;
    let vMakan = 0;
    let vTrans = 0;
    let vLembur = 0;

    const lineId = crypto.randomUUID();
    const barisSiteInsert: {
      site_id: string | null;
      hari: number;
      upah: number;
      uang_makan: number;
      transport: number;
      tunjangan_site: number;
      lembur_jam: number;
      lembur: number;
    }[] = [];

    for (const [sid, agg] of perSite.entries()) {
      const ts = sid ? cariTarifSite(sid, emp.jabatan) : null;
      const tarifUpah = upahHarianSc > 0 ? upahHarianSc : Number(ts?.upah_harian ?? 0);
      const upah = skema === "harian" ? tarifUpah * agg.hari : 0;
      const um = Number(ts?.uang_makan ?? 0) * agg.hari;
      const tr = Number(ts?.transport ?? 0) * agg.hari;
      const tarifTs = Number(ts?.tunjangan_site ?? 0) > 0 ? Number(ts?.tunjangan_site) : tunjSiteSc;
      const tunjSite = tarifTs * agg.hari;
      const tarifLb = Number(ts?.tarif_lembur_jam ?? 0) > 0 ? Number(ts?.tarif_lembur_jam) : lemburSc;
      const lb = Math.round(tarifLb * agg.jam);

      vGp += upah;
      vMakan += um;
      vTrans += tr;
      vTun += tunjSite;
      vLembur += lb;

      barisSiteInsert.push({
        site_id: sid,
        hari: agg.hari,
        upah,
        uang_makan: um,
        transport: tr,
        tunjangan_site: tunjSite,
        lembur_jam: agg.jam,
        lembur: lb,
      });
    }

    const vSppd = sppdHarian * hariSppd;
    const bpjs = hitungBpjs(
      {
        upah: vGp + (vGp > 0 ? tunjJabatan : 0),
        upahLapor: Number(emp.upah_lapor ?? 0),
        program: !hanyaHak && emp.no_tk && programTkSah(emp.tk_program) ? emp.tk_program : "tidak",
        kes: Boolean(!hanyaHak && emp.no_kes && emp.kes),
      },
      setelanBpjs,
    );
    const vBpjs = potonganKaryawan(bpjs);
    const bpjsPerusahaan = iuranPerusahaan(bpjs);

    let vKasbon = 0;
    const kasbonKaryawan = (kasbonRows ?? []).filter((k) => k.employee_id === emp.id);
    const potonganInsert: { kasbon_id: string; nominal: number }[] = [];
    for (const kb of kasbonKaryawan) {
      const sisa = await kasbonSisa(db, kb.id);
      const cicil = Math.min(Number(kb.cicilan), sisa);
      if (cicil > 0) {
        potonganInsert.push({ kasbon_id: kb.id, nominal: cicil });
        vKasbon += cicil;
      }
    }

    const man = manualMap.get(emp.id);
    // THR dan kompensasi kontrak ikut angka bonus, dan dirinci terpisah untuk slip.
    const vThr = hakMap.get(`${emp.id}|thr`) ?? 0;
    const vKompensasi = hakMap.get(`${emp.id}|kompensasi`) ?? 0;
    const vBonus = Number(man?.bonus ?? 0) + vThr + vKompensasi;
    const pphManual = Boolean(Number(man?.pph21_manual ?? 0));
    let vPph = Number(man?.pph21 ?? 0);
    let vPphDasar: string | null = pphManual ? "Diisi manual" : null;
    if (!pphManual) {
      vPph = 0;
      const status = sc?.status_ptkp;
      if (statusPtkpSah(status)) {
        const h = hitungPph21({
          status,
          bulanKe: Number(vBulan.slice(5, 7)),
          bruto: vGp + vTun + vMakan + vTrans + vLembur + vSppd + vBonus + iuranObjekPajak(bpjs),
          iuran: bpjs.jht + bpjs.jp,
          ...(await pajakTahunBerjalan(db, emp.id, vBulan)),
        });
        vPph = h.pajak;
        vPphDasar = h.dasar;
      }
    }
    const vLain = Number(man?.potongan_lain ?? 0);
    const vCatatan = man?.catatan ?? null;
    const bersih = vGp + vTun + vMakan + vTrans + vLembur + vSppd + vBonus - vBpjs - vPph - vLain - vKasbon;

    await db
      .prepare(
        `INSERT INTO payroll_lines (
          id, period_id, employee_id, hari_masuk, hari_di_site, lembur_jam, hari_sppd,
          gaji_pokok, tunjangan, uang_makan, transport, lembur, sppd, bonus,
          potongan_bpjs, pph21, pph21_manual, pph21_dasar, potongan_lain, potongan_kasbon, catatan, bersih,
          bpjs_dasar, bpjs_jht, bpjs_jp, bpjs_kes, bpjs_jht_p, bpjs_jp_p, bpjs_kes_p, bpjs_jkk_p, bpjs_jkm_p, thr, kompensasi
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        lineId,
        period.id,
        emp.id,
        totalHari,
        totalHari,
        totalJamLembur,
        hariSppd,
        vGp,
        vTun,
        vMakan,
        vTrans,
        vLembur,
        vSppd,
        vBonus,
        vBpjs,
        vPph,
        pphManual ? 1 : 0,
        vPphDasar,
        vLain,
        vKasbon,
        vCatatan,
        bersih,
        bpjs.dasar,
        bpjs.jht,
        bpjs.jp,
        bpjs.kes,
        bpjs.jhtP,
        bpjs.jpP,
        bpjs.kesP,
        bpjs.jkkP,
        bpjs.jkmP,
        vThr,
        vKompensasi,
      )
      .run();

    for (const bs of barisSiteInsert) {
      await db
        .prepare(
          `INSERT INTO payroll_line_sites (
            id, line_id, site_id, hari, upah, uang_makan, transport, tunjangan_site, lembur_jam, lembur, bpjs
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          crypto.randomUUID(),
          lineId,
          bs.site_id,
          bs.hari,
          bs.upah,
          bs.uang_makan,
          bs.transport,
          bs.tunjangan_site,
          bs.lembur_jam,
          bs.lembur,
          // Iuran perusahaan pekerja harian ikut site tempat upahnya jatuh; gaji bulanan tetap biaya kantor.
          skema === "harian" && vGp > 0 ? Math.round((bpjsPerusahaan * bs.upah) / vGp) : 0,
        )
        .run();
    }

    for (const kp of potonganInsert) {
      await db
        .prepare("INSERT INTO kasbon_potongan (kasbon_id, period_id, nominal) VALUES (?, ?, ?)")
        .bind(kp.kasbon_id, period.id, kp.nominal)
        .run();
    }

    jumlah += 1;
  }

  await db.prepare("UPDATE payroll_periods SET status = 'direkap' WHERE id = ?").bind(period.id).run();
  return jumlah;
}

/** Dispatcher seluruh pemanggilan `.rpc(nama, parameter)` pada D1. */
export async function jalankanRpc(
  db: D1Database,
  nama: string,
  args: Record<string, unknown> = {},
  aktor: KonteksAktor | null = null,
  modeAdmin = false,
): Promise<unknown> {
  switch (nama) {
    case "nomor_dokumen":
      return nomorDokumen(db, String(args.p_awalan ?? "DOK"));

    case "daftarkan_perangkat":
      if (!aktor) throw new AturanBisnisError("Belum masuk");
      return daftarkanPerangkat(db, aktor.employeeId, {
        p_device_id: String(args.p_device_id ?? ""),
        p_nama_perangkat: (args.p_nama_perangkat as string | null) ?? null,
        p_alasan: (args.p_alasan as string | null) ?? null,
      });

    case "setujui_pindah_hp":
      if (!aktor) throw new AturanBisnisError("Belum masuk");
      return setujuiPindahHp(db, aktor, {
        p_device_row_id: String(args.p_device_row_id ?? ""),
        p_setuju: Boolean(args.p_setuju),
        p_catatan: (args.p_catatan as string | null) ?? null,
      });

    case "atur_persetujuan_pdp":
      if (!aktor) throw new AturanBisnisError("Belum masuk");
      return aturPersetujuanPdp(db, aktor.employeeId, Boolean(args.p_setuju));

    case "kartu_identitas_publik":
      return kartuIdentitasPublik(db, String(args.p_nik ?? ""));

    case "periode_payroll":
      return periodePayroll(db, String(args.p_bulan ?? `${tanggalWibHariIni().slice(0, 7)}-01`));

    case "kasbon_sisa":
      return kasbonSisa(db, String(args.k ?? ""));

    case "rekap_payroll":
      return rekapPayroll(db, aktor, String(args.p_bulan ?? ""), modeAdmin);

    case "hitung_ulang_pph":
      if (!modeAdmin) throw new AksesDitolakError();
      return hitungUlangPph(db, String(args.p_line ?? ""));

    case "nomor_hp_terdaftar": {
      const r = await db
        .prepare("SELECT 1 AS ada FROM employees WHERE no_hp = ? AND aktif = 1 LIMIT 1")
        .bind(String(args.p_no_hp ?? ""))
        .first<{ ada: number }>();
      return Boolean(r?.ada);
    }

    case "status_pin": {
      if (!aktor) throw new AturanBisnisError("Belum masuk");
      const r = await db
        .prepare("SELECT pin_salt, diperbarui FROM employee_pins WHERE employee_id = ?")
        .bind(aktor.employeeId)
        .first<{ pin_salt: string; diperbarui: string }>();
      return r ? { sudah_ada: true, salt: r.pin_salt, diperbarui: r.diperbarui } : { sudah_ada: false };
    }

    case "simpan_pin": {
      if (!aktor) throw new AturanBisnisError("Belum masuk");
      const hash = String(args.p_hash ?? "");
      const salt = String(args.p_salt ?? "");
      if (hash.length < 32 || salt.length < 16) throw new AturanBisnisError("Format PIN tidak sah");
      await db
        .prepare(
          `INSERT INTO employee_pins (employee_id, pin_hash, pin_salt, diperbarui)
           VALUES (?, ?, ?, ?)
           ON CONFLICT (employee_id) DO UPDATE SET pin_hash = excluded.pin_hash, pin_salt = excluded.pin_salt, diperbarui = excluded.diperbarui`,
        )
        .bind(aktor.employeeId, hash, salt, new Date().toISOString())
        .run();
      return null;
    }

    case "verifikasi_pin": {
      if (!aktor) return false;
      const r = await db
        .prepare("SELECT pin_hash FROM employee_pins WHERE employee_id = ?")
        .bind(aktor.employeeId)
        .first<{ pin_hash: string }>();
      return r?.pin_hash === String(args.p_hash ?? "");
    }

    case "jam_server":
      return new Date().toISOString();

    case "verifikasi_dokumen_publik": {
      const r = await db
        .prepare(
          "SELECT kode_verif AS kode, judul, tanggal, alat_ukur, lulus, saksi_klien FROM test_records WHERE kode_verif = ? LIMIT 1",
        )
        .bind(String(args.p_kode ?? ""))
        .first<Record<string, unknown>>();
      return r ? { ...r, lulus: Boolean(r.lulus) } : null;
    }

    default:
      throw new Error(`Fungsi RPC '${nama}' tidak dikenal.`);
  }
}

/* -----------------------------------------------------------------------
 * Hook Bisnis & Efek Samping Mutasi (pengganti Trigger PL/pgSQL)
 * --------------------------------------------------------------------- */

export async function kaitSebelumInsert(
  db: D1Database,
  tabel: string,
  baris: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const kini = new Date().toISOString();
  const b = { ...baris };

  if (tabel === "attendance") {
    b.waktu_server = kini;
    b.disetujui_oleh = null;
    const offline = Boolean(b.offline);
    const akurasi = b.akurasi != null ? Number(b.akurasi) : null;
    if (!offline && akurasi !== null && akurasi > 100) {
      throw new AturanBisnisError("Akurasi GPS terlalu rendah (> 100 m). Pindah ke area terbuka lalu coba lagi.");
    }
    const site = await db
      .prepare("SELECT lat, lng, radius_m FROM sites WHERE id = ?")
      .bind(String(b.site_id ?? ""))
      .first<{ lat: number; lng: number; radius_m: number }>();
    if (!site) throw new AturanBisnisError("Site tidak ditemukan");

    if (b.lat != null && b.lng != null) {
      const jarak = hitungJarakMeter(site.lat, site.lng, Number(b.lat), Number(b.lng));
      b.jarak_m = Math.round(jarak * 100) / 100;
      b.dalam_area = jarak <= site.radius_m && (akurasi ?? 0) <= 100;
    } else {
      b.dalam_area = false;
    }

    if (!b.dalam_area) {
      if (!String(b.alasan_luar_area ?? "").trim()) {
        throw new AturanBisnisError("Di luar area kerja: alasan wajib diisi");
      }
      b.status = "menunggu";
    } else {
      b.status = "disetujui";
    }
    if (b.wajah_cocok === false) {
      b.perlu_periksa_hr = true;
    }
  }

  if (tabel === "bast_handovers") {
    const status = String(b.status ?? "ditandatangani");
    if (status === "ditandatangani") {
      if (!b.penandatangan || !b.tanda_tangan_url) {
        throw new AturanBisnisError("Nama dan tanda tangan penandatangan wajib diisi.");
      }
      if (!b.ditandatangani_at) b.ditandatangani_at = kini;
    }
  }

  return b;
}

export async function kaitSesudahInsert(
  db: D1Database,
  tabel: string,
  baris: Record<string, unknown>,
): Promise<void> {
  if (tabel === "stock_mutations") {
    const noSj = await nomorDokumen(db, "SJ");
    await db
      .prepare(
        "INSERT INTO delivery_notes (id, nomor, mutation_id, tujuan, isi, status) VALUES (?, ?, ?, ?, ?, 'draf')",
      )
      .bind(crypto.randomUUID(), noSj, baris.id, baris.tujuan, baris.isi_barang)
      .run();
  }

  if (tabel === "bast_handovers" && baris.status === "ditandatangani") {
    await buatInvoiceDariBast(db, baris);
  }
}

export async function kaitSebelumUpdate(
  tabel: string,
  perubahan: Record<string, unknown>,
  lama: Record<string, unknown>,
  aktor: KonteksAktor | null,
): Promise<Record<string, unknown>> {
  const kini = new Date().toISOString();
  const u = { ...perubahan };

  if (tabel === "employees") {
    u.updated_at = kini;
  }

  if (tabel === "role_permissions") {
    if ((u.role ?? lama.role) === "direktur" && u.diizinkan === false) {
      throw new AturanBisnisError("Hak akses direktur tidak bisa dicabut");
    }
    if (aktor) u.updated_by = aktor.employeeId;
    u.updated_at = kini;
  }

  if (tabel === "work_permits") {
    if (u.status === "dicabut" && lama.status !== "dicabut") {
      if (aktor && lama.pemasang_id !== aktor.employeeId) {
        throw new AturanBisnisError("Hanya pemasang gembok yang bisa menandai dicabut");
      }
      if (!u.selesai) u.selesai = kini;
    }
    u.pemasang_id = lama.pemasang_id;
  }

  if (tabel === "bast_handovers") {
    if (lama.status === "ditandatangani") {
      throw new AturanBisnisError("BAST sudah ditandatangani dan tidak dapat diubah.");
    }
    const statusBaru = String(u.status ?? lama.status);
    if (statusBaru === "ditandatangani") {
      const penandatangan = u.penandatangan ?? lama.penandatangan;
      const ttd = u.tanda_tangan_url ?? lama.tanda_tangan_url;
      if (!penandatangan || !ttd) {
        throw new AturanBisnisError("Nama dan tanda tangan penandatangan wajib diisi.");
      }
      if (!u.ditandatangani_at && !lama.ditandatangani_at) {
        u.ditandatangani_at = kini;
      }
    }
  }

  if (tabel === "payroll_periods") {
    if (lama.status === "dikunci") {
      throw new AturanBisnisError("Periode payroll sudah dikunci");
    }
    if (u.status === "dikunci") {
      if (aktor) u.dikunci_oleh = aktor.employeeId;
      u.dikunci_at = kini;
    }
  }

  return u;
}

export async function kaitSesudahUpdate(
  db: D1Database,
  tabel: string,
  baru: Record<string, unknown>,
  lama: Record<string, unknown>,
): Promise<void> {
  if (tabel === "bast_handovers" && baru.status === "ditandatangani" && lama.status !== "ditandatangani") {
    await buatInvoiceDariBast(db, baru);
  }

  if (tabel === "subcon_opnames" && baru.status === "disetujui" && lama.status !== "disetujui") {
    const noOpn = await nomorDokumen(db, "OPN");
    const jatuhTempo = tambahHari(tanggalWibHariIni(), 14);
    await db
      .prepare(
        `INSERT INTO vendor_bills (id, nomor, vendor, proyek_nama, nominal, jatuh_tempo, tanggal, akun, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'biayaSubkon', 'terbuka')`,
      )
      .bind(crypto.randomUUID(), noOpn, baru.subkon, baru.proyek_nama, baru.nominal_termin, jatuhTempo, tanggalWibHariIni())
      .run();
  }

  if (tabel === "payroll_periods" && baru.status === "dikunci" && lama.status !== "dikunci") {
    const { results: potongan } = await db
      .prepare("SELECT kasbon_id FROM kasbon_potongan WHERE period_id = ?")
      .bind(baru.id)
      .all<{ kasbon_id: string }>();
    for (const p of potongan ?? []) {
      const sisa = await kasbonSisa(db, p.kasbon_id);
      if (sisa === 0) {
        await db
          .prepare("UPDATE kasbon SET status = 'lunas' WHERE id = ? AND status = 'disetujui'")
          .bind(p.kasbon_id)
          .run();
      }
    }
  }
}

async function buatInvoiceDariBast(db: D1Database, bast: Record<string, unknown>): Promise<void> {
  const ada = await db
    .prepare("SELECT id FROM invoices WHERE bast_id = ? LIMIT 1")
    .bind(bast.id)
    .first<{ id: string }>();
  if (ada) return;
  const noInv = await nomorDokumen(db, "INV");
  const jatuhTempo = tambahHari(tanggalWibHariIni(), 30);
  const ket = `Termin ${bast.judul} (${bast.termin_persen}%) dari ${bast.nomor}`;
  await db
    .prepare(
      `INSERT INTO invoices (id, nomor, project_id, bast_id, keterangan, nominal, jatuh_tempo, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'draf')`,
    )
    .bind(crypto.randomUUID(), noInv, bast.project_id ?? null, bast.id, ket, bast.nilai_termin, jatuhTempo)
    .run();
}

/** Kunci, sidik kata sandi, dan data wajah tidak boleh tersalin ke catatan perubahan. */
const KOLOM_RAHASIA = new Set(["rahasia", "kode_cadangan", "password_hash", "pin_hash", "refresh_token_hash", "embedding"]);
export const isiAudit = (d: Record<string, unknown> | null) => (d ? JSON.stringify(d, (k, v) => (KOLOM_RAHASIA.has(k) ? undefined : v)) : null);

export async function catatAudit(
  db: D1Database,
  tabel: string,
  aksi: "INSERT" | "UPDATE" | "DELETE",
  aktorId: string | null,
  dataLama: Record<string, unknown> | null,
  dataBaru: Record<string, unknown> | null,
): Promise<void> {
  if (!SKEMA_TABEL[tabel]?.audit) return;
  if (tabel === "location_anomalies" && aksi !== "INSERT") return;
  await db
    .prepare(
      "INSERT INTO audit_log (aktor_id, aksi, tabel, data_lama, data_baru, waktu) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(
      aktorId,
      aksi,
      tabel,
      isiAudit(dataLama),
      isiAudit(dataBaru),
      new Date().toISOString(),
    )
    .run();
}
