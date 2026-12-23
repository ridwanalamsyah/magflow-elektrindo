import { WadahKabar } from "@/components/kantor/kabar";

/** Kerangka Portal Investor. Kepala halaman dirender oleh halaman. */
export default function LayoutInvestor({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-latar">
      {children}
      <WadahKabar />
    </div>
  );
}
