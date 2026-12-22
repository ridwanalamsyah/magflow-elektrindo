import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Unduhan",
  description: "Company profile dan aplikasi lapangan PT. Magflow Elektrindo Persada.",
};

export default function Tata({ children }: { children: React.ReactNode }) {
  return children;
}
