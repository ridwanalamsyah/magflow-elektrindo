"use client";

import { useState } from "react";

export type KelompokPutusan = "orang" | "uang" | "lapangan";
const LABEL: Record<KelompokPutusan, string> = { orang: "Orang", uang: "Uang", lapangan: "Lapangan" };

/** Satu daftar keputusan dengan saringan. Barisnya dirender server; saringan hanya menyembunyikan lewat CSS. */
export function DaftarPutusan({ jumlah, children }: { jumlah: Record<KelompokPutusan, number>; children: React.ReactNode }) {
  const [pilih, setPilih] = useState<KelompokPutusan | "semua">("semua");
  const ada = (Object.keys(LABEL) as KelompokPutusan[]).filter((k) => jumlah[k] > 0);
  const total = ada.reduce((n, k) => n + jumlah[k], 0);
  // Kelompok yang baru habis diputuskan kembali ke semua.
  const aktif = pilih !== "semua" && !ada.includes(pilih) ? "semua" : pilih;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-teks">Menunggu keputusan</h2>
        {ada.length > 1 && (
          <div role="group" aria-label="Saring keputusan" className="flex gap-5">
            {(["semua", ...ada] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={k === aktif}
                onClick={() => setPilih(k)}
                className={`min-h-11 border-b-2 text-label transition-colors ${k === aktif ? "border-aksen font-semibold text-aksen" : "border-transparent text-teks-2 hover:text-teks"}`}
              >
                {k === "semua" ? "Semua" : LABEL[k]} <span className="tabular-nums">{k === "semua" ? total : jumlah[k]}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <ul className="daftar-putusan mt-1 divide-y divide-garis" data-saring={aktif}>
        {children}
      </ul>
    </>
  );
}
