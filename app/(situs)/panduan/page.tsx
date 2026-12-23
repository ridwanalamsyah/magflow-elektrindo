import type { Metadata } from "next";
import { DaftarPanduan } from "@/components/situs/HalamanInfo";

export const metadata: Metadata = {
  title: "Panduan",
  description: "Panduan singkat merawat trafo, membaca tagihan listrik pabrik, menyiapkan PLTS atap, dan mengurus sertifikat laik operasi.",
};

export default function HalamanPanduan() {
  return <DaftarPanduan />;
}
