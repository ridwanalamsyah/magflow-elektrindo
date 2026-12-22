import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pengujian dan komisioning gardu induk",
  description: "Pengujian peralatan gardu induk sebelum listrik dinyalakan, lengkap dengan laporan hasil uji.",
};

export default function Tata({ children }: { children: React.ReactNode }) {
  return children;
}
