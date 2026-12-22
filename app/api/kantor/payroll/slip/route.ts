import { bacaKonteks, GalatApi, punyaPeranGlobal, tangani, wajibInternal } from "@/lib/server/konteks";
import { buatSlip, labelBulan, muatSlip } from "@/lib/server/pdf-slip";

export const dynamic = "force-dynamic";

/**
 * GET /api/kantor/payroll/slip?bulan=YYYY-MM[&employee=uuid][&unduh=1]
 * HR/Finance/Direktur: semua karyawan atau satu karyawan.
 * Karyawan lain: hanya slip miliknya sendiri dan hanya bila periode sudah dikunci.
 */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req, { dariHp: true });
  wajibInternal(ctx);
  const u = new URL(req.url);
  const bulan = u.searchParams.get("bulan") ?? "";
  if (!/^\d{4}-\d{2}$/.test(bulan)) throw new GalatApi(400, "Bulan tidak valid.", "data_tidak_valid");
  const minta = u.searchParams.get("employee") ?? undefined;
  if (minta && !/^[0-9a-f-]{36}$/i.test(minta)) throw new GalatApi(400, "Karyawan tidak valid.", "data_tidak_valid");
  // Dari aplikasi HP hanya slip sendiri, apa pun perannya.
  const dariHp = Boolean(req.headers.get("authorization"));
  const kantor = !dariHp && punyaPeranGlobal(ctx, ["hr", "finance", "direktur"]);
  const employeeId = kantor ? minta : ctx.pegawai.id;
  if (!kantor && minta && minta !== ctx.pegawai.id) throw new GalatApi(403, "Slip ini bukan milik Anda.", "tanpa_hak");

  const data = await muatSlip(ctx.admin, bulan, employeeId);
  if (!kantor && data.status !== "dikunci") throw new GalatApi(404, "Slip gaji periode ini belum terbit.", "tidak_ada");
  const pdf = await buatSlip(data);
  const nama = `slip-gaji-${bulan}${data.baris.length === 1 ? `-${data.baris[0].nama.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : ""}.pdf`;
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${u.searchParams.get("unduh") ? "attachment" : "inline"}; filename="${nama}"`,
      "Cache-Control": "private, no-store",
      "X-Judul": encodeURIComponent(`Slip gaji ${labelBulan(bulan)}`),
    },
  });
});
