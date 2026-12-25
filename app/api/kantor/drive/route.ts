import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";
import { namaDariKepala, SEMUA_KELOMPOK, tujuanManual, type KelompokDrive } from "@/lib/drive";
import { putaranArsip, siapkanGoogle, simpanManual } from "@/lib/server/drive-arsip";
import { bacaSambungan, cabutIzin, GalatDrive, hapusSambungan, IzinDitolak, simpanSambungan } from "@/lib/server/google-drive";
import { bacaKonteks, GalatApi, punyaPeranGlobal, tangani, wajibInternal } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Isian = z.discriminatedUnion("aksi", [
  z.object({ aksi: z.literal("simpan"), href: z.string().max(300) }),
  z.object({ aksi: z.literal("atur"), kelompok: z.array(z.enum(SEMUA_KELOMPOK as [KelompokDrive, ...KelompokDrive[]])).max(20) }),
  z.object({ aksi: z.literal("putus") }),
  z.object({ aksi: z.literal("jalan") }),
]);

export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  const p = Isian.safeParse(await req.json().catch(() => null));
  if (!p.success) throw new GalatApi(422, "Permintaan tidak valid.", "data_tidak_valid");
  const d = p.data;

  if (d.aksi === "simpan") {
    const t = tujuanManual(d.href);
    if (!t) throw new GalatApi(422, "Berkas ini tidak bisa disimpan ke Drive.", "data_tidak_valid");
    const { env } = await getCloudflareContext({ async: true });
    const diri = (env as unknown as { WORKER_SELF_REFERENCE?: { fetch: (r: Request) => Promise<Response> } }).WORKER_SELF_REFERENCE;
    // Berkas diminta dengan sesi pengguna yang sama, jadi hak aksesnya persis seperti menekan tombol unduh.
    const minta = new Request(new URL(d.href, req.url), { headers: { cookie: req.headers.get("cookie") ?? "", "user-agent": req.headers.get("user-agent") ?? "" } });
    const r = await (diri ? diri.fetch(minta) : fetch(minta));
    const mime = (r.headers.get("content-type") ?? "").split(";")[0];
    if (!r.ok || mime === "application/json" || mime === "text/html") {
      const g = (await r.json().catch(() => null)) as { galat?: string } | null;
      throw new GalatApi(r.status >= 400 ? r.status : 502, g?.galat ?? "Berkas gagal dibuat. Coba lagi.", "berkas_gagal");
    }
    const nama = namaDariKepala(r.headers.get("content-disposition"), "Magflow");
    try {
      const h = await simpanManual(ctx, { isi: new Uint8Array(await r.arrayBuffer()), mime, nama }, t.folder, t.kunci);
      if (!h) throw new GalatApi(409, "Google Drive belum tersambung. Minta direktur menyambungkannya.", "belum_siap");
      await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "DRIVE_SIMPAN", tabel: "drive_arsip", data_baru: { berkas: nama, folder: h.folder } });
      return NextResponse.json({ ok: true, nama, folder: h.folder });
    } catch (e) {
      if (e instanceof IzinDitolak || e instanceof GalatDrive) throw new GalatApi(502, `${e.message} Berkas masih bisa diunduh seperti biasa.`, "drive_gagal");
      throw e;
    }
  }

  if (!punyaPeranGlobal(ctx, ["direktur"])) throw new GalatApi(403, "Hanya direktur yang bisa mengatur Google Drive.", "tanpa_hak");
  const db = ctx.admin.db;
  const s = await bacaSambungan(db);
  if (!s) throw new GalatApi(409, "Google Drive belum tersambung.", "belum_siap");
  if (d.aksi === "jalan") return NextResponse.json({ ok: true, ...(await putaranArsip(ctx)) });
  if (d.aksi === "atur") {
    await simpanSambungan(db, { ...s, kelompok: d.kelompok });
    await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "DRIVE_ATUR", tabel: "drive_arsip", data_lama: { kelompok: s.kelompok }, data_baru: { kelompok: d.kelompok } });
    return NextResponse.json({ ok: true });
  }
  const { g, rahasia } = await siapkanGoogle();
  await hapusSambungan(db);
  if (g) await cabutIzin(g, s, rahasia);
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi: "DRIVE_PUTUS", tabel: "drive_arsip", data_lama: { email: s.email } });
  return NextResponse.json({ ok: true });
});
