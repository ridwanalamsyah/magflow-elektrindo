import { IsiTc } from "@/components/situs/IsiTc";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { muatProyekSitus } from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";

export default async function HalamanTc() {
  const { semua } = await muatProyekSitus(await buatKlienAdmin());
  return <IsiTc proyek={["deltamas", "payakumbuh", "tanjung-sauh"].flatMap((id) => semua.find((p) => p.id === id) ?? [])} />;
}
