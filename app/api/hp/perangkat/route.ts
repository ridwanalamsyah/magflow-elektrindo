import { NextResponse } from "next/server";
import { z } from "zod";
import { bacaKonteks, GalatApi, tangani } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/** GET /api/hp/perangkat — status HP ini: aktif, menunggu_hr, ditolak, atau nonaktif. */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req, { dariHp: true });
  if (!ctx.perangkatId) throw new GalatApi(400, "Perangkat tidak dikenali.", "perangkat_nonaktif");
  const { data } = await ctx.admin
    .from("devices")
    .select("status, aktif, nama_perangkat")
    .eq("employee_id", ctx.pegawai.id)
    .eq("device_id", ctx.perangkatId)
    .maybeSingle();
  const status = !data ? "nonaktif" : data.aktif ? "aktif" : data.status === "menunggu" ? "menunggu_hr" : data.status;
  return NextResponse.json({ ok: true, status });
});

/** POST /api/hp/perangkat — kirim alasan pindah HP ke HR. */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req, { dariHp: true });
  const parsed = z.object({ alasan: z.string().trim().min(5).max(300) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success || !ctx.perangkatId) throw new GalatApi(400, "Tuliskan alasan pindah HP.", "isian_tidak_lengkap");
  const { data, error } = await ctx.sb.rpc("daftarkan_perangkat", {
    p_device_id: ctx.perangkatId,
    p_nama_perangkat: null,
    p_alasan: parsed.data.alasan,
  });
  if (error) throw new GalatApi(500, "Permintaan gagal dikirim.", "galat_server");
  const { data: hr } = await ctx.admin.from("user_roles").select("employee_id").eq("role", "hr").is("project_id", null);
  if (hr?.length) {
    await ctx.admin.from("notifications").insert(
      hr.map((h) => ({
        employee_id: h.employee_id,
        kategori: "persetujuan",
        judul: "Permintaan pindah HP",
        isi: `${ctx.pegawai.nama}: ${parsed.data.alasan}`,
        tautan: "/kantor/akses",
      })),
    );
  }
  return NextResponse.json({ ok: true, status: (data as { status: string }).status });
});
