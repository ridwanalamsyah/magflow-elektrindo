"use client";

import Link from "next/link";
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

/** Navigasi Panel Kantor: hanya menu sesuai peran (disusun di server). */
export function NavKantor({ menu, nama, jabatan, antrean }: { menu: MenuNav[]; nama: string; jabatan: string | null; antrean: number }) {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  const aktif =
    menu.find((m) => m.sub?.some((s) => s.href.split("?")[0] === pathname)) ??
    [...menu].sort((a, b) => b.href.length - a.href.length).find((m) => pathname === m.href || (m.href !== "/kantor" && pathname.startsWith(m.href.split("?")[0])));

  return (
    <header className="sticky top-0 z-40 border-b border-garis bg-kartu/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link href="/kantor" className="flex items-center gap-2.5" aria-label="Panel Kantor, halaman Hari ini">
          <Logo className="h-6 w-auto" />
          <span className="hidden text-label font-medium text-teks sm:inline">Panel Kantor</span>
        </Link>
        <div className="flex min-w-0 items-center gap-4">
          <span
            aria-label={`Masuk sebagai ${nama}${jabatan ? `, ${jabatan}` : ""}`}
            title={jabatan ? `${nama} · ${jabatan}` : nama}
            className="grid size-8 shrink-0 place-items-center rounded-full bg-aksen/10 text-[12px] font-semibold text-aksen md:hidden"
          >
            {nama.split(/\s+/).filter(Boolean).slice(0, 2).map((k) => k[0]?.toUpperCase()).join("")}
          </span>
          <div className="hidden min-w-0 text-right md:block">
            <p className="truncate text-label font-medium text-teks">{nama}</p>
            {jabatan && <p className="truncate text-[12px] text-samar">{jabatan}</p>}
          </div>
          <TombolKeluar />
        </div>
      </div>
      <nav aria-label="Menu utama" className="mx-auto max-w-6xl overflow-x-auto px-3">
        <ul className="flex w-max gap-1">
          {menu.map((m) => {
            const ini = aktif?.id === m.id;
            return (
              <li key={m.id}>
                <Link
                  href={m.href}
                  aria-current={ini ? "page" : undefined}
                  className={`relative flex items-center gap-1.5 px-3 py-2.5 text-label whitespace-nowrap transition-colors ${
                    ini ? "font-medium text-aksen" : "text-teks-2 hover:text-teks"
                  }`}
                >
                  {m.label}
                  {m.id === "hari-ini" && antrean > 0 && (
                    <span className="rounded-full bg-aksen px-1.5 text-[11px] leading-[18px] font-medium text-white tabular-nums">{antrean}</span>
                  )}
                  {ini && <span aria-hidden className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-aksen" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {aktif?.sub && aktif.sub.length > 1 && (
        <div className="border-t border-garis bg-latar/60">
          <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 py-1.5">
            {aktif.sub.map((s) => {
              const ini = cocokHref(s.href, pathname, tab) || (s.href.split("?")[0] === pathname && !s.href.includes("?") && !tab);
              return (
                <li key={s.href}>
                  <Link
                    href={s.href}
                    aria-current={ini ? "page" : undefined}
                    className={`block rounded-md px-3 py-1.5 text-label whitespace-nowrap ${ini ? "bg-kartu font-medium text-teks ring-1 ring-kartu-garis" : "text-teks-2 hover:text-teks"}`}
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
  );
}
