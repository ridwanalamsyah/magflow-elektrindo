import type { Metadata } from "next";
import { HalamanSektor } from "@/components/situs/HalamanInfo";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { muatProyekSitus } from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Sektor yang kami layani",
  description: "Pekerjaan kelistrikan untuk pabrik, jaringan PLN, pembangkit surya, serta minyak dan gas.",
};

export default async function Sektor() {
  return <HalamanSektor proyek={(await muatProyekSitus(await buatKlienAdmin())).semua} />;
}
