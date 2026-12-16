import type { KlienCloudflare } from "@/lib/cloudflare/client";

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
  const { data } = await db
    .from("daily_reports")
    .select("site_id, progres_persen, tanggal, created_at")
    .in("site_id", sites.map((s) => s.id))
    .eq("status", "diterima")
    .order("tanggal", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(500);
  for (const r of data ?? []) if (!site.has(r.site_id as string)) site.set(r.site_id as string, Number(r.progres_persen));
  const kumpul = new Map<string, number[]>();
  for (const s of sites) {
    const v = site.get(s.id);
    if (v === undefined) continue;
    kumpul.set(s.project_id, [...(kumpul.get(s.project_id) ?? []), v]);
  }
  for (const [p, v] of kumpul) proyek.set(p, Math.round(v.reduce((a, b) => a + b, 0) / v.length));
  return { proyek, site };
}

export const LABEL_STATUS_PROYEK: Record<string, string> = {
  rencana: "Rencana",
  berjalan: "Berjalan",
  ditunda: "Ditunda",
  selesai: "Selesai",
};
