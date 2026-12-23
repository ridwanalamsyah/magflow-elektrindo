import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DetailLayanan } from "@/components/situs/DetailLayanan";
import { LAYANAN } from "@/components/situs/isi-layanan";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { muatProyekSitus } from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const x = LAYANAN.find((l) => l.slug === slug);
  if (!x) return { title: "Layanan tidak ditemukan", robots: { index: false } };
  return { title: x.nama[0], description: x.ringkas[0], openGraph: { title: x.judul[0], description: x.ringkas[0], images: [x.foto] } };
}

export default async function HalamanDetailLayanan({ params }: Props) {
  const { slug } = await params;
  const x = LAYANAN.find((l) => l.slug === slug);
  if (!x) notFound();
  const { semua } = await muatProyekSitus(await buatKlienAdmin());
  return <DetailLayanan slug={slug} proyek={x.proyek.flatMap((id) => semua.find((p) => p.id === id) ?? [])} />;
}
