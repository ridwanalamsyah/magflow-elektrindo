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
    .select("id, hari_masuk, hari_di_site, lembur_jam, hari_sppd, gaji_pokok, tunjangan, uang_makan, transport, lembur, sppd, bonus, potongan_bpjs, pph21, potongan_lain, potongan_kasbon, bersih, catatan, employees!payroll_lines_employee_id_fkey(nik, nama, jabatan, rekening)")
    .eq("period_id", per.id);
  const { data: rinci } = await ctx.sb
    .from("payroll_line_sites")
    .select("line_id, hari, sites(nama)")
    .in("line_id", (baris ?? []).map((b) => b.id as string));
  const perSite = new Map<string, string>();
  for (const r of rinci ?? []) {
    const nama = (r.sites as unknown as { nama: string } | null)?.nama ?? "Tanpa site";
    if (!Number(r.hari)) continue;
    perSite.set(r.line_id as string, [perSite.get(r.line_id as string), `${nama} ${r.hari} hr`].filter(Boolean).join(", "));
  }
  const kepala = ["NIK", "Nama", "Jabatan", "Rekening", "Hari masuk", "Hari per site", "Jam lembur", "Hari SPPD", "Gaji pokok / upah", "Tunjangan", "Uang makan", "Transport", "Lembur", "SPPD", "Bonus", "Potongan BPJS", "PPh 21", "Cicilan kasbon", "Potongan lain", "Gaji bersih", "Catatan"];
  const sel = (v: unknown) => {
    const t = String(v ?? "");
    return /[;"\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
  };
  const isi = (baris ?? []).map((b) => {
    const e = b.employees as unknown as { nik: string | null; nama: string; jabatan: string | null; rekening: string | null } | null;
    return [e?.nik, e?.nama, e?.jabatan, e?.rekening, b.hari_masuk, perSite.get(b.id as string) ?? "", b.lembur_jam, b.hari_sppd, b.gaji_pokok, b.tunjangan, b.uang_makan, b.transport, b.lembur, b.sppd, b.bonus, b.potongan_bpjs, b.pph21, b.potongan_kasbon, b.potongan_lain, b.bersih, b.catatan]
      .map(sel)
      .join(";");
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
