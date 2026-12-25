import { cache } from "react";
import { redirect } from "next/navigation";
import { bacaKonteks, GalatApi, PERAN_KANTOR, type Konteks } from "@/lib/server/konteks";
import type { Peran } from "@/lib/peran";

/**
 * Konteks Panel Kantor untuk Server Component (sesi cookie). Di-cache per request
 * sehingga layout dan halaman berbagi satu pembacaan sesi.
 */
export const konteksKantor = cache(async (): Promise<Konteks> => {
  let ctx: Konteks;
  try {
    ctx = await bacaKonteks(new Request("http://kantor.lokal/"));
  } catch (e) {
    if (e instanceof GalatApi && e.kode === "perlu_dua_langkah") redirect("/pengaman");
    if (e instanceof GalatApi && (e.status === 401 || e.status === 403)) redirect("/portal-masuk?tab=karyawan");
    throw e;
  }
  if (ctx.pegawai.jenis !== "internal") redirect("/portal");
  if (!ctx.peran.some((p) => PERAN_KANTOR.includes(p.role))) redirect("/aplikasi");
  return ctx;
});

export function punya(ctx: Konteks, peran: Peran[]): boolean {
  return ctx.peran.some((p) => peran.includes(p.role));
}

export function punyaGlobal(ctx: Konteks, peran: Peran[]): boolean {
  return ctx.peran.some((p) => p.project_id === null && peran.includes(p.role));
}

/** Proyek yang dipegang: null = semua proyek (peran global direktur/finance/HR). */
export function proyekSaya(ctx: Konteks): string[] | null {
  if (punyaGlobal(ctx, ["direktur", "finance", "hr"])) return null;
  return [...new Set(ctx.peran.filter((p) => p.project_id).map((p) => p.project_id as string))];
}

/** Boleh membuka halaman proyek ini. Pakai sebelum memasang tautan, supaya tidak ada tautan yang berujung ditolak. */
export function bolehBukaProyek(ctx: Konteks, projectId: string | null | undefined): boolean {
  if (!projectId || !punya(ctx, ["hse", "pm", "finance", "direktur"])) return false;
  const ids = proyekSaya(ctx);
  return !ids || ids.includes(projectId);
}

/** Boleh membuka halaman detail karyawan. */
export const bolehBukaKaryawan = (ctx: Konteks) => punya(ctx, ["pm", "hr", "hse", "direktur"]);

export interface MenuKantor {
  id: string;
  label: string;
  href: string;
  peran: Peran[];
  sub?: { label: string; href: string; peran?: Peran[] }[];
}

export const MENU_KANTOR: MenuKantor[] = [
  {
    id: "hari-ini",
    label: "Hari ini",
    href: "/kantor",
    peran: ["hse", "pm", "finance", "hr", "direktur"],
    sub: [
      { label: "Hari ini", href: "/kantor" },
      { label: "Kalender", href: "/kantor/kalender" },
      { label: "Panduan awal", href: "/kantor/mulai", peran: ["hr", "finance", "direktur"] },
    ],
  },
  { id: "proyek", label: "Proyek", href: "/kantor/proyek", peran: ["hse", "pm", "finance", "direktur"] },
  {
    id: "tim",
    label: "Tim",
    href: "/kantor/tim",
    peran: ["pm", "hr", "hse", "finance", "direktur"],
    sub: [
      { label: "Karyawan", href: "/kantor/tim", peran: ["pm", "hr", "direktur"] },
      { label: "Absensi", href: "/kantor/tim/absensi", peran: ["pm", "hr", "direktur"] },
      { label: "Cuti dan izin", href: "/kantor/tim?tab=pengajuan", peran: ["pm", "hr", "direktur"] },
      { label: "Akun dan akses", href: "/kantor/akses", peran: ["hr", "direktur"] },
      { label: "Payroll", href: "/kantor/payroll", peran: ["hr", "finance", "direktur"] },
      { label: "Kasbon", href: "/kantor/payroll?tab=kasbon", peran: ["hr", "finance", "direktur"] },
      { label: "Rekrutmen", href: "/kantor/rekrutmen", peran: ["hr", "direktur"] },
      { label: "Pelatihan", href: "/kantor/tim?tab=pelatihan", peran: ["pm", "hr", "hse", "direktur"] },
      { label: "Surat karyawan", href: "/kantor/tim?tab=surat", peran: ["hr", "direktur"] },
      { label: "Penilaian kinerja", href: "/kantor/tim?tab=kinerja", peran: ["pm", "hr", "direktur"] },
      { label: "Pengumuman", href: "/kantor/tim?tab=pengumuman", peran: ["pm", "hr", "hse", "finance", "direktur"] },
    ],
  },
  {
    id: "keuangan",
    label: "Keuangan",
    href: "/kantor/keuangan",
    peran: ["finance", "direktur", "pm"],
    sub: [
      { label: "Tagihan", href: "/kantor/keuangan", peran: ["finance", "direktur"] },
      { label: "Umur piutang", href: "/kantor/keuangan?tab=piutang", peran: ["finance", "direktur"] },
      { label: "Kontrak klien", href: "/kantor/keuangan?tab=kontrak", peran: ["finance", "direktur"] },
      { label: "Arsip dokumen", href: "/kantor/keuangan?tab=arsip", peran: ["finance", "direktur"] },
      { label: "Hutang vendor", href: "/kantor/keuangan?tab=hutang", peran: ["finance", "direktur"] },
      { label: "Purchase order", href: "/kantor/keuangan?tab=po" },
      { label: "Mutasi bank", href: "/kantor/keuangan?tab=bank", peran: ["finance", "direktur"] },
      { label: "Pembukuan", href: "/kantor/keuangan?tab=buku", peran: ["finance", "direktur"] },
      { label: "Pajak", href: "/kantor/keuangan?tab=pajak", peran: ["finance", "direktur"] },
      { label: "Arus kas", href: "/kantor/keuangan?tab=arus", peran: ["finance", "direktur"] },
      { label: "Jaminan dan asuransi", href: "/kantor/keuangan?tab=jaminan", peran: ["finance", "direktur"] },
      { label: "Investor", href: "/kantor/investor", peran: ["finance", "direktur"] },
      { label: "Dana operasional site", href: "/kantor/dana", peran: ["pm", "finance", "direktur"] },
      { label: "Kop dan tanda tangan", href: "/kantor/keuangan?tab=profil", peran: ["finance", "direktur"] },
    ],
  },
  { id: "penjualan", label: "Penjualan", href: "/kantor/penjualan", peran: ["pm", "finance", "direktur"] },
  { id: "layanan", label: "Layanan", href: "/kantor/layanan", peran: ["pm", "direktur"] },
  {
    id: "gudang",
    label: "Gudang",
    href: "/kantor/gudang",
    peran: ["pm", "finance", "hse", "direktur"],
    sub: [
      { label: "Alat ukur", href: "/kantor/gudang" },
      { label: "Sewa alat", href: "/kantor/gudang?tab=sewa" },
      { label: "Surat jalan", href: "/kantor/gudang?tab=surat" },
      { label: "Stok barang", href: "/kantor/gudang?tab=stok" },
      { label: "Permintaan barang", href: "/kantor/gudang?tab=permintaan" },
      { label: "Kendaraan", href: "/kantor/gudang?tab=kendaraan" },
    ],
  },
  { id: "k3", label: "K3", href: "/kantor/k3", peran: ["hse", "pm", "direktur"] },
  { id: "dokumen", label: "Dokumen", href: "/kantor/dokumen", peran: ["hse", "pm", "finance", "hr", "direktur"] },
  {
    id: "situs",
    label: "Situs web",
    href: "/kantor/situs",
    peran: ["pm", "finance", "hr", "direktur"],
    sub: [
      { label: "Isi situs", href: "/kantor/situs", peran: ["hr", "direktur"] },
      { label: "Formulir masuk", href: "/kantor/situs?tab=pesan" },
    ],
  },
];

/** Daftar menu yang terlihat oleh pengguna ini. */
export function menuUntuk(ctx: Konteks): MenuKantor[] {
  return MENU_KANTOR.filter((m) => punya(ctx, m.peran)).map((m) => ({
    ...m,
    href: m.sub ? (m.sub.find((s) => !s.peran || punya(ctx, s.peran))?.href ?? m.href) : m.href,
    sub: m.sub?.filter((s) => !s.peran || punya(ctx, s.peran)),
  }));
}
