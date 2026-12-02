"use client";

import { useState } from "react";

interface Props {
  judul: string;
  keterangan?: string;
  galat?: string | null;
  memuat?: boolean;
  onSelesai: (pin: string) => void | Promise<void>;
  tautanBawah?: { label: string; onClick: () => void };
}

const ANGKA = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "hapus"];

/**
 * Papan tombol PIN 6 angka dengan target ketuk minimal 56 px agar nyaman
 * dipakai dengan sarung tangan di lapangan.
 */
export function PapanPin({ judul, keterangan, galat, memuat, onSelesai, tautanBawah }: Props) {
  const [pin, setPin] = useState("");

  function tekan(val: string) {
    if (memuat) return;
    if (val === "hapus") {
      setPin((p) => p.slice(0, -1));
      return;
    }
    if (!val || pin.length >= 6) return;
    const baru = pin + val;
    setPin(baru);
    if (baru.length === 6) {
      Promise.resolve(onSelesai(baru)).finally(() => setPin(""));
    }
  }

  return (
    <div className="flex flex-1 flex-col justify-between gap-6">
      <div className="space-y-2">
        <h1 className="text-judul font-medium text-teks">{judul}</h1>
        {keterangan && <p className="text-isi text-teks-2">{keterangan}</p>}

        {/* 6 indikator PIN */}
        <div className="flex items-center justify-center gap-4 pt-8 pb-2" aria-label="PIN 6 angka">
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const terisi = i < pin.length;
            return (
              <span
                key={i}
                className={`h-3.5 w-3.5 rounded-full border transition-colors ${
                  terisi ? "border-aksen bg-aksen" : "border-garis bg-transparent"
                }`}
              />
            );
          })}
        </div>

        {galat && (
          <p role="alert" className="text-center text-label text-bahaya">
            {galat}
          </p>
        )}
        {memuat && <div className="garis-memuat mx-auto h-1 w-32 rounded-full" />}
      </div>

      {/* Keypad numerik */}
      <div className="space-y-4">
        <div className="mx-auto grid max-w-[300px] grid-cols-3 gap-3">
          {ANGKA.map((item, idx) => {
            if (item === "") return <span key={idx} />;
            if (item === "hapus") {
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => tekan("hapus")}
                  disabled={memuat || pin.length === 0}
                  aria-label="Hapus angka terakhir"
                  className="flex h-14 items-center justify-center rounded-tombol text-teks-2 active:bg-latar disabled:opacity-30"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Z" />
                    <path d="m18 9-6 6M12 9l6 6" />
                  </svg>
                </button>
              );
            }
            return (
              <button
                key={item}
                type="button"
                onClick={() => tekan(item)}
                disabled={memuat}
                className="flex h-14 items-center justify-center rounded-tombol border border-garis bg-kartu text-[22px] font-medium text-teks active:bg-latar disabled:opacity-40"
              >
                {item}
              </button>
            );
          })}
        </div>

        {tautanBawah && (
          <button
            type="button"
            onClick={tautanBawah.onClick}
            className="mx-auto block min-h-ketuk px-3 text-label font-medium text-aksen"
          >
            {tautanBawah.label}
          </button>
        )}
      </div>
    </div>
  );
}
