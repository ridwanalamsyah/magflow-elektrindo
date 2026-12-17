"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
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

function Ikon({ id, className = "size-[22px]" }: { id: string; className?: string }) {
  const d = JALUR_IKON[id];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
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

/**
 * Navigasi Panel Kantor: diselaraskan penuh dengan sistem arsitektural Deep Electrical Navy
 * PT. Magflow Elektrindo Persada (tanpa ping berkedip acak atau bounce berlebihan).
 */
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
    window.setTimeout(() => setLembarMounted(false), 180);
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
      <span className={`bg-[#15499A] px-1.5 py-0.5 text-[11px] leading-none font-semibold text-white tabular-nums ${kelas}`}>{antrean > 99 ? "99+" : antrean}</span>
    ) : null;

  const daftarRef = useRef<HTMLUListElement>(null);
  const [sorot, setSorot] = useState<{ y: number; h: number; siap: boolean } | null>(null);
  useLayoutEffect(() => {
    const el = daftarRef.current?.querySelector<HTMLElement>(`[data-menu="${aktif?.id ?? ""}"]`);
    if (!el) return setSorot(null);
    setSorot((s) => ({ y: el.offsetTop, h: el.offsetHeight, siap: s !== null }));
  }, [aktif?.id, pathname, tab]);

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
      {/* Sidebar Arsitektural Deep Electrical Navy (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-white/10 bg-[#0B1A33] text-white md:flex">
        <Link
          href="/kantor"
          prefetch={false}
          className="flex h-[58px] shrink-0 items-center border-b border-white/12 px-5"
          aria-label="Panel Kantor, halaman Hari ini"
        >
          <MagflowBrandLockup mode="navy-surface" size="compact" sublabel="PANEL KANTOR" />
        </Link>
        <nav aria-label="Menu utama" className="flex-1 overflow-y-auto overscroll-contain px-3 py-4">
          <p className="px-3 pb-2 text-[10.5px] font-semibold tracking-[0.14em] text-[#8AB8FF]/80 uppercase">Navigasi</p>
          <ul ref={daftarRef} className="relative space-y-0.5">
            {sorot && (
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 top-0 bg-[#15499A]/38 ${sorot.siap ? "sorot-menu" : ""}`}
                style={{ transform: `translateY(${sorot.y}px)`, height: sorot.h }}
              >
                <span className="absolute inset-y-0 left-0 w-[2.5px] bg-[#8AB8FF]" />
              </span>
            )}
            {menu.map((m) => {
              const ini = aktif?.id === m.id;
              const punyaSub = m.sub && m.sub.length > 1;
              return (
                <li key={m.id}>
                  <Link
                    prefetch={false}
                    href={m.href}
                    data-menu={m.id}
                    aria-current={ini && !punyaSub ? "page" : undefined}
                    className={`group relative flex items-center gap-3 px-3 py-2 text-label transition-colors duration-150 ${
                      ini ? "font-semibold text-white" : "text-white/70 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    <Ikon id={m.id} className={`size-[18px] shrink-0 transition-colors ${ini ? "text-[#8AB8FF]" : "text-white/50 group-hover:text-white/85"}`} />
                    <span className="flex-1 truncate">{m.label}</span>
                    {lencanaAntrean(m.id, "")}
                    {punyaSub && (
                      <svg viewBox="0 0 20 20" aria-hidden="true" className={`size-4 shrink-0 text-white/45 transition-transform duration-200 ${ini ? "rotate-90 text-[#8AB8FF]" : ""}`}>
                        <path d="M7.5 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </Link>
                  {ini && punyaSub && (
                    <ul className="mt-0.5 mb-1.5 ml-[20px] space-y-0.5 border-l border-white/15 pl-3">
                      {m.sub!.map((s) => {
                        const a = subAktif(s);
                        return (
                          <li key={s.href}>
                            <Link
                              prefetch={false}
                              href={s.href}
                              scroll={false}
                              aria-current={a ? "page" : undefined}
                              className={`block px-2.5 py-1.5 text-[12.5px] transition-colors duration-150 ${
                                a ? "bg-white/10 font-medium text-white" : "text-white/65 hover:text-white"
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
        <div className="shrink-0 border-t border-white/12 p-3">
          <div className="flex items-center gap-3 px-2 py-2">
            <span className="grid size-9 shrink-0 place-items-center border border-[#8AB8FF]/35 bg-[#15499A] text-[12px] font-semibold text-white">
              {inisial(nama)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-label font-medium text-white">{nama}</p>
              {jabatan && <p className="truncate text-[11.5px] text-white/60">{jabatan}</p>}
            </div>
          </div>
          <TombolKeluar className="mt-1 w-full px-3 py-2 text-left !text-white/70 transition-colors hover:bg-white/[0.07] hover:!text-white" />
        </div>
      </aside>

      {/* Bilah atas arsitektural (58px, selaras dengan situs utama) */}
      <header className="sticky top-0 z-30 border-b border-garis bg-kartu/95 backdrop-blur-md md:ml-[248px]">
        <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6 md:h-[58px] lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link href="/kantor" prefetch={false} className="shrink-0 md:hidden" aria-label="Panel Kantor, halaman Hari ini">
              <Logo className="h-6 w-auto" />
            </Link>
            <nav aria-label="Lokasi" className="flex min-w-0 items-center gap-1.5 text-label">
              <span className="hidden text-samar md:inline">Panel Kantor</span>
              {aktif && (
                <>
                  <span aria-hidden="true" className="hidden text-garis md:inline">/</span>
                  <span className={`truncate ${judulSub ? "text-samar" : "font-semibold text-teks"}`}>{aktif.label}</span>
                </>
              )}
              {judulSub && judulSub !== aktif?.label && (
                <>
                  <span aria-hidden="true" className="text-garis">/</span>
                  <span className="truncate font-semibold text-teks">{judulSub}</span>
                </>
              )}
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={bukaPalet}
              aria-label="Cari (Ctrl+K)"
              className="group flex min-h-[38px] items-center gap-2 rounded-tombol border border-garis bg-latar/60 px-2.5 py-1.5 text-label text-samar transition-[border-color,background-color,color,transform] duration-150 hover:border-aksen/40 hover:bg-kartu hover:text-teks active:scale-[0.98] md:w-64 md:px-3"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[17px] shrink-0">
                <path d="M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
              </svg>
              <span className="hidden flex-1 text-left md:inline">Cari halaman atau data…</span>
              <kbd className="hidden border border-garis bg-kartu px-1.5 py-0.5 font-sans text-[11px] text-samar md:inline">Ctrl K</kbd>
            </button>
            {antrean > 0 && (
              <Link
                href="/kantor"
                prefetch={false}
                className="hidden min-h-[38px] items-center gap-2 border border-peringatan/25 bg-[#FDF3E1] px-3 py-1.5 text-[12px] font-medium text-peringatan transition-colors hover:bg-[#FBE9C8] sm:inline-flex"
              >
                <span className="size-2 bg-peringatan" aria-hidden="true" />
                <span className="tabular-nums">{antrean} menunggu keputusan</span>
              </Link>
            )}
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`Akun ${nama}${jabatan ? `, ${jabatan}` : ""}. Buka menu akun`}
              onClick={bukaLembar}
              className="grid size-9 shrink-0 place-items-center bg-[#0B1A33] text-[12px] font-semibold text-white active:scale-[0.96] md:hidden"
            >
              {inisial(nama)}
            </button>
          </div>
        </div>
        {aktif?.sub && aktif.sub.length > 1 && (
          <div className="border-t border-garis bg-latar/70 md:hidden">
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
                      className={`block rounded-tombol px-3 py-2 text-label whitespace-nowrap transition-colors ${
                        ini ? "bg-[#0B1A33] font-medium text-white" : "text-teks-2 hover:text-teks"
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
        className="fixed inset-x-0 bottom-0 z-40 border-t border-garis bg-kartu/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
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
                  className={`relative flex h-15 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
                    ini ? "font-semibold text-aksen" : "text-teks-2"
                  }`}
                >
                  {ini && <span className="absolute inset-x-3 top-0 h-[2px] bg-aksen" aria-hidden="true" />}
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
                aria-expanded={lembarVisible}
                onClick={bukaLembar}
                className={`relative flex h-15 w-full flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
                  aktifDiSisa ? "font-semibold text-aksen" : "text-teks-2"
                }`}
              >
                {aktifDiSisa && <span className="absolute inset-x-3 top-0 h-[2px] bg-aksen" aria-hidden="true" />}
                <Ikon id="lainnya" />
                <span>Lainnya</span>
              </button>
            </li>
          )}
        </ul>
      </nav>

      {/* Lembar "Lainnya" (ponsel) dengan transisi masuk & keluar */}
      {lembarMounted && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label={sisaHp.length ? "Menu lainnya dan akun" : "Akun"}>
          <button
            type="button"
            aria-label="Tutup menu"
            data-state={lembarVisible ? "open" : "closed"}
            className="lembar-latar absolute inset-0 bg-[#07152B]/55"
            onClick={tutupLembar}
          />
          <div
            data-state={lembarVisible ? "open" : "closed"}
            className="lembar-naik absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto overscroll-contain border-t-2 border-aksen bg-kartu pb-[calc(env(safe-area-inset-bottom)+12px)] shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-garis bg-[#0B1A33] px-5 py-4 text-white">
              <span className="grid size-10 shrink-0 place-items-center border border-[#8AB8FF]/35 bg-[#15499A] text-label font-semibold text-white">
                {inisial(nama)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-label font-medium text-white">{nama}</p>
                {jabatan && <p className="truncate text-[12px] text-white/65">{jabatan}</p>}
              </div>
              <button
                ref={tutupRef}
                type="button"
                onClick={tutupLembar}
                className="min-h-[40px] border border-white/25 px-3 py-1.5 text-label text-white/85 transition-colors hover:bg-white/10"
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
                        className={`flex h-20 flex-col items-center justify-center gap-1.5 border text-[12px] transition-colors ${
                          ini
                            ? "border-aksen bg-[#EBF3FC] font-semibold text-aksen"
                            : "border-garis bg-latar text-teks active:bg-garis"
                        }`}
                      >
                        <Ikon id={m.id} className="size-6" />
                        {m.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            {sisaHp.some((m) => m.sub && m.sub.length > 1) && (
              <div className="border-t border-garis px-5 pt-3">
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
                            className="border border-garis bg-latar px-3 py-1.5 text-[13px] text-teks-2 active:bg-garis"
                          >
                            {s.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            )}
            <div className="px-5 pt-3">
              <TombolKeluar className="w-full border border-garis bg-latar py-3 text-center" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
