import { Suspense } from "react";
import type { Metadata } from "next";
import { NavKantor } from "@/components/nav-kantor";
import { HalamanMasuk, ProgresNavigasi } from "@/components/kantor/gerak";
import { PenyediaDrive } from "@/components/kantor/drive";
import { LatarPanel } from "@/components/kantor/latar-panel";
import { PenjagaTema } from "@/components/kantor/tema";
import { WadahKabar } from "@/components/kantor/kabar";
import { AsistenMengambang } from "@/components/kantor/asisten";
import { jumlahAntrean } from "@/lib/server/antrean";
import { driveAktif } from "@/lib/server/drive-arsip";
import { SKRIP_TEMA } from "@/lib/tema";
import { konteksKantor, menuUntuk, punya, punyaGlobal } from "@/lib/server/kantor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel Kantor", robots: { index: false } };

export default async function LayoutKantor({ children }: { children: React.ReactNode }) {
  const ctx = await konteksKantor();
  const [antrean, drive] = await Promise.all([jumlahAntrean(ctx), driveAktif(ctx).catch(() => false)]);
  const menu = menuUntuk(ctx).map(({ id, label, href, sub }) => ({ id, label, href, sub: sub?.map(({ label, href }) => ({ label, href })) }));
  const saran = [
    "Apa saja yang perlu saya putuskan hari ini?",
    ...(punyaGlobal(ctx, ["finance", "direktur"]) ? ["Buatkan invoice baru untuk klien lama, ulangi pesanan terakhirnya.", "Tagihan mana yang terlambat atau jatuh tempo minggu ini?"] : []),
    ...(punya(ctx, ["hr", "hse", "direktur", "pm"]) ? ["Sertifikat siapa yang habis dalam 30 hari? Jadwalkan pelatihannya."] : []),
    "Ringkas kondisi proyek yang sedang berjalan.",
  ].slice(0, 3);
  return (
    <LatarPanel>
      <script dangerouslySetInnerHTML={{ __html: SKRIP_TEMA }} />
      <PenjagaTema />
      <Suspense fallback={null}>
        <ProgresNavigasi />
      </Suspense>
      <Suspense fallback={<div className="h-14 border-b border-garis bg-kartu md:ml-[248px] md:h-16" />}>
        <NavKantor menu={menu} nama={ctx.pegawai.nama} jabatan={ctx.pegawai.jabatan} antrean={antrean} />
      </Suspense>
      <div className="md:ml-[248px]">
        <main className="mx-auto max-w-7xl px-5 pt-7 pb-[calc(88px+env(safe-area-inset-bottom))] sm:px-6 md:pb-28 lg:px-8">
          <PenyediaDrive aktif={drive}>
            <HalamanMasuk>{children}</HalamanMasuk>
          </PenyediaDrive>
        </main>
      </div>
      <WadahKabar />
      <AsistenMengambang nama={ctx.pegawai.nama.split(" ")[0]} saran={saran} />
    </LatarPanel>
  );
}
