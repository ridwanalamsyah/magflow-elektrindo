import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kalkulator PLTS atap",
  description: "Hitung perkiraan hemat listrik, ukuran sistem, dan waktu balik modal tenaga surya untuk rumah, gedung, atau pabrik.",
};

export default function Tata({ children }: { children: React.ReactNode }) {
  return children;
}
