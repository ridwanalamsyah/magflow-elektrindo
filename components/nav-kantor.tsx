"use client";

import Link from "next/link";
import { TautanSiap } from "@/components/kantor/tautan-siap";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Logo } from "@/components/logo";
import { TombolKeluar } from "@/components/web/tombol-keluar";
import { JALUR_IKON } from "@/lib/ikon-kantor";
import { PilihBagian } from "@/components/kantor/pilih-bagian";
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
/** Yang paling sering dibuka didahulukan di tab bar ponsel; sisanya ada di "Lainnya". */
const URUTAN_HP = ["hari-ini", "proyek", "tim", "keuangan"];
const KET_MENU: Record<string, string> = {
  "hari-ini": "Yang menunggu keputusan",
  proyek: "Progres, jadwal, laporan",
  penjualan: "Prospek, penawaran, tender",
  layanan: "Tiket dan perawatan",
  keuangan: "Tagihan, PO, arus kas",
  gudang: "Barang, alat, kendaraan",
  k3: "Insiden, izin kerja, inspeksi",
  dokumen: "Arsip dan nomor surat",
  tim: "Karyawan, absensi, cuti, gaji",
  situs: "Isi halaman situs",
};

/**
 * Navigasi Panel Kantor: hanya menu sesuai peran (disusun di server).
 * Desktop: menu atas. Ponsel: tab bar bawah + lembar "Lainnya" agar semua menu terjangkau ibu jari.
 */
export function NavKantor({ menu, nama, jabatan, antrean }: { menu: MenuNav[]; nama: string; jabatan: string | null; antrean: number }) {
  const pathnameAsli = usePathname();
  const tabAsli = useSearchParams().get("tab");
  const [tujuanOptimis, setTujuanOptimis] = useState<{ pathname: string; tab: string | null } | null>(null);
  const [lembar, setLembar] = useState(false);
  const [aksiBuka, setAksiBuka] = useState(false);
  const [gulir, setGulir] = useState(false);
  const tutupRef = useRef<HTMLButtonElement>(null);
  const aksiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTujuanOptimis(null);
    setAksiBuka(false);
  }, [pathnameAsli, tabAsli]);

  // Bilah atas bening di atas foto, lalu putih begitu halaman digulir.
  useEffect(() => {
    const cek = () => setGulir(window.scrollY > 24);
    cek();
    window.addEventListener("scroll", cek, { passive: true });
    return () => window.removeEventListener("scroll", cek);
  }, []);

  useEffect(() => {
    if (!aksiBuka) return;
    const klikLuar = (e: MouseEvent) => {
      if (aksiRef.current && !aksiRef.current.contains(e.target as Node)) setAksiBuka(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAksiBuka(false);
    document.addEventListener("mousedown", klikLuar);
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", klikLuar);
      window.removeEventListener("keydown", esc);
    };
  }, [aksiBuka]);

  const pathname = tujuanOptimis?.pathname ?? pathnameAsli;
  const tab = tujuanOptimis ? tujuanOptimis.tab : tabAsli;

  const tandaiKlik = (href: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const [p, q] = href.split("?");
    const tBaru = q ? new URLSearchParams(q).get("tab") : null;
    if (p === pathnameAsli && (tBaru ?? null) === (tabAsli ?? null)) return;
    setTujuanOptimis({ pathname: p, tab: tBaru });
    setLembar(false);
  };

  const aktif =
    menu.find((m) => m.sub?.some((s) => s.href.split("?")[0] === pathname)) ??
    [...menu].sort((a, b) => b.href.length - a.href.length).find((m) => pathname === m.href || (m.href !== "/kantor" && pathname.startsWith(m.href.split("?")[0]))) ??
    // Halaman turunan submenu di luar jalur induknya (mis. /kantor/investor/[id] di bawah Keuangan).
    menu.find((m) => m.sub?.some((s) => pathname.startsWith(`${s.href.split("?")[0]}/`))) ??
    // Ringkasan mingguan dibuka dari halaman Hari ini.
    (pathname === "/kantor/mingguan" ? menu.find((m) => m.href === "/kantor") : undefined);

  const perluLainnya = menu.length > SLOT_HP;
  const urut = [...URUTAN_HP.map((id) => menu.find((m) => m.id === id)).filter((m): m is MenuNav => Boolean(m)), ...menu.filter((m) => !URUTAN_HP.includes(m.id))];
  const utamaHp = perluLainnya ? urut.slice(0, SLOT_HP - 1) : menu;
  const sisaHp = perluLainnya ? menu.filter((m) => !utamaHp.includes(m)) : [];
  const aktifDiSisa = sisaHp.some((m) => m.id === aktif?.id);

  // Tutup lembar saat pindah halaman; kunci gulir latar saat lembar terbuka.
  useEffect(() => setLembar(false), [pathnameAsli, tabAsli]);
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
      <span className={`rounded-[6px] bg-aksen px-1.5 text-[11px] leading-[18px] font-medium text-white tabular-nums ${kelas}`}>{antrean > 99 ? "99+" : antrean}</span>
    ) : null;

  // Sorotan menu sidebar yang meluncur ke menu aktif.
  const daftarRef = useRef<HTMLDivElement>(null);
  const [sorot, setSorot] = useState<{ y: number; h: number; siap: boolean } | null>(null);
  useLayoutEffect(() => {
    const el = daftarRef.current?.querySelector<HTMLElement>(`[data-menu="${aktif?.id ?? ""}"]`);
    if (!el) return setSorot(null);
    setSorot((s) => ({ y: el.offsetTop, h: el.offsetHeight, siap: s !== null }));
  }, [aktif?.id, pathname, tab]);

  const subPersis = (s: { href: string }) =>
    cocokHref(s.href, pathname, tab) || (s.href.split("?")[0] === pathname && !s.href.includes("?") && !tab);
  // Halaman turunan (mis. /kantor/tim/[id]) menyorot submenu induknya bila tak ada yang cocok persis.
  const subTerpilih =
    aktif?.sub?.find(subPersis) ??
    aktif?.sub
      ?.filter((s) => !s.href.includes("?") && (pathname === s.href || pathname.startsWith(`${s.href}/`)))
      .sort((a, b) => b.href.length - a.href.length)[0];
  const subAktif = (s: { href: string }) => s === subTerpilih;
  const judulSub = subTerpilih?.label;

  // Kelompokkan menu sidebar agar ringkas, terstruktur, dan tidak penuh sesak.
  const KELOMPOK_MENU: { judul: string; ids: string[] }[] = [
    { judul: "Utama", ids: ["hari-ini", "proyek", "penjualan", "layanan"] },
    { judul: "Operasional", ids: ["keuangan", "gudang", "k3", "dokumen"] },
    { judul: "Organisasi", ids: ["tim", "situs"] },
  ];
  const terkelompok = KELOMPOK_MENU.map((g) => ({
    judul: g.judul,
    items: g.ids.map((id) => menu.find((m) => m.id === id)).filter((m): m is MenuNav => Boolean(m)),
  })).filter((g) => g.items.length > 0);
  const idSudah = new Set(terkelompok.flatMap((g) => g.items.map((i) => i.id)));
  const sisaLain = menu.filter((m) => !idSudah.has(m.id));
  if (sisaLain.length > 0) terkelompok.push({ judul: "Lainnya", items: sisaLain });

  return (
    <>
      {/* Sidebar (desktop): putih bersih di atas kanvas cool-slate, biru hanya aksen tipis menu aktif */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-garis bg-kartu text-teks md:flex">
        <TautanSiap href="/kantor"  onClick={tandaiKlik("/kantor")} className="flex h-16 shrink-0 items-center gap-2.5 border-b border-garis px-5" title="Halaman Hari ini">
          <Logo className="h-5 w-auto shrink-0" />
          <span className="leading-tight">
            <span className="block text-[13px] font-semibold tracking-tight text-teks">Magflow Elektrindo</span>
            <span className="block text-[11px] text-samar">Panel Kantor</span>
          </span>
        </TautanSiap>
        <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-3 py-4">
          <div className="relative" ref={daftarRef}>
            {sorot && (
              <span
                aria-hidden
                className={`pointer-events-none absolute inset-x-0 top-0 rounded-lg bg-[#eef3fb] ${sorot.siap ? "sorot-menu" : ""}`}
                style={{ transform: `translateY(${sorot.y}px)`, height: sorot.h }}
              />
            )}
            <div className="space-y-5">
              {terkelompok.map((grup) => (
                <div key={grup.judul}>
                  <p className="px-3 pb-1.5 text-[10.5px] font-semibold tracking-wider text-samar uppercase">{grup.judul}</p>
                  <ul className="space-y-0.5">
                    {grup.items.map((m) => {
                      const ini = aktif?.id === m.id;
                      const punyaSub = m.sub && m.sub.length > 1;
                      return (
                        <li key={m.id}>
                          <TautanSiap
                            href={m.href}
                            onClick={tandaiKlik(m.href)}
                            data-menu={m.id}
                            aria-current={ini && !punyaSub ? "page" : undefined}
                            className={`group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-label transition-colors duration-150 ${
                              ini ? "font-semibold text-teks" : "text-teks-2 hover:bg-black/[0.04] hover:text-teks"
                            }`}
                          >
                            <Ikon id={m.id} className={`size-[18px] shrink-0 ${ini ? "text-aksen" : "text-samar group-hover:text-teks-2"}`} />
                            <span className="flex-1 truncate">{m.label}</span>
                            {lencanaAntrean(m.id, "")}
                            {punyaSub && (
                              <svg viewBox="0 0 20 20" aria-hidden className={`size-4 shrink-0 text-samar transition-transform duration-150 ${ini ? "rotate-90 text-aksen" : ""}`}>
                                <path d="M7.5 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                          </TautanSiap>
                          {ini && punyaSub && (
                            <ul className="bertahap mt-1 mb-1.5 ml-[20px] space-y-0.5 border-l border-garis pl-3">
                              {m.sub!.map((s) => {
                                const a = subAktif(s);
                                return (
                                  <li key={s.href}>
                                    <TautanSiap
                                      href={s.href}
                                      onClick={tandaiKlik(s.href)}
                                      scroll={false}
                                      aria-current={a ? "page" : undefined}
                                      className={`block rounded-md px-2.5 py-1.5 text-[12.5px] transition-colors duration-150 ${
                                        a ? "bg-latar font-medium text-teks" : "text-teks-2 hover:bg-latar/60 hover:text-teks"
                                      }`}
                                    >
                                      {s.label}
                                    </TautanSiap>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </nav>
        <div className="shrink-0 border-t border-garis p-3">
          <TautanSiap href="/kantor/akun"  title="Akun saya dan keamanan" className="flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-latar">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-latar text-[11.5px] font-semibold text-teks ring-1 ring-garis">{inisial(nama)}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-label font-medium text-teks">{nama}</p>
              <p className="truncate text-[11.5px] text-samar">{jabatan ? `${jabatan} · ` : ""}Akun saya</p>
            </div>
          </TautanSiap>
          <TombolKeluar className="mt-1 w-full rounded-lg px-3 py-1.5 text-left text-samar hover:bg-latar hover:text-teks" />
        </div>
      </aside>

      {/* Bilah atas */}
      <header data-bilah data-gulir={gulir ? "" : undefined} className="sticky top-0 z-30 border-b border-garis bg-kartu/90 backdrop-blur-md md:ml-[248px]">
        <div className="flex h-14 items-center justify-between gap-4 px-5 sm:px-6 md:h-16 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <TautanSiap href="/kantor"  onClick={tandaiKlik("/kantor")} className="bilah-logo shrink-0 md:hidden" title="Halaman Hari ini">
              <Logo className="h-6 w-auto" />
            </TautanSiap>
            {aktif?.sub && aktif.sub.length > 1 && (
              <PilihBagian ringkas judul={aktif.label} aktif={subTerpilih?.href} item={aktif.sub.map((x) => ({ id: x.href, label: x.label, href: x.href }))} className="md:hidden" />
            )}
            <nav aria-label="Lokasi" className={`${aktif?.sub && aktif.sub.length > 1 ? "hidden md:flex" : "flex"} min-w-0 items-center gap-1.5 text-label`}>
              <span className="hidden text-samar md:inline">Panel Kantor</span>
              {aktif && (
                <>
                  <span aria-hidden className="hidden text-garis md:inline">/</span>
                  <span className={`truncate ${judulSub ? (judulSub !== aktif.label ? "hidden text-samar md:inline" : "text-samar") : "font-semibold text-teks"}`}>{aktif.label}</span>
                </>
              )}
              {judulSub && judulSub !== aktif?.label && (
                <>
                  <span aria-hidden className="hidden text-garis md:inline">/</span>
                  <span className="truncate font-semibold text-teks">{judulSub}</span>
                </>
              )}
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={bukaPalet}
              aria-label="Cari apa saja… Ctrl K"
              className="bilah-cari group flex min-h-9 items-center gap-2 rounded-lg border border-garis bg-latar/60 px-2.5 py-1.5 text-label text-samar transition-colors hover:border-aksen/35 hover:bg-kartu hover:text-teks md:w-60 md:px-3"
            >
              <svg viewBox="0 0 24 24" aria-hidden className="size-[18px] shrink-0">
                <path d="M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
              </svg>
              <span className="hidden flex-1 text-left md:inline">Cari apa saja…</span>
              <kbd className="hidden rounded border border-garis bg-kartu px-1.5 font-sans text-[11px] md:inline">Ctrl K</kbd>
            </button>
            {menu.some((m) => ["proyek", "keuangan", "tim", "situs"].includes(m.id)) && (
              <div className="relative hidden sm:block" ref={aksiRef}>
                <button
                  type="button"
                  onClick={() => setAksiBuka((v) => !v)}
                  aria-expanded={aksiBuka}
                  aria-haspopup="menu"
                  className="bilah-baru inline-flex h-9 items-center gap-1.5 rounded-lg bg-aksen px-3 text-[13px] font-medium text-white transition hover:bg-[#0d3677] active:scale-[0.98]"
                >
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden className="size-3.5">
                    <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
                  </svg>
                  <span>Baru</span>
                </button>
                {aksiBuka && (
                  <div
                    role="menu"
                    className="absolute top-full right-0 z-50 mt-2 w-52 rounded-xl border border-garis bg-kartu p-1.5 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.2)]"
                  >
                    {[
                      { id: "proyek", label: "Proyek", href: "/kantor/proyek" },
                      { id: "invoice", label: "Invoice", href: "/kantor/keuangan/invoice" },
                      { id: "tim", label: "Pengumuman Tim", href: "/kantor/tim?tab=pengumuman" },
                      { id: "situs", label: "Edit Situs Web", href: "/kantor/situs" },
                    ]
                      .filter((it) => (it.id === "invoice" ? menu.some((m) => m.sub?.some((x) => x.href === "/kantor/keuangan")) : menu.some((m) => m.id === it.id)))
                      .map((it) => (
                        <Link
                          key={it.href}
                          href={it.href}
                          role="menuitem"
                          onClick={(e) => {
                            setAksiBuka(false);
                            tandaiKlik(it.href)(e);
                          }}
                          className="flex items-center justify-between rounded-lg px-3 py-2 text-[13px] text-teks-2 transition-colors hover:bg-latar hover:text-teks"
                        >
                          <span>{it.label}</span>
                          <span aria-hidden className="text-[11px] text-samar">→</span>
                        </Link>
                      ))}
                  </div>
                )}
              </div>
            )}
            {antrean > 0 && (
              <TautanSiap
                href="/kantor"
                onClick={tandaiKlik("/kantor")}
                className="bilah-antrean hidden items-center gap-1.5 text-[13px] font-medium text-peringatan underline-offset-4 transition-colors hover:underline sm:inline-flex"
              >
                <span className="tabular-nums font-semibold">{antrean}</span>
                menunggu keputusan
              </TautanSiap>
            )}
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`${inisial(nama)}, akun ${nama}${jabatan ? `, ${jabatan}` : ""}. Buka menu akun`}
              onClick={() => setLembar(true)}
              className="bilah-akun grid size-9 shrink-0 place-items-center rounded-full bg-aksen text-[12px] font-semibold text-white md:hidden"
            >
              {inisial(nama)}
            </button>
          </div>
        </div>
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
                <TautanSiap
                  href={m.href}
                  onClick={tandaiKlik(m.href)}
                  aria-current={ini ? "page" : undefined}
                  className={`relative flex h-15 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${ini ? "font-semibold text-aksen" : "text-teks-2"}`}
                >
                  <Ikon id={m.id} />
                  <span className="max-w-full truncate px-1">{m.label}</span>
                  {lencanaAntrean(m.id, "absolute top-1 left-1/2 ml-3")}
                </TautanSiap>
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
            <div className="mx-auto mt-2 h-1 w-10 rounded-[2px] bg-garis" aria-hidden />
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
            {sisaHp.length > 0 &&
              terkelompok
                .map((g) => ({ ...g, items: g.items.filter((m) => sisaHp.includes(m)) }))
                .filter((g) => g.items.length > 0)
                .map((g) => (
                  <div key={g.judul} className="px-5 pt-4">
                    <p className="text-[12px] text-samar">{g.judul}</p>
                    <ul className="divide-y divide-garis">
                      {g.items.map((m) => {
                        const ini = aktif?.id === m.id;
                        return (
                          <li key={m.id}>
                            <TautanSiap  href={m.href} onClick={tandaiKlik(m.href)} aria-current={ini ? "page" : undefined} className="flex min-h-[60px] items-center gap-3.5 py-2 active:opacity-60">
                              <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${ini ? "bg-aksen text-white" : "bg-[#eef3fb] text-aksen"}`}>
                                <Ikon id={m.id} />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-isi font-semibold text-teks">{m.label}</span>
                                {KET_MENU[m.id] && <span className="block truncate text-label text-samar">{KET_MENU[m.id]}</span>}
                              </span>
                              <svg viewBox="0 0 20 20" aria-hidden className="size-4 shrink-0 text-samar">
                                <path d="M7.5 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </TautanSiap>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
            <div className="space-y-2 px-5 pt-3">
              <Link href="/kantor/akun" className="block w-full rounded-xl bg-latar py-3 text-center text-isi text-teks">
                Akun saya & keamanan
              </Link>
              <TombolKeluar className="w-full rounded-xl bg-latar py-3 text-center" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
