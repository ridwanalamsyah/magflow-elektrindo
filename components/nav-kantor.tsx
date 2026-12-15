"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Logo } from "@/components/logo";
import { TombolKeluar } from "@/components/web/tombol-keluar";

export interface MenuNav {
  id: string;
  label: string;
  href: string;
  sub?: { label: string; href: string }[];
}

function cocokHref(href: string, pathname: string, tab: string | null) {
  const [p, q] = href.split("?");
  const tabHref = q ? new URLSearchParams(q).get("tab") : null;
  return p === pathname && (tabHref ?? null) === (tab ?? null);
}

/** Ikon garis 24px untuk tiap menu; menu tanpa ikon memakai titik. */
const JALUR_IKON: Record<string, string> = {
  "hari-ini": "M4 12l2-2m0 0l6-6 6 6M6 10v9a1 1 0 001 1h3v-5h4v5h3a1 1 0 001-1v-9",
  proyek: "M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z",
  tim: "M16 19v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 10a3 3 0 100-6 3 3 0 000 6zM21 19v-1a4 4 0 00-3-3.87M15.5 4.13a3 3 0 010 5.74",
  keuangan: "M3 7h18v10H3zM3 10h18M7 14h3",
  penjualan: "M4 19V9M10 19V5M16 19v-7M22 19H2",
  layanan: "M4 13a8 8 0 0116 0v4a2 2 0 01-2 2h-1v-6h3M4 13v4a2 2 0 002 2h1v-6H4",
  gudang: "M3 9l9-5 9 5v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9zM8 20v-7h8v7",
  k3: "M12 3l8 3v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3zM9 12l2 2 4-4",
  dokumen: "M7 3h7l5 5v12a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM14 3v5h5M9 13h6M9 17h6",
  lainnya: "M4 6h16M4 12h16M4 18h16",
};

function Ikon({ id, className = "size-[22px]" }: { id: string; className?: string }) {
  const d = JALUR_IKON[id];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      {d ? <path d={d} /> : <circle cx="12" cy="12" r="3" />}
    </svg>
  );
}

function inisial(nama: string) {
  return nama
    .split(/\s+/)
    .filter((k) => /^[A-Za-z0-9]/.test(k))
    .slice(0, 2)
    .map((k) => k[0].toUpperCase())
    .join("");
}

/** Jumlah slot tab bar bawah di ponsel (termasuk "Lainnya" bila menu lebih banyak). */
const SLOT_HP = 5;

/**
 * Navigasi Panel Kantor: hanya menu sesuai peran (disusun di server).
 * Desktop: menu atas. Ponsel: tab bar bawah + lembar "Lainnya" agar semua menu terjangkau ibu jari.
 */
export function NavKantor({ menu, nama, jabatan, antrean }: { menu: MenuNav[]; nama: string; jabatan: string | null; antrean: number }) {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  const [lembar, setLembar] = useState(false);
  const tutupRef = useRef<HTMLButtonElement>(null);

  const aktif =
    menu.find((m) => m.sub?.some((s) => s.href.split("?")[0] === pathname)) ??
    [...menu].sort((a, b) => b.href.length - a.href.length).find((m) => pathname === m.href || (m.href !== "/kantor" && pathname.startsWith(m.href.split("?")[0])));

  const perluLainnya = menu.length > SLOT_HP;
  const utamaHp = perluLainnya ? menu.slice(0, SLOT_HP - 1) : menu;
  const sisaHp = perluLainnya ? menu.slice(SLOT_HP - 1) : [];
  const aktifDiSisa = sisaHp.some((m) => m.id === aktif?.id);

  // Tutup lembar saat pindah halaman; kunci gulir latar saat lembar terbuka.
  useEffect(() => setLembar(false), [pathname, tab]);
  useEffect(() => {
    if (!lembar) return;
    const awal = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    tutupRef.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setLembar(false);
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = awal;
      window.removeEventListener("keydown", esc);
    };
  }, [lembar]);

  const lencanaAntrean = (id: string, kelas: string) =>
    id === "hari-ini" && antrean > 0 ? (
      <span className={`rounded-full bg-aksen px-1.5 text-[11px] leading-[18px] font-medium text-white tabular-nums ${kelas}`}>{antrean > 99 ? "99+" : antrean}</span>
    ) : null;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-garis bg-kartu/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <Link href="/kantor" prefetch={false} className="flex min-w-0 items-center gap-2.5" aria-label="Panel Kantor, halaman Hari ini">
            <Logo className="h-6 w-auto shrink-0" />
            <span className="hidden text-label font-medium text-teks sm:inline">Panel Kantor</span>
            {aktif && <span className="truncate text-label font-semibold text-teks md:hidden">{aktif.label}</span>}
          </Link>
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`Akun ${nama}${jabatan ? `, ${jabatan}` : ""}. Buka menu akun`}
              onClick={() => setLembar(true)}
              className="grid size-9 shrink-0 place-items-center rounded-full bg-aksen/10 text-[12px] font-semibold text-aksen md:hidden"
            >
              {inisial(nama)}
            </button>
            <div className="hidden min-w-0 text-right md:block">
              <p className="truncate text-label font-medium text-teks">{nama}</p>
              {jabatan && <p className="truncate text-[12px] text-samar">{jabatan}</p>}
            </div>
            <TombolKeluar className="hidden md:inline" />
          </div>
        </div>
        <nav aria-label="Menu utama" className="mx-auto hidden max-w-6xl overflow-x-auto px-3 md:block">
          <ul className="flex w-max gap-1">
            {menu.map((m) => {
              const ini = aktif?.id === m.id;
              return (
                <li key={m.id}>
                  <Link prefetch={false}
                    href={m.href}
                    aria-current={ini ? "page" : undefined}
                    className={`relative flex items-center gap-1.5 px-3 py-2.5 text-label whitespace-nowrap transition-colors ${
                      ini ? "font-medium text-aksen" : "text-teks-2 hover:text-teks"
                    }`}
                  >
                    {m.label}
                    {lencanaAntrean(m.id, "")}
                    {ini && <span aria-hidden className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-aksen" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        {aktif?.sub && aktif.sub.length > 1 && (
          <div className="border-t border-garis bg-latar/60">
            <ul className="geser-pudar mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 py-1.5">
              {aktif.sub.map((s) => {
                const ini = cocokHref(s.href, pathname, tab) || (s.href.split("?")[0] === pathname && !s.href.includes("?") && !tab);
                return (
                  <li key={s.href} className="shrink-0">
                    <Link prefetch={false}
                      href={s.href}
                      scroll={false}
                      aria-current={ini ? "page" : undefined}
                      className={`block rounded-md px-3 py-2 text-label whitespace-nowrap md:py-1.5 ${ini ? "bg-kartu font-medium text-teks ring-1 ring-kartu-garis" : "text-teks-2 hover:text-teks"}`}
                    >
                      {s.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </header>

      {/* Tab bar bawah (ponsel) */}
      <nav
        aria-label="Menu utama"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-garis bg-kartu/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
      >
        <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${utamaHp.length + (perluLainnya ? 1 : 0)}, minmax(0, 1fr))` }}>
          {utamaHp.map((m) => {
            const ini = aktif?.id === m.id;
            return (
              <li key={m.id}>
                <Link prefetch={false}
                  href={m.href}
                  aria-current={ini ? "page" : undefined}
                  className={`relative flex h-15 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${ini ? "font-semibold text-aksen" : "text-teks-2"}`}
                >
                  <Ikon id={m.id} />
                  <span className="max-w-full truncate px-1">{m.label}</span>
                  {lencanaAntrean(m.id, "absolute top-1.5 left-1/2 ml-1.5")}
                </Link>
              </li>
            );
          })}
          {perluLainnya && (
            <li>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={lembar}
                onClick={() => setLembar(true)}
                className={`flex h-15 w-full flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${aktifDiSisa ? "font-semibold text-aksen" : "text-teks-2"}`}
              >
                <Ikon id="lainnya" />
                <span>Lainnya</span>
              </button>
            </li>
          )}
        </ul>
      </nav>

      {/* Lembar "Lainnya" (ponsel) */}
      {lembar && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label={sisaHp.length ? "Menu lainnya dan akun" : "Akun"}>
          <button type="button" aria-label="Tutup menu" className="lembar-latar absolute inset-0 bg-black/40" onClick={() => setLembar(false)} />
          <div className="lembar-naik absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-kartu pb-[calc(env(safe-area-inset-bottom)+12px)] shadow-xl">
            <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-garis" aria-hidden />
            <div className="flex items-center gap-3 border-b border-garis px-5 py-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-aksen/10 text-label font-semibold text-aksen">{inisial(nama)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-label font-medium text-teks">{nama}</p>
                {jabatan && <p className="truncate text-[12px] text-samar">{jabatan}</p>}
              </div>
              <button ref={tutupRef} type="button" onClick={() => setLembar(false)} className="rounded-lg px-3 py-2 text-label text-teks-2 hover:bg-latar">
                Tutup
              </button>
            </div>
            {sisaHp.length > 0 && <ul className="grid grid-cols-3 gap-2 p-4">
              {sisaHp.map((m) => {
                const ini = aktif?.id === m.id;
                return (
                  <li key={m.id}>
                    <Link prefetch={false}
                      href={m.href}
                      aria-current={ini ? "page" : undefined}
                      className={`flex h-20 flex-col items-center justify-center gap-1.5 rounded-xl text-[12px] ring-1 transition-colors ${
                        ini ? "bg-aksen/10 font-semibold text-aksen ring-aksen/30" : "bg-latar text-teks ring-transparent active:bg-garis"
                      }`}
                    >
                      <Ikon id={m.id} className="size-6" />
                      {m.label}
                    </Link>
                  </li>
                );
              })}
            </ul>}
            {sisaHp.some((m) => m.sub && m.sub.length > 1) && (
              <div className="border-t border-garis px-5 pt-3">
                {sisaHp
                  .filter((m) => m.sub && m.sub.length > 1)
                  .map((m) => (
                    <div key={m.id} className="py-2">
                      <p className="text-[12px] font-medium text-samar">{m.label}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {m.sub!.map((s) => (
                          <Link key={s.href} href={s.href} prefetch={false} className="rounded-full bg-latar px-3 py-1.5 text-[13px] text-teks-2 active:bg-garis">
                            {s.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            )}
            <div className="px-5 pt-3">
              <TombolKeluar className="w-full rounded-xl bg-latar py-3 text-center" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
