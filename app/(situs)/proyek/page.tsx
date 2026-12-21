import { DaftarProyek } from "@/components/situs/DaftarProyek";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { muatProyekSitus } from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";

/** Portofolio proyek: proyek yang ditambahkan dari Panel Kantor tampil di depan daftar bawaan. */
export default async function HalamanProyek() {
  const { semua } = await muatProyekSitus(await buatKlienAdmin());
  return <DaftarProyek proyekList={semua} />;
}
