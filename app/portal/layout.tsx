import { LogoNama } from "@/components/logo";

/** Kerangka portal klien: hanya proyeknya sendiri, hanya baca kecuali tanda tangan. */
export default function LayoutPortal({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-latar">
      <header className="border-b border-garis bg-kartu px-6 py-3">
        <LogoNama />
      </header>
      {children}
    </div>
  );
}
