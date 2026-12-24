import { NextResponse } from "next/server";
import { sha256Hex } from "@/lib/cloudflare/jwt";
import { bacaJson, cekBatasLajuPersisten } from "@/lib/server/batas-laju";
import { bacaKonteks, GalatApi, tangani } from "@/lib/server/konteks";
import { jalankanMutasi } from "@/lib/server/mutasi";

export const dynamic = "force-dynamic";

/** POST /api/db/mutasi — tindakan Panel Kantor & Portal Klien, divalidasi & dicek peran. */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  const body = (await bacaJson(req, 4 * 1024 * 1024)) as { aksi?: unknown; payload?: unknown; lewat?: unknown } | null;
  /** Tindakan yang disiapkan Asisten AI ditandai di riwayat; hak dan validasinya sama persis. */
  const selesai = async (hasil: object) => {
    if (body?.lewat === "asisten")
      await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "LEWAT_ASISTEN_AI", tabel: "asisten", data_baru: { tindakan: nama, id: (hasil as { id?: unknown }).id ?? null } });
    return NextResponse.json({ ok: true, ...hasil });
  };
  const nama = typeof body?.aksi === "string" ? body.aksi : undefined;
  if (!nama || !/_(buat|tambah|setoran|tempatkan|pindah|bagi|pakai|kabar|tanya)$/.test(nama)) {
    return await selesai(await jalankanMutasi(ctx, nama, body?.payload));
  }
  // Tombol simpan yang tertekan dua kali atau kiriman yang diulang karena sinyal buruk tidak membuat catatan ganda.
  const kunci = `ganda:${ctx.pegawai.id}:${nama}:${await sha256Hex(JSON.stringify(body?.payload ?? null, (k, v) => (k === "sandi" ? undefined : v)))}`;
  if (!(await cekBatasLajuPersisten(kunci, 1, 4000))) {
    throw new GalatApi(409, "Data yang sama baru saja dikirim. Muat ulang halaman untuk melihatnya.", "kiriman_ganda");
  }
  try {
    return await selesai(await jalankanMutasi(ctx, nama, body?.payload));
  } catch (e) {
    await cekBatasLajuPersisten(kunci, 0);
    throw e;
  }
});
