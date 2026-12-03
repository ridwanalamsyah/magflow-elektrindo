import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/tentang", "/tc", "/layanan", "/kalkulator", "/proyek", "/kontak", "/karier", "/verifikasi/"],
        disallow: ["/kantor", "/portal", "/beranda", "/masuk", "/api/"],
      },
    ],
    sitemap: "https://magflow-elektrindo.vercel.app/sitemap.xml",
  };
}
