import type { Metadata } from "next";
import { BahasaProvider } from "@/components/situs/BahasaContext";
import "./situs.css";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://magflow.ridwanalamsyah122.workers.dev").replace(/\/+$/, "");

export const metadata: Metadata = {
 metadataBase: new URL(SITE_URL),
 // "./" mengikuti alamat halaman masing-masing, tanpa parameter seperti ?utm.
 alternates: { canonical: "./" },
 title: {
 absolute: "PT. Magflow Elektrindo Persada: Gardu Induk, Pengujian & PLTS",
 template: "%s · PT. Magflow Elektrindo Persada",
 },
 description:
 "Kontraktor pengujian dan komisioning gardu induk 150–500 kV, instalasi PLTS, dan pemeliharaan kelistrikan. 65+ proyek selesai bersama Siemens, PLN, PowerChina, dan Pertamina.",
 keywords: [
 "instalasi listrik",
 "testing commissioning",
 "gardu induk 150 kV",
 "GITET 500 kV",
 "solar panel",
 "PLTS",
 "kontraktor listrik Indonesia",
 "PT Magflow Elektrindo Persada",
 ],
 openGraph: {
 type: "website",
 locale: "id_ID",
 alternateLocale: ["en_US"],
 siteName: "PT. Magflow Elektrindo Persada",
 title: "PT. Magflow Elektrindo Persada — Rekayasa Kelistrikan, T&C & PLTS",
 description:
 "Pengujian dan komisioning gardu induk 150–500 kV, instalasi PLTS, proteksi, dan pemeliharaan. 65+ proyek selesai bersama Siemens, PLN, PowerChina, dan Pertamina.",
 images: [
 {
 url: "/assets/og-cover.jpg",
 width: 1200,
 height: 630,
 alt: "PT. Magflow Elektrindo Persada",
 },
 ],
 },
 twitter: {
 card: "summary_large_image",
 title: "PT. Magflow Elektrindo Persada — T&C, PLTS & Kelistrikan",
 description:
 "Pengujian dan komisioning gardu induk 150–500 kV, PLTS, dan sistem proteksi. 65+ proyek selesai.",
 images: ["/assets/og-cover.jpg"],
 },
};

const JSON_LD = {
 "@context": "https://schema.org",
 "@type": "LocalBusiness",
 name: "PT. Magflow Elektrindo Persada",
 description:
 "Pengujian dan komisioning gardu induk 150–500 kV, instalasi PLTS, dan pemeliharaan kelistrikan di seluruh Indonesia.",
 url: SITE_URL,
 telephone: "+6281210616143",
 email: "magflow.e.persada@gmail.com",
 foundingDate: "2020",
 areaServed: "Indonesia",
 openingHours: "Mo-Fr 08:00-17:00",
 address: {
 "@type": "PostalAddress",
 streetAddress: "Jl. Cangkuang Cikalong, Desa Cangkuang",
 addressLocality: "Cangkuang, Kab. Bandung",
 addressRegion: "Jawa Barat",
 postalCode: "40375",
 addressCountry: "ID",
 },
 geo: {
 "@type": "GeoCoordinates",
 latitude: -7.0476329,
 longitude: 107.5578492,
 },
 sameAs: ["https://wa.me/6281210616143"],
 logo: `${SITE_URL}/assets/logo.png`,
 image: `${SITE_URL}/assets/og-cover.jpg`,
};

export default function LayoutSitus({ children }: { children: React.ReactNode }) {
 return (
 <div
 className="situs-magflow"
 style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}
 >
 <script
 type="application/ld+json"
 dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
 />
 <BahasaProvider>{children}</BahasaProvider>
 </div>
 );
}
