import { WadahKabar } from "@/components/kantor/kabar";

/** Kerangka Portal Klien. Kepala halaman dirender oleh halaman (butuh nama pengguna dari server). */
export default function LayoutPortal({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-latar">
      {children}
      <WadahKabar />
    </div>
  );
}
