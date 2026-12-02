import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

/**
 * Menyimpan permintaan penawaran PLTS dari website publik langsung ke tabel
 * public.quotations di Supabase PostgreSQL sekaligus memperbarui snapshot
 * pipeline penjualan Web Kantor (/kantor/penjualan).
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      peluang?: string;
      nilai?: number;
      nilaiTeks?: string;
      catatan?: string;
      klien?: string;
    };

    const peluang = (body.peluang ?? "").trim();
    const nilai = Math.max(Math.round(Number(body.nilai ?? 0)), 0);
    if (!peluang || nilai <= 0) {
      return NextResponse.json({ ok: false, galat: "Data estimasi PLTS tidak lengkap." }, { status: 400 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      return NextResponse.json({ ok: true, modeLokal: true });
    }

    const admin = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const nomor = `QT-WEB-${Date.now().toString().slice(-6)}`;
    const subtotal = nilai;
    const ppn = Math.round(subtotal * 0.11);
    const total = subtotal + ppn;
    const hpp = Math.round(subtotal * 0.78);
    const marginPersen = Number((((subtotal - hpp) / subtotal) * 100).toFixed(2));

    const { data: inserted, error: insErr } = await admin
      .from("quotations")
      .insert({
        nomor,
        klien: (body.klien ?? "Prospek Website PLTS").trim(),
        judul: peluang,
        subtotal,
        ppn,
        total,
        hpp,
        margin_persen: marginPersen,
        status: "draf",
      })
      .select("id, nomor")
      .single();

    if (insErr) {
      return NextResponse.json({ ok: false, galat: insErr.message }, { status: 500 });
    }

    // Sinkronkan juga ke workspace_snapshots['fase23'].pipeline agar langsung tampil di /kantor/penjualan
    const { data: snap } = await admin
      .from("workspace_snapshots")
      .select("data")
      .eq("key", "fase23")
      .maybeSingle();

    if (snap?.data && typeof snap.data === "object") {
      const cur = snap.data as Record<string, unknown>;
      const prevPipeline = Array.isArray(cur.pipeline) ? cur.pipeline : [];
      const itemBaru = {
        id: `pl-${inserted.nomor}`,
        peluang,
        nilai,
        nilaiTeks: body.nilaiTeks ?? `Rp${(nilai / 1e9).toFixed(1)} M`,
        tahap: "Prospek",
        status: "Baru",
        catatan: body.catatan ?? `Nomor ${inserted.nomor} dari Kalkulator PLTS Website.`,
      };
      await admin
        .from("workspace_snapshots")
        .update({
          data: { ...cur, pipeline: [itemBaru, ...prevPipeline] },
          updated_at: new Date().toISOString(),
        })
        .eq("key", "fase23");
    }

    return NextResponse.json({ ok: true, id: inserted.id, nomor: inserted.nomor });
  } catch {
    return NextResponse.json({ ok: false, galat: "Permintaan tidak valid." }, { status: 400 });
  }
}
