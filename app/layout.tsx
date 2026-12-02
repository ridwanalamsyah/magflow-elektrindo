import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { DaftarServiceWorker } from "@/components/daftar-service-worker";
import { PenyediaBahasa } from "@/lib/bahasa";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PT. Magflow Elektrindo Persada",
    template: "%s · PT. Magflow Elektrindo Persada",
  },
  description:
    "Aplikasi kerja lapangan dan kantor PT. Magflow Elektrindo Persada: absen, laporan harian, K3, dan payroll.",
  applicationName: "Magflow FieldOps",
  appleWebApp: {
    capable: true,
    title: "Magflow",
    statusBarStyle: "default",
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#15499A",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body className={`${inter.variable} font-sans antialiased`}>
        <PenyediaBahasa>{children}</PenyediaBahasa>
        <DaftarServiceWorker />
      </body>
    </html>
  );
}
