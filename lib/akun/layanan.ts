"use client";

import { buatClientBrowser } from "@/lib/supabase/client";
import {
  ambilDeviceId,
  buatSalt,
  deteksiNamaPerangkat,
  hashPin,
  samarkanRekening,
  setCookieSesiDemo,
} from "@/lib/keamanan";
import { dbLokal } from "@/lib/offline/db";
import type { SudutWajah } from "@/lib/wajah";

/**
 * Layanan Masuk & Akun (Fase 1, langkah 2).
 *
 * Otomatis memakai Supabase Auth + Postgres RPC jika NEXT_PUBLIC_SUPABASE_URL
 * sudah diisi di .env.local. Bila belum diisi, berjalan di mode uji lokal agar
 * seluruh alur HP bisa langsung dicoba sebelum project Supabase dihubungkan.
 */

export interface SertifikatAkun {
  jenis: string;
  nomor: string | null;
  berlakuSampai: string | null;
  berlaku: boolean;
}

export interface ProyekHariIni {
  proyek: string;
  kode: string;
  klien: string | null;
  site: string;
  shift: string;
}

export interface InfoPerangkat {
  id: string;
  deviceId: string;
  nama: string;
  didaftarkan: string;
  aktif: boolean;
  status: "aktif" | "menunggu" | "ditolak" | "nonaktif";
  alasanPindah?: string | null;
}

export interface ProfilAkun {
  id: string;
  nik: string;
  nama: string;
  jabatan: string;
  noHp: string;
  sisaCuti: number;
  bpjsTkAktif: boolean;
  rekeningTersamar: string;
  persetujuanPdpAt: string | null;
  wajahSudut: SudutWajah[];
  wajahDiperbarui: string | null;
  sertifikat: SertifikatAkun[];
  proyekHariIni: ProyekHariIni | null;
  perangkatAktif: InfoPerangkat | null;
  perangkatMenunggu: InfoPerangkat | null;
  perangkatIniAktif: boolean;
  modeDemo: boolean;
}

export interface HasilKirimOtp {
  ok: boolean;
  galat?: string;
  modeDemo?: boolean;
  kodeDemo?: string;
}

export interface HasilVerifikasiOtp {
  ok: boolean;
  galat?: string;
  statusPerangkat?: "aktif" | "menunggu_hr";
  hpLama?: string;
  perluPin?: boolean;
  perluPdp?: boolean;
  perluWajah?: boolean;
}

const KUNCI_DEMO_STATE = "magflow_demo_akun_v1";

interface DemoState {
  masuk: boolean;
  noHp: string;
  pinHash: string | null;
  pinSalt: string | null;
  persetujuanPdpAt: string | null;
  wajahDiperbarui: string | null;
  wajahSudut: SudutWajah[];
  perangkatAktif: InfoPerangkat | null;
  perangkatMenunggu: InfoPerangkat | null;
}

const DEMO_DEFAULT: DemoState = {
  masuk: false,
  noHp: "+6281234567890",
  pinHash: null,
  pinSalt: null,
  persetujuanPdpAt: null,
  wajahDiperbarui: null,
  wajahSudut: [],
  perangkatAktif: null,
  perangkatMenunggu: null,
};

const NOMOR_DEMO_TERDAFTAR = new Set([
  "+6281234567890",
  "+6281100000001",
  "+6281100000002",
  "+6281100000003",
  "+6281100000004",
]);

export function isModeDemo(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return !url || !key || url.includes("xxxxxxxxxxxx");
}

function bacaDemo(): DemoState {
  if (typeof window === "undefined") return DEMO_DEFAULT;
  try {
    const raw = localStorage.getItem(KUNCI_DEMO_STATE);
    if (!raw) return { ...DEMO_DEFAULT };
    return { ...DEMO_DEFAULT, ...JSON.parse(raw) };
  } catch {
    return { ...DEMO_DEFAULT };
  }
}

function tulisDemo(patch: Partial<DemoState>): DemoState {
  const baru = { ...bacaDemo(), ...patch };
  if (typeof window !== "undefined") {
    localStorage.setItem(KUNCI_DEMO_STATE, JSON.stringify(baru));
  }
  return baru;
}

/** Langkah 1: cek nomor terdaftar di HR dan kirim kode OTP lewat WhatsApp. */
export async function kirimOtp(noHp: string): Promise<HasilKirimOtp> {
  if (isModeDemo()) {
    if (!NOMOR_DEMO_TERDAFTAR.has(noHp)) {
      return {
        ok: false,
        galat: "Nomor belum terdaftar di HR. Untuk uji lokal, pakai 812 3456 7890.",
      };
    }
    return { ok: true, modeDemo: true, kodeDemo: "123456" };
  }

  const supabase = buatClientBrowser();
  const { data: terdaftar, error: cekErr } = await supabase.rpc("nomor_hp_terdaftar", {
    p_no_hp: noHp,
  });
  if (cekErr) return { ok: false, galat: "Gagal memeriksa nomor HP. Coba lagi." };
  if (!terdaftar) {
    return { ok: false, galat: "Nomor belum terdaftar. Hubungi HR proyekmu." };
  }

  // Kirim lewat Route Handler WhatsApp jika dikonfigurasi, atau mode uji OTP Supabase.
  const res = await fetch("/api/auth/otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ noHp }),
  });
  if (res.ok) {
    const body = (await res.json()) as {
      dikirim?: boolean;
      modeUjiOtp?: boolean;
      kodeDemo?: string;
    };
    if (body.dikirim) {
      return {
        ok: true,
        ...(body.modeUjiOtp ? { modeDemo: true, kodeDemo: body.kodeDemo ?? "123456" } : {}),
      };
    }
  }

  const { error } = await supabase.auth.signInWithOtp({
    phone: noHp,
    options: { shouldCreateUser: true, channel: "whatsapp" },
  });
  if (error) return { ok: false, galat: error.message };
  return { ok: true };
}

/** Langkah 2: verifikasi OTP 6 angka dan periksa aturan satu HP per akun. */
export async function verifikasiOtp(noHp: string, kode: string): Promise<HasilVerifikasiOtp> {
  const deviceId = ambilDeviceId();
  const namaPerangkat = deteksiNamaPerangkat();

  if (isModeDemo()) {
    if (kode !== "123456") {
      return { ok: false, galat: "Kode salah. Di mode uji lokal gunakan kode 123456." };
    }
    const st = bacaDemo();
    let perangkatAktif = st.perangkatAktif;
    let perangkatMenunggu = st.perangkatMenunggu;
    let statusPerangkat: "aktif" | "menunggu_hr" = "aktif";
    let hpLama: string | undefined;

    if (!perangkatAktif) {
      perangkatAktif = {
        id: crypto.randomUUID(),
        deviceId,
        nama: namaPerangkat,
        didaftarkan: new Date().toISOString(),
        aktif: true,
        status: "aktif",
      };
    } else if (perangkatAktif.deviceId !== deviceId) {
      statusPerangkat = "menunggu_hr";
      hpLama = perangkatAktif.nama;
      perangkatMenunggu = {
        id: crypto.randomUUID(),
        deviceId,
        nama: namaPerangkat,
        didaftarkan: new Date().toISOString(),
        aktif: false,
        status: "menunggu",
        alasanPindah: "Masuk dari perangkat baru",
      };
    }

    const sesudah = tulisDemo({
      masuk: statusPerangkat === "aktif",
      noHp,
      perangkatAktif,
      perangkatMenunggu,
    });
    if (statusPerangkat === "aktif") setCookieSesiDemo(true);

    return {
      ok: true,
      statusPerangkat,
      hpLama,
      perluPin: !sesudah.pinHash,
      perluPdp: !sesudah.persetujuanPdpAt,
      perluWajah: sesudah.wajahSudut.length < 3,
    };
  }

  const supabase = buatClientBrowser();
  const verRes = await fetch("/api/auth/verifikasi", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ noHp, kode }),
  });
  const verBody = (await verRes.json().catch(() => ({}))) as {
    ok?: boolean;
    fallback?: boolean;
    galat?: string;
  };

  if (verBody.fallback) {
    const { error } = await supabase.auth.verifyOtp({
      phone: noHp,
      token: kode,
      type: "sms",
    });
    if (error) return { ok: false, galat: "Kode tidak cocok atau sudah kedaluwarsa." };
  } else if (!verRes.ok || !verBody.ok) {
    return { ok: false, galat: verBody.galat ?? "Kode tidak cocok atau sudah kedaluwarsa." };
  } else {
    // Pastikan client browser membaca cookie sesi baru dari server.
    await supabase.auth.getSession();
  }

  const { data: devRes, error: devErr } = await supabase.rpc("daftarkan_perangkat", {
    p_device_id: deviceId,
    p_nama_perangkat: namaPerangkat,
  });
  if (devErr) return { ok: false, galat: devErr.message };

  if (devRes?.status === "menunggu_hr") {
    return {
      ok: true,
      statusPerangkat: "menunggu_hr",
      hpLama: devRes.hp_lama,
    };
  }

  const [{ data: pinSt }, { data: emp }, { data: wajah }] = await Promise.all([
    supabase.rpc("status_pin"),
    supabase.from("employees").select("persetujuan_pdp_at").single(),
    supabase.from("face_templates").select("sudut"),
  ]);

  return {
    ok: true,
    statusPerangkat: "aktif",
    perluPin: !pinSt?.sudah_ada,
    perluPdp: !emp?.persetujuan_pdp_at,
    perluWajah: (wajah?.length ?? 0) < 3,
  };
}

/** Simpan PIN 6 angka (hash PBKDF2-SHA256 + salt acak). */
export async function simpanPinBaru(pin: string): Promise<{ ok: boolean; galat?: string }> {
  if (!/^\d{6}$/.test(pin)) return { ok: false, galat: "PIN harus 6 angka." };
  const salt = buatSalt();
  const hash = await hashPin(pin, salt);

  if (isModeDemo()) {
    tulisDemo({ pinHash: hash, pinSalt: salt });
    return { ok: true };
  }

  const supabase = buatClientBrowser();
  const { error } = await supabase.rpc("simpan_pin", { p_hash: hash, p_salt: salt });
  if (error) return { ok: false, galat: error.message };
  return { ok: true };
}

/** Verifikasi PIN 6 angka yang dimasukkan pengguna. */
export async function cekPin(pin: string): Promise<{ ok: boolean; cocok: boolean; galat?: string }> {
  if (isModeDemo()) {
    const st = bacaDemo();
    if (!st.pinHash || !st.pinSalt) return { ok: true, cocok: false };
    const hash = await hashPin(pin, st.pinSalt);
    return { ok: true, cocok: hash === st.pinHash };
  }

  const supabase = buatClientBrowser();
  const { data: st, error: stErr } = await supabase.rpc("status_pin");
  if (stErr || !st?.sudah_ada || !st?.salt) {
    return { ok: false, cocok: false, galat: "PIN belum diatur." };
  }
  const hash = await hashPin(pin, st.salt);
  const { data: cocok, error } = await supabase.rpc("verifikasi_pin", { p_hash: hash });
  if (error) return { ok: false, cocok: false, galat: error.message };
  return { ok: true, cocok: Boolean(cocok) };
}

/** Beri atau tarik persetujuan UU PDP No. 27 Tahun 2022. */
export async function simpanPersetujuanPdp(
  setuju: boolean,
): Promise<{ ok: boolean; waktu: string | null; galat?: string }> {
  if (!setuju) {
    await dbLokal.wajah.clear();
  }

  if (isModeDemo()) {
    const waktu = setuju ? new Date().toISOString() : null;
    tulisDemo({
      persetujuanPdpAt: waktu,
      ...(setuju ? {} : { wajahSudut: [], wajahDiperbarui: null }),
    });
    return { ok: true, waktu };
  }

  const supabase = buatClientBrowser();
  const { data, error } = await supabase.rpc("atur_persetujuan_pdp", { p_setuju: setuju });
  if (error) return { ok: false, waktu: null, galat: error.message };
  return { ok: true, waktu: data ?? null };
}

/** Simpan 3 vektor wajah (depan, kiri, kanan) ke server & IndexedDB lokal. */
export async function simpanWajah3Sudut(
  vektor: Record<SudutWajah, number[]>,
): Promise<{ ok: boolean; galat?: string }> {
  const sekarang = new Date().toISOString();
  const sudutList: SudutWajah[] = ["depan", "kiri", "kanan"];

  await dbLokal.wajah.bulkPut(
    sudutList.map((sudut) => ({
      sudut,
      embedding: vektor[sudut],
      dibuat: sekarang,
    })),
  );

  if (isModeDemo()) {
    tulisDemo({
      wajahSudut: sudutList,
      wajahDiperbarui: sekarang,
      persetujuanPdpAt: bacaDemo().persetujuanPdpAt ?? sekarang,
    });
    return { ok: true };
  }

  const supabase = buatClientBrowser();
  const { data: emp, error: empErr } = await supabase.from("employees").select("id").single();
  if (empErr || !emp) return { ok: false, galat: "Akun karyawan tidak ditemukan." };

  const rows = sudutList.map((sudut) => ({
    employee_id: emp.id,
    sudut,
    embedding: vektor[sudut],
    dibuat: sekarang,
  }));
  const { error } = await supabase
    .from("face_templates")
    .upsert(rows, { onConflict: "employee_id,sudut" });
  if (error) return { ok: false, galat: error.message };
  return { ok: true };
}

/** Ambil seluruh data layar M-Akun. */
export async function ambilProfilAkun(): Promise<ProfilAkun | null> {
  const deviceId = ambilDeviceId();

  if (isModeDemo()) {
    const st = bacaDemo();
    const aktif =
      st.perangkatAktif ??
      ({
        id: "demo-dev-1",
        deviceId,
        nama: deteksiNamaPerangkat(),
        didaftarkan: "2026-08-12T01:00:00.000Z",
        aktif: true,
        status: "aktif",
      } satisfies InfoPerangkat);

    return {
      id: "00000000-0000-0000-0000-000000000005",
      nik: "MEP-0142",
      nama: "Andi Saputra",
      jabatan: "Teknisi T&C",
      noHp: st.noHp,
      sisaCuti: 8,
      bpjsTkAktif: true,
      rekeningTersamar: "BCA, akhiran 4471",
      persetujuanPdpAt: st.persetujuanPdpAt ?? "2026-08-12T01:00:00.000Z",
      wajahSudut: st.wajahSudut.length ? st.wajahSudut : ["depan", "kiri", "kanan"],
      wajahDiperbarui: st.wajahDiperbarui ?? "2026-08-12T01:00:00.000Z",
      sertifikat: [
        {
          jenis: "AK3 Listrik",
          nomor: "AK3-0002",
          berlakuSampai: "2027-03-31",
          berlaku: true,
        },
      ],
      proyekHariIni: {
        proyek: "Testing dan commissioning GI 150 kV Sukarame",
        kode: "MEP-2026-014",
        klien: "PT PLN (Persero) UIP",
        site: "GI 150 kV Sukarame",
        shift: "pagi",
      },
      perangkatAktif: aktif,
      perangkatMenunggu: st.perangkatMenunggu,
      perangkatIniAktif: aktif.deviceId === deviceId,
      modeDemo: true,
    };
  }

  const supabase = buatClientBrowser();
  const { data: emp } = await supabase
    .from("employees")
    .select("id, nik, nama, jabatan, no_hp, sisa_cuti, bpjs_tk, rekening, persetujuan_pdp_at")
    .single();
  if (!emp) return null;

  const [{ data: certs }, { data: assigns }, { data: devs }, { data: faces }] = await Promise.all([
    supabase
      .from("certificates")
      .select("jenis, nomor, berlaku_sampai")
      .eq("employee_id", emp.id)
      .order("berlaku_sampai", { ascending: true }),
    supabase
      .from("assignments")
      .select("shift, sites(nama, projects(nama, kode, klien))")
      .eq("employee_id", emp.id)
      .order("tanggal_mulai", { ascending: false })
      .limit(1),
    supabase
      .from("devices")
      .select("id, device_id, nama_perangkat, didaftarkan, aktif, status, alasan_pindah")
      .eq("employee_id", emp.id)
      .order("didaftarkan", { ascending: false }),
    supabase.from("face_templates").select("sudut, dibuat").eq("employee_id", emp.id),
  ]);

  const hariIni = new Date().toISOString().slice(0, 10);
  const sertifikat: SertifikatAkun[] = (certs ?? []).map((c) => ({
    jenis: c.jenis,
    nomor: c.nomor,
    berlakuSampai: c.berlaku_sampai,
    berlaku: !c.berlaku_sampai || c.berlaku_sampai >= hariIni,
  }));

  const rawAssign = assigns?.[0] as
    | { shift: string; sites?: { nama: string; projects?: { nama: string; kode: string; klien: string | null } } }
    | undefined;
  const proyekHariIni: ProyekHariIni | null = rawAssign?.sites?.projects
    ? {
        proyek: rawAssign.sites.projects.nama,
        kode: rawAssign.sites.projects.kode,
        klien: rawAssign.sites.projects.klien,
        site: rawAssign.sites.nama,
        shift: rawAssign.shift,
      }
    : null;

  const mapDev = (d: NonNullable<typeof devs>[number]): InfoPerangkat => ({
    id: d.id,
    deviceId: d.device_id,
    nama: d.nama_perangkat ?? "HP terdaftar",
    didaftarkan: d.didaftarkan,
    aktif: d.aktif,
    status: d.status as InfoPerangkat["status"],
    alasanPindah: d.alasan_pindah,
  });

  const perangkatAktif = devs?.find((d) => d.aktif) ? mapDev(devs.find((d) => d.aktif)!) : null;
  const perangkatMenunggu = devs?.find((d) => d.status === "menunggu")
    ? mapDev(devs.find((d) => d.status === "menunggu")!)
    : null;

  const wajahSudut = (faces ?? []).map((f) => f.sudut as SudutWajah);
  const wajahDiperbarui =
    (faces ?? []).map((f) => f.dibuat).sort().at(-1) ?? null;

  return {
    id: emp.id,
    nik: emp.nik ?? "-",
    nama: emp.nama,
    jabatan: emp.jabatan ?? "Teknisi",
    noHp: emp.no_hp,
    sisaCuti: emp.sisa_cuti ?? 12,
    bpjsTkAktif: Boolean(emp.bpjs_tk),
    rekeningTersamar: samarkanRekening(emp.rekening),
    persetujuanPdpAt: emp.persetujuan_pdp_at,
    wajahSudut,
    wajahDiperbarui,
    sertifikat,
    proyekHariIni,
    perangkatAktif,
    perangkatMenunggu,
    perangkatIniAktif: !perangkatAktif || perangkatAktif.deviceId === deviceId,
    modeDemo: false,
  };
}

/** Ajukan permintaan pindah ke HP baru (membutuhkan persetujuan HR). */
export async function ajukanPindahHp(
  namaHpBaru: string,
  alasan: string,
): Promise<{ ok: boolean; galat?: string }> {
  const alasanBersih = alasan.trim();
  if (!alasanBersih) return { ok: false, galat: "Isi alasan pindah HP terlebih dahulu." };

  if (isModeDemo()) {
    tulisDemo({
      perangkatMenunggu: {
        id: crypto.randomUUID(),
        deviceId: `pending-${crypto.randomUUID()}`,
        nama: namaHpBaru.trim() || "HP baru",
        didaftarkan: new Date().toISOString(),
        aktif: false,
        status: "menunggu",
        alasanPindah: alasanBersih,
      },
    });
    return { ok: true };
  }

  const supabase = buatClientBrowser();
  const { error } = await supabase.rpc("daftarkan_perangkat", {
    p_device_id: `req-${crypto.randomUUID()}`,
    p_nama_perangkat: namaHpBaru.trim() || "HP baru",
    p_alasan: alasanBersih,
  });
  if (error) return { ok: false, galat: error.message };
  return { ok: true };
}

/** Hanya untuk uji coba di mode demo: simulasi HR menyetujui pindah HP -> HP ini keluar otomatis. */
export function simulasiHrSetujuiPindahDemo(): void {
  if (!isModeDemo()) return;
  const st = bacaDemo();
  if (!st.perangkatMenunggu) return;
  tulisDemo({
    masuk: false,
    perangkatAktif: { ...st.perangkatMenunggu, aktif: true, status: "aktif" },
    perangkatMenunggu: null,
  });
  setCookieSesiDemo(false);
}

/** Keluar dari akun di perangkat ini. */
export async function keluarAkun(): Promise<void> {
  if (isModeDemo()) {
    tulisDemo({ masuk: false });
    setCookieSesiDemo(false);
    return;
  }
  const supabase = buatClientBrowser();
  await supabase.auth.signOut();
}
