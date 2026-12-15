import { Suspense } from "react";
import type { Metadata } from "next";
import { NavKantor } from "@/components/nav-kantor";
import { jumlahAntrean } from "@/lib/server/antrean";
import { konteksKantor, menuUntuk } from "@/lib/server/kantor";
import { ukur } from "@/lib/server/waktu"; // SEMENTARA-UKUR

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel Kantor — PT. Magflow Elektrindo Persada", robots: { index: false } };

export default async function LayoutKantor({ children }: { children: React.ReactNode }) {
  const ctx = await ukur("layout.konteks", konteksKantor()); // SEMENTARA-UKUR
  const antrean = await ukur("layout.antrean", jumlahAntrean(ctx)); // SEMENTARA-UKUR
  const menu = menuUntuk(ctx).map(({ id, label, href, sub }) => ({ id, label, href, sub: sub?.map(({ label, href }) => ({ label, href })) }));
  return (
    <div className="min-h-dvh bg-latar">
      <Suspense fallback={<div className="h-[105px] border-b border-garis bg-kartu" />}>
        <NavKantor menu={menu} nama={ctx.pegawai.nama} jabatan={ctx.pegawai.jabatan} antrean={antrean} />
      </Suspense>
      <main className="mx-auto max-w-6xl px-4 pt-5 pb-[calc(88px+env(safe-area-inset-bottom))] sm:px-5 sm:pt-8 md:pb-8">{children}</main>
    </div>
  );
}
