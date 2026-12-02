import { SinkronCloudOtomatis } from "@/components/sinkron-cloud";

/** Kerangka aplikasi HP teknisi dan site lead: satu kolom, lebar HP. */
export default function LayoutHp({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[480px] bg-latar pb-[env(safe-area-inset-bottom)]">
      <SinkronCloudOtomatis />
      {children}
    </div>
  );
}
