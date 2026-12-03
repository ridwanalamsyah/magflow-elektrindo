"use client";

/**
 * Store terpadu Fase 2 & Fase 3: menghubungkan seluruh aksi lapangan (HP),
 * Web Kantor, Portal Klien, dan Website secara langsung (mis. BAST di HP ->
 * draf invoice di Keuangan; Kalkulator PLTS di website -> Pipeline Penjualan;
 * Mutasi gudang -> Surat jalan otomatis; Opname subkon disetujui PM -> Hutang vendor).
 */

export interface TemplateUji {
  id: string;
  nama: string;
  kolomCount: number;
  dipakai: number;
  batasGalat: number;
  rasioNominal: number;
  satuan: string;
  status: "Aktif" | "Draf";
}

export interface RekamUji {
  kode: string;
  judul: string;
  site: string;
  tanggal: string;
  alatUkur: string;
  lulus: boolean;
  saksi: string;
}

export interface InvoiceItem {
  id: string;
  nomor: string;
  proyekTermin: string;
  jatuhTempo: string;
  statusTempo: "draf_bast" | "lewat" | "segera" | "normal" | "retensi";
  nominal: number;
  dariBast?: boolean;
}

export interface HutangVendorItem {
  id: string;
  vendor: string;
  nomor: string;
  proyek: string;
  jatuhTempo: string;
  lewat?: boolean;
  nominal: number;
  dipilih?: boolean;
  dijadwalkan?: boolean;
}

export interface AlatUjiItem {
  id: string;
  kode: string;
  nama: string;
  dipegang: string;
  lokasi: string;
  kalibrasiTeks: string;
  kalibrasiStatus: "baik" | "segera" | "lewat";
  kembali: string;
}

export interface SuratJalanItem {
  id: string;
  nomor: string;
  tujuan: string;
  isi: string;
  status: "Draf" | "Dikirim" | "Diterima";
}

export interface PoItem {
  id: string;
  nomor: string;
  vendor: string;
  proyek: string;
  uraian: string;
  nominal: number;
  perluDirektur: boolean;
  status: "Menunggu PM" | "Menunggu direktur" | "Disetujui";
}

export interface SubkonItem {
  id: string;
  nama: string;
  pekerjaan: string;
  proyek: string;
  opnameTeks: string;
  kontrak: number;
  nominalTermin: number;
  status: "Menunggu opname" | "Disetujui" | "Lunas" | "Berjalan";
}

export interface PipelineItem {
  id: string;
  peluang: string;
  nilai: number;
  nilaiTeks: string;
  tahap: string;
  status: string;
  catatan: string;
}

export interface TemuanItem {
  id: string;
  nomor: string;
  kategori: "ncr" | "pengajuan" | "rfi" | "punch_list" | "hambatan";
  judul: string;
  bay: string;
  penanggungJawab: string;
  batasWaktu: string;
  akarMasalah?: string;
  status: "Terbuka" | "Ditutup";
}

export interface TiketLayanan {
  id: string;
  judul: string;
  klien: string;
  batasRespons: string;
  lewatSla?: boolean;
  teknisi?: string;
  status: "Terbuka" | "Ditangani" | "Selesai";
  catatan: string;
}

export interface DokumenBrankas {
  id: string;
  nama: string;
  kategori: "Legal perusahaan" | "Sertifikat badan usaha" | "K3" | "Alat uji" | "Pajak" | "Kontrak";
  nomor: string;
  berlakuTeks: string;
  status: "aman" | "peringatan" | "lewat";
}

import type { MutasiBank } from "@/lib/rekonsiliasi";

export interface LamaranHarian {
  id: string;
  posisi: string;
  nama: string;
  noHp: string;
  domisili: string;
  pengalaman: string;
  punyaAk3: boolean;
  status: "Baru" | "Seleksi" | "Diterima" | "Ditolak";
  tanggal: string;
}

export interface ProduksiPltsBulan {
  bulan: string;
  aktualKwh: number;
  targetKwh: number;
}

export interface SewaAlatItem {
  id: string;
  kodeAlat: string;
  namaAlat: string;
  penyewa: string;
  mulai: string;
  selesai: string;
  hari: number;
  tarifHarian: number;
  status: "Aktif" | "Kembali";
}

export interface StateFase23 {
  templatesUji: TemplateUji[];
  rekamUji: RekamUji[];
  invoices: InvoiceItem[];
  bastDitandatangani: boolean;
  bastKlienPortalSelesai: boolean;
  hutangVendor: HutangVendorItem[];
  alatUji: AlatUjiItem[];
  suratJalan: SuratJalanItem[];
  purchaseOrders: PoItem[];
  subkon: SubkonItem[];
  pipeline: PipelineItem[];
  temuan: TemuanItem[];
  tiket: TiketLayanan[];
  dokumen: DokumenBrankas[];
  keputusanDirektur: {
    id: string;
    judul: string;
    deskripsi: string;
    aksi: string;
    selesai: boolean;
  }[];
  pelatihan: {
    id: string;
    nama: string;
    peserta: string;
    jadwal: string;
    biaya: string;
    catatan: string;
    status: "Dijadwalkan" | "Menunggu" | "Selesai";
  }[];
  sistem: {
    verifikasi2fa: boolean;
    ringkasanWa18: boolean;
    cadanganHarian: boolean;
  };
  inspeksiK3Terakhir: {
    tanggal: string;
    lulus: number;
    total: number;
  };
  mutasiBank: MutasiBank[];
  lamaranHarian: LamaranHarian[];
  produksiPlts: ProduksiPltsBulan[];
  sewaAlat: SewaAlatItem[];
}

const KUNCI_23 = "magflow_f23_live_v3";

function awal23(): StateFase23 {
  return {
    templatesUji: [],
    rekamUji: [],
    bastDitandatangani: false,
    bastKlienPortalSelesai: false,
    invoices: [],
    hutangVendor: [],
    alatUji: [],
    suratJalan: [],
    purchaseOrders: [],
    subkon: [],
    pipeline: [],
    temuan: [],
    tiket: [],
    dokumen: [],
    keputusanDirektur: [],
    pelatihan: [],
    sistem: {
      verifikasi2fa: true,
      ringkasanWa18: true,
      cadanganHarian: true,
    },
    inspeksiK3Terakhir: {
      tanggal: "Belum ada catatan",
      lulus: 0,
      total: 0,
    },
    mutasiBank: [],
    lamaranHarian: [],
    produksiPlts: [],
    sewaAlat: [],
  };
}

export function bacaState23(): StateFase23 {
  if (typeof window === "undefined") return awal23();
  try {
    const raw = localStorage.getItem(KUNCI_23);
    if (!raw) return awal23();
    return { ...awal23(), ...JSON.parse(raw) };
  } catch {
    return awal23();
  }
}

let timerSync23: ReturnType<typeof setTimeout> | null = null;

function jadwalkanPush23(data: StateFase23) {
  if (typeof window === "undefined" || !navigator.onLine) return;
  if (timerSync23) clearTimeout(timerSync23);
  timerSync23 = setTimeout(() => {
    fetch("/api/state/fase23", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
      keepalive: true,
    }).catch(() => {});
  }, 250);
}

/** Tarik data relasional nyata Fase 2-4 langsung dari server (/api/db/bootstrap). */
export async function sinkronDariServer23(): Promise<StateFase23> {
  const lokal = bacaState23();
  if (typeof window === "undefined" || !navigator.onLine) return lokal;
  try {
    const res = await fetch("/api/db/bootstrap", { cache: "no-store" });
    if (res.ok) {
      const body = (await res.json()) as {
        ok?: boolean;
        fase23?: Partial<StateFase23>;
      };
      if (body.ok && body.fase23) {
        const f = body.fase23;
        const pos = f.purchaseOrders ?? [];
        const pipe = f.pipeline ?? [];
        const keputusanDirektur = [
          ...pos
            .filter((po) => po.perluDirektur && po.status === "Menunggu direktur")
            .map((po) => ({
              id: `kd-po-${po.id}`,
              judul: `${po.nomor} ${po.vendor}, Rp${po.nominal.toLocaleString("id-ID")}`,
              deskripsi: `${po.proyek}. Di atas batas Rp200 jt yang bisa disetujui PM.`,
              aksi: "Setujui",
              selesai: false,
            })),
          ...pipe
            .filter((p) => p.tahap === "Persetujuan direktur")
            .map((p) => ({
              id: `kd-pl-${p.id}`,
              judul: `${p.peluang}, ${p.nilaiTeks}`,
              deskripsi: `${p.status}. ${p.catatan}`,
              aksi: "Setujui",
              selesai: false,
            })),
        ];

        const gabung: StateFase23 = {
          ...lokal,
          templatesUji: f.templatesUji ?? [],
          rekamUji: f.rekamUji ?? [],
          invoices: f.invoices ?? [],
          hutangVendor: f.hutangVendor ?? [],
          alatUji: f.alatUji ?? [],
          suratJalan: f.suratJalan ?? [],
          purchaseOrders: pos,
          subkon: f.subkon ?? [],
          pipeline: pipe,
          temuan: f.temuan ?? [],
          tiket: f.tiket ?? [],
          dokumen: f.dokumen ?? [],
          mutasiBank: f.mutasiBank ?? [],
          lamaranHarian: f.lamaranHarian ?? [],
          produksiPlts: f.produksiPlts ?? [],
          sewaAlat: f.sewaAlat ?? [],
          keputusanDirektur,
        };
        localStorage.setItem(KUNCI_23, JSON.stringify(gabung));
        window.dispatchEvent(new Event("magflow-sync-fase23"));
        return gabung;
      }
    }
  } catch {
    // Tetap pakai cache lokal saat offline
  }
  return lokal;
}

export function ubahState23(mutator: (s: StateFase23) => StateFase23): StateFase23 {
  const baru = mutator(bacaState23());
  if (typeof window !== "undefined") {
    localStorage.setItem(KUNCI_23, JSON.stringify(baru));
    window.dispatchEvent(new Event("magflow-sync-fase23"));
    jadwalkanPush23(baru);
  }
  return baru;
}
