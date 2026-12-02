import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./situs.css";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://magflow-elektrindo.vercel.app"),
  title: "PT. Magflow Elektrindo Persada – T&C, PLTS & Kelistrikan",
  description:
    "Kontraktor spesialis Testing & Commissioning GI 150–500 kV, instalasi PLTS, dan pemeliharaan kelistrikan. 65+ proyek selesai bersama Siemens, PLN, PowerChina, dan Pertamina.",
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
    title: "PT. Magflow Elektrindo Persada – Solusi Kelistrikan, Telekomunikasi & Solar",
    description:
      "Jasa Testing & Commissioning GI 150–500 kV, instalasi PLTS, relay protection, dan preventive maintenance. 65+ proyek selesai bersama Siemens, PLN, PowerChina, dan Pertamina.",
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
    title: "PT. Magflow Elektrindo Persada – T&C, PLTS & Kelistrikan",
    description:
      "Jasa Testing & Commissioning GI 150–500 kV, PLTS, dan relay protection. 65+ proyek selesai.",
    images: ["/assets/og-cover.jpg"],
  },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: "PT. Magflow Elektrindo Persada",
  description:
    "Jasa Testing & Commissioning gardu induk 150–500 kV, instalasi PLTS, dan pemeliharaan kelistrikan di seluruh Indonesia.",
  url: "https://magflow-elektrindo.vercel.app",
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
  logo: "https://magflow-elektrindo.vercel.app/assets/logo.png",
  image: "https://magflow-elektrindo.vercel.app/assets/og-cover.jpg",
};

export default function LayoutSitus({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${barlow.variable} ${barlowCondensed.variable} situs-magflow`}
      style={{ fontFamily: "var(--font-barlow), system-ui, sans-serif" }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      {children}
    </div>
  );
}
