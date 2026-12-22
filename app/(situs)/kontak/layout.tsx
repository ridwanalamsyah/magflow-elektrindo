import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kontak dan konsultasi",
  description: "Hubungi PT. Magflow Elektrindo Persada untuk instalasi listrik, pengujian gardu, PLTS, dan perawatan.",
};

export default function Tata({ children }: { children: React.ReactNode }) {
  return children;
}
