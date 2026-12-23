import type { KlienCloudflare } from "@/lib/cloudflare/client";

/**
 * Laporan diterima terbaru tiap site, sampai tanggal tertentu bila diisi. Ditanyakan per site supaya site yang
 * jarang melapor tidak tertutup laporan site lain. Semua angka progres (panel, Portal Klien, Portal Investor) dari sini.
 */
export async function laporanTerakhir(db: KlienCloudflare, siteIds: string[], sampai?: string): Promise<Map<string, { progres: number; tanggal: string; dibuat: string }>> {
  const hasil = await Promise.all(
    siteIds.map(async (id) => {
      let q = db.from("daily_reports").select("progres_persen, tanggal, created_at").eq("site_id", id).eq("status", "diterima");
      if (sampai) q = q.lte("tanggal", sampai);
      const { data } = await q.order("tanggal", { ascending: false }).order("created_at", { ascending: false }).limit(1).maybeSingle();
      return data ? ([id, { progres: Number(data.progres_persen), tanggal: String(data.tanggal), dibuat: String(data.created_at) }] as const) : null;
    }),
  );
  return new Map(hasil.filter((x) => x !== null));
}

export const rataProgres = (v: number[]) => (v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null);

/**
 * Progres per site = laporan harian DITERIMA terbaru; progres proyek = rata-rata site
 * yang sudah melapor. Sumber yang sama dipakai Panel Kantor dan Portal Klien.
 */
export async function progresProyek(
  db: KlienCloudflare,
  sites: { id: string; project_id: string }[],
): Promise<{ proyek: Map<string, number>; site: Map<string, number> }> {
  const site = new Map<string, number>();
  const proyek = new Map<string, number>();
  if (!sites.length) return { proyek, site };
  for (const [id, l] of await laporanTerakhir(db, sites.map((s) => s.id))) site.set(id, l.progres);
  const kumpul = new Map<string, number[]>();
  for (const s of sites) {
    const v = site.get(s.id);
    if (v === undefined) continue;
    kumpul.set(s.project_id, [...(kumpul.get(s.project_id) ?? []), v]);
  }
  for (const [p, v] of kumpul) proyek.set(p, rataProgres(v)!);
  return { proyek, site };
}

export const LABEL_STATUS_PROYEK: Record<string, string> = {
  rencana: "Rencana",
  berjalan: "Berjalan",
  ditunda: "Ditunda",
  selesai: "Selesai",
};
