"use client";

import "./globals.css";
import { HalamanGalat } from "@/components/galat";

export default function GalatUtama(props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id">
      <body className="font-sans antialiased">
        <HalamanGalat {...props} beranda={{ href: "/", label: "Ke beranda" }} penuh />
      </body>
    </html>
  );
}
