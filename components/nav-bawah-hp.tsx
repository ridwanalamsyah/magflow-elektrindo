"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TAB_BAWAH = [
  { href: "/beranda", label: "Beranda", ikon: "beranda" },
  { href: "/laporan", label: "Laporan", ikon: "laporan" },
  { href: "/k3", label: "K3", ikon: "k3" },
  { href: "/menu", label: "Lainnya", ikon: "lainnya" },
] as const;

function IkonNav({ jenis, aktif }: { jenis: (typeof TAB_BAWAH)[number]["ikon"]; aktif: boolean }) {
  const cls = `h-5 w-5 ${aktif ? "text-aksen" : "text-samar"}`;
  if (jenis === "beranda") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    );
  }
  if (jenis === "laporan") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6M8 13h8M8 17h6" />
      </svg>
    );
  }
  if (jenis === "k3") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      </svg>
    );
  }
  return (
    <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
    </svg>
  );
}

/** Navigasi bawah 4 tab mengikuti kanvas hal-02 dengan indikator geser halus (ui-moments). */
export function NavBawahHp() {
  const pathname = usePathname();
  const idxAktif = Math.max(
    0,
    TAB_BAWAH.findIndex((t) => pathname === t.href || pathname.startsWith(`${t.href}/`)),
  );
  return (
    <nav
      aria-label="Navigasi utama HP"
      className="fixed right-0 bottom-0 left-0 z-20 mx-auto max-w-[480px] border-t border-garis bg-kartu/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div className="relative grid grid-cols-4">
        <span
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 h-[2px] bg-aksen transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ width: "25%", transform: `translateX(${idxAktif * 100}%)` }}
        />
        {TAB_BAWAH.map((t) => {
          const aktif = pathname === t.href || pathname.startsWith(`${t.href}/`);
          return (
            <Link
              key={t.href}
              href={t.href}
              className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 py-1.5 transition-transform duration-150 active:scale-95"
            >
              <IkonNav jenis={t.ikon} aktif={aktif} />
              <span
                className={`text-[11px] font-medium transition-colors duration-200 ${
                  aktif ? "text-aksen" : "text-samar"
                }`}
              >
                {t.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
