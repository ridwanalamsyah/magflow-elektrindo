import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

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

/**
 * Menyimpan lamaran tenaga harian / teknisi dari halaman publik /karier langsung
 * ke tabel public.daily_worker_applications di Supabase PostgreSQL sekaligus
 * memperbarui snapshot HR Web Kantor (/kantor/pengembangan).
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      posisi?: string;
      nama?: string;
      noHp?: string;
      domisili?: string;
      pengalaman?: string;
      punyaAk3?: boolean;
    };

    const nama = (body.nama ?? "").trim();
    const noHp = (body.noHp ?? "").trim();
    const posisi = (body.posisi ?? "Tenaga Harian Proyek").trim();
    if (!nama || !noHp) {
      return NextResponse.json({ ok: false, galat: "Nama dan nomor WhatsApp wajib diisi." }, { status: 400 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      return NextResponse.json({ ok: true, modeLokal: true });
    }

    const admin = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: inserted, error: insErr } = await admin
      .from("daily_worker_applications")
      .insert({
        nama,
        no_hp: noHp,
        domisili: (body.domisili ?? "Indonesia").trim() || "Indonesia",
        pengalaman: `[${posisi}] ${(body.pengalaman ?? "Siap ditempatkan di proyek").trim()}`,
        punya_ak3: Boolean(body.punyaAk3),
        status: "baru",
      })
      .select("id")
      .single();

    if (insErr) {
      return NextResponse.json({ ok: false, galat: insErr.message }, { status: 500 });
    }

    // Sinkronkan juga ke workspace_snapshots['fase23'].lamaranHarian agar HR langsung melihat
    const { data: snap } = await admin
      .from("workspace_snapshots")
      .select("data")
      .eq("key", "fase23")
      .maybeSingle();

    if (snap?.data && typeof snap.data === "object") {
      const cur = snap.data as Record<string, unknown>;
      const prev = Array.isArray(cur.lamaranHarian) ? cur.lamaranHarian : [];
      const itemBaru = {
        id: inserted.id,
        posisi,
        nama,
        noHp,
        domisili: (body.domisili ?? "Indonesia").trim() || "Indonesia",
        pengalaman: (body.pengalaman ?? "Siap ditempatkan di proyek").trim() || "Siap ditempatkan di proyek",
        punyaAk3: Boolean(body.punyaAk3),
        status: "Baru",
        tanggal: "Hari ini",
      };
      await admin
        .from("workspace_snapshots")
        .update({
          data: { ...cur, lamaranHarian: [itemBaru, ...prev] },
          updated_at: new Date().toISOString(),
        })
        .eq("key", "fase23");
    }

    return NextResponse.json({ ok: true, id: inserted.id });
  } catch {
    return NextResponse.json({ ok: false, galat: "Permintaan lamaran tidak valid." }, { status: 400 });
  }
}
