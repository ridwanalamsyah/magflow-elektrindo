"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

/** Pembungkus halaman operasional tanpa animasi page-load berulang. */
export function HalamanMasuk({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

/** Angka ditampilkan langsung dengan tabular-nums (tanpa efek odometer 900ms khas demo AI). */
export function Hitung({ teks }: { teks: string; durasi?: number }) {
  return <span className="tabular-nums">{teks}</span>;
}

/** Garis progres tipis di atas layar saat berpindah rute. */
export function ProgresNavigasi() {
  const pathname = usePathname();
  const cari = useSearchParams().toString();
  const [tahap, setTahap] = useState<"diam" | "jalan" | "selesai">("diam");

  useEffect(() => {
    const klik = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("/api/")) return;
      const tujuan = new URL(href, location.href);
      if (tujuan.pathname + tujuan.search === location.pathname + location.search) return;
      setTahap("jalan");
    };
    document.addEventListener("click", klik);
    return () => document.removeEventListener("click", klik);
  }, []);

  useEffect(() => {
    setTahap((t) => (t === "jalan" ? "selesai" : t));
    const id = setTimeout(() => setTahap((t) => (t === "selesai" ? "diam" : t)), 320);
    return () => clearTimeout(id);
  }, [pathname, cari]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px]">
      <div
        className="h-full bg-aksen"
        style={{
          width: tahap === "diam" ? "0%" : tahap === "jalan" ? "85%" : "100%",
          opacity: tahap === "selesai" || tahap === "diam" ? 0 : 1,
          transition:
            tahap === "jalan" ? "width 8s cubic-bezier(0.1, 0.7, 0.2, 1)" : tahap === "selesai" ? "width 160ms ease, opacity 220ms ease 120ms" : "none",
        }}
      />
    </div>
  );
}

/** Baris tab garis-bawah bersih ala perangkat kerja enterprise. */
export function TabGeser({ item, aktif }: { item: { id: string; label: string; href: string; jumlah?: number }[]; aktif: string }) {
  return (
    <nav aria-label="Bagian halaman" className="geser-pudar mb-5 overflow-x-auto border-b border-garis">
      <div className="flex w-max gap-5">
        {item.map((t) => {
          const ini = t.id === aktif;
          return (
            <Link
              prefetch={false}
              key={t.id}
              href={t.href}
              scroll={false}
              aria-current={ini ? "page" : undefined}
              className={`-mb-px inline-flex items-center gap-1.5 border-b-2 py-2.5 text-[13.5px] whitespace-nowrap transition-colors duration-120 ${
                ini
                  ? "border-aksen font-medium text-teks"
                  : "border-transparent text-samar hover:border-[#CBD5E1] hover:text-teks"
              }`}
            >
              <span>{t.label}</span>
              {t.jumlah ? (
                <span
                  className={`rounded-[3px] px-1.5 py-0.5 text-[11px] leading-none tabular-nums ${
                    ini ? "bg-[#EFF6FF] font-medium text-aksen" : "bg-latar text-samar"
                  }`}
                >
                  {t.jumlah}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
