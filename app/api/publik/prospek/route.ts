import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { z } from "zod";
import { cekBatasLaju, ipDari } from "@/lib/server/batas-laju";

const Prospek = z.object({
  sumber: z.enum(["kontak", "kalkulator_plts", "estimator_tc"]),
  nama: z.string().trim().min(2, "Nama wajib diisi.").max(120),
  perusahaan: z.string().trim().max(160).optional(),
  noHp: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .pipe(z.string().regex(/^(\+62|62|0)8\d{7,12}$/, "Nomor WhatsApp tidak valid.")),
  email: z.string().trim().email("Email tidak valid.").max(160).optional().or(z.literal("")),
  layanan: z.string().trim().max(120).optional(),
  ringkasan: z.string().trim().min(3).max(300),
  estimasiNilai: z.number().int().min(0).max(1e13).optional(),
  detail: z.record(z.union([z.string().max(500), z.number(), z.boolean()])).optional(),
});

/** POST — permintaan konsultasi/penawaran dari website. Masuk ke Penjualan di Panel Kantor. */
export async function POST(request: Request) {
  if (!cekBatasLaju(`prospek:${ipDari(request)}`, 6, 60 * 60_000)) {
    return NextResponse.json({ ok: false, galat: "Terlalu banyak kiriman. Coba lagi nanti atau hubungi kami lewat WhatsApp." }, { status: 429 });
  }
  const parsed = Prospek.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, galat: parsed.error.issues[0].message }, { status: 422 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ ok: false, galat: "Layanan sedang tidak tersedia. Silakan hubungi kami lewat WhatsApp." }, { status: 503 });
  }
  const d = parsed.data;
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await admin
    .from("prospects")
    .insert({
      sumber: d.sumber,
      nama: d.nama,
      perusahaan: d.perusahaan || null,
      no_hp: d.noHp.replace(/^0/, "+62").replace(/^62/, "+62"),
      email: d.email || null,
      layanan: d.layanan || null,
      ringkasan: d.ringkasan,
      estimasi_nilai: d.estimasiNilai ?? null,
      detail: d.detail ?? {},
    })
    .select("id")
    .single();
  if (error || !data) {
    return NextResponse.json({ ok: false, galat: "Permintaan gagal tersimpan. Silakan hubungi kami lewat WhatsApp." }, { status: 500 });
  }
  // Kabari tim penjualan (PM & direktur) lewat notifikasi Panel Kantor.
  const { data: penerima } = await admin.from("user_roles").select("employee_id").in("role", ["direktur", "pm"]);
  const ke = [...new Set((penerima ?? []).map((r) => r.employee_id as string))];
  if (ke.length) {
    await admin.from("notifications").insert(
      ke.map((employee_id) => ({ employee_id, kategori: "tugas", judul: "Prospek baru dari website", isi: `${d.nama}${d.perusahaan ? ` · ${d.perusahaan}` : ""}: ${d.ringkasan}`, tautan: "/kantor/penjualan" })),
    );
  }
  return NextResponse.json({ ok: true, id: data.id });
}
