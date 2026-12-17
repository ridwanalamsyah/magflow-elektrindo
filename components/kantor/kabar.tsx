"use client";

import { useEffect, useState } from "react";

/** Notifikasi singkat (toast) Panel Kantor. Panggil `kabari("Disetujui")` dari komponen klien mana pun. */
export function kabari(pesan: string, nada: "baik" | "bahaya" = "baik") {
  window.dispatchEvent(new CustomEvent("kabar-kantor", { detail: { pesan, nada } }));
}

interface Kabar {
  id: number;
  pesan: string;
  nada: "baik" | "bahaya";
  keluar?: boolean;
}

export function WadahKabar() {
  const [daftar, setDaftar] = useState<Kabar[]>([]);
  useEffect(() => {
    let n = 0;
    const terima = (e: Event) => {
      const { pesan, nada } = (e as CustomEvent<{ pesan: string; nada: Kabar["nada"] }>).detail;
      const id = ++n;
      setDaftar((d) => [...d.slice(-2), { id, pesan, nada }]);
      setTimeout(() => setDaftar((d) => d.map((k) => (k.id === id ? { ...k, keluar: true } : k))), 2800);
      setTimeout(() => setDaftar((d) => d.filter((k) => k.id !== id)), 3100);
    };
    window.addEventListener("kabar-kantor", terima);
    return () => window.removeEventListener("kabar-kantor", terima);
  }, []);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[70] flex flex-col items-center gap-2 px-4 md:right-6 md:bottom-6 md:left-auto md:items-end"
    >
      {daftar.map((k) => (
        <div
          key={k.id}
          role="status"
          className={`kabar pointer-events-auto flex items-center gap-2.5 rounded-kartu border border-[#8AB8FF]/25 bg-pita py-2.5 pr-4 pl-3 text-label font-medium text-white shadow-[0_14px_32px_-12px_rgba(11,26,51,0.65)] ${k.keluar ? "kabar-keluar" : ""}`}
        >
          <span className={`grid size-6 place-items-center rounded-tombol ${k.nada === "baik" ? "bg-[#15803D]" : "bg-bahaya"}`}>
            <svg viewBox="0 0 20 20" aria-hidden className="size-3.5">
              {k.nada === "baik" ? (
                <path className="kabar-centang" d="M5 10.5l3 3 7-7" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <path d="M6 6l8 8M14 6l-8 8" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" />
              )}
            </svg>
          </span>
          {k.pesan}
        </div>
      ))}
    </div>
  );
}
