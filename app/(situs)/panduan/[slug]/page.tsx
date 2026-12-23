import { judulTab } from "@/lib/judul-tab";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BacaPanduan } from "@/components/situs/HalamanInfo";
import { PANDUAN } from "@/components/situs/isi-panduan";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const x = PANDUAN.find((p) => p.slug === slug);
  if (!x) return { title: "Panduan tidak ditemukan", robots: { index: false } };
  return { title: judulTab(x.judul[0]), description: x.ringkas[0], openGraph: { type: "article", title: x.judul[0], description: x.ringkas[0], images: [x.foto] } };
}

export default async function HalamanBacaPanduan({ params }: Props) {
  const { slug } = await params;
  if (!PANDUAN.some((p) => p.slug === slug)) notFound();
  return <BacaPanduan slug={slug} />;
}
