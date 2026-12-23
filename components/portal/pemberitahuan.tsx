"use client";

import { useEffect, useRef, useState } from "react";
import { kirimMutasiDb } from "@/lib/db-mutasi";

interface Butir {
  id: string;
  judul: string;
  isi: string;
  tautan: string | null;
  dibaca: boolean;
  waktu: string;
}

const waktuTeks = (w: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(w));

/** Lonceng Portal Klien: kabar BAST, hasil uji, tagihan, dan tiket. Dibuka = dianggap sudah dibaca. */
export function PemberitahuanPortal({ daftar }: { daftar: Butir[] }) {
  const [buka, setBuka] = useState(false);
  const [sudah, setSudah] = useState(false);
  const wadah = useRef<HTMLDivElement>(null);
  const baru = sudah ? 0 : daftar.filter((b) => !b.dibaca).length;

  useEffect(() => {
    if (!buka) return;
    const luar = (e: MouseEvent) => !wadah.current?.contains(e.target as Node) && setBuka(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setBuka(false);
    document.addEventListener("mousedown", luar);
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", luar);
      window.removeEventListener("keydown", esc);
    };
  }, [buka]);

  function ganti() {
    setBuka((b) => !b);
    if (!buka && baru > 0) {
      setSudah(true);
      void kirimMutasiDb("notif_dibaca");
    }
  }

  return (
    <div ref={wadah} className="relative">
      <button
        type="button"
        onClick={ganti}
        aria-expanded={buka}
        aria-label={baru ? `Pemberitahuan, ${baru} baru` : "Pemberitahuan"}
        className="relative grid size-10 place-items-center rounded-lg text-teks-2 transition-colors hover:bg-latar hover:text-teks"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-5">
          <path d="M18 9a6 6 0 10-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9zM10 20a2.2 2.2 0 004 0" />
        </svg>
        {baru > 0 && <span className="absolute top-0.5 right-0.5 rounded-[6px] bg-logo-merah px-1.5 text-[11px] leading-[17px] font-semibold text-white tabular-nums">{baru}</span>}
      </button>
      {buka && (
        <div
          role="dialog"
          aria-label="Pemberitahuan"
          className="fixed top-[62px] right-3 left-3 z-50 max-h-[70dvh] overflow-y-auto rounded-kartu border border-garis bg-kartu shadow-[0_24px_60px_-20px_rgba(10,20,40,0.35)] sm:absolute sm:top-full sm:right-0 sm:left-auto sm:mt-2 sm:w-[360px]"
        >
          <p className="border-b border-garis px-4 py-3 text-label font-semibold text-teks">Pemberitahuan</p>
          {daftar.length === 0 ? (
            <p className="px-4 py-6 text-center text-label text-samar">Belum ada kabar baru.</p>
          ) : (
            <ul className="divide-y divide-garis">
              {daftar.map((b) => {
                const isi = (
                  <>
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-label font-medium text-teks">{b.judul}</span>
                      <span className="shrink-0 text-[12px] text-samar">{waktuTeks(b.waktu)}</span>
                    </span>
                    <span className="mt-0.5 block text-label text-teks-2">{b.isi}</span>
                  </>
                );
                const kelas = `block px-4 py-3 ${b.dibaca ? "" : "bg-[#F3F6FB]"}`;
                return (
                  <li key={b.id}>
                    {b.tautan && /^\/(portal|investor)/.test(b.tautan) ? (
                      <a href={b.tautan} onClick={() => setBuka(false)} className={`${kelas} transition-colors hover:bg-latar`}>
                        {isi}
                      </a>
                    ) : (
                      <div className={kelas}>{isi}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
