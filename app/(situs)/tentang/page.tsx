import type { Metadata } from "next";
import { IsiTentang } from "@/components/situs/IsiTentang";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { muatIsiSitus } from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Tentang kami",
  description: "PT. Magflow Elektrindo Persada mengerjakan gardu induk, pengujian, dan PLTS di seluruh Indonesia sejak 2020.",
};

export default async function HalamanTentang() {
  const db = await buatKlienAdmin();
  const [tim, kutipan] = await Promise.all([muatIsiSitus(db, "tim"), muatIsiSitus(db, "kutipan", 6)]);
  return <IsiTentang tim={tim} kutipan={kutipan} />;
}
