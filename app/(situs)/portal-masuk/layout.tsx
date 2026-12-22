import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Masuk portal",
  description: "Pintu masuk klien dan staf PT. Magflow Elektrindo Persada.",
};

export default function Tata({ children }: { children: React.ReactNode }) {
  return children;
}
