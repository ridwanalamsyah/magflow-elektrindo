import type { Metadata } from "next";
import { DaftarProyek } from "@/components/situs/DaftarProyek";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { muatProyekSitus } from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Proyek",
  description: "Proyek gardu induk, PLTS, dan kelistrikan industri yang dikerjakan PT. Magflow Elektrindo Persada di seluruh Indonesia.",
};

/** Portofolio proyek: proyek yang ditambahkan dari Panel Kantor tampil di depan daftar bawaan. */
export default async function HalamanProyek() {
  const { semua } = await muatProyekSitus(await buatKlienAdmin());
  return <DaftarProyek proyekList={semua} />;
}
