import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { BersihkanPwaLama } from "@/components/bersihkan-pwa-lama";
import { PenyediaBahasa } from "@/lib/bahasa";
import "./globals.css";
import { PemantauGalat } from "@/components/galat";

// Huruf disimpan di proyek (Inter dan Geist, lisensi OFL) agar build tidak bergantung pada server Google Fonts.
const inter = localFont({ src: "./fonts/inter-latin.woff2", variable: "--font-inter", weight: "400 600", display: "swap" });
const geist = localFont({ src: "./fonts/geist-latin.woff2", variable: "--font-geist", weight: "400 700", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "PT. Magflow Elektrindo Persada",
    template: "%s · PT. Magflow Elektrindo Persada",
  },
  description:
    "Sistem kerja lapangan (Aplikasi Android) dan Web Kantor PT. Magflow Elektrindo Persada: absen, laporan harian, K3, proyek, keuangan, dan payroll.",
  applicationName: "Magflow FieldOps",
  icons: {
    icon: [
      { url: "/icons/icon-192.png?v=2", sizes: "192x192", type: "image/png" },
      { url: "/favicon.ico?v=2", sizes: "any" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png?v=2", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0B1A33",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={`${inter.variable} ${geist.variable} font-sans antialiased`}>
        <PenyediaBahasa>{children}</PenyediaBahasa>
        <BersihkanPwaLama />
        <PemantauGalat />
      </body>
    </html>
  );
}
