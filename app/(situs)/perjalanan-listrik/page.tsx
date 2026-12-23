import type { Metadata } from "next";
import { PerjalananListrik } from "@/components/situs/PerjalananListrik";

export const metadata: Metadata = {
  title: "Perjalanan listrik",
  description: "Ikuti listrik dari pembangkit, menara transmisi, dan gardu induk sampai ke mesin di pabrik Anda.",
};

export default function HalamanPerjalanan() {
  return <PerjalananListrik />;
}
