import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Layanan kelistrikan",
  description: "Instalasi gardu induk, pengujian dan komisioning, PLTS industri, serta pemeliharaan kelistrikan.",
};

export default function Tata({ children }: { children: React.ReactNode }) {
  return children;
}
