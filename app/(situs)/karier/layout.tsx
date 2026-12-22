import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Karier dan lowongan",
  description: "Lowongan kerja di PT. Magflow Elektrindo Persada untuk teknisi, engineer, dan staf proyek kelistrikan.",
};

export default function Tata({ children }: { children: React.ReactNode }) {
  return children;
}
