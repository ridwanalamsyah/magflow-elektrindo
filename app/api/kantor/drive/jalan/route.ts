import { NextResponse } from "next/server";
import { ambilBinding } from "@/lib/cloudflare/env";
import { verifikasiMedia } from "@/lib/cloudflare/jwt";
import { konteksSistem, putaranArsip } from "@/lib/server/drive-arsip";
import { GalatApi, tangani } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Satu giliran arsip otomatis. Hanya dipanggil worker sendiri, dengan tanda tangan yang berlaku sebentar. */
export const POST = tangani(async (req: Request) => {
  const [exp, sig] = (req.headers.get("x-tugas") ?? "").split(".");
  const { authSecret } = await ambilBinding();
  if (!exp || !sig || !(await verifikasiMedia("tugas:drive", Number(exp), sig, authSecret))) throw new GalatApi(404, "Tidak ditemukan.", "tidak_ada");
  return NextResponse.json({ ok: true, ...(await putaranArsip(await konteksSistem())) });
});
