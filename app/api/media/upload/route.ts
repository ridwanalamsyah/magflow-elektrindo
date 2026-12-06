import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { buatClientServer } from "@/lib/supabase/server";

const FOLDER_IZIN = new Set(["absen", "laporan", "insiden", "tbm", "reimburse", "bast", "dokumen"]);
const MAX_BYTES = 5 * 1024 * 1024;

/**
 * POST /api/media/upload
 * Mengunggah foto lapangan (sudah dikompres & diberi watermark di perangkat) atau lampiran
 * secara langsung ke Supabase Storage bucket `fieldops-media`.
 * Dipakai oleh Aplikasi Web HP, Web Kantor, dan Aplikasi Android Native Kotlin.
 */
export async function POST(request: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      return NextResponse.json({ ok: false, galat: "Layanan penyimpanan belum dikonfigurasi." }, { status: 503 });
    }

    const sb = await buatClientServer();
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) {
      return NextResponse.json({ ok: false, galat: "Autentikasi diperlukan untuk mengunggah berkas." }, { status: 401 });
    }

    const form = await request.formData();
    const file = form.get("file");
    const folderRaw = String(form.get("folder") ?? "laporan").toLowerCase().trim();
    const folder = FOLDER_IZIN.has(folderRaw) ? folderRaw : "laporan";

    if (!(file instanceof Blob) || file.size === 0) {
      return NextResponse.json({ ok: false, galat: "Berkas tidak ditemukan atau kosong." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ ok: false, galat: "Ukuran berkas melebihi batas 5 MB." }, { status: 413 });
    }

    const mime = file.type || "image/jpeg";
    const ext =
      mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : mime === "application/pdf" ? "pdf" : "jpg";
    const stamp = Date.now();
    const rand = Math.random().toString(36).slice(2, 8);
    const objectPath = `${folder}/${user.id.slice(0, 8)}/${stamp}-${rand}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();
    const admin = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error: upErr } = await admin.storage.from("fieldops-media").upload(objectPath, arrayBuffer, {
      contentType: mime,
      upsert: false,
    });

    if (upErr) {
      return NextResponse.json({ ok: false, galat: `Gagal menyimpan berkas: ${upErr.message}` }, { status: 500 });
    }

    const { data: pub } = admin.storage.from("fieldops-media").getPublicUrl(objectPath);
    return NextResponse.json({
      ok: true,
      url: pub.publicUrl,
      path: objectPath,
      sizeBytes: file.size,
      mime,
    });
  } catch {
    return NextResponse.json({ ok: false, galat: "Permintaan unggah berkas tidak valid." }, { status: 400 });
  }
}
