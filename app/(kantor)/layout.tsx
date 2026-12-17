import { Suspense } from "react";
import type { Metadata } from "next";
import { NavKantor } from "@/components/nav-kantor";
import { HalamanMasuk, ProgresNavigasi } from "@/components/kantor/gerak";
import { WadahKabar } from "@/components/kantor/kabar";
import { jumlahAntrean } from "@/lib/server/antrean";
import { konteksKantor, menuUntuk } from "@/lib/server/kantor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel Kantor — PT. Magflow Elektrindo Persada", robots: { index: false } };

export default async function LayoutKantor({ children }: { children: React.ReactNode }) {
  const ctx = await konteksKantor();
  const antrean = await jumlahAntrean(ctx);
  const menu = menuUntuk(ctx).map(({ id, label, href, sub }) => ({ id, label, href, sub: sub?.map(({ label, href }) => ({ label, href })) }));
  return (
    <div className="min-h-dvh bg-latar">
      <Suspense fallback={null}>
        <ProgresNavigasi />
      </Suspense>
      <Suspense fallback={<div className="h-14 border-b border-garis bg-kartu md:ml-[248px] md:h-16" />}>
        <NavKantor menu={menu} nama={ctx.pegawai.nama} jabatan={ctx.pegawai.jabatan} antrean={antrean} />
      </Suspense>
      <div className="md:ml-[248px]">
        <main className="mx-auto max-w-7xl px-4 pt-5 pb-[calc(88px+env(safe-area-inset-bottom))] sm:px-6 sm:pt-7 md:pb-10 lg:px-8">
          <HalamanMasuk>{children}</HalamanMasuk>
        </main>
      </div>
      <WadahKabar />
    </div>
  );
}
