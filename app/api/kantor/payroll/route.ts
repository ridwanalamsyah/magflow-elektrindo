import { bacaKonteks, GalatApi, tangani, wajibPeran } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/** GET /api/kantor/payroll?bulan=YYYY-MM — unduh rekap payroll (CSV, pemisah titik koma untuk Excel Indonesia). */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibPeran(ctx, ["hr", "finance", "direktur"]);
  const bulan = new URL(req.url).searchParams.get("bulan") ?? "";
  if (!/^\d{4}-\d{2}$/.test(bulan)) throw new GalatApi(400, "Bulan tidak valid.", "data_tidak_valid");
  const { data: per } = await ctx.sb.from("payroll_periods").select("id, status").eq("bulan", `${bulan}-01`).maybeSingle();
  if (!per) throw new GalatApi(404, "Periode belum direkap.", "tidak_ada");
  const { data: baris } = await ctx.sb
    .from("payroll_lines")
    .select("hari_masuk, hari_di_site, lembur_jam, hari_sppd, gaji_pokok, tunjangan, lembur, sppd, potongan_bpjs, pph21, potongan_lain, bersih, employees!payroll_lines_employee_id_fkey(nik, nama, rekening)")
    .eq("period_id", per.id);
  const kepala = ["NIK", "Nama", "Rekening", "Hari masuk", "Hari di site", "Jam lembur", "Hari SPPD", "Gaji pokok", "Tunjangan", "Lembur", "SPPD", "Potongan BPJS", "PPh 21", "Potongan lain", "Gaji bersih"];
  const sel = (v: unknown) => {
    const t = String(v ?? "");
    return /[;"\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
  };
  const isi = (baris ?? []).map((b) => {
    const e = b.employees as unknown as { nik: string | null; nama: string; rekening: string | null } | null;
    return [e?.nik, e?.nama, e?.rekening, b.hari_masuk, b.hari_di_site, b.lembur_jam, b.hari_sppd, b.gaji_pokok, b.tunjangan, b.lembur, b.sppd, b.potongan_bpjs, b.pph21, b.potongan_lain, b.bersih].map(sel).join(";");
  });
  const csv = "﻿" + [kepala.join(";"), ...isi].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="payroll-${bulan}${per.status === "dikunci" ? "" : "-belum-dikunci"}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
