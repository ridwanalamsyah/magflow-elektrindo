import { NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/pesan-isian";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { bacaJson, cekBatasLajuPersisten, ipDari, verifikasiAntiSpamPublik } from "@/lib/server/batas-laju";
import { kirimNotifikasiLamaran } from "@/lib/server/notifikasi-instan";

/** Mengambil daftar lowongan aktif langsung dari tabel job_openings di Cloudflare D1. */
export async function GET() {
  let admin;
  try {
    admin = await buatKlienAdmin();
  } catch {
    return NextResponse.json({ ok: true, lowongan: [] });
  }
  const { data } = await admin
    .from("job_openings")
    .select("id, judul, jenis_kontrak, lokasi, kuota, syarat_ak3")
    .eq("aktif", true)
    .order("created_at", { ascending: false });

  return NextResponse.json({
    ok: true,
    lowongan: (data ?? []).map((r) => ({
      id: r.id as string,
      judul: r.judul as string,
      jenis: (r.jenis_kontrak as string | null) ?? "Proyek",
      lokasi: (r.lokasi as string | null) ?? "Indonesia",
      kuota: r.kuota ? `${r.kuota} orang` : "Terbuka",
      syarat: r.syarat_ak3
        ? "Wajib atau diutamakan memiliki sertifikat AK3 / K3 listrik aktif & pengalaman lapangan."
        : "Diutamakan berpengalaman di bidang instalasi kelistrikan atau proyek lapangan.",
    })),
  });
}

const Lamaran = z.object({
  openingId: z.guid().optional(),
  posisi: z.string().trim().max(160).optional(),
  nama: z.string().trim().min(2, "Nama wajib diisi.").max(120),
  noHp: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .pipe(z.string().regex(/^(\+62|62|0)8\d{7,12}$/, "Nomor WhatsApp tidak valid.")),
  domisili: z.string().trim().min(2, "Domisili wajib diisi.").max(120),
  pengalaman: z.string().trim().max(1000).optional(),
  punyaAk3: z.boolean().optional(),
});

/** POST — lamaran dari halaman /karier, masuk ke Rekrutmen di Panel Kantor + notifikasi HP instan. */
export async function POST(request: Request) {
  if (!(await cekBatasLajuPersisten(`lamaran:${ipDari(request)}`, 5, 60 * 60_000))) {
    return NextResponse.json({ ok: false, galat: "Terlalu banyak kiriman. Coba lagi nanti." }, { status: 429 });
  }

  const mentah = (await bacaJson(request)) as Record<string, unknown> | null;
  const antiSpam = await verifikasiAntiSpamPublik(request, mentah);
  if (!antiSpam.lolos) {
    return NextResponse.json({ ok: false, galat: antiSpam.pesan ?? "Permintaan ditolak." }, { status: 422 });
  }

  const parsed = Lamaran.safeParse(mentah);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, galat: parsed.error.issues[0].message }, { status: 422 });
  }
  const d = parsed.data;
  let admin;
  try {
    admin = await buatKlienAdmin();
  } catch {
    return NextResponse.json(
      { ok: false, galat: "Layanan sedang tidak tersedia. Silakan hubungi kami lewat WhatsApp." },
      { status: 503 },
    );
  }
  let openingId: string | null = null;
  let judulLowongan: string | null = null;
  if (d.openingId) {
    const { data } = await admin
      .from("job_openings")
      .select("id, judul")
      .eq("id", d.openingId)
      .eq("aktif", true)
      .maybeSingle();
    openingId = (data?.id as string | undefined) ?? null;
    judulLowongan = (data?.judul as string | undefined) ?? null;
  }
  const noHpNormal = d.noHp.replace(/^0/, "+62").replace(/^62/, "+62");
  const ringkasanPengalaman = [openingId ? null : d.posisi, d.pengalaman].filter(Boolean).join(" · ") || null;

  const { data: inserted, error } = await admin
    .from("daily_worker_applications")
    .insert({
      opening_id: openingId,
      nama: d.nama,
      no_hp: noHpNormal,
      domisili: d.domisili,
      pengalaman: ringkasanPengalaman,
      punya_ak3: Boolean(d.punyaAk3),
      status: "baru",
    })
    .select("id")
    .single();
  if (error || !inserted) {
    return NextResponse.json({ ok: false, galat: "Lamaran gagal tersimpan. Coba lagi sebentar." }, { status: 500 });
  }

  const { data: penerimaHr } = await admin.from("user_roles").select("employee_id").in("role", ["hr", "direktur"]);
  const keHr = [...new Set((penerimaHr ?? []).map((r) => r.employee_id as string))];
  if (keHr.length) {
    await admin.from("notifications").insert(
      keHr.map((employee_id) => ({
        employee_id,
        kategori: "tugas",
        judul: "Lamaran kerja baru dari website",
        isi: `${d.nama} (${d.domisili})${judulLowongan ? ` · ${judulLowongan}` : d.posisi ? ` · ${d.posisi}` : ""}`,
        tautan: "/kantor/rekrutmen",
      })),
    );
  }

  await kirimNotifikasiLamaran({
    id: String(inserted.id),
    nama: d.nama,
    noHp: noHpNormal,
    domisili: d.domisili,
    posisi: judulLowongan ?? ringkasanPengalaman,
    punyaAk3: Boolean(d.punyaAk3),
  });

  return NextResponse.json({ ok: true, id: inserted.id });
}
