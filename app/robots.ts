import type { MetadataRoute } from "next";

const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://magflow.ridwanalamsyah122.workers.dev").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/tentang", "/tc", "/layanan", "/kalkulator", "/proyek", "/kontak", "/karier", "/privasi", "/verifikasi/"],
        disallow: ["/kantor", "/portal", "/investor", "/beranda", "/masuk", "/kartu/", "/pengaman", "/api/"],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
  };
}
