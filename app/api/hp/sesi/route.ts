import { NextResponse } from "next/server";
import { z } from "zod";
import { bacaJson } from "@/lib/server/batas-laju";
import { buatAdmin, buatAnon, GalatApi, tangani } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/** POST /api/hp/sesi — memperbarui token sesi HP dengan refresh token. */
export const POST = tangani(async (req: Request) => {
  const parsed = z.object({ refreshToken: z.string().min(10) }).safeParse(await bacaJson(req));
  if (!parsed.success) throw new GalatApi(400, "Sesi tidak valid.", "sesi_berakhir");
  const anon = await buatAnon(req);
  const { data, error } = await anon.auth.refreshSession({ refresh_token: parsed.data.refreshToken });
  if (error || !data.session) throw new GalatApi(401, "Sesi berakhir. Silakan masuk lagi.", "sesi_berakhir");
  return NextResponse.json({
    ok: true,
    sesi: {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      kedaluwarsa: data.session.expires_at ?? Math.floor(Date.now() / 1000) + 3600,
    },
  });
});

/** DELETE /api/hp/sesi — keluar: mencabut seluruh refresh token sesi ini. */
export const DELETE = tangani(async (req: Request) => {
  const token = (req.headers.get("authorization") ?? "").replace(/^bearer\s+/i, "");
  if (token) {
    const admin = await buatAdmin(req);
    await admin.auth.admin.signOut(token, "local").catch(() => undefined);
  }
  return NextResponse.json({ ok: true });
});
