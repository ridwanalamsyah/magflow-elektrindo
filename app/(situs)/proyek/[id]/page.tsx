import { judulTab } from "@/lib/judul-tab";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CeritaProyek } from "@/components/situs/CeritaProyek";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { muatProyekSitus } from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";

const muat = cache(async () => (await muatProyekSitus(await buatKlienAdmin())).semua);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = (await muat()).find((x) => x.id === id);
  if (!p) return { title: "Proyek tidak ditemukan", robots: { index: false } };
  return { title: judulTab(p.idText.title), description: p.idText.desc.slice(0, 160), openGraph: { title: p.idText.title, description: p.idText.desc.slice(0, 160), images: [p.img] } };
}

/** Satu halaman per proyek: foto besar, fakta singkat, cerita, dan proyek sejenis. */
export default async function HalamanCeritaProyek({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const semua = await muat();
  const proyek = semua.find((x) => x.id === id);
  if (!proyek) notFound();
  const lain = semua.filter((x) => x.id !== id);
  const serupa = [...lain.filter((x) => x.cat === proyek.cat), ...lain.filter((x) => x.cat !== proyek.cat)].slice(0, 3);
  return <CeritaProyek proyek={proyek} serupa={serupa} />;
}
