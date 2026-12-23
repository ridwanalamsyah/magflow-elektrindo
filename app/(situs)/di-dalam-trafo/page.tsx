import type { Metadata } from "next";
import { DiDalamTrafo } from "@/components/situs/DiDalamTrafo";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { muatProyekSitus } from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Di dalam trafo",
  description: "Lihat isi trafo dalam 3D: inti besi, kumparan tembaga, dan minyak yang terus berputar, dijelaskan dengan bahasa sederhana.",
};

export default async function HalamanTrafo() {
  const { semua } = await muatProyekSitus(await buatKlienAdmin());
  return <DiDalamTrafo proyek={["unilever-trafo", "sukarame", "bekaert"].flatMap((id) => semua.find((p) => p.id === id) ?? [])} />;
}
