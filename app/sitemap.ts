import type { MetadataRoute } from "next";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { muatProyekSitus } from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";

const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://magflow.ridwanalamsyah122.workers.dev").replace(/\/+$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const routes = [
    { path: "", priority: 1.0 },
    { path: "/tc", priority: 0.95 },
    { path: "/layanan", priority: 0.9 },
    { path: "/kalkulator", priority: 0.9 },
    { path: "/proyek", priority: 0.85 },
    { path: "/tentang", priority: 0.8 },
    { path: "/kontak", priority: 0.8 },
    { path: "/karier", priority: 0.75 },
    { path: "/unduhan", priority: 0.6 },
    { path: "/privasi", priority: 0.2 },
    ...(await muatProyekSitus(await buatKlienAdmin())).semua.map((p) => ({ path: `/proyek/${p.id}`, priority: 0.6 })),
  ];

  return routes.map((r) => ({
    url: `${BASE}${r.path}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: r.priority,
  }));
}
