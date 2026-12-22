"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { JALUR_IKON } from "@/lib/ikon-kantor";

export interface BagianPortal {
  id: string;
  label: string;
  ikon: string;
  jumlah?: number;
  /** Tab ponsel tempat bagian ini berada. */
  tab: string;
}
export interface TabPortal {
  id: string;
  label: string;
  ikon: string;
  jumlah?: number;
}

/** Ikon bagian portal: memakai ikon menu kantor ditambah beberapa khusus portal. */
const IKON_TAMBAHAN: Record<string, string> = {
  ttd: "M4 20h16M6 16l9.5-9.5a2.1 2.1 0 013 3L9 19H6v-3z",
  surya: "M12 3v2M12 19v2M5 12H3M21 12h-2M6.3 6.3L4.9 4.9M19.1 19.1l-1.4-1.4M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4M12 16a4 4 0 100-8 4 4 0 000 8z",
  lapangan: "M12 21s-7-6.2-7-11.5A7 7 0 0112 2.5a7 7 0 017 7C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
};

export function IkonPortal({ nama, className = "size-[18px]" }: { nama: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d={IKON_TAMBAHAN[nama] ?? JALUR_IKON[nama] ?? JALUR_IKON.lainnya} />
    </svg>
  );
}

const Jumlah = ({ n, className = "" }: { n?: number; className?: string }) =>
  n ? <span className={`rounded-[6px] bg-logo-merah px-1.5 text-[11px] leading-[18px] font-semibold text-white tabular-nums ${className}`}>{n}</span> : null;

/**
 * Kerangka isi Portal Klien. Desktop: menu di kiri mengikuti gulir satu halaman panjang.
 * Ponsel: menu bawah, tiap tab hanya menampilkan isinya sendiri (aturan `[data-portal]` di globals.css).
 */
export function IsiPortal({ bagian, tab, children }: { bagian: BagianPortal[]; tab: TabPortal[]; children: React.ReactNode }) {
  const [aktif, setAktif] = useState(bagian[0]?.id);
  const [tabAktif, setTabAktif] = useState(tab[0]?.id);
  const daftar = useRef<HTMLUListElement>(null);
  const [sorot, setSorot] = useState<{ y: number; h: number; siap: boolean } | null>(null);

  const buka = useCallback(
    (id: string, halus = true) => {
      const b = bagian.find((x) => x.id === id);
      if (!b) return;
      setAktif(id);
      setTabAktif(b.tab);
      // Tunggu tab tampil dulu, baru gulir ke bagiannya.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const kurangi = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          document.getElementById(id)?.scrollIntoView({ behavior: halus && !kurangi ? "smooth" : "auto", block: "start" });
        }),
      );
    },
    [bagian],
  );

  // Tautan dari pemberitahuan (mis. #tagihan) langsung membuka tab yang tepat.
  useEffect(() => {
    const dariHash = () => location.hash && buka(location.hash.slice(1), false);
    dariHash();
    window.addEventListener("hashchange", dariHash);
    return () => window.removeEventListener("hashchange", dariHash);
  }, [buka]);

  useEffect(() => {
    const el = bagian.map((b) => document.getElementById(b.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (masuk) => {
        const terlihat = masuk.filter((m) => m.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (terlihat[0]) setAktif(terlihat[0].target.id);
      },
      { rootMargin: "-120px 0px -55% 0px" },
    );
    el.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [bagian]);

  useLayoutEffect(() => {
    const el = daftar.current?.querySelector<HTMLElement>(`[data-bagian="${aktif}"]`);
    if (el) setSorot((s) => ({ y: el.offsetTop, h: el.offsetHeight, siap: s !== null }));
  }, [aktif]);

  return (
    <div className="lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-8">
      <nav aria-label="Bagian portal" className="sticky top-24 hidden self-start lg:block">
        <ul ref={daftar} className="relative space-y-0.5">
          {sorot && (
            <span
              aria-hidden
              className={`pointer-events-none absolute inset-x-0 top-0 rounded-lg bg-kartu ring-1 ring-kartu-garis ${sorot.siap ? "sorot-menu" : ""}`}
              style={{ transform: `translateY(${sorot.y}px)`, height: sorot.h }}
            />
          )}
          {bagian.map((b) => {
            const ini = b.id === aktif;
            return (
              <li key={b.id}>
                <a
                  href={`#${b.id}`}
                  data-bagian={b.id}
                  onClick={(e) => {
                    e.preventDefault();
                    buka(b.id);
                    history.replaceState(null, "", `#${b.id}`);
                  }}
                  aria-current={ini ? "location" : undefined}
                  className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-label transition-colors ${ini ? "font-semibold text-teks" : "text-teks-2 hover:text-teks"}`}
                >
                  <IkonPortal nama={b.ikon} className={`size-[18px] shrink-0 ${ini ? "text-aksen" : "text-samar"}`} />
                  <span className="flex-1">{b.label}</span>
                  <Jumlah n={b.jumlah} />
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div data-portal={tabAktif} className="halaman-masuk min-w-0 space-y-5">
        {children}
      </div>

      <nav aria-label="Menu portal" className="fixed inset-x-0 bottom-0 z-40 border-t border-garis bg-kartu/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden">
        <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${tab.length}, minmax(0, 1fr))` }}>
          {tab.map((t) => {
            const ini = t.id === tabAktif;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  aria-current={ini ? "page" : undefined}
                  onClick={() => {
                    setTabAktif(t.id);
                    window.scrollTo({ top: 0 });
                    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
                  }}
                  className={`relative flex h-15 w-full flex-col items-center justify-center gap-1 text-[11px] transition-colors ${ini ? "font-semibold text-aksen" : "text-teks-2"}`}
                >
                  <IkonPortal nama={t.ikon} className="size-[21px]" />
                  <span className="max-w-full truncate px-1">{t.label}</span>
                  <Jumlah n={t.jumlah} className="absolute top-1 left-1/2 ml-2.5" />
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
