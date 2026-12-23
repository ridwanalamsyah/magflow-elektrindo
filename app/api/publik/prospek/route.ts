import { NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/pesan-isian";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { bacaJson, cekBatasLajuPersisten, ipDari, verifikasiAntiSpamPublik } from "@/lib/server/batas-laju";
import { kirimNotifikasiProspek } from "@/lib/server/notifikasi-instan";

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
  detail: z.record(z.string().max(60), z.union([z.string().max(500), z.number(), z.boolean()])).optional(),
});

/** POST — permintaan konsultasi/penawaran dari website. Masuk ke Penjualan di Panel Kantor + notifikasi HP instan. */
export async function POST(request: Request) {
  if (!(await cekBatasLajuPersisten(`prospek:${ipDari(request)}`, 6, 60 * 60_000))) {
    return NextResponse.json(
      { ok: false, galat: "Terlalu banyak kiriman. Coba lagi nanti atau hubungi kami lewat WhatsApp." },
      { status: 429 },
    );
  }

  const mentah = (await bacaJson(request)) as Record<string, unknown> | null;
  const antiSpam = await verifikasiAntiSpamPublik(request, mentah);
  if (!antiSpam.lolos) {
    return NextResponse.json({ ok: false, galat: antiSpam.pesan ?? "Permintaan ditolak." }, { status: 422 });
  }

  const parsed = Prospek.safeParse(mentah);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, galat: parsed.error.issues[0].message }, { status: 422 });
  }
  let admin;
  try {
    admin = await buatKlienAdmin();
  } catch {
    return NextResponse.json(
      { ok: false, galat: "Layanan sedang tidak tersedia. Silakan hubungi kami lewat WhatsApp." },
      { status: 503 },
    );
  }
  const d = parsed.data;
  const noHpNormal = d.noHp.replace(/^0/, "+62").replace(/^62/, "+62");
  const { data, error } = await admin
    .from("prospects")
    .insert({
      sumber: d.sumber,
      nama: d.nama,
      perusahaan: d.perusahaan || null,
      no_hp: noHpNormal,
      email: d.email || null,
      layanan: d.layanan || null,
      ringkasan: d.ringkasan,
      estimasi_nilai: d.estimasiNilai ?? null,
      detail: d.detail ?? {},
    })
    .select("id")
    .single();
  if (error || !data) {
    return NextResponse.json(
      { ok: false, galat: "Permintaan gagal tersimpan. Silakan hubungi kami lewat WhatsApp." },
      { status: 500 },
    );
  }
  const { data: penerima } = await admin.from("user_roles").select("employee_id").in("role", ["direktur", "pm"]);
  const ke = [...new Set((penerima ?? []).map((r) => r.employee_id as string))];
  if (ke.length) {
    await admin.from("notifications").insert(
      ke.map((employee_id) => ({
        employee_id,
        kategori: "tugas",
        judul: "Prospek baru dari website",
        isi: `${d.nama}${d.perusahaan ? ` · ${d.perusahaan}` : ""}: ${d.ringkasan}`,
        tautan: "/kantor/penjualan",
      })),
    );
  }

  await kirimNotifikasiProspek({
    id: String(data.id),
    sumber: d.sumber,
    nama: d.nama,
    perusahaan: d.perusahaan || null,
    noHp: noHpNormal,
    email: d.email || null,
    layanan: d.layanan || null,
    ringkasan: d.ringkasan,
    estimasiNilai: d.estimasiNilai ?? null,
  });

  return NextResponse.json({ ok: true, id: data.id });
}
