"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Logo, MagflowBrandLockup } from "@/components/logo";
import { TombolKeluar } from "@/components/web/tombol-keluar";
import { JALUR_IKON } from "@/lib/ikon-kantor";
import { Palet, bukaPalet } from "@/components/kantor/palet";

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

function Ikon({ id, className = "size-4" }: { id: string; className?: string }) {
  const d = JALUR_IKON[id];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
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

const SLOT_HP = 5;

export function NavKantor({ menu, nama, jabatan, antrean }: { menu: MenuNav[]; nama: string; jabatan: string | null; antrean: number }) {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  const [lembarMounted, setLembarMounted] = useState(false);
  const [lembarVisible, setLembarVisible] = useState(false);
  const tutupRef = useRef<HTMLButtonElement>(null);

  function bukaLembar() {
    setLembarMounted(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setLembarVisible(true));
    });
  }

  function tutupLembar() {
    setLembarVisible(false);
    window.setTimeout(() => setLembarMounted(false), 160);
  }

  const aktif =
    menu.find((m) => m.sub?.some((s) => s.href.split("?")[0] === pathname)) ??
    [...menu].sort((a, b) => b.href.length - a.href.length).find((m) => pathname === m.href || (m.href !== "/kantor" && pathname.startsWith(m.href.split("?")[0])));

  const perluLainnya = menu.length > SLOT_HP;
  const utamaHp = perluLainnya ? menu.slice(0, SLOT_HP - 1) : menu;
  const sisaHp = perluLainnya ? menu.slice(SLOT_HP - 1) : [];
  const aktifDiSisa = sisaHp.some((m) => m.id === aktif?.id);

  useEffect(() => {
    setLembarVisible(false);
    setLembarMounted(false);
  }, [pathname, tab]);

  useEffect(() => {
    if (!lembarMounted) return;
    const awal = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    tutupRef.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && tutupLembar();
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = awal;
      window.removeEventListener("keydown", esc);
    };
  }, [lembarMounted]);

  const lencanaAntrean = (id: string, kelas: string) =>
    id === "hari-ini" && antrean > 0 ? (
      <span className={`rounded-[3px] bg-[#E2E6EE] px-1.5 py-0.5 text-[11px] leading-none font-medium text-[#0F172A] tabular-nums ${kelas}`}>
        {antrean > 99 ? "99+" : antrean}
      </span>
    ) : null;

  const subPersis = (s: { href: string }) =>
    cocokHref(s.href, pathname, tab) || (s.href.split("?")[0] === pathname && !s.href.includes("?") && !tab);
  const subTerpilih =
    aktif?.sub?.find(subPersis) ??
    aktif?.sub
      ?.filter((s) => !s.href.includes("?") && pathname.startsWith(`${s.href}/`))
      .sort((a, b) => b.href.length - a.href.length)[0];
  const subAktif = (s: { href: string }) => s === subTerpilih;
  const judulSub = subTerpilih?.label;

  return (
    <>
      {/* Sidebar netral tenang (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[228px] flex-col border-r border-garis bg-[#F4F5F8] text-teks md:flex">
        <Link
          href="/kantor"
          prefetch={false}
          className="flex h-[52px] shrink-0 items-center border-b border-garis px-4"
          aria-label="Panel Kantor PT. Magflow Elektrindo Persada"
        >
          <MagflowBrandLockup mode="original" size="compact" />
        </Link>

        <nav aria-label="Menu utama" className="flex-1 overflow-y-auto overscroll-contain px-2.5 py-3">
          <ul className="space-y-0.5">
            {menu.map((m) => {
              const ini = aktif?.id === m.id;
              const punyaSub = m.sub && m.sub.length > 1;
              return (
                <li key={m.id}>
                  <Link
                    prefetch={false}
                    href={m.href}
                    aria-current={ini && !punyaSub ? "page" : undefined}
                    className={`group flex items-center gap-2.5 rounded-tombol px-2.5 py-1.5 text-[13.5px] transition-colors duration-120 ${
                      ini
                        ? "bg-kartu font-medium text-teks shadow-[0_1px_2px_rgba(15,23,42,0.04)] ring-1 ring-kartu-garis"
                        : "text-teks-2 hover:bg-[#E9ECF2]/75 hover:text-teks"
                    }`}
                  >
                    <Ikon id={m.id} className={`size-4 shrink-0 ${ini ? "text-aksen" : "text-samar group-hover:text-teks-2"}`} />
                    <span className="flex-1 truncate">{m.label}</span>
                    {lencanaAntrean(m.id, "")}
                  </Link>
                  {ini && punyaSub && (
                    <ul className="mt-1 mb-1.5 ml-[17px] space-y-0.5 border-l border-[#CBD5E1] pl-2.5">
                      {m.sub!.map((s) => {
                        const a = subAktif(s);
                        return (
                          <li key={s.href}>
                            <Link
                              prefetch={false}
                              href={s.href}
                              scroll={false}
                              aria-current={a ? "page" : undefined}
                              className={`block rounded-tombol px-2 py-1 text-[12.5px] transition-colors duration-120 ${
                                a ? "font-medium text-aksen" : "text-samar hover:text-teks"
                              }`}
                            >
                              {s.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="shrink-0 border-t border-garis px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-tombol bg-[#E2E6EE] text-[11px] font-semibold text-teks-2">
                {inisial(nama)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] leading-tight font-medium text-teks">{nama}</p>
                {jabatan && <p className="truncate text-[11px] leading-tight text-samar">{jabatan}</p>}
              </div>
            </div>
            <TombolKeluar className="shrink-0 rounded-tombol px-2 py-1 text-[12px]" />
          </div>
        </div>
      </aside>

      {/* Bilah atas ringkas */}
      <header className="sticky top-0 z-30 border-b border-garis bg-kartu md:ml-[228px]">
        <div className="flex h-[52px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link href="/kantor" prefetch={false} className="shrink-0 md:hidden" aria-label="Panel Kantor, halaman Hari ini">
              <Logo className="h-5 w-auto" />
            </Link>
            <nav aria-label="Lokasi" className="flex min-w-0 items-center gap-1.5 text-[13.5px]">
              {aktif && (
                <span className={`truncate ${judulSub ? "text-samar" : "font-medium text-teks"}`}>{aktif.label}</span>
              )}
              {judulSub && judulSub !== aktif?.label && (
                <>
                  <span aria-hidden="true" className="text-samar/60">/</span>
                  <span className="truncate font-medium text-teks">{judulSub}</span>
                </>
              )}
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={bukaPalet}
              aria-label="Cari (Ctrl+K)"
              className="flex h-8 items-center gap-2 rounded-tombol border border-garis bg-latar/80 px-2.5 text-[12.5px] text-samar transition-colors duration-120 hover:border-[#CBD5E1] hover:bg-kartu hover:text-teks md:w-56"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5 shrink-0">
                <path d="M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
              </svg>
              <span className="hidden flex-1 text-left md:inline">Cari…</span>
              <kbd className="hidden rounded-[3px] border border-garis bg-kartu px-1.5 py-0.5 font-sans text-[10.5px] text-samar md:inline">Ctrl K</kbd>
            </button>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`Akun ${nama}${jabatan ? `, ${jabatan}` : ""}. Buka menu akun`}
              onClick={bukaLembar}
              className="grid size-8 shrink-0 place-items-center rounded-tombol border border-garis bg-latar text-[11.5px] font-semibold text-teks md:hidden"
            >
              {inisial(nama)}
            </button>
          </div>
        </div>
        {aktif?.sub && aktif.sub.length > 1 && (
          <div className="border-t border-garis bg-[#FAFBFD] md:hidden">
            <ul className="geser-pudar flex gap-1 overflow-x-auto px-3 py-1.5">
              {aktif.sub.map((s) => {
                const ini = subAktif(s);
                return (
                  <li key={s.href} className="shrink-0">
                    <Link
                      prefetch={false}
                      href={s.href}
                      scroll={false}
                      aria-current={ini ? "page" : undefined}
                      className={`block rounded-tombol px-2.5 py-1.5 text-[12.5px] whitespace-nowrap transition-colors ${
                        ini ? "bg-kartu font-medium text-aksen ring-1 ring-kartu-garis" : "text-teks-2 hover:text-teks"
                      }`}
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

      <Palet menu={menu} />

      {/* Tab bar bawah (ponsel) */}
      <nav
        aria-label="Menu utama"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-garis bg-kartu pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${utamaHp.length + (perluLainnya ? 1 : 0)}, minmax(0, 1fr))` }}>
          {utamaHp.map((m) => {
            const ini = aktif?.id === m.id;
            return (
              <li key={m.id}>
                <Link
                  prefetch={false}
                  href={m.href}
                  aria-current={ini ? "page" : undefined}
                  className={`relative flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
                    ini ? "font-medium text-aksen" : "text-teks-2"
                  }`}
                >
                  {ini && <span className="absolute inset-x-4 top-0 h-[2px] bg-aksen" aria-hidden="true" />}
                  <Ikon id={m.id} className="size-5" />
                  <span className="max-w-full truncate px-1">{m.label}</span>
                  {lencanaAntrean(m.id, "absolute top-1.5 left-1/2 ml-2")}
                </Link>
              </li>
            );
          })}
          {perluLainnya && (
            <li>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={lembarVisible}
                onClick={bukaLembar}
                className={`relative flex h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
                  aktifDiSisa ? "font-medium text-aksen" : "text-teks-2"
                }`}
              >
                {aktifDiSisa && <span className="absolute inset-x-4 top-0 h-[2px] bg-aksen" aria-hidden="true" />}
                <Ikon id="lainnya" className="size-5" />
                <span>Lainnya</span>
              </button>
            </li>
          )}
        </ul>
      </nav>

      {/* Lembar "Lainnya" (ponsel) */}
      {lembarMounted && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label={sisaHp.length ? "Menu lainnya dan akun" : "Akun"}>
          <button
            type="button"
            aria-label="Tutup menu"
            data-state={lembarVisible ? "open" : "closed"}
            className="lembar-latar absolute inset-0 bg-[#0F172A]/40"
            onClick={tutupLembar}
          />
          <div
            data-state={lembarVisible ? "open" : "closed"}
            className="lembar-naik absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto overscroll-contain border-t border-garis bg-kartu pb-[calc(env(safe-area-inset-bottom)+12px)] shadow-xl"
          >
            <div className="flex items-center gap-3 border-b border-garis px-4 py-3.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-tombol bg-[#E2E6EE] text-label font-semibold text-teks-2">
                {inisial(nama)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-label font-medium text-teks">{nama}</p>
                {jabatan && <p className="truncate text-[12px] text-samar">{jabatan}</p>}
              </div>
              <button
                ref={tutupRef}
                type="button"
                onClick={tutupLembar}
                className="rounded-tombol border border-garis px-3 py-1.5 text-label text-teks-2 hover:bg-latar"
              >
                Tutup
              </button>
            </div>
            {sisaHp.length > 0 && (
              <ul className="grid grid-cols-3 gap-2 p-4">
                {sisaHp.map((m) => {
                  const ini = aktif?.id === m.id;
                  return (
                    <li key={m.id}>
                      <Link
                        prefetch={false}
                        href={m.href}
                        aria-current={ini ? "page" : undefined}
                        className={`flex h-18 flex-col items-center justify-center gap-1.5 rounded-tombol border text-[12px] transition-colors ${
                          ini
                            ? "border-aksen/40 bg-[#EFF6FF] font-medium text-aksen"
                            : "border-garis bg-latar text-teks active:bg-garis"
                        }`}
                      >
                        <Ikon id={m.id} className="size-5" />
                        {m.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            {sisaHp.some((m) => m.sub && m.sub.length > 1) && (
              <div className="border-t border-garis px-4 pt-3">
                {sisaHp
                  .filter((m) => m.sub && m.sub.length > 1)
                  .map((m) => (
                    <div key={m.id} className="py-2">
                      <p className="text-[12px] font-medium text-samar">{m.label}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {m.sub!.map((s) => (
                          <Link
                            key={s.href}
                            href={s.href}
                            prefetch={false}
                            className="rounded-tombol border border-garis bg-latar px-2.5 py-1.5 text-[12.5px] text-teks-2"
                          >
                            {s.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            )}
            <div className="px-4 pt-3">
              <TombolKeluar className="w-full rounded-tombol border border-garis bg-latar py-2.5 text-center" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
