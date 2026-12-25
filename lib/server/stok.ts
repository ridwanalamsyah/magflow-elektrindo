import { rapikanQty } from "@/lib/barang";
import type { KlienCloudflare } from "@/lib/cloudflare/client";

export interface BarisStok {
  id: string;
  nama: string;
  satuan: string;
  minimum: number;
  lokasi: string | null;
  sisa: number;
  nilai: number;
  menipis: boolean;
}

/** Semua barang gudang dengan sisanya; yang menipis di atas. */
export async function muatStok(db: KlienCloudflare): Promise<BarisStok[]> {
  const { results } = await db.db
    .prepare(
      "SELECT s.id, s.nama, s.satuan, s.minimum, s.lokasi, COALESCE(SUM(m.jumlah), 0) AS sisa, COALESCE(SUM(m.jumlah * m.harga), 0) AS nilai FROM stok_barang s LEFT JOIN stok_mutasi m ON m.stok_id = s.id WHERE s.arsip = 0 GROUP BY s.id ORDER BY s.nama COLLATE NOCASE",
    )
    .all<Omit<BarisStok, "menipis">>();
  return (results ?? [])
    .map((s) => {
      const sisa = rapikanQty(Number(s.sisa));
      return { ...s, sisa, minimum: Number(s.minimum), nilai: sisa > 0 ? Math.max(0, Math.round(Number(s.nilai))) : 0, menipis: Number(s.minimum) > 0 && sisa <= Number(s.minimum) };
    })
    .sort((a, b) => Number(b.menipis) - Number(a.menipis));
}

export interface MutasiStok {
  id: string;
  tanggal: string;
  jenis: string;
  jumlah: number;
  harga: number;
  keterangan: string | null;
  po_terima_id: string | null;
  nama: string;
  satuan: string;
  kode: string | null;
  surat_jalan: string | null;
  oleh: string | null;
}

export async function muatMutasiStok(db: KlienCloudflare, stokId: string | null, batas: number): Promise<MutasiStok[]> {
  const { results } = await db.db
    .prepare(
      `SELECT m.id, m.tanggal, m.jenis, m.jumlah, m.harga, m.keterangan, m.po_terima_id, s.nama, s.satuan, p.kode, d.nomor AS surat_jalan, e.nama AS oleh
       FROM stok_mutasi m JOIN stok_barang s ON s.id = m.stok_id LEFT JOIN projects p ON p.id = m.project_id LEFT JOIN delivery_notes d ON d.id = m.surat_jalan_id LEFT JOIN employees e ON e.id = m.dibuat_oleh
       WHERE (?1 IS NULL OR m.stok_id = ?1) ORDER BY m.tanggal DESC, m.created_at DESC LIMIT ?2`,
    )
    .bind(stokId, batas)
    .all<MutasiStok>();
  return results ?? [];
}
