import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { buatClientServer } from "@/lib/supabase/server";

const BUCKETS = new Set(["fase1", "fase23"]);

function buatAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function cekPengguna() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null;
  }
  const sb = await buatClientServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  return user;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ bucket: string }> },
) {
  const { bucket } = await context.params;
  if (!BUCKETS.has(bucket)) {
    return NextResponse.json({ ok: false, galat: "Bucket tidak valid." }, { status: 400 });
  }

  const admin = buatAdmin();
  if (!admin) return NextResponse.json({ ok: false, data: null });

  const user = await cekPengguna();
  if (!user) {
    return NextResponse.json({ ok: false, galat: "Autentikasi diperlukan." }, { status: 401 });
  }

  const { data, error } = await admin
    .from("workspace_snapshots")
    .select("data, updated_at")
    .eq("key", bucket)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ ok: false, galat: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    data: data?.data ?? null,
    updatedAt: data?.updated_at ?? null,
  });
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ bucket: string }> },
) {
  const { bucket } = await context.params;
  if (!BUCKETS.has(bucket)) {
    return NextResponse.json({ ok: false, galat: "Bucket tidak valid." }, { status: 400 });
  }

  const admin = buatAdmin();
  if (!admin) return NextResponse.json({ ok: false, galat: "Mode lokal." }, { status: 200 });

  const user = await cekPengguna();
  if (!user) {
    return NextResponse.json({ ok: false, galat: "Autentikasi diperlukan." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { data?: Record<string, unknown> };
    if (!body?.data || typeof body.data !== "object") {
      return NextResponse.json({ ok: false, galat: "Payload data tidak valid." }, { status: 400 });
    }

    const { error } = await admin.from("workspace_snapshots").upsert(
      {
        key: bucket,
        data: body.data,
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      },
      { onConflict: "key" },
    );

    if (error) {
      return NextResponse.json({ ok: false, galat: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, galat: "JSON tidak valid." }, { status: 400 });
  }
}
