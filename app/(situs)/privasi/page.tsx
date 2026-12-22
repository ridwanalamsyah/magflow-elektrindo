import type { Metadata } from "next";
import { KebijakanPrivasi } from "@/components/situs/KebijakanPrivasi";

export const metadata: Metadata = {
  title: "Kebijakan privasi",
  description: "Data apa yang dikumpulkan situs, aplikasi lapangan, dan portal Magflow, untuk apa, dan bagaimana meminta penghapusan.",
};

export default function HalamanPrivasi() {
  return <KebijakanPrivasi />;
}
