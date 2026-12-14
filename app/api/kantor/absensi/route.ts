import { bacaKonteks, GalatApi, tangani, wajibPeran } from "@/lib/server/konteks";
import { muatRekapAbsen } from "@/lib/server/rekap-absen";

export const dynamic = "force-dynamic";

/** GET /api/kantor/absensi?bulan=YYYY-MM[&site=uuid] — rekap absen bulanan (CSV untuk Excel). */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibPeran(ctx, ["hr", "pm", "finance", "direktur"]);
  const u = new URL(req.url);
  const bulan = u.searchParams.get("bulan") ?? "";
  const site = u.searchParams.get("site") ?? undefined;
  if (!/^\d{4}-\d{2}$/.test(bulan)) throw new GalatApi(400, "Bulan tidak valid.", "data_tidak_valid");
  if (site && !/^[0-9a-f-]{36}$/i.test(site)) throw new GalatApi(400, "Site tidak valid.", "data_tidak_valid");
  const r = await muatRekapAbsen(ctx.sb, ctx.admin, bulan, site);
  const sel = (v: unknown) => {
    const t = String(v ?? "");
    return /[;"\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
  };
  const kepala = ["Nama", "Jabatan", ...r.tanggal.map((t) => t.slice(8)), ...r.site.map((s) => `${s.kode} ${s.nama}`), "Total hari"];
  const kode = new Map(r.site.map((s) => [s.id, s.kode]));
  const isi = r.karyawan.map((k) =>
    [k.nama, k.jabatan, ...r.tanggal.map((t) => (k.hari[t] ? `${kode.get(k.hari[t].site) ?? "?"}${k.hari[t].manual ? "*" : ""}` : "")), ...r.site.map((s) => k.perSite[s.id] ?? 0), k.total]
      .map(sel)
      .join(";"),
  );
  const catatan = [`Periode ${r.mulai} s/d sebelum ${r.sampai}. Huruf = kode site, * = absen manual dari HR.`];
  const csv = "﻿" + [...catatan, kepala.map(sel).join(";"), ...isi].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="absensi-${bulan}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
