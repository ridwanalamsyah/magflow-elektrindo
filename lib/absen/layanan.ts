"use client";

import { buatClientBrowser } from "@/lib/supabase/client";
import { isModeDemo } from "@/lib/akun/layanan";
import { dbLokal } from "@/lib/offline/db";
import { simpanKeAntrean } from "@/lib/offline/sinkron";
import type { ZonaWaktu } from "@/lib/format";
import type { JenisAnomaliLokasi } from "@/lib/lokasi";
import { buatVektorSimulasi, kemiripanWajah, type SudutWajah } from "@/lib/wajah";

/**
 * Layanan Absen Masuk & Pulang (Fase 1, langkah 3).
 * Mendukung Supabase online, antrean IndexedDB saat offline, dan mode uji lokal.
 */

export const DAFTAR_APD = [
  { id: "helm", nama: "Helm listrik" },
  { id: "rompi", nama: "Rompi reflektif" },
  { id: "sepatu", nama: "Sepatu dielektrik" },
  { id: "sarung_tangan", nama: "Sarung tangan isolasi" },
] as const;

export type IdApd = (typeof DAFTAR_APD)[number]["id"];

export interface InfoSiteAktif {
  id: string;
  nama: string;
  bay: string;
  lat: number;
  lng: number;
  radiusM: number;
  zonaWaktu: ZonaWaktu;
  shiftNama: string;
  shiftMulai: string;
  shiftSelesai: string;
}

export interface RiwayatHarian {
  hari: string;
  keterangan: string;
  labelStatus: string;
  jenisStatus: "baik" | "aksen" | "peringatan" | "samar";
}

export interface RingkasanPulang {
  waktuMasukIso: string | null;
  laporanHarianTerkirim: boolean;
  alatDipinjam: { nama: string; batasKembali: string }[];
}

export interface DataLayarAbsen {
  employeeId: string;
  site: InfoSiteAktif;
  sudahMasukHariIni: boolean;
  sudahPulangHariIni: boolean;
  waktuMasukHariIni: string | null;
  waktuPulangHariIni: string | null;
  ringkasanPulang: RingkasanPulang;
  mingguIni: RiwayatHarian[];
  ringkasanBulan: string;
  modeDemo: boolean;
}

export interface PayloadAbsen {
  employeeId: string;
  siteId: string;
  jenis: "masuk" | "pulang";
  lat: number;
  lng: number;
  akurasi: number;
  jarakM: number;
  dalamArea: boolean;
  alasanLuarArea?: string;
  wajahCocok: boolean;
  skorWajah: number; // 0..100
  perluPeriksaHr: boolean;
  apd: Record<IdApd, boolean>;
  fotoBlob: Blob;
  offline: boolean;
  waktuServerPerkiraan: string;
}

export interface HasilSimpanAbsen {
  ok: boolean;
  id: string;
  waktuResmiIso: string;
  statusPersetujuan: "disetujui" | "menunggu";
  offline: boolean;
  perluPeriksaHr: boolean;
  galat?: string;
}

const KUNCI_DEMO_ABSEN = "magflow_demo_absen_v1";

interface DemoAbsenState {
  masukIso: string | null;
  pulangIso: string | null;
  statusMasuk: "disetujui" | "menunggu";
  anomaliCount: number;
}

const SITE_DEMO: InfoSiteAktif = {
  id: "00000000-0000-0000-0000-000000000201",
  nama: "GI 150 kV Sukarame",
  bay: "Bay trafo 2",
  lat: -5.3794,
  lng: 105.2953,
  radiusM: 200,
  zonaWaktu: "Asia/Jakarta",
  shiftNama: "Shift pagi",
  shiftMulai: "07.30",
  shiftSelesai: "16.30",
};

function bacaDemoAbsen(): DemoAbsenState {
  if (typeof window === "undefined") {
    return { masukIso: null, pulangIso: null, statusMasuk: "disetujui", anomaliCount: 0 };
  }
  try {
    const raw = localStorage.getItem(KUNCI_DEMO_ABSEN);
    if (!raw) return { masukIso: null, pulangIso: null, statusMasuk: "disetujui", anomaliCount: 0 };
    return JSON.parse(raw) as DemoAbsenState;
  } catch {
    return { masukIso: null, pulangIso: null, statusMasuk: "disetujui", anomaliCount: 0 };
  }
}

function tulisDemoAbsen(patch: Partial<DemoAbsenState>) {
  const baru = { ...bacaDemoAbsen(), ...patch };
  if (typeof window !== "undefined") {
    localStorage.setItem(KUNCI_DEMO_ABSEN, JSON.stringify(baru));
  }
}

export async function ambilDataAbsen(): Promise<DataLayarAbsen> {
  if (isModeDemo()) {
    const st = bacaDemoAbsen();
    const jamMasuk = st.masukIso
      ? new Intl.DateTimeFormat("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: SITE_DEMO.zonaWaktu,
        }).format(new Date(st.masukIso))
      : null;
    const jamPulang = st.pulangIso
      ? new Intl.DateTimeFormat("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: SITE_DEMO.zonaWaktu,
        }).format(new Date(st.pulangIso))
      : null;

    const ketHariIni =
      jamMasuk && jamPulang
        ? `${jamMasuk} sampai ${jamPulang}`
        : jamMasuk
          ? `Masuk ${jamMasuk}`
          : "Belum absen";

    const badgeHariIni: Pick<RiwayatHarian, "labelStatus" | "jenisStatus"> =
      st.statusMasuk === "menunggu"
        ? { labelStatus: "Menunggu", jenisStatus: "peringatan" }
        : jamPulang
          ? { labelStatus: "Selesai", jenisStatus: "baik" }
          : jamMasuk
            ? { labelStatus: "Di site", jenisStatus: "baik" }
            : { labelStatus: "Hari ini", jenisStatus: "aksen" };

    return {
      employeeId: "00000000-0000-0000-0000-000000000005",
      site: SITE_DEMO,
      sudahMasukHariIni: Boolean(st.masukIso),
      sudahPulangHariIni: Boolean(st.pulangIso),
      waktuMasukHariIni: st.masukIso,
      waktuPulangHariIni: st.pulangIso,
      ringkasanPulang: {
        waktuMasukIso: st.masukIso,
        laporanHarianTerkirim: false,
        alatDipinjam: [{ nama: "Omicron CPC 100", batasKembali: "Paling lambat 5 Desember" }],
      },
      mingguIni: [
        { hari: "Sen", keterangan: "07.38 sampai 16.41", labelStatus: "Tepat", jenisStatus: "baik" },
        { hari: "Sel", keterangan: ketHariIni, ...badgeHariIni },
        { hari: "Rab", keterangan: "Shift pagi", labelStatus: "Nanti", jenisStatus: "samar" },
        { hari: "Kam", keterangan: "Shift pagi", labelStatus: "Nanti", jenisStatus: "samar" },
        { hari: "Jum", keterangan: "Shift pagi", labelStatus: "Nanti", jenisStatus: "samar" },
      ],
      ringkasanBulan: `${20 + (st.masukIso ? 1 : 0)} hari masuk bulan ini, 2 kali terlambat.`,
      modeDemo: true,
    };
  }

  const supabase = buatClientBrowser();
  const { data: emp } = await supabase.from("employees").select("id").single();
  const employeeId = emp?.id ?? "";

  const { data: assign } = await supabase
    .from("assignments")
    .select("shift, sites(id, nama, lat, lng, radius_m, zona_waktu)")
    .eq("employee_id", employeeId)
    .order("tanggal_mulai", { ascending: false })
    .limit(1)
    .maybeSingle();

  const rawSite = (assign as unknown as {
    shift?: string;
    sites?: {
      id: string;
      nama: string;
      lat: number;
      lng: number;
      radius_m: number;
      zona_waktu: ZonaWaktu;
    };
  })?.sites;

  const site: InfoSiteAktif = rawSite
    ? {
        id: rawSite.id,
        nama: rawSite.nama,
        bay: "Area kerja",
        lat: rawSite.lat,
        lng: rawSite.lng,
        radiusM: rawSite.radius_m,
        zonaWaktu: rawSite.zona_waktu ?? "Asia/Jakarta",
        shiftNama: `Shift ${assign?.shift ?? "pagi"}`,
        shiftMulai: "07.30",
        shiftSelesai: "16.30",
      }
    : SITE_DEMO;

  const awalHari = new Date();
  awalHari.setHours(0, 0, 0, 0);

  const [{ data: absenHari }, { data: lapHari }] = await Promise.all([
    supabase
      .from("attendance")
      .select("jenis, waktu_server, status")
      .eq("employee_id", employeeId)
      .gte("waktu_server", awalHari.toISOString())
      .order("waktu_server", { ascending: true }),
    supabase
      .from("daily_reports")
      .select("id")
      .eq("employee_id", employeeId)
      .eq("tanggal", new Date().toISOString().slice(0, 10))
      .limit(1),
  ]);

  const masuk = absenHari?.find((a) => a.jenis === "masuk");
  const pulang = absenHari?.find((a) => a.jenis === "pulang");

  return {
    employeeId,
    site,
    sudahMasukHariIni: Boolean(masuk),
    sudahPulangHariIni: Boolean(pulang),
    waktuMasukHariIni: masuk?.waktu_server ?? null,
    waktuPulangHariIni: pulang?.waktu_server ?? null,
    ringkasanPulang: {
      waktuMasukIso: masuk?.waktu_server ?? null,
      laporanHarianTerkirim: Boolean(lapHari && lapHari.length > 0),
      alatDipinjam: [],
    },
    mingguIni: [
      {
        hari: "Hari ini",
        keterangan: masuk ? `Masuk ${masuk.waktu_server.slice(11, 16)}` : "Belum absen",
        labelStatus: masuk ? (masuk.status === "menunggu" ? "Menunggu" : "Tepat") : "Hari ini",
        jenisStatus: masuk ? (masuk.status === "menunggu" ? "peringatan" : "baik") : "aksen",
      },
    ],
    ringkasanBulan: "Riwayat tersinkron dengan server.",
    modeDemo: false,
  };
}

/** Ambil template 3 sudut wajah dari IndexedDB lokal (atau Supabase jika kosong). */
export async function ambilTemplateWajah(): Promise<number[][]> {
  const lokal = await dbLokal.wajah.toArray();
  if (lokal.length > 0) return lokal.map((w) => w.embedding);

  if (isModeDemo()) {
    const sudut: SudutWajah[] = ["depan", "kiri", "kanan"];
    return sudut.map((s) => buatVektorSimulasi(s, "magflow-demo"));
  }

  const supabase = buatClientBrowser();
  const { data } = await supabase.from("face_templates").select("sudut, embedding");
  if (!data || data.length === 0) return [];
  await dbLokal.wajah.bulkPut(
    data.map((d) => ({
      sudut: d.sudut as SudutWajah,
      embedding: d.embedding as number[],
      dibuat: new Date().toISOString(),
    })),
  );
  return data.map((d) => d.embedding as number[]);
}

/** Bandingkan vektor hasil scan dengan 3 sudut tersimpan; ambang lulus 85%. */
export function cocokkanDenganTemplate(
  kandidat: number[],
  templates: number[][],
): { cocok: boolean; skorPersen: number } {
  if (templates.length === 0) {
    // Belum ada template terdaftar -> tandai untuk diperiksa HR.
    return { cocok: false, skorPersen: 0 };
  }
  const maks = Math.max(...templates.map((t) => kemiripanWajah(kandidat, t)));
  const skorPersen = Math.round(maks * 100);
  return { cocok: skorPersen >= 85, skorPersen };
}

/** Catat lokasi palsu yang ditolak agar terekam untuk HR / audit. */
export async function catatLokasiPalsu(input: {
  employeeId: string;
  siteId: string;
  alasan: JenisAnomaliLokasi;
  lat: number;
  lng: number;
  akurasi: number;
  detail: string;
}): Promise<void> {
  if (isModeDemo()) {
    const st = bacaDemoAbsen();
    tulisDemoAbsen({ anomaliCount: st.anomaliCount + 1 });
    return;
  }
  if (!navigator.onLine) return;
  const supabase = buatClientBrowser();
  await supabase.from("location_anomalies").insert({
    employee_id: input.employeeId,
    site_id: input.siteId,
    alasan: input.alasan,
    lat: input.lat,
    lng: input.lng,
    akurasi: input.akurasi,
    detail: input.detail,
  });
}

/** Simpan absen (online langsung ke Supabase, atau antrekan ke IndexedDB saat offline). */
export async function simpanAbsen(p: PayloadAbsen): Promise<HasilSimpanAbsen> {
  const id = crypto.randomUUID();
  const tanggal = new Date().toISOString().slice(0, 10);
  const fotoPath = `${p.employeeId}/${tanggal}/${id}.jpg`;
  const waktuHp = new Date().toISOString();
  const statusPersetujuan: "disetujui" | "menunggu" = p.dalamArea ? "disetujui" : "menunggu";

  const barisAbsen = {
    id,
    employee_id: p.employeeId,
    site_id: p.siteId,
    jenis: p.jenis,
    waktu_hp: waktuHp,
    lat: p.lat,
    lng: p.lng,
    akurasi: p.akurasi,
    wajah_cocok: p.wajahCocok,
    skor_wajah: p.skorWajah,
    foto_url: fotoPath,
    apd_ok: Object.values(p.apd).every(Boolean),
    alasan_luar_area: p.dalamArea ? null : p.alasanLuarArea?.trim() || null,
    perlu_periksa_hr: p.perluPeriksaHr,
    offline: p.offline,
  };

  // Jalur offline (baik sungguhan maupun simulasi offline): simpan di IndexedDB.
  if (p.offline || (typeof navigator !== "undefined" && !navigator.onLine)) {
    await dbLokal.foto.add({
      id: crypto.randomUUID(),
      antreanId: id,
      bucket: "foto-absen",
      path: fotoPath,
      blob: p.fotoBlob,
      status: "tersimpan",
    });
    await simpanKeAntrean("attendance", { ...barisAbsen, offline: true }, { cobaKirim: false });
    for (const item of DAFTAR_APD) {
      await simpanKeAntrean(
        "apd_checks",
        { attendance_id: id, item: item.id, ok: Boolean(p.apd[item.id]) },
        { cobaKirim: false },
      );
    }
    if (isModeDemo()) {
      tulisDemoAbsen(
        p.jenis === "masuk"
          ? { masukIso: waktuHp, statusMasuk: statusPersetujuan }
          : { pulangIso: waktuHp },
      );
    }
    return {
      ok: true,
      id,
      waktuResmiIso: waktuHp,
      statusPersetujuan,
      offline: true,
      perluPeriksaHr: p.perluPeriksaHr,
    };
  }

  // Jalur mode uji lokal (online)
  if (isModeDemo()) {
    tulisDemoAbsen(
      p.jenis === "masuk"
        ? { masukIso: p.waktuServerPerkiraan, statusMasuk: statusPersetujuan }
        : { pulangIso: p.waktuServerPerkiraan },
    );
    return {
      ok: true,
      id,
      waktuResmiIso: p.waktuServerPerkiraan,
      statusPersetujuan,
      offline: false,
      perluPeriksaHr: p.perluPeriksaHr,
    };
  }

  // Jalur Supabase produksi (online)
  const supabase = buatClientBrowser();
  const { error: upErr } = await supabase.storage
    .from("foto-absen")
    .upload(fotoPath, p.fotoBlob, { contentType: "image/jpeg", upsert: false });
  if (upErr) {
    // Jika gagal jaringan saat unggah, otomatis turunkan ke antrean offline!
    return simpanAbsen({ ...p, offline: true });
  }

  const { data: saved, error: insErr } = await supabase
    .from("attendance")
    .insert(barisAbsen)
    .select("id, waktu_server, status, perlu_periksa_hr")
    .single();

  if (insErr || !saved) {
    return {
      ok: false,
      id,
      waktuResmiIso: p.waktuServerPerkiraan,
      statusPersetujuan,
      offline: false,
      perluPeriksaHr: p.perluPeriksaHr,
      galat: insErr?.message ?? "Gagal menyimpan absen.",
    };
  }

  await supabase.from("apd_checks").insert(
    DAFTAR_APD.map((item) => ({
      attendance_id: saved.id,
      item: item.id,
      ok: Boolean(p.apd[item.id]),
    })),
  );

  return {
    ok: true,
    id: saved.id,
    waktuResmiIso: saved.waktu_server,
    statusPersetujuan: saved.status as "disetujui" | "menunggu",
    offline: false,
    perluPeriksaHr: saved.perlu_periksa_hr,
  };
}
