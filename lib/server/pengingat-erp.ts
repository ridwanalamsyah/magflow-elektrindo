import type { D1Database } from "@cloudflare/workers-types";
import { hitungTerima, nilaiRetensi, type BarisPesanan } from "../barang.ts";

/** Bahan pengingat pengadaan dan kontrak: dipakai beranda, kalender, perkiraan kas, dan tugas pagi. */
export interface PengingatErp {
  /** Barang gudang yang sisanya sudah di batas minimum. */
  stok: { id: string; nama: string; satuan: string; sisa: number; minimum: number }[];
  /** Retensi yang belum ditagih dan masa pemeliharaannya punya tanggal akhir. */
  retensi: { kontrakId: string; projectId: string | null; klien: string; nomorPo: string; sampai: string; nilai: number }[];
  /** Penawaran terkirim yang punya tanggal hubungi lagi. */
  penawaran: { id: string; nomor: string; klien: string; judul: string; tanggal: string }[];
  /** PO disetujui yang barangnya belum lengkap dan punya tanggal dibutuhkan. */
  po: { id: string; projectId: string | null; nomor: string; vendor: string; tanggal: string }[];
  /** Tambah kurang yang menunggu jawaban klien. */
  ubah: { kontrakId: string; nomor: string; judul: string; klien: string }[];
  /** Alat klien yang perlu diuji ulang. */
  uji: { id: string; projectId: string; nama: string; klien: string; tanggal: string }[];
}

const semua = async <T>(db: D1Database, sql: string) => ((await db.prepare(sql).all<T>()).results ?? []) as T[];

export async function muatPengingatErp(db: D1Database): Promise<PengingatErp> {
  const [stok, retensi, penawaran, po, terima, ubah, uji] = await Promise.all([
    semua<PengingatErp["stok"][number]>(
      db,
      "SELECT s.id, s.nama, s.satuan, s.minimum, ROUND(COALESCE(SUM(m.jumlah), 0), 3) AS sisa FROM stok_barang s LEFT JOIN stok_mutasi m ON m.stok_id = s.id WHERE s.arsip = 0 AND s.minimum > 0 GROUP BY s.id HAVING ROUND(COALESCE(SUM(m.jumlah), 0), 3) <= s.minimum ORDER BY s.nama",
    ),
    semua<{ kontrakId: string; projectId: string | null; klien: string; nomorPo: string; sampai: string; persen: number; total: number }>(
      db,
      `SELECT k.id AS kontrakId, k.project_id AS projectId, k.klien_nama AS klien, k.nomor_po AS nomorPo, k.retensi_sampai AS sampai, k.retensi_persen AS persen,
         k.nilai_ubah + (SELECT COALESCE(SUM(ROUND(i.qty * i.harga_satuan)), 0) FROM kontrak_item i WHERE i.kontrak_id = k.id) AS total
       FROM kontrak_klien k WHERE k.retensi_persen > 0 AND k.retensi_sampai IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM invoices v WHERE v.kontrak_id = k.id AND v.retensi = 1 AND v.batal_at IS NULL) ORDER BY k.retensi_sampai`,
    ),
    semua<PengingatErp["penawaran"][number]>(db, "SELECT id, nomor, klien, judul, tindak_lanjut AS tanggal FROM quotations WHERE status = 'dikirim' AND tindak_lanjut IS NOT NULL ORDER BY tindak_lanjut"),
    semua<{ id: string; projectId: string | null; nomor: string; vendor: string; tanggal: string; rincian: string }>(
      db,
      "SELECT id, project_id AS projectId, nomor, vendor, dibutuhkan AS tanggal, rincian FROM purchase_orders WHERE status = 'disetujui' AND dibutuhkan IS NOT NULL AND rincian IS NOT NULL ORDER BY dibutuhkan",
    ),
    semua<{ po_id: string; baris: number; qty: number }>(db, "SELECT t.po_id, t.baris, t.qty FROM po_terima t JOIN purchase_orders p ON p.id = t.po_id WHERE p.status = 'disetujui' AND p.dibutuhkan IS NOT NULL"),
    semua<PengingatErp["ubah"][number]>(db, "SELECT u.kontrak_id AS kontrakId, u.nomor, u.judul, k.klien_nama AS klien FROM kontrak_ubah u JOIN kontrak_klien k ON k.id = u.kontrak_id WHERE u.status = 'diajukan' ORDER BY u.created_at"),
    semua<PengingatErp["uji"][number]>(db, "SELECT a.id, a.project_id AS projectId, a.nama, COALESCE(p.klien, 'Klien') AS klien, a.uji_ulang AS tanggal FROM client_assets a LEFT JOIN projects p ON p.id = a.project_id WHERE a.uji_ulang IS NOT NULL ORDER BY a.uji_ulang"),
  ]);
  return {
    stok,
    retensi: retensi.map(({ persen, total, ...r }) => ({ ...r, nilai: nilaiRetensi(Number(total), persen) })).filter((r) => r.nilai > 0),
    penawaran,
    po: po
      .filter((p) => !hitungTerima(JSON.parse(p.rincian) as BarisPesanan[], terima.filter((t) => t.po_id === p.id)).lengkap)
      .map(({ id, projectId, nomor, vendor, tanggal }) => ({ id, projectId, nomor, vendor, tanggal })),
    ubah,
    uji,
  };
}
