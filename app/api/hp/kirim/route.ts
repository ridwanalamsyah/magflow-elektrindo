import { NextResponse } from "next/server";
import { validasiKiriman } from "@/lib/kontrak/hp";
import { PENANGAN } from "@/lib/server/aksi-hp";
import { bacaKonteks, GalatApi, tangani, wajibInternal } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/**
 * POST /api/hp/kirim — satu pintu seluruh kiriman Aplikasi Android.
 * Kiriman dengan `idKlien` yang sama (antrean offline terkirim ulang) mengembalikan
 * hasil pertama tanpa membuat data ganda.
 */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req, { wajibPerangkat: true });
  wajibInternal(ctx);

  const v = validasiKiriman(await req.json().catch(() => null));
  if (!v.ok) throw new GalatApi(422, v.galat, "data_tidak_valid");

  const { data: lama } = await ctx.admin
    .from("hp_kiriman")
    .select("hasil, employee_id")
    .eq("id_klien", v.idKlien)
    .maybeSingle();
  if (lama) {
    if (lama.employee_id !== ctx.pegawai.id) throw new GalatApi(409, "Kiriman bentrok.", "duplikat");
    return NextResponse.json({ ok: true, ulang: true, hasil: lama.hasil });
  }

  const penangan = PENANGAN[v.aksi] as (c: typeof ctx, d: unknown) => Promise<Record<string, unknown>>;
  const hasil = await penangan(ctx, v.data);

  await ctx.admin
    .from("hp_kiriman")
    .insert({ id_klien: v.idKlien, employee_id: ctx.pegawai.id, aksi: v.aksi, hasil });
  return NextResponse.json({ ok: true, hasil });
});
