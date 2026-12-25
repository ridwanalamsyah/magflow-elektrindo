"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FormAksi, type PropsForm } from "@/components/kantor/aksi";

const VARIAN = { utama: "tombol tombol-utama", kedua: "tombol tombol-kedua" } as const;

/** Tombol yang membuka form singkat di atas halaman; di ponsel naik dari bawah. Isi tambahan tampil di atas formnya. */
export function FormLembar({ label, judul, ket, varian = "kedua", children, ...form }: { label: string; judul: string; ket?: string; varian?: keyof typeof VARIAN; children?: React.ReactNode } & Omit<PropsForm, "bisaTutup" | "onSelesai">) {
  const [buka, setBuka] = useState(false);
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
    <>
      <button type="button" onClick={() => setBuka(true)} className={`${VARIAN[varian]} !min-h-9 !px-3.5 text-label whitespace-nowrap`}>
        {label}
      </button>
      {buka &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label={judul} className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 sm:items-center sm:p-4" onClick={() => setBuka(false)}>
            <div className="animasi-masuk flex max-h-[92dvh] w-full max-w-xl flex-col rounded-t-2xl bg-kartu text-left whitespace-normal sm:rounded-kartu" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-4 border-b border-garis px-5 py-4">
                <div className="min-w-0">
                  <h2 className="text-isi-lg font-semibold text-teks">{judul}</h2>
                  {ket && <p className="text-label text-teks-2">{ket}</p>}
                </div>
                <button type="button" onClick={() => setBuka(false)} aria-label="Tutup" className="-mr-2 grid size-10 shrink-0 place-items-center rounded-lg text-teks-2 hover:bg-latar">
                  <svg viewBox="0 0 16 16" aria-hidden className="size-4">
                    <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4">
                {children}
                <FormAksi {...form} onSelesai={() => setBuka(false)} />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
