import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { buatClientServer } from "@/lib/supabase/server";
import type { Peran } from "@/lib/peran";

/**
 * Konteks pengguna untuk seluruh route handler.
 *
 * - Aplikasi Android mengirim `Authorization: Bearer <access_token>` + `X-Perangkat: <id>`.
 * - Panel Kantor & Portal Klien memakai cookie sesi.
 *
 * `sb` adalah client yang membawa JWT pengguna sehingga seluruh Row Level Security
 * di database berlaku. `admin` (service role) hanya dipakai untuk operasi yang sudah
 * diotorisasi secara eksplisit di server.
 */

export class GalatApi extends Error {
  constructor(
    public status: number,
    message: string,
    public kode?: string,
  ) {
    super(message);
  }
}

export interface Pegawai {
  id: string;
  nama: string;
  nik: string | null;
  jenis: "internal" | "klien";
  jabatan: string | null;
  no_hp: string;
  email: string | null;
  sisa_cuti: number | null;
  persetujuan_pdp_at: string | null;
}

export interface PeranBaris {
  role: Peran;
  project_id: string | null;
}

export interface Konteks {
  user: User;
  sb: SupabaseClient;
  admin: SupabaseClient;
  pegawai: Pegawai;
  peran: PeranBaris[];
  perangkatId: string | null;
}

function envWajib() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !service) {
    throw new GalatApi(503, "Layanan sedang tidak tersedia. Coba beberapa saat lagi.", "layanan_tidak_siap");
  }
  return { url, anon, service };
}

export function buatAdmin(): SupabaseClient {
  const { url, service } = envWajib();
  return createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });
}

export function buatAnon(): SupabaseClient {
  const { url, anon } = envWajib();
  return createClient(url, anon, { auth: { autoRefreshToken: false, persistSession: false } });
}

function clientDenganToken(token: string): SupabaseClient {
  const { url, anon } = envWajib();
  return createClient(url, anon, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

const KOLOM_PEGAWAI = "id, nama, nik, jenis, jabatan, no_hp, email, sisa_cuti, persetujuan_pdp_at";

export async function bacaKonteks(
  req: Request,
  opsi: { wajibPerangkat?: boolean } = {},
): Promise<Konteks> {
  const admin = buatAdmin();
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";

  let sb: SupabaseClient;
  let user: User | null = null;
  if (token) {
    sb = clientDenganToken(token);
    const { data } = await sb.auth.getUser(token);
    user = data.user;
  } else {
    sb = (await buatClientServer()) as unknown as SupabaseClient;
    // Sesi cookie (panel/portal): verifikasi JWT lokal, tanpa memanggil server Auth tiap halaman.
    const { data } = await sb.auth.getClaims();
    const c = data?.claims;
    user = c?.sub ? ({ id: c.sub, email: c.email } as unknown as User) : null;
  }
  if (!user) throw new GalatApi(401, "Sesi berakhir. Silakan masuk lagi.", "sesi_berakhir");

  // Pegawai dan perannya dalam satu permintaan (embed PostgREST), bukan dua perjalanan ke database.
  const { data: baris } = await admin
    .from("employees")
    .select(`${KOLOM_PEGAWAI}, user_roles(role, project_id)`)
    .eq("auth_user_id", user.id)
    .eq("aktif", true)
    .maybeSingle();
  if (!baris) throw new GalatApi(403, "Akun tidak aktif. Hubungi HR.", "akun_nonaktif");
  const { user_roles: peran, ...pegawai } = baris as typeof baris & { user_roles: PeranBaris[] | null };

  const perangkatId = req.headers.get("x-perangkat");
  if (opsi.wajibPerangkat) {
    if (!perangkatId) throw new GalatApi(403, "Perangkat tidak dikenali.", "perangkat_nonaktif");
    const { data: dev } = await admin
      .from("devices")
      .select("id")
      .eq("employee_id", pegawai.id)
      .eq("device_id", perangkatId)
      .eq("aktif", true)
      .maybeSingle();
    if (!dev) {
      throw new GalatApi(
        403,
        "Akun ini sudah aktif di HP lain. Ajukan pindah HP ke HR.",
        "perangkat_nonaktif",
      );
    }
  }

  return {
    user,
    sb,
    admin,
    pegawai: pegawai as Pegawai,
    peran: (peran ?? []) as PeranBaris[],
    perangkatId,
  };
}

/** Punya salah satu peran, global atau pada proyek tertentu. */
export function punyaPeran(ctx: Konteks, peran: Peran[], projectId?: string | null): boolean {
  return ctx.peran.some(
    (p) =>
      peran.includes(p.role) &&
      (p.project_id === null || projectId === undefined || p.project_id === projectId),
  );
}

export function punyaPeranGlobal(ctx: Konteks, peran: Peran[]): boolean {
  return ctx.peran.some((p) => peran.includes(p.role) && p.project_id === null);
}

export function wajibPeran(ctx: Konteks, peran: Peran[], projectId?: string | null) {
  if (!punyaPeran(ctx, peran, projectId)) {
    throw new GalatApi(403, "Anda tidak punya hak untuk tindakan ini.", "tanpa_hak");
  }
}

export function wajibInternal(ctx: Konteks) {
  if (ctx.pegawai.jenis !== "internal") {
    throw new GalatApi(403, "Halaman ini khusus karyawan.", "tanpa_hak");
  }
}

/** Peran kantor: semua peran internal yang bekerja dari Panel Kantor. */
export const PERAN_KANTOR: Peran[] = ["hse", "pm", "finance", "hr", "direktur"];

/** Membungkus handler agar galat selalu kembali sebagai JSON berbahasa Indonesia. */
export function tangani<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof GalatApi) {
        return NextResponse.json({ ok: false, galat: e.message, kode: e.kode }, { status: e.status });
      }
      console.error("[api]", e);
      return NextResponse.json(
        { ok: false, galat: "Terjadi gangguan di server. Coba lagi sebentar.", kode: "galat_server" },
        { status: 500 },
      );
    }
  };
}

/** Menerjemahkan galat database (termasuk raise exception dari trigger) ke pesan pengguna. */
export function galatDb(error: { message?: string; code?: string } | null, cadangan: string): never {
  const pesan = error?.message ?? "";
  if (error?.code === "42501" || /row-level security/i.test(pesan)) {
    throw new GalatApi(403, "Anda tidak punya hak untuk tindakan ini.", "tanpa_hak");
  }
  if (error?.code === "23505") {
    throw new GalatApi(409, "Data yang sama sudah tercatat.", "duplikat");
  }
  // Pesan dari `raise exception` di trigger sudah berbahasa Indonesia untuk pengguna.
  if (error?.code === "P0001" && pesan) throw new GalatApi(422, pesan, "aturan_bisnis");
  throw new GalatApi(400, cadangan, "galat_data");
}
