import { Suspense } from "react";
import type { Metadata } from "next";
import { NavKantor } from "@/components/nav-kantor";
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
      <Suspense fallback={<div className="h-[105px] border-b border-garis bg-kartu" />}>
        <NavKantor menu={menu} nama={ctx.pegawai.nama} jabatan={ctx.pegawai.jabatan} antrean={antrean} />
      </Suspense>
      <main className="mx-auto max-w-6xl px-5 py-6 sm:py-8">{children}</main>
    </div>
  );
}
