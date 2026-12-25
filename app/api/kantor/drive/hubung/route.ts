import { NextResponse } from "next/server";
import { buatTokenAcak } from "@/lib/cloudflare/jwt";
import { siapkanGoogle } from "@/lib/server/drive-arsip";
import { IZIN_DRIVE } from "@/lib/server/google-drive";
import { bacaKonteks, GalatApi, punyaPeranGlobal, tangani, wajibInternal } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/** Mengantar direktur ke halaman persetujuan Google. */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  if (!punyaPeranGlobal(ctx, ["direktur"])) throw new GalatApi(403, "Hanya direktur yang bisa menyambungkan Google Drive.", "tanpa_hak");
  const { g } = await siapkanGoogle();
  if (!g) throw new GalatApi(409, "Google Drive belum disiapkan.", "belum_siap");
  const asal = new URL(req.url).origin;
  const keadaan = buatTokenAcak(24);
  const u = new URL(g.masuk);
  u.search = new URLSearchParams({ client_id: g.id, redirect_uri: `${asal}/api/kantor/drive/kembali`, response_type: "code", scope: IZIN_DRIVE, access_type: "offline", prompt: "consent", state: keadaan }).toString();
  const r = NextResponse.redirect(u, 302);
  r.cookies.set("drive_keadaan", keadaan, { httpOnly: true, sameSite: "lax", secure: asal.startsWith("https:"), path: "/api/kantor/drive", maxAge: 600 });
  return r;
});
