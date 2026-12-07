import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { z } from "zod";
import { cekBatasLaju, ipDari } from "@/lib/server/batas-laju";

/** Mengambil daftar lowongan aktif langsung dari tabel public.job_openings. */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ ok: true, lowongan: [] });
  }
  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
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
  openingId: z.string().uuid().optional(),
  posisi: z.string().trim().max(160).optional(),
  nama: z.string().trim().min(2, "Nama wajib diisi.").max(120),
  noHp: z.string().trim().transform((v) => v.replace(/[\s-]/g, "")).pipe(z.string().regex(/^(\+62|62|0)8\d{7,12}$/, "Nomor WhatsApp tidak valid.")),
  domisili: z.string().trim().min(2, "Domisili wajib diisi.").max(120),
  pengalaman: z.string().trim().max(1000).optional(),
  punyaAk3: z.boolean().optional(),
});

/** POST — lamaran dari halaman /karier, masuk ke Rekrutmen di Panel Kantor. */
export async function POST(request: Request) {
  if (!cekBatasLaju(`lamaran:${ipDari(request)}`, 5, 60 * 60_000)) {
    return NextResponse.json({ ok: false, galat: "Terlalu banyak kiriman. Coba lagi nanti." }, { status: 429 });
  }
  const parsed = Lamaran.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, galat: parsed.error.issues[0].message }, { status: 422 });
  }
  const d = parsed.data;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ ok: false, galat: "Layanan sedang tidak tersedia. Silakan hubungi kami lewat WhatsApp." }, { status: 503 });
  }
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  let openingId: string | null = null;
  if (d.openingId) {
    const { data } = await admin.from("job_openings").select("id").eq("id", d.openingId).eq("aktif", true).maybeSingle();
    openingId = data?.id ?? null;
  }
  const { data: inserted, error } = await admin
    .from("daily_worker_applications")
    .insert({
      opening_id: openingId,
      nama: d.nama,
      no_hp: d.noHp.replace(/^0/, "+62").replace(/^62/, "+62"),
      domisili: d.domisili,
      pengalaman: [openingId ? null : d.posisi, d.pengalaman].filter(Boolean).join(" · ") || null,
      punya_ak3: Boolean(d.punyaAk3),
      status: "baru",
    })
    .select("id")
    .single();
  if (error || !inserted) {
    return NextResponse.json({ ok: false, galat: "Lamaran gagal tersimpan. Coba lagi sebentar." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: inserted.id });
}
