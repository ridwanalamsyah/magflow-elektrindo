"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";

export interface ItemBagian {
  id: string;
  label: React.ReactNode;
  href: string;
  jumlah?: number;
}

/**
 * Pengganti deret tab yang harus digeser di ponsel: satu tombol berisi bagian yang sedang dibuka,
 * lalu semua pilihan tampil sekaligus di lembar bawah.
 */
export function PilihBagian({ item, aktif, judul, className = "", ringkas = false }: { item: ItemBagian[]; aktif?: string; judul: string; className?: string; /** Hanya judul dan panah, untuk bilah atas ponsel. */ ringkas?: boolean }) {
  const [buka, setBuka] = useState(false);
  const kini = item.find((i) => i.id === aktif) ?? item[0];

  useEffect(() => setBuka(false), [aktif]);
  useEffect(() => {
    if (!buka) return;
    const awal = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setBuka(false);
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = awal;
      window.removeEventListener("keydown", esc);
    };
  }, [buka]);

  return (
    <div className={className}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={buka}
        onClick={() => setBuka(true)}
        className={ringkas ? "bilah-bagian flex min-h-11 items-center gap-1 text-left" : "flex min-h-11 w-full items-center gap-2 rounded-xl border border-garis bg-kartu px-4 text-left active:bg-latar"}
      >
        {/* Nama tombol dirangkai dari teks yang terlihat, jadi perintah suara dan pembaca layar menyebut hal yang sama. */}
        {!ringkas && <span className="sr-only">{judul}: </span>}
        <span className={ringkas ? "text-isi font-semibold" : "min-w-0 flex-1 truncate text-isi font-semibold text-teks"}>{ringkas ? judul : kini?.label}</span>
        {!ringkas && kini?.jumlah ? <span className="text-label text-samar tabular-nums">{kini.jumlah}</span> : null}
        {!ringkas && <span className="shrink-0 text-label text-teks-2">Ganti</span>}
        {ringkas && <span className="sr-only">, ganti bagian</span>}
        <svg viewBox="0 0 20 20" aria-hidden className={`size-4 shrink-0 ${ringkas ? "" : "text-teks-2"}`}>
          <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {buka &&
        createPortal(
          <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true" aria-label={judul}>
            <button type="button" aria-label="Tutup" className="lembar-latar absolute inset-0 bg-black/40" onClick={() => setBuka(false)} />
            <div className="lembar-naik absolute inset-x-0 bottom-0 max-h-[80dvh] overflow-y-auto rounded-t-2xl bg-kartu px-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
              <p className="px-3 pt-5 pb-2 text-isi-lg font-semibold text-teks">{judul}</p>
              <ul>
                {item.map((i) => {
                  const ini = i.id === kini?.id;
                  return (
                    <li key={i.id}>
                      <Link
                        href={i.href}
                        scroll={false}
                        onClick={() => setBuka(false)}
                        aria-current={ini ? "page" : undefined}
                        className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-isi ${ini ? "bg-latar font-semibold text-teks" : "text-teks active:bg-latar"}`}
                      >
                        <span className="min-w-0 flex-1">{i.label}</span>
                        {i.jumlah ? <span className="text-label font-normal text-samar tabular-nums">{i.jumlah}</span> : null}
                        {ini && (
                          <svg viewBox="0 0 20 20" aria-hidden className="size-5 shrink-0 text-aksen">
                            <path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
