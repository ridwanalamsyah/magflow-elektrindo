"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { JALUR_IKON } from "@/lib/ikon-kantor";
import type { MenuNav } from "@/components/nav-kantor";

interface Hasil {
  jenis: string;
  judul: string;
  sub: string;
  href: string;
  ikon?: string;
}

const IKON_JENIS: Record<string, string> = { Karyawan: "tim", Proyek: "proyek", Tagihan: "keuangan" };

export function bukaPalet() {
  window.dispatchEvent(new Event("buka-palet"));
}

/** Pencarian cepat: Ctrl/⌘+K dari halaman mana pun. Menu dicari di perangkat, data dicari di server. */
export function Palet({ menu }: { menu: MenuNav[] }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [terbuka, setTerbuka] = useState(false);
  const [q, setQ] = useState("");
  const [data, setData] = useState<Hasil[]>([]);
  const [memuat, setMemuat] = useState(false);
  const [pilih, setPilih] = useState(0);
  const isian = useRef<HTMLInputElement>(null);
  const daftar = useRef<HTMLUListElement>(null);

  function bukaDialog() {
    setMounted(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setTerbuka(true));
    });
  }

  function tutupDialog() {
    setTerbuka(false);
    window.setTimeout(() => setMounted(false), 150);
  }

  useEffect(() => {
    const tombol = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (terbuka) tutupDialog();
        else bukaDialog();
      }
    };
    const dariLuar = () => bukaDialog();
    window.addEventListener("keydown", tombol);
    window.addEventListener("buka-palet", dariLuar);
    return () => {
      window.removeEventListener("keydown", tombol);
      window.removeEventListener("buka-palet", dariLuar);
    };
  }, [terbuka]);

  useEffect(() => {
    if (!mounted) return;
    setQ("");
    setData([]);
    setPilih(0);
    const awal = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => isian.current?.focus());
    return () => {
      document.body.style.overflow = awal;
    };
  }, [mounted]);

  useEffect(() => {
    const kata = q.trim();
    if (kata.length < 2) {
      setData([]);
      return;
    }
    const ac = new AbortController();
    setMemuat(true);
    const id = setTimeout(() => {
      fetch(`/api/kantor/cari?q=${encodeURIComponent(kata)}`, { signal: ac.signal })
        .then((r) => r.json())
        .then((j) => setData(j.ok ? j.data : []))
        .catch(() => {})
        .finally(() => setMemuat(false));
    }, 200);
    return () => {
      clearTimeout(id);
      ac.abort();
    };
  }, [q]);

  const halaman = useMemo<Hasil[]>(() => {
    const semua: Hasil[] = menu.flatMap((m) => [
      { jenis: "Halaman", judul: m.label, sub: "", href: m.href, ikon: m.id },
      ...(m.sub ?? []).filter((s) => s.label !== m.label).map((s) => ({ jenis: "Halaman", judul: s.label, sub: m.label, href: s.href, ikon: m.id })),
    ]);
    const kata = q.trim().toLowerCase();
    const unik = semua.filter((h, i) => semua.findIndex((x) => x.href === h.href) === i);
    return kata ? unik.filter((h) => `${h.judul} ${h.sub}`.toLowerCase().includes(kata)).slice(0, 6) : unik.slice(0, 8);
  }, [menu, q]);

  const hasil = [...halaman, ...data];
  useEffect(() => setPilih(0), [q, data.length]);
  useEffect(() => {
    daftar.current?.querySelector(`[data-i="${pilih}"]`)?.scrollIntoView({ block: "nearest" });
  }, [pilih]);

  const tuju = (h: Hasil) => {
    tutupDialog();
    router.push(h.href);
  };

  if (!mounted) return null;

  let i = -1;
  const kelompok = [...new Set(hasil.map((h) => h.jenis))];
  const stateAttr = terbuka ? "open" : "closed";

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Pencarian cepat">
      <button
        type="button"
        aria-label="Tutup pencarian"
        data-state={stateAttr}
        className="palet-latar absolute inset-0 bg-[#07152B]/55 backdrop-blur-[2px]"
        onClick={tutupDialog}
      />
      <div
        data-state={stateAttr}
        className="palet-kotak relative mx-auto mt-[12vh] w-[min(640px,calc(100%-24px))] overflow-hidden rounded-kartu border border-[#15499A]/30 bg-kartu shadow-[0_30px_80px_-20px_rgba(7,21,43,0.55)]"
      >
        <div className="flex items-center gap-3 border-b border-garis bg-[#F8FAFD] px-4">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0 text-aksen">
            <path d="M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
          </svg>
          <input
            ref={isian}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") tutupDialog();
              else if (e.key === "ArrowDown") {
                e.preventDefault();
                setPilih((p) => Math.min(hasil.length - 1, p + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setPilih((p) => Math.max(0, p - 1));
              } else if (e.key === "Enter" && hasil[pilih]) {
                e.preventDefault();
                tuju(hasil[pilih]);
              }
            }}
            placeholder="Cari halaman, personel, proyek, nomor tagihan…"
            aria-label="Kata pencarian"
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-teks outline-none placeholder:text-samar sm:text-isi"
          />
          {memuat && <span className="size-4 shrink-0 animate-spin rounded-full border-2 border-garis border-t-aksen" aria-hidden="true" />}
          <kbd className="hidden border border-garis bg-kartu px-1.5 py-0.5 text-[11px] text-samar sm:inline">Esc</kbd>
        </div>
        <ul ref={daftar} className="max-h-[min(420px,60vh)] overflow-y-auto overscroll-contain p-2">
          {hasil.length === 0 && (
            <li className="px-3 py-10 text-center text-label text-teks-2">{memuat ? "Mencari…" : `Tidak ada hasil untuk “${q}”`}</li>
          )}
          {kelompok.map((j) => (
            <li key={j}>
              <p className="px-3 pt-2 pb-1 text-[10.5px] font-semibold tracking-[0.12em] text-samar uppercase">{j}</p>
              <ul>
                {hasil
                  .filter((h) => h.jenis === j)
                  .map((h) => {
                    i = hasil.indexOf(h);
                    const aktif = i === pilih;
                    const idx = i;
                    return (
                      <li key={h.jenis + h.href + h.judul}>
                        <button
                          type="button"
                          data-i={idx}
                          onMouseMove={() => setPilih(idx)}
                          onClick={() => tuju(h)}
                          className={`flex w-full items-center gap-3 rounded-tombol px-3 py-2.5 text-left transition-colors duration-100 ${
                            aktif ? "bg-[#EBF3FC]" : ""
                          }`}
                        >
                          <span className={`grid size-8 shrink-0 place-items-center rounded-tombol transition-colors duration-100 ${aktif ? "bg-[#0B1A33] text-white" : "bg-latar text-teks-2"}`}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
                              <path d={JALUR_IKON[h.ikon ?? IKON_JENIS[h.jenis] ?? "lainnya"] ?? JALUR_IKON.lainnya} />
                            </svg>
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={`block truncate text-label ${aktif ? "font-semibold text-aksen" : "font-medium text-teks"}`}>{h.judul}</span>
                            {h.sub && <span className="block truncate text-[12px] text-samar">{h.sub}</span>}
                          </span>
                          {aktif && (
                            <svg viewBox="0 0 20 20" aria-hidden="true" className="size-4 shrink-0 text-aksen">
                              <path d="M4 10h11m-4-4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </li>
          ))}
        </ul>
        <div className="hidden items-center gap-4 border-t border-garis bg-latar/70 px-4 py-2 text-[11px] text-samar sm:flex">
          <span><kbd className="font-sans">↑↓</kbd> pilih</span>
          <span><kbd className="font-sans">Enter</kbd> buka</span>
          <span><kbd className="font-sans">Ctrl K</kbd> buka/tutup</span>
        </div>
      </div>
    </div>
  );
}
