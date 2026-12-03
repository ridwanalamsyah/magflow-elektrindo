import { Suspense } from "react";
import { NavKantor } from "@/components/nav-kantor";
import { SinkronCloudOtomatis } from "@/components/sinkron-cloud";

/** Kerangka web kantor (HR, finance, PM, HSE, direktur) sesuai kanvas hal-10 s.d. hal-41. */
export default function LayoutKantor({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-latar">
      <SinkronCloudOtomatis />
      <Suspense fallback={<div className="h-24 border-b border-garis bg-kartu" />}>
        <NavKantor />
      </Suspense>
      <div className="mx-auto max-w-6xl px-5 py-6">{children}</div>
    </div>
  );
}
