"use client";

import { buatClientBrowser } from "@/lib/supabase/client";
import { isModeDemo } from "@/lib/akun/layanan";
import { simpanKeAntrean } from "@/lib/offline/sinkron";
import type { Peran } from "@/lib/peran";

/**
 * Layanan data terpadu Fase 1 (langkah 4, 5, 6):
 * K3 harian, laporan harian & pemeriksaan site lead, pengajuan & persetujuan geser,
 * notifikasi, serta web kantor (antrean hari ini, tim & sertifikat, karyawan,
 * payroll Excel, dan peran/hak akses).
 *
 * Otomatis menyinkronkan ke Supabase bila .env.local terhubung, dan menyimpan
 * state lokal yang saling terhubung antara layar HP dan Web Kantor pada mode uji.
 */

export interface PesertaSite {
  id: string;
  nama: string;
  namaPendek: string;
  jabatan: string;
  area: "Switchyard" | "Ruang kontrol" | "Pos K3";
  x: number; // persen di peta site
  y: number;
  sudahAbsen: boolean;
  jamMasuk?: string;
}

export interface CatatanLoto {
  id: string;
  nomorIzin: string;
  jenis: string;
  pemasangNama: string;
  pemasangId: string;
  terpasangSejak: string;
  pembumianTerpasang: boolean;
  status: "aktif" | "dicabut";
  dicabutPada?: string;
}

export interface LaporanHarianItem {
  id: string;
  employeeId: string;
  namaTeknisi: string;
  siteNama: string;
  tanggal: string;
  dikirimJam: string;
  progresPersen: number;
  progresKemarin: number;
  uraian: string;
  fotoSebelum?: string;
  fotoProgres?: string;
  fotoSesudah?: string;
  status: "dikirim" | "diterima" | "dikembalikan" | "belum_kirim";
  alasanPengembalian?: string;
  diperiksaOleh?: string;
}

export interface PengajuanItem {
  id: string;
  employeeId: string;
  namaPemohon: string;
  jenis: "izin" | "cuti" | "lembur" | "sppd";
  ringkasan: string;
  detail: string;
  alasan: string;
  jamLembur?: number;
  status: "menunggu" | "disetujui" | "ditolak";
  labelStatus: string;
  dibuatPada: string;
}

export interface KartuPersetujuan {
  id: string;
  objek: "attendance" | "requests" | "reimburse" | "devices";
  kategori: string;
  judul: string;
  alasan: string;
  catatanTambahan: string;
  site: string;
  wajahCocok?: string;
  gps?: string;
  status: "menunggu" | "disetujui" | "ditolak";
}

export interface NotifikasiItem {
  id: string;
  kategori: "persetujuan" | "k3" | "tugas" | "sistem";
  judul: string;
  isi: string;
  waktu: string;
  dibaca: boolean;
  tautan?: string;
}

export interface AntreanKantorItem {
  id: string;
  tag: string;
  jenis: "sos" | "luar_area" | "wajah" | "tbm" | "kasbon" | "pindah_hp";
  judul: string;
  deskripsi: string;
  aksiUtama: string;
  aksiKedua?: string;
  selesai: boolean;
  hasil?: string;
}

export interface TimSertifikatItem {
  id: string;
  nik: string;
  nama: string;
  jabatan: string;
  siteSekarang: string;
  statusKontrak: "Tetap" | "PKWT" | "Harian lepas";
  kontrakSampai: string;
  kontrakSegeraHabis?: boolean;
  bpjsTk: string;
  bpjsKes: string;
  npwp: string;
  rekening: string;
  gajiPokok: number;
  tunjanganJabatan: number;
  tunjanganLapangan: number;
  potonganBpjs: number;
  sertifikat: {
    nama: string;
    berlakuTeks: string;
    status: "baik" | "peringatan" | "habis";
  }[];
  ak3Habis: boolean;
  pesanBlokirAk3?: string;
}

export interface BarisPayroll {
  id: string;
  nama: string;
  jabatan: string;
  hariMasuk: number;
  lemburJam: number;
  diSite: number;
  sppd: number;
  potongKasbon: number;
  gajiPerkiraan: number;
}

export interface RiwayatAudit {
  id: string;
  judul: string;
  waktu: string;
}

export interface SiteRingkas {
  id: string;
  nama: string;
  hadir: number;
  total: number;
  status: string;
  tingkat: "baik" | "peringatan" | "bahaya";
}

export interface ProfilAktif {
  id: string;
  nama: string;
  jabatan: string;
  email: string;
  siteNama: string;
}

export interface StateFase1 {
  terhidrasi?: boolean;
  profilAktif?: ProfilAktif;
  sitesRingkas?: SiteRingkas[];
  pesertaSite: PesertaSite[];
  loto: CatatanLoto;
  laporanTim: LaporanHarianItem[];
  pengajuan: PengajuanItem[];
  persetujuan: KartuPersetujuan[];
  notifikasi: NotifikasiItem[];
  antreanKantor: AntreanKantorItem[];
  tim: TimSertifikatItem[];
  payroll: {
    bulanLabel: string;
    rentangLabel: string;
    dikunci: boolean;
    checklist: {
      lemburDisetujui: boolean;
      absenLuarDiputuskan: boolean;
      kasbonDiingatkan: boolean;
    };
    baris: BarisPayroll[];
  };
  matriksAkses: Record<string, Record<Exclude<Peran, "klien">, boolean>>;
  riwayatAudit: RiwayatAudit[];
  tbmHariIniTersimpan: boolean;
  fitToWorkHariIni?: {
    waktu: string;
    perluHse: boolean;
  };
}

export const DAFTAR_HAK_AKSES: { id: string; judul: string; deskripsi: string }[] = [
  { id: "lihat_margin", judul: "Lihat margin proyek", deskripsi: "Biaya, RAB, nilai kontrak" },
  { id: "setujui_lembur", judul: "Setujui lembur dan absen luar area", deskripsi: "Dari tim sendiri" },
  { id: "setujui_pr", judul: "Setujui PR dan PO", deskripsi: "Sampai Rp200 jt" },
  { id: "terbitkan_tagihan", judul: "Terbitkan tagihan", deskripsi: "Invoice dan faktur pajak" },
  { id: "lihat_gaji", judul: "Lihat gaji karyawan", deskripsi: "Komponen dan slip" },
  { id: "tutup_insiden", judul: "Tutup laporan insiden", deskripsi: "Setelah investigasi" },
  { id: "ubah_karyawan", judul: "Ubah data karyawan", deskripsi: "Termasuk BPJS dan rekening" },
  { id: "ubah_hak_akses", judul: "Ubah hak akses", deskripsi: "Halaman ini" },
];

export const PERAN_MATRIKS: { id: Exclude<Peran, "klien">; label: string }[] = [
  { id: "direktur", label: "Direktur" },
  { id: "pm", label: "PM" },
  { id: "site_lead", label: "Site lead" },
  { id: "hse", label: "HSE" },
  { id: "finance", label: "Finance" },
  { id: "hr", label: "HR" },
  { id: "teknisi", label: "Teknisi" },
];

const KUNCI_STORE = "magflow_f1_live_v3";

function stateAwal(): StateFase1 {
  const bulan = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(
    new Date(),
  );
  return {
    terhidrasi: false,
    profilAktif: undefined,
    sitesRingkas: [],
    pesertaSite: [],
    loto: {
      id: "loto-kosong",
      nomorIzin: "-",
      jenis: "Belum ada kunci LOTO aktif",
      pemasangNama: "-",
      pemasangId: "",
      terpasangSejak: "-",
      pembumianTerpasang: false,
      status: "dicabut",
    },
    laporanTim: [],
    pengajuan: [],
    persetujuan: [],
    notifikasi: [],
    antreanKantor: [],
    tim: [],
    payroll: {
      bulanLabel: bulan.charAt(0).toUpperCase() + bulan.slice(1),
      rentangLabel: "Rekap periode berjalan berdasarkan catatan kehadiran aktual.",
      dikunci: false,
      checklist: {
        lemburDisetujui: false,
        absenLuarDiputuskan: false,
        kasbonDiingatkan: false,
      },
      baris: [],
    },
    matriksAkses: {
      lihat_margin: { direktur: true, pm: true, site_lead: false, hse: false, finance: true, hr: false, teknisi: false },
      setujui_lembur: { direktur: true, pm: true, site_lead: true, hse: false, finance: false, hr: true, teknisi: false },
      setujui_pr: { direktur: true, pm: true, site_lead: false, hse: false, finance: true, hr: false, teknisi: false },
      terbitkan_tagihan: { direktur: true, pm: false, site_lead: false, hse: false, finance: true, hr: false, teknisi: false },
      lihat_gaji: { direktur: true, pm: false, site_lead: false, hse: false, finance: true, hr: true, teknisi: false },
      tutup_insiden: { direktur: true, pm: false, site_lead: false, hse: true, finance: false, hr: false, teknisi: false },
      ubah_karyawan: { direktur: true, pm: false, site_lead: false, hse: false, finance: false, hr: true, teknisi: false },
      ubah_hak_akses: { direktur: true, pm: false, site_lead: false, hse: false, finance: false, hr: true, teknisi: false },
    },
    riwayatAudit: [],
    tbmHariIniTersimpan: false,
  };
}

export function bacaStateFase1(): StateFase1 {
  if (typeof window === "undefined") return stateAwal();
  try {
    const raw = localStorage.getItem(KUNCI_STORE);
    if (!raw) return stateAwal();
    return { ...stateAwal(), ...JSON.parse(raw) };
  } catch {
    return stateAwal();
  }
}

let timerSync1: ReturnType<typeof setTimeout> | null = null;

function jadwalkanPushFase1(data: StateFase1) {
  if (typeof window === "undefined" || !navigator.onLine) return;
  if (timerSync1) clearTimeout(timerSync1);
  timerSync1 = setTimeout(() => {
    fetch("/api/state/fase1", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
      keepalive: true,
    }).catch(() => {});
  }, 250);
}

/** Tarik data relasional nyata Fase 1 langsung dari server (/api/db/bootstrap). */
export async function sinkronDariServerFase1(): Promise<StateFase1> {
  const lokal = bacaStateFase1();
  if (typeof window === "undefined" || !navigator.onLine) return lokal;
  try {
    const res = await fetch("/api/db/bootstrap", { cache: "no-store" });
    if (res.ok) {
      const body = (await res.json()) as {
        ok?: boolean;
        fase1?: {
          profilAktif?: ProfilAktif;
          sitesRingkas?: SiteRingkas[];
          pesertaSite?: PesertaSite[];
          antreanKantor?: AntreanKantorItem[];
          tim?: TimSertifikatItem[];
          laporanTim?: LaporanHarianItem[];
          pengajuan?: PengajuanItem[];
          lotoAktif?: CatatanLoto[];
          kartuPersetujuan?: KartuPersetujuan[];
          riwayatAudit?: RiwayatAudit[];
          notifikasi?: NotifikasiItem[];
          payrollBaris?: BarisPayroll[];
          payrollDikunci?: boolean;
        };
      };
      if (body.ok && body.fase1) {
        const f1 = body.fase1;
        const gabung: StateFase1 = {
          ...lokal,
          terhidrasi: true,
          profilAktif: f1.profilAktif ?? lokal.profilAktif,
          sitesRingkas: f1.sitesRingkas ?? [],
          pesertaSite: f1.pesertaSite ?? [],
          antreanKantor: f1.antreanKantor ?? [],
          tim: f1.tim ?? [],
          laporanTim: f1.laporanTim ?? [],
          pengajuan: f1.pengajuan ?? [],
          persetujuan: f1.kartuPersetujuan ?? [],
          riwayatAudit: f1.riwayatAudit ?? [],
          notifikasi: f1.notifikasi ?? [],
          loto: f1.lotoAktif?.[0] ?? lokal.loto,
          payroll: {
            ...lokal.payroll,
            rentangLabel: `${(f1.payrollBaris ?? []).length} karyawan aktif tercatat pada periode berjalan.`,
            dikunci: f1.payrollDikunci ?? lokal.payroll.dikunci,
            baris: f1.payrollBaris ?? [],
          },
        };
        localStorage.setItem(KUNCI_STORE, JSON.stringify(gabung));
        window.dispatchEvent(new Event("magflow-sync-fase1"));
        return gabung;
      }
    }
  } catch {
    // Tetap pakai cache lokal saat offline
  }
  return lokal;
}

export function ubahStateFase1(mutator: (s: StateFase1) => StateFase1): StateFase1 {
  const baru = mutator(bacaStateFase1());
  if (typeof window !== "undefined") {
    localStorage.setItem(KUNCI_STORE, JSON.stringify(baru));
    window.dispatchEvent(new Event("magflow-sync-fase1"));
    jadwalkanPushFase1(baru);
  }
  return baru;
}

/** Kirim Fit to work (M-JSA). Jawaban tidak sesuai mengirim notifikasi ke HSE tanpa memblokir. */
export async function kirimFitToWork(jawaban: {
  tidurCukup: boolean;
  tidakSakit: boolean;
  tidakObatKantuk: boolean;
  siapKetinggian: boolean;
}): Promise<{ perluHse: boolean }> {
  const perluHse = !(
    jawaban.tidurCukup &&
    jawaban.tidakSakit &&
    jawaban.tidakObatKantuk &&
    jawaban.siapKetinggian
  );

  ubahStateFase1((s) => ({
    ...s,
    fitToWorkHariIni: { waktu: new Date().toISOString(), perluHse },
    notifikasi: perluHse
      ? [
          {
            id: `n-${Date.now()}`,
            kategori: "k3",
            judul: "Fit to work perlu perhatian HSE",
            isi: "HSE officer (Wahyu) menerima notifikasi dan akan menghubungimu sebelum TBM.",
            waktu: "Baru saja",
            dibaca: false,
            tautan: "/k3/jsa",
          },
          ...s.notifikasi,
        ]
      : s.notifikasi,
  }));

  if (!isModeDemo() && navigator.onLine) {
    const supabase = buatClientBrowser();
    const { data: emp } = await supabase.from("employees").select("id").single();
    if (emp) {
      await supabase.from("fit_to_work_checks").upsert(
        {
          employee_id: emp.id,
          site_id: "00000000-0000-0000-0000-000000000201",
          tidur_cukup: jawaban.tidurCukup,
          tidak_sakit: jawaban.tidakSakit,
          tidak_obat_kantuk: jawaban.tidakObatKantuk,
          siap_ketinggian: jawaban.siapKetinggian,
        },
        { onConflict: "employee_id,site_id,tanggal" },
      );
    }
  }
  return { perluHse };
}

/** Simpan SOS (antrekan offline jika tanpa sinyal) & tampilkan langsung di Web Kantor. */
export async function kirimSos(input: {
  jenis: string;
  lat: number | null;
  lng: number | null;
}): Promise<string> {
  const id = crypto.randomUUID();
  const jam = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  ubahStateFase1((s) => ({
    ...s,
    antreanKantor: [
      {
        id,
        tag: "SOS",
        jenis: "sos",
        judul: `Andi Saputra menekan SOS (${input.jenis})`,
        deskripsi: `GI 150 kV Sukarame, ${jam} WIB. Lokasi terkirim ke HSE, site lead, dan PM.`,
        aksiUtama: "Tandai aman",
        aksiKedua: "Telepon Andi",
        selesai: false,
      },
      ...s.antreanKantor,
    ],
    riwayatAudit: [
      { id: `au-${Date.now()}`, judul: `SOS dikirim oleh Andi Saputra (${input.jenis})`, waktu: `Hari ini ${jam}` },
      ...s.riwayatAudit,
    ],
  }));

  if (!isModeDemo()) {
    const payload = {
      id,
      jenis: input.jenis,
      lat: input.lat,
      lng: input.lng,
      status: "terkirim",
    };
    if (!navigator.onLine) {
      await simpanKeAntrean("sos_events", payload, { cobaKirim: false });
    } else {
      const supabase = buatClientBrowser();
      const { data: emp } = await supabase.from("employees").select("id").single();
      if (emp) await supabase.from("sos_events").insert({ ...payload, employee_id: emp.id });
    }
  }
  return id;
}

export async function batalkanSos(id: string): Promise<void> {
  ubahStateFase1((s) => ({
    ...s,
    antreanKantor: s.antreanKantor.filter((a) => a.id !== id),
    riwayatAudit: [
      { id: `au-${Date.now()}`, judul: "SOS dibatalkan oleh pengirim dalam 5 detik", waktu: "Baru saja" },
      ...s.riwayatAudit,
    ],
  }));
  if (!isModeDemo() && navigator.onLine) {
    const supabase = buatClientBrowser();
    await supabase.from("sos_events").update({ status: "dibatalkan" }).eq("id", id);
  }
}

/** Kirim laporan insiden (otomatis simpan sebagai draf di IndexedDB bila offline). */
export async function kirimInsiden(input: {
  jenis: string;
  kronologi: string;
  cedera: boolean;
  tindakan: string;
  jumlahFoto: number;
}): Promise<{ offline: boolean }> {
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  const id = crypto.randomUUID();

  ubahStateFase1((s) => ({
    ...s,
    notifikasi: [
      {
        id: `n-${Date.now()}`,
        kategori: "k3",
        judul: offline ? `Draf insiden tersimpan (${input.jenis})` : `Laporan ${input.jenis.toLowerCase()} terkirim ke HSE`,
        isi: input.kronologi.slice(0, 90),
        waktu: "Baru saja",
        dibaca: false,
        tautan: "/k3/insiden",
      },
      ...s.notifikasi,
    ],
    riwayatAudit: [
      { id: `au-${Date.now()}`, judul: `Laporan insiden: ${input.jenis} (${input.cedera ? "ada cedera" : "tanpa cedera"})`, waktu: "Baru saja" },
      ...s.riwayatAudit,
    ],
  }));

  if (offline) {
    await simpanKeAntrean(
      "incidents",
      {
        id,
        site_id: "00000000-0000-0000-0000-000000000201",
        jenis: input.jenis,
        cedera: input.cedera,
        kronologi: input.kronologi,
        tindakan_diambil: input.tindakan,
        status: "draf",
      },
      { cobaKirim: false },
    );
  } else if (!isModeDemo()) {
    const supabase = buatClientBrowser();
    const { data: emp } = await supabase.from("employees").select("id").single();
    if (emp) {
      await supabase.from("incidents").insert({
        id,
        site_id: "00000000-0000-0000-0000-000000000201",
        jenis: input.jenis,
        cedera: input.cedera,
        kronologi: input.kronologi,
        tindakan_diambil: input.tindakan,
        pelapor_id: emp.id,
        status: "dilaporkan",
      });
    }
  }
  return { offline };
}

/** Kirim laporan harian teknisi -> langsung muncul di M-Periksa site lead. */
export async function kirimLaporanHarian(input: {
  progresPersen: number;
  uraian: string;
  fotoSebelum?: string;
  fotoProgres?: string;
  fotoSesudah?: string;
}): Promise<{ offline: boolean }> {
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  const jam = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  ubahStateFase1((s) => ({
    ...s,
    laporanTim: s.laporanTim.map((l) =>
      l.id === "lap-1"
        ? {
            ...l,
            progresPersen: input.progresPersen,
            uraian: input.uraian,
            fotoSebelum: input.fotoSebelum ?? l.fotoSebelum,
            fotoProgres: input.fotoProgres ?? l.fotoProgres,
            fotoSesudah: input.fotoSesudah ?? l.fotoSesudah,
            dikirimJam: jam,
            status: "dikirim",
            alasanPengembalian: undefined,
          }
        : l,
    ),
  }));

  if (offline) {
    await simpanKeAntrean(
      "daily_reports",
      {
        site_id: "00000000-0000-0000-0000-000000000201",
        progres_persen: input.progresPersen,
        uraian: input.uraian,
        status: "dikirim",
      },
      { cobaKirim: false },
    );
  } else if (!isModeDemo()) {
    await fetch("/api/db/mutasi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        aksi: "laporan_kirim",
        payload: { progresPersen: input.progresPersen, uraian: input.uraian },
      }),
    }).catch(() => {});
  }
  return { offline };
}
