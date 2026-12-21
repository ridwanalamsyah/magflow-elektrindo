import { BerandaUtama } from "@/components/situs/BerandaUtama";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { muatKontenSitus, muatProyekSitus } from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";

/** Website resmi PT. Magflow Elektrindo Persada. Teks hero, pernyataan, dan proyek dapat diedit dari Panel Kantor. */
export default async function BerandaSitus() {
  const db = await buatKlienAdmin();
  const [konten, proyek] = await Promise.all([muatKontenSitus(db), muatProyekSitus(db)]);
  return <BerandaUtama konten={konten} proyekList={proyek.semua} sorotanCms={proyek.sorotan} />;
}
