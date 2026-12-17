import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";
import { buatDanSimpanBackup } from "@/lib/server/backup-db";
import { bacaKonteks, GalatApi, tangani, wajibInternal, wajibPeran } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/**
 * GET `/api/kantor/backup` — Khusus Direktur:
 * Membuat cadangan terbaru seluruh 69 tabel database ke Cloud KV/R2 sekaligus mengunduhnya
 * sebagai berkas `.json.gz` (atau `.json` bila `?format=json`).
 */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  wajibPeran(ctx, ["direktur"]);

  const { env } = await getCloudflareContext({ async: true });
  let hasil;
  try {
    hasil = await buatDanSimpanBackup(env as CloudflareEnv, "unduh-direktur");
  } catch {
    throw new GalatApi(503, "Pencadangan database belum dapat dijalankan saat ini.", "backup_gagal");
  }

  await ctx.admin.from("audit_log").insert({
    aktor_id: ctx.pegawai.id,
    aksi: "UNDUH_BACKUP_DATABASE",
    tabel: "semua_tabel",
    data_baru: {
      tanggal: hasil.ringkasan.tanggal,
      jumlah_tabel: hasil.ringkasan.jumlahTabel,
      jumlah_baris: hasil.ringkasan.jumlahBaris,
      ukuran_byte: hasil.ringkasan.ukuranByte,
    },
  });

  const url = new URL(req.url);
  if (url.searchParams.get("format") === "json") {
    return new NextResponse(hasil.jsonTeks, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="magflow-backup-${hasil.ringkasan.tanggal}.json"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const body = hasil.gzipBytes.buffer.slice(
    hasil.gzipBytes.byteOffset,
    hasil.gzipBytes.byteOffset + hasil.gzipBytes.byteLength,
  ) as ArrayBuffer;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/gzip",
      "Content-Disposition": `attachment; filename="magflow-backup-${hasil.ringkasan.tanggal}.json.gz"`,
      "Cache-Control": "no-store",
    },
  });
});
