import { NextResponse } from "next/server";
import {
  buatKlienAdmin,
  buatKlienAnon,
  buatKlienPengguna,
  buatKlienServer,
  type KlienCloudflare,
  type PenggunaAuth,
} from "@/lib/cloudflare/client";
import { urlDasarSitus } from "@/lib/cloudflare/env";
import "@/lib/pesan-isian";
import type { Peran } from "@/lib/peran";
import { catatGalatServer } from "@/lib/server/galat";
import { masihSandiBawaan } from "@/lib/server/sandi-bawaan";

/**
 * Konteks pengguna untuk seluruh route handler & Server Component di Cloudflare Workers + D1 + R2.
 *
 * - Aplikasi Android mengirim `Authorization: Bearer <access_token>` + `X-Perangkat: <id>`.
 * - Panel Kantor & Portal Klien memakai cookie sesi `magflow_sesi`.
 *
 * `sb` menerapkan seluruh kontrol akses berbasis peran (`lib/cloudflare/akses.ts`).
 * `admin` dipakai untuk operasi yang sudah diotorisasi secara eksplisit di server.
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
  user: PenggunaAuth;
  sb: KlienCloudflare;
  admin: KlienCloudflare;
  pegawai: Pegawai;
  peran: PeranBaris[];
  perangkatId: string | null;
}

export async function buatAdmin(req?: Request): Promise<KlienCloudflare> {
  return buatKlienAdmin({ baseUrl: req ? urlDasarSitus(req) : "" });
}

export async function buatAnon(req?: Request): Promise<KlienCloudflare> {
  return buatKlienAnon({ baseUrl: req ? urlDasarSitus(req) : "" });
}

import { ambilVersiMutasi } from "@/lib/cloudflare/bindings";

const KOLOM_PEGAWAI = "id, nama, nik, jenis, jabatan, no_hp, email, sisa_cuti, persetujuan_pdp_at";
const TTL_CACHE_KONTEKS_MS = 15_000;
const cacheKonteksIsolate = new Map<
  string,
  { sampai: number; versi: number; pegawai: Pegawai; peran: PeranBaris[]; sandiBawaan: boolean }
>();

export async function bacaKonteks(
  req: Request,
  opsi: { wajibPerangkat?: boolean; /** Hanya untuk rute pengaturan dua langkah. */ tanpaDuaLangkah?: boolean; /** Rute panel yang juga dibuka aplikasi HP. */ dariHp?: boolean } = {},
): Promise<Konteks> {
  const reqHost = (() => {
    try {
      const u = new URL(req.url);
      return u.hostname === "kantor.lokal" ? "" : u.origin;
    } catch {
      return "";
    }
  })();

  let admin: KlienCloudflare;
  try {
    admin = await buatKlienAdmin({ baseUrl: reqHost });
  } catch {
    throw new GalatApi(503, "Layanan sedang tidak tersedia. Coba beberapa saat lagi.", "layanan_tidak_siap");
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";

  let user: PenggunaAuth | null = null;
  let duaLangkah = false;
  if (token) {
    const { data } = await admin.auth.getUser(token);
    user = data.user;
  } else {
    const serverSb = await buatKlienServer();
    const { data } = await serverSb.auth.getClaims();
    const c = data?.claims;
    user = c?.sub ? { id: c.sub, email: c.email, user_metadata: {} } : null;
    duaLangkah = Boolean(c?.duaLangkah);
  }
  if (!user) throw new GalatApi(401, "Sesi berakhir. Silakan masuk lagi.", "sesi_berakhir");

  const versiKini = ambilVersiMutasi();
  const kini = Date.now();
  const entriCache = !opsi.wajibPerangkat ? cacheKonteksIsolate.get(user.id) : undefined;

  let pegawai: Pegawai;
  let peran: PeranBaris[];
  let sandiBawaan: boolean;

  if (entriCache && entriCache.versi === versiKini && entriCache.sampai > kini) {
    pegawai = entriCache.pegawai;
    peran = entriCache.peran;
    sandiBawaan = entriCache.sandiBawaan;
  } else {
    const { data: baris } = await admin
      .from("employees")
      .select(`${KOLOM_PEGAWAI}, user_roles(role, project_id)`)
      .eq("auth_user_id", user.id)
      .eq("aktif", true)
      .maybeSingle();
    if (!baris) throw new GalatApi(403, "Akun tidak aktif. Hubungi HR.", "akun_nonaktif");

    const { user_roles: peranMentah, ...pegawaiMentah } = baris as Record<string, unknown> & {
      user_roles: PeranBaris[] | null;
    };
    pegawai = pegawaiMentah as unknown as Pegawai;
    peran = (peranMentah ?? []) as PeranBaris[];
    sandiBawaan = await masihSandiBawaan({ admin, user });

    if (!opsi.wajibPerangkat) {
      if (cacheKonteksIsolate.size > 128) cacheKonteksIsolate.clear();
      cacheKonteksIsolate.set(user.id, {
        sampai: kini + TTL_CACHE_KONTEKS_MS,
        versi: versiKini,
        pegawai,
        peran,
        sandiBawaan,
      });
    }
  }

  // Kata sandi awal terbaca di kode sumber: semua akun web wajib menggantinya sebelum membuka apa pun.
  if (!token && sandiBawaan && !opsi.tanpaDuaLangkah) throw new GalatApi(403, "Ganti kata sandi awal dulu.", "perlu_dua_langkah");

  // Verifikasi dua langkah. Peran yang memegang uang, gaji, dan data pribadi wajib memakainya di panel.
  const wajibKode = peranWajibDuaLangkah(peran);
  if (token) {
    // Token aplikasi HP diperoleh tanpa kode, jadi tidak boleh membuka rute panel untuk peran tersebut.
    if (wajibKode && !opsi.wajibPerangkat && !opsi.dariHp) throw new GalatApi(403, "Buka Panel Kantor lewat peramban untuk tindakan ini.", "tanpa_hak");
  } else if (!duaLangkah && !opsi.tanpaDuaLangkah && pegawai.jenis === "internal") {
    const { data: t } = await admin.from("employee_totp").select("aktif").eq("employee_id", pegawai.id).maybeSingle();
    if (t?.aktif) throw new GalatApi(401, "Sesi berakhir. Silakan masuk lagi.", "sesi_berakhir");
    if (wajibKode) throw new GalatApi(403, "Aktifkan kode masuk dua langkah dulu.", "perlu_dua_langkah");
  }

  const perangkatId = req.headers.get("x-perangkat");
  if (opsi.wajibPerangkat) {
    if (!perangkatId) throw new GalatApi(403, "Perangkat tidak dikenali.", "perangkat_nonaktif");
    const { data: dev } = await admin
      .from("devices")
      .select("id")
      .eq("employee_id", String(pegawai.id))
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

  const sb = await buatKlienPengguna(
    {
      employeeId: String(pegawai.id),
      jenis: pegawai.jenis as "internal" | "klien",
      peran,
    },
    { baseUrl: reqHost, token: token || undefined },
  );

  return {
    user,
    sb,
    admin,
    pegawai,
    peran,
    perangkatId,
  };
}

/** Direktur, finance, dan HR wajib memakai kode masuk dua langkah di Panel Kantor. */
export const PERAN_DUA_LANGKAH: Peran[] = ["direktur", "finance", "hr"];
export function peranWajibDuaLangkah(peran: { role: string }[]): boolean {
  return peran.some((p) => PERAN_DUA_LANGKAH.includes(p.role as Peran));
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
      const r = await fn(...args);
      if (r.headers.has("cache-control")) return r;
      // Jawaban untuk pengguna yang sudah masuk tidak boleh disimpan CDN, proxy kantor, atau riwayat peramban.
      const kepala = new Headers(r.headers);
      kepala.set("Cache-Control", "private, no-store");
      return new Response(r.body, { status: r.status, statusText: r.statusText, headers: kepala });
    } catch (e) {
      if (e instanceof GalatApi) {
        return NextResponse.json({ ok: false, galat: e.message, kode: e.kode }, { status: e.status, headers: { "Cache-Control": "private, no-store" } });
      }
      console.error("[api]", e);
      const req = args[0];
      await catatGalatServer(e, req instanceof Request ? new URL(req.url).pathname : "api");
      return NextResponse.json(
        { ok: false, galat: "Terjadi gangguan di server. Coba lagi sebentar.", kode: "galat_server" },
        { status: 500 },
      );
    }
  };
}

/** Menerjemahkan galat database ke pesan pengguna berbahasa Indonesia. */
export function galatDb(error: { message?: string; code?: string } | null, cadangan: string): never {
  const pesan = error?.message ?? "";
  if (error?.code === "42501" || /row-level security/i.test(pesan)) {
    throw new GalatApi(403, "Anda tidak punya hak untuk tindakan ini.", "tanpa_hak");
  }
  if (error?.code === "23505") {
    throw new GalatApi(409, "Data yang sama sudah tercatat.", "duplikat");
  }
  if (error?.code === "P0001" && pesan) throw new GalatApi(422, pesan, "aturan_bisnis");
  if (/CHECK constraint failed/i.test(pesan)) {
    const sebab = /length\(/i.test(pesan) ? "Ada isian yang terlalu pendek. Tulis minimal 3 huruf." : "Ada isian di luar batas yang diperbolehkan. Periksa angka dan tanggalnya.";
    throw new GalatApi(422, `${cadangan} ${sebab}`, "data_tidak_valid");
  }
  throw new GalatApi(400, cadangan, "galat_data");
}

/** Kata sandi, kode dua langkah, HP, dan status akun direktur hanya diatur direktur, supaya akun tertinggi tidak bisa diambil alih. */
export async function jagaAkunDirektur(ctx: Konteks, employeeId: string) {
  if (punyaPeranGlobal(ctx, ["direktur"]) || employeeId === ctx.pegawai.id) return;
  const { data } = await ctx.admin.from("user_roles").select("id").eq("employee_id", employeeId).eq("role", "direktur").limit(1);
  if (data?.length) throw new GalatApi(403, "Akun direktur hanya bisa diatur direktur.", "tanpa_hak");
}
