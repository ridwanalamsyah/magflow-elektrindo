import { getCloudflareContext } from "@opennextjs/cloudflare";
import { jalurFolder, KELOMPOK_DRIVE, namaAman, type KelompokDrive } from "@/lib/drive";
import { ambilBinding } from "@/lib/cloudflare/env";
import { DOKUMEN, muatProfil } from "@/lib/server/dokumen-resmi";
import { bacaSambungan, Drive, GalatDrive, IzinDitolak, konfigGoogle, simpanSambungan, tokenAkses, type KonfigGoogle, type Sambungan } from "@/lib/server/google-drive";
import { buatAdmin, type Konteks } from "@/lib/server/konteks";
import { buatDokumenResmi } from "@/lib/server/pdf-dokumen";
import { buatSlip, muatSlip } from "@/lib/server/pdf-slip";
import { buatPaket } from "@/lib/server/pdf-tagihan";
import { muatLampiran, muatTagihan } from "@/lib/server/tagihan-data";
import { JENIS_ARSIP } from "@/lib/tagihan";

/**
 * Arsip otomatis ke Google Drive. Dokumen yang sudah resmi dicari dari data panel, dibuat PDF-nya, lalu disalin
 * beberapa berkas per giliran supaya muat dalam batas satu permintaan Workers. Dokumen yang isinya berubah
 * memperbarui berkas yang sama.
 */
export interface Butir {
  kunci: string;
  sidik: string;
  dok: string;
  /** Pembeda folder: proyek, klien, atau jenis. */
  f1: string | null;
  tgl: string | null;
  rujuk: string;
  berkas_id: string | null;
}
interface Sumber {
  kelompok: KelompokDrive;
  sql: string;
  folder: (b: Butir) => string;
}
const tahun = (b: Butir) => (b.tgl ?? "").slice(0, 4) || "Tanpa tahun";
const PROYEK = "p.kode || ' ' || p.nama";

const SUMBER: Record<string, Sumber> = {
  invoice: {
    kelompok: "keuangan",
    sql: `SELECT 'invoice:' || i.id AS kunci, i.nomor || '|' || i.nominal || '|' || COALESCE(i.tanggal, '') || '|' || (SELECT COUNT(*) FROM arsip_dokumen d WHERE d.invoice_id = i.id OR (d.kontrak_id = i.kontrak_id AND d.invoice_id IS NULL)) AS sidik,
      'Payment Request ' || i.nomor || ' - ' || k.klien_nama AS dok, NULL AS f1, COALESCE(i.tanggal, i.created_at) AS tgl, i.id AS rujuk
      FROM invoices i JOIN kontrak_klien k ON k.id = i.kontrak_id WHERE i.status <> 'draf' AND i.batal_at IS NULL`,
    folder: (b) => jalurFolder("Keuangan", "Invoice", tahun(b)),
  },
  po: {
    kelompok: "keuangan",
    sql: "SELECT 'po:' || id AS kunci, nomor || '|' || nominal AS sidik, nomor || ' - ' || vendor AS dok, NULL AS f1, created_at AS tgl, id AS rujuk FROM purchase_orders WHERE status = 'disetujui'",
    folder: (b) => jalurFolder("Keuangan", "Purchase order", tahun(b)),
  },
  arsip: {
    kelompok: "keuangan",
    sql: `SELECT 'arsip:' || d.id AS kunci, d.file_url AS sidik, d.judul || COALESCE(' ' || NULLIF(d.nomor, ''), '') AS dok, COALESCE(k.klien_nama, p.klien, 'Umum') || '|' || d.jenis AS f1, COALESCE(d.tanggal, d.created_at) AS tgl, d.file_url AS rujuk
      FROM arsip_dokumen d LEFT JOIN kontrak_klien k ON k.id = d.kontrak_id LEFT JOIN projects p ON p.id = d.project_id`,
    folder: (b) => {
      const [klien, jenis] = (b.f1 ?? "").split("|");
      return jalurFolder("Keuangan", "Dokumen klien", klien, JENIS_ARSIP[jenis] ?? "Lainnya");
    },
  },
  penawaran: {
    kelompok: "penjualan",
    sql: "SELECT 'penawaran:' || id AS kunci, nomor || '|' || total || '|' || status AS sidik, nomor || ' - ' || klien AS dok, NULL AS f1, created_at AS tgl, id AS rujuk FROM quotations WHERE status IN ('dikirim', 'menang')",
    folder: (b) => jalurFolder("Penjualan", "Penawaran", tahun(b)),
  },
  bast: {
    kelompok: "proyek",
    sql: `SELECT 'bast:' || b.id AS kunci, b.nomor || '|' || COALESCE(b.ditandatangani_at, '') AS sidik, b.nomor || ' - ' || b.judul AS dok, ${PROYEK} AS f1, COALESCE(b.ditandatangani_at, b.diajukan_at) AS tgl, b.id AS rujuk
      FROM bast_handovers b LEFT JOIN projects p ON p.id = b.project_id WHERE b.status = 'ditandatangani'`,
    folder: (b) => jalurFolder("Proyek", b.f1 ?? "Tanpa proyek", "BAST"),
  },
  kontrak_ubah: {
    kelompok: "proyek",
    sql: `SELECT 'kontrak_ubah:' || u.id AS kunci, u.nomor || '|' || u.nilai || '|' || COALESCE(u.ditandatangani_at, '') AS sidik, 'Tambah kurang ' || u.nomor || ' - ' || u.judul AS dok, ${PROYEK} AS f1, u.tanggal AS tgl, u.id AS rujuk
      FROM kontrak_ubah u JOIN kontrak_klien k ON k.id = u.kontrak_id LEFT JOIN projects p ON p.id = k.project_id WHERE u.status = 'disetujui'`,
    folder: (b) => jalurFolder("Proyek", b.f1 ?? "Tanpa proyek", "Tambah kurang"),
  },
  foto: {
    kelompok: "foto",
    sql: `SELECT DISTINCT 'foto:' || j.value AS kunci, '1' AS sidik, r.tanggal || ' ' || s.nama || ' ' || j.tahap AS dok, ${PROYEK} AS f1, r.tanggal AS tgl, j.value AS rujuk
      FROM (SELECT x.id, e.value, 'sebelum' AS tahap FROM daily_reports x, json_each(x.foto_sebelum) e UNION ALL SELECT x.id, e.value, 'progres' FROM daily_reports x, json_each(x.foto_progres) e UNION ALL SELECT x.id, e.value, 'sesudah' FROM daily_reports x, json_each(x.foto_sesudah) e) j
      JOIN daily_reports r ON r.id = j.id JOIN sites s ON s.id = r.site_id JOIN projects p ON p.id = s.project_id`,
    folder: (b) => jalurFolder("Proyek", b.f1 ?? "Tanpa proyek", "Foto", (b.tgl ?? "").slice(0, 7)),
  },
  surat_jalan: {
    kelompok: "gudang",
    sql: "SELECT 'surat_jalan:' || id AS kunci, nomor || '|' || status AS sidik, 'Surat jalan ' || nomor || ' - ' || tujuan AS dok, NULL AS f1, created_at AS tgl, id AS rujuk FROM delivery_notes WHERE status IN ('dikirim', 'diterima')",
    folder: (b) => jalurFolder("Gudang", "Surat jalan", tahun(b)),
  },
  insiden: {
    kelompok: "k3",
    sql: "SELECT 'insiden:' || i.id AS kunci, i.status AS sidik, 'Insiden ' || substr(i.created_at, 1, 10) || ' ' || s.nama || ' - ' || i.jenis AS dok, NULL AS f1, i.created_at AS tgl, i.id AS rujuk FROM incidents i JOIN sites s ON s.id = i.site_id WHERE i.status = 'ditutup'",
    folder: (b) => jalurFolder("K3", "Insiden", tahun(b)),
  },
  perusahaan: {
    kelompok: "perusahaan",
    sql: "SELECT 'perusahaan:' || id AS kunci, file_url AS sidik, nama || ' ' || nomor AS dok, kategori AS f1, NULL AS tgl, file_url AS rujuk FROM company_documents WHERE file_url IS NOT NULL",
    folder: (b) => jalurFolder("Dokumen perusahaan", b.f1),
  },
  slip: {
    kelompok: "karyawan",
    sql: "SELECT 'slip:' || substr(bulan, 1, 7) AS kunci, COALESCE(dikunci_at, '') AS sidik, 'Slip gaji ' || substr(bulan, 1, 7) AS dok, NULL AS f1, bulan AS tgl, substr(bulan, 1, 7) AS rujuk FROM payroll_periods WHERE status = 'dikunci'",
    folder: (b) => jalurFolder("Karyawan", "Slip gaji", tahun(b)),
  },
  surat_karyawan: {
    kelompok: "karyawan",
    sql: "SELECT 'surat_karyawan:' || s.id AS kunci, s.nomor || '|' || s.perihal || '|' || s.tanggal AS sidik, 'Surat ' || s.jenis || ' ' || s.nomor || ' - ' || e.nama AS dok, NULL AS f1, s.tanggal AS tgl, s.id AS rujuk FROM surat_karyawan s JOIN employees e ON e.id = s.employee_id",
    folder: (b) => jalurFolder("Karyawan", "Surat", tahun(b)),
  },
  sertifikat: {
    kelompok: "karyawan",
    sql: "SELECT 'sertifikat:' || c.id AS kunci, c.file_url AS sidik, c.jenis || COALESCE(' ' || c.nomor, '') AS dok, e.nama AS f1, NULL AS tgl, c.file_url AS rujuk FROM certificates c JOIN employees e ON e.id = c.employee_id WHERE c.file_url IS NOT NULL",
    folder: (b) => jalurFolder("Karyawan", "Sertifikat", b.f1),
  },
};

const BERKAS_PER_GILIRAN = 3;
const COBA_MAKS = 5;
const lalu = (menit: number) => new Date(Date.now() - menit * 60_000).toISOString();

/** Dokumen yang belum tersimpan atau isinya berubah, yang terbaru dulu. */
async function cariButir(k: Konteks, kelompok: string[], maks: number): Promise<Butir[]> {
  const db = k.admin.db;
  const batas = lalu(10);
  const jenis = Object.keys(SUMBER).filter((j) => kelompok.includes(SUMBER[j].kelompok));
  const isi = await Promise.all(
    jenis.map((j) =>
      db
        .prepare(
          `SELECT b.*, a.berkas_id FROM (${SUMBER[j].sql}) b LEFT JOIN drive_arsip a ON a.kunci = b.kunci
           WHERE a.kunci IS NULL OR (a.status = 'selesai' AND a.sidik <> b.sidik) OR (a.status <> 'selesai' AND a.waktu < ? AND (a.percobaan < ${COBA_MAKS} OR a.sidik <> b.sidik))
           ORDER BY b.tgl DESC LIMIT ?`,
        )
        .bind(batas, maks)
        .all<Butir>()
        .then((r) => r.results ?? []),
    ),
  );
  const hasil = isi.flat();
  // Foto paling banyak jumlahnya, jadi selalu paling akhir supaya tidak menahan dokumen.
  hasil.sort((a, b) => Number(a.kunci.startsWith("foto:")) - Number(b.kunci.startsWith("foto:")));
  if (kelompok.includes("database")) {
    const { media } = await ambilBinding();
    const akhir = (await media.list({ prefix: "backup/db-2", limit: 100 })).objects.map((o) => o.key).sort().at(-1);
    if (akhir) {
      const kunci = `database:${akhir}`;
      const a = await db.prepare("SELECT status, waktu, percobaan, berkas_id FROM drive_arsip WHERE kunci = ?").bind(kunci).first<{ status: string; waktu: string; percobaan: number; berkas_id: string | null }>();
      if (!a || (a.status !== "selesai" && a.waktu < batas && a.percobaan < COBA_MAKS)) hasil.unshift({ kunci, sidik: "1", dok: akhir.split("/").at(-1)!, f1: null, tgl: null, rujuk: akhir, berkas_id: a?.berkas_id ?? null });
    }
  }
  return hasil.slice(0, maks);
}
/** Satu dokumen menurut kuncinya; null bila belum layak diarsipkan otomatis, misalnya masih draf. */
async function butirDari(k: Konteks, kunci: string): Promise<Butir | null> {
  const j = kunci.split(":")[0];
  if (!Object.hasOwn(SUMBER, j)) return null;
  return k.admin.db.prepare(`SELECT b.*, a.berkas_id FROM (${SUMBER[j].sql}) b LEFT JOIN drive_arsip a ON a.kunci = b.kunci WHERE b.kunci = ?`).bind(kunci).first<Butir>();
}

const folderButir = (b: Butir) => (b.kunci.startsWith("database:") ? "Cadangan database" : SUMBER[b.kunci.split(":")[0]].folder(b));

class BerkasHilang extends Error {}
const TIPE: Record<string, string> = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gz: "application/gzip" };

async function buatIsi(k: Konteks, b: Butir): Promise<{ isi: Uint8Array; mime: string; nama: string }> {
  const jenis = b.kunci.split(":")[0];
  const pdf = (isi: Uint8Array) => ({ isi, mime: "application/pdf", nama: `${namaAman(b.dok)}.pdf` });
  if (jenis === "invoice") {
    const { data, kontrakId } = await muatTagihan(k.admin, b.rujuk);
    return pdf((await buatPaket(data, await muatLampiran(k.admin, kontrakId, b.rujuk))).pdf);
  }
  if (jenis === "slip") return pdf(await buatSlip(await muatSlip(k.admin, b.rujuk)));
  if (Object.hasOwn(DOKUMEN, jenis)) {
    const { profil, ttd } = await muatProfil(k);
    return pdf(await buatDokumenResmi((await DOKUMEN[jenis].muat(k, b.rujuk, new URLSearchParams(), { klien: false, profil, ttd })).dok));
  }
  const { data } = await k.admin.storage.from("fieldops-media").download(b.rujuk);
  if (!data) throw new BerkasHilang("Berkas aslinya sudah tidak ada.");
  const ext = /\.([a-z0-9]{2,5})$/i.exec(b.rujuk)?.[1].toLowerCase() ?? "";
  const isi = new Uint8Array(await data.arrayBuffer());
  if (jenis === "database") return { isi, mime: TIPE.gz, nama: namaAman(b.dok) };
  // Beberapa foto dalam satu laporan namanya sama; potongan nama aslinya membedakan.
  const beda = jenis === "foto" ? ` ${b.rujuk.split("/").at(-1)!.replace(/\.\w+$/, "").slice(-6)}` : "";
  return { isi, mime: TIPE[ext] ?? data.type ?? "application/octet-stream", nama: `${namaAman(b.dok)}${beda}${ext ? `.${ext}` : ""}` };
}

/** Folder dibuat sekali lalu diingat. Folder yang dihapus di Drive dibuat lagi. */
async function pastikanFolder(k: Konteks, d: Drive, akar: string, jalur: string): Promise<string> {
  const db = k.admin.db;
  const baca = (j: string) => db.prepare("SELECT id FROM drive_folder WHERE jalur = ?").bind(j).first<{ id: string }>();
  const ujung = await baca(jalur);
  if (ujung && (await d.ada(ujung.id))) return ujung.id;
  let induk = akar;
  let j = "";
  for (const b of jalur.split("/")) {
    j = j ? `${j}/${b}` : b;
    const tahu = await baca(j);
    if (tahu && j !== jalur && (await d.ada(tahu.id))) {
      induk = tahu.id;
      continue;
    }
    induk = await d.buatFolder(b, induk);
    await db.prepare("DELETE FROM drive_folder WHERE substr(jalur, 1, ?) = ?").bind(j.length + 1, `${j}/`).run();
    await db.prepare("INSERT OR REPLACE INTO drive_folder (jalur, id) VALUES (?, ?)").bind(j, induk).run();
  }
  return induk;
}

async function unggah(k: Konteks, d: Drive, s: Sambungan, kunci: string, sidik: string, folder: string, b: { isi: Uint8Array; mime: string; nama: string }, idLama: string | null): Promise<string> {
  let id: string | null = null;
  if (idLama && (await d.ada(idLama))) id = await d.unggah({ ...b, induk: "", id: idLama });
  id ??= await d.unggah({ ...b, induk: await pastikanFolder(k, d, s.akar, folder) });
  await k.admin.db
    .prepare("INSERT OR REPLACE INTO drive_arsip (kunci, sidik, status, berkas_id, folder, nama, percobaan, pesan, waktu) VALUES (?, ?, 'selesai', ?, ?, ?, 0, NULL, ?)")
    .bind(kunci, sidik, id, folder, b.nama, new Date().toISOString())
    .run();
  return id;
}

/** Tugas otomatis membaca data sebagai kantor; tidak pernah dipakai untuk melayani permintaan pengguna. */
export async function konteksSistem(): Promise<Konteks> {
  const admin = await buatAdmin();
  return {
    admin, sb: admin, perangkatId: null, user: { id: "sistem", email: "", user_metadata: {} } as Konteks["user"],
    pegawai: { id: "sistem", nama: "Sistem", nik: null, jenis: "internal", jabatan: null, no_hp: "", email: null, sisa_cuti: null, persetujuan_pdp_at: null },
    peran: [{ role: "direktur", project_id: null }],
  };
}

export async function siapkanGoogle(): Promise<{ g: KonfigGoogle | null; rahasia: string }> {
  const [{ env }, { authSecret }] = await Promise.all([getCloudflareContext({ async: true }), ambilBinding()]);
  return { g: konfigGoogle(env as unknown as Record<string, unknown>), rahasia: authSecret };
}
async function bukaDrive(k: Konteks): Promise<{ d: Drive; s: Sambungan } | null> {
  const { g, rahasia } = await siapkanGoogle();
  const s = g ? await bacaSambungan(k.admin.db) : null;
  if (!g || !s || s.putus) return null;
  try {
    const d = new Drive(g.api, await tokenAkses(g, s, rahasia));
    if (!(await d.ada(s.akar))) {
      s.akar = await d.buatFolder("Magflow Panel");
      await k.admin.db.prepare("DELETE FROM drive_folder").run();
      await simpanSambungan(k.admin.db, s);
    }
    return { d, s };
  } catch (e) {
    await catatKendala(k, s, e);
    throw e;
  }
}
async function catatKendala(k: Konteks, s: Sambungan, e: unknown) {
  // Dibaca ulang: sambungan bisa saja baru diputus atau diubah oleh direktur saat giliran ini berjalan.
  const kini = await bacaSambungan(k.admin.db);
  if (!kini || kini.tokenRahasia !== s.tokenRahasia) return;
  if (e instanceof IzinDitolak) await simpanSambungan(k.admin.db, { ...kini, putus: e.message });
  else await simpanSambungan(k.admin.db, { ...kini, kendala: e instanceof GalatDrive ? e.message : "Google Drive tidak bisa dihubungi." });
}

/** Satu giliran arsip otomatis. `lagi` berarti masih ada yang menunggu. */
export async function putaranArsip(k: Konteks): Promise<{ aktif: boolean; tersimpan: number; lagi: boolean }> {
  const buka = await bukaDrive(k).catch(() => null);
  if (!buka) return { aktif: false, tersimpan: 0, lagi: false };
  const { d, s } = buka;
  const db = k.admin.db;
  const daftar = await cariButir(k, s.kelompok, BERKAS_PER_GILIRAN);
  let tersimpan = 0;
  for (const b of daftar) {
    const kini = new Date().toISOString();
    // Dua giliran bisa berjalan bersamaan: hanya yang berhasil menandai barisnya yang mengunggah.
    const klaim = await db
      .prepare(
        `INSERT INTO drive_arsip (kunci, sidik, status, folder, nama, percobaan, waktu) VALUES (?, ?, 'proses', '', ?, 1, ?)
         ON CONFLICT (kunci) DO UPDATE SET percobaan = CASE WHEN sidik = excluded.sidik THEN percobaan + 1 ELSE 1 END, sidik = excluded.sidik, status = 'proses', waktu = excluded.waktu
         WHERE status <> 'proses' OR waktu < ?`,
      )
      .bind(b.kunci, b.sidik, namaAman(b.dok), kini, lalu(10))
      .run();
    if (!klaim.meta.changes) continue;
    const gagal = (pesan: string, coba: string) => db.prepare(`UPDATE drive_arsip SET status = 'gagal', pesan = ?, percobaan = ${coba}, waktu = ? WHERE kunci = ?`).bind(pesan.slice(0, 200), new Date().toISOString(), b.kunci).run();
    try {
      await unggah(k, d, s, b.kunci, b.sidik, folderButir(b), await buatIsi(k, b), b.berkas_id);
      tersimpan++;
    } catch (e) {
      if (e instanceof IzinDitolak || e instanceof GalatDrive || (e instanceof Error && e.name === "TimeoutError") || e instanceof TypeError) {
        // Masalahnya di Google atau jaringan, bukan di dokumennya: jatah percobaan dokumen tidak berkurang.
        const google = !(e instanceof TypeError);
        await gagal(e instanceof Error ? e.message : "Gagal", google ? "MAX(0, percobaan - 1)" : "percobaan");
        await catatKendala(k, s, e);
        return { aktif: true, tersimpan, lagi: false };
      }
      await gagal(e instanceof Error ? e.message : "Gagal", e instanceof BerkasHilang ? String(COBA_MAKS) : "percobaan");
      if (!(e instanceof BerkasHilang)) console.error("[drive]", b.kunci.split(":")[0], e);
    }
  }
  if (tersimpan && s.kendala) {
    const kini = await bacaSambungan(db);
    if (kini?.kendala) await simpanSambungan(db, { ...kini, kendala: undefined });
  }
  return { aktif: true, tersimpan, lagi: daftar.length === BERKAS_PER_GILIRAN };
}

/** Berkas yang baru dibuat lewat tombol "Simpan ke Drive". */
export async function simpanManual(k: Konteks, b: { isi: Uint8Array; mime: string; nama: string }, folder: string, kunci: string | null): Promise<{ id: string; folder: string } | null> {
  const buka = await bukaDrive(k);
  if (!buka) return null;
  const butir = kunci ? await butirDari(k, kunci) : null;
  const tujuan = butir ? folderButir(butir) : folder;
  const kc = kunci ?? `manual:${folder}/${b.nama}`;
  const lama = butir?.berkas_id ?? (await k.admin.db.prepare("SELECT berkas_id FROM drive_arsip WHERE kunci = ?").bind(kc).first<{ berkas_id: string | null }>())?.berkas_id ?? null;
  return { id: await unggah(k, buka.d, buka.s, kc, butir?.sidik ?? "manual", tujuan, b, lama), folder: tujuan };
}

export interface StatusDrive {
  siap: boolean;
  sambungan: Omit<Sambungan, "tokenRahasia"> | null;
  tersimpan: number;
  terakhir: string | null;
  gagal: { nama: string; pesan: string }[];
}
export async function statusDrive(k: Konteks): Promise<StatusDrive> {
  const db = k.admin.db;
  const [{ g }, s, n, gagal] = await Promise.all([
    siapkanGoogle(),
    bacaSambungan(db),
    db.prepare("SELECT COUNT(*) AS n, MAX(waktu) AS t FROM drive_arsip WHERE status = 'selesai'").first<{ n: number; t: string | null }>(),
    db.prepare("SELECT nama, pesan FROM drive_arsip WHERE status = 'gagal' ORDER BY waktu DESC LIMIT 5").all<{ nama: string; pesan: string }>(),
  ]);
  const aman = s ? { email: s.email, akar: s.akar, kelompok: s.kelompok.filter((x) => Object.hasOwn(KELOMPOK_DRIVE, x)), sejak: s.sejak, oleh: s.oleh, putus: s.putus, kendala: s.kendala } : null;
  return { siap: Boolean(g), sambungan: aman, tersimpan: Number(n?.n ?? 0), terakhir: n?.t ?? null, gagal: gagal.results ?? [] };
}
/** Untuk menampilkan tombol "Simpan ke Drive" di panel. */
export async function driveAktif(k: Konteks): Promise<boolean> {
  const { g } = await siapkanGoogle();
  if (!g) return false;
  const s = await bacaSambungan(k.admin.db);
  return Boolean(s && !s.putus);
}
