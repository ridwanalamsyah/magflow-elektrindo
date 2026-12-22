"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { GeserKeAktif } from "@/components/kantor/gerak";
import { JALUR_IKON } from "@/lib/ikon-kantor";

export interface BagianPortal {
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

/** Menu bagian Portal Klien: sidebar di desktop, deretan chip lengket di ponsel. Bagian aktif mengikuti gulir. */
export function NavPortal({ bagian }: { bagian: BagianPortal[] }) {
  const [aktif, setAktif] = useState(bagian[0]?.id);
  const chip = useRef<HTMLDivElement>(null);
  const daftar = useRef<HTMLUListElement>(null);
  const [sorot, setSorot] = useState<{ y: number; h: number; siap: boolean } | null>(null);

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
    chip.current?.querySelector<HTMLElement>(`[data-chip="${aktif}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [aktif]);

  const pergi = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setAktif(id);
    document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <>
      <nav aria-label="Bagian portal" className="sticky top-24 hidden self-start lg:block">
        <ul ref={daftar} className="relative space-y-0.5">
          {sorot && (
            <span
              aria-hidden
              className={`pointer-events-none absolute inset-x-0 top-0 rounded-lg bg-aksen/[0.08] ${sorot.siap ? "sorot-menu" : ""}`}
              style={{ transform: `translateY(${sorot.y}px)`, height: sorot.h }}
            >
              <span className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r-full bg-aksen" />
            </span>
          )}
          {bagian.map((b) => {
            const ini = b.id === aktif;
            return (
              <li key={b.id}>
                <a
                  href={`#${b.id}`}
                  data-bagian={b.id}
                  onClick={pergi(b.id)}
                  aria-current={ini ? "location" : undefined}
                  className={`relative flex items-center gap-3 rounded-lg px-3 py-2 text-label transition-colors ${ini ? "font-semibold text-aksen" : "text-teks-2 hover:bg-kartu hover:text-teks"}`}
                >
                  <IkonPortal nama={b.ikon} className={`size-[18px] shrink-0 ${ini ? "text-aksen" : "text-samar"}`} />
                  <span className="flex-1">{b.label}</span>
                  {b.jumlah ? (
                    <span className="rounded-[6px] bg-logo-merah px-1.5 text-[11px] leading-[18px] font-semibold text-white tabular-nums">{b.jumlah}</span>
                  ) : null}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="sticky top-[57px] z-20 -mx-4 mb-5 border-b border-garis bg-latar/95 backdrop-blur-md sm:-mx-6 lg:hidden">
        <div ref={chip} className="geser-pudar flex gap-5 overflow-x-auto px-4 sm:px-6">
          <GeserKeAktif aktif={aktif} />
          {bagian.map((b) => {
            const ini = b.id === aktif;
            return (
              <a
                key={b.id}
                href={`#${b.id}`}
                data-chip={b.id}
                onClick={pergi(b.id)}
                className={`-mb-px flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 text-label whitespace-nowrap transition-colors duration-200 ${
                  ini ? "border-aksen font-medium text-aksen" : "border-transparent text-teks-2"
                }`}
              >
                {b.label}
                {b.jumlah ? <span className="rounded-[6px] bg-logo-merah px-1.5 text-[11px] leading-[18px] font-semibold text-white">{b.jumlah}</span> : null}
              </a>
            );
          })}
        </div>
      </div>
    </>
  );
}
