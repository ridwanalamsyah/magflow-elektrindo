"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Tombol tahan-untuk-konfirmasi (PRD): tindakan yang mengikat (tanda tangan,
 * persetujuan, kunci payroll) baru jalan setelah ditekan ~1 detik. Saat ditahan,
 * isian bergaris miring 31° bergerak dari kiri ke kanan. Keyboard: tahan Spasi/Enter.
 */
export function TombolTahan({
  children,
  onKonfirmasi,
  disabled = false,
  sibuk = false,
  durasiMs = 900,
  varian = "utama",
  kecil = false,
  className = "",
}: {
  children: React.ReactNode;
  onKonfirmasi: () => void;
  disabled?: boolean;
  sibuk?: boolean;
  durasiMs?: number;
  varian?: "utama" | "bahaya";
  kecil?: boolean;
  className?: string;
}) {
  const [persen, setPersen] = useState(0);
  const mulaiRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  /** Tampil sebentar bila tombol hanya diklik, supaya jelas harus ditahan. */
  const [ingatkan, setIngatkan] = useState(false);
  const jedaRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cbRef = useRef(onKonfirmasi);
  cbRef.current = onKonfirmasi;
  const mati = disabled || sibuk;

  function berhenti() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (mulaiRef.current !== null) {
      setIngatkan(true);
      if (jedaRef.current) clearTimeout(jedaRef.current);
      jedaRef.current = setTimeout(() => setIngatkan(false), 1800);
    }
    mulaiRef.current = null;
    setPersen(0);
  }

  function mulai() {
    if (mati || mulaiRef.current !== null) return;
    const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const durasi = kurangiGerak ? Math.min(durasiMs, 600) : durasiMs;
    setIngatkan(false);
    mulaiRef.current = performance.now();
    const langkah = (t: number) => {
      if (mulaiRef.current === null) return;
      const p = Math.min(1, (t - mulaiRef.current) / durasi);
      setPersen(p);
      if (p >= 1) {
        mulaiRef.current = null;
        rafRef.current = null;
        navigator.vibrate?.(18);
        cbRef.current();
        setTimeout(() => setPersen(0), 250);
        return;
      }
      rafRef.current = requestAnimationFrame(langkah);
    };
    rafRef.current = requestAnimationFrame(langkah);
  }

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (jedaRef.current) clearTimeout(jedaRef.current);
  }, []);

  const garis = kecil && varian === "bahaya";
  const warna = garis ? "border border-bahaya/30 bg-kartu !text-bahaya hover:bg-lembut-bahaya" : varian === "bahaya" ? "bg-bahaya" : "bg-aksen";
  return (
    <button
      type="button"
      disabled={mati}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        mulai();
      }}
      onPointerUp={berhenti}
      onPointerCancel={berhenti}
      onPointerLeave={(e) => {
        if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) berhenti();
      }}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          mulai();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") berhenti();
      }}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={typeof children === "string" ? `${children} (tekan dan tahan)` : undefined}
      className={`tombol relative ${kecil ? "!min-h-9 !px-3.5 text-label whitespace-nowrap" : "w-full"} touch-none overflow-hidden select-none ${warna} text-white ${className}`}
    >
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-y-0 left-0 ${garis ? "bg-bahaya/10" : "bg-white/20"}`}
        style={{
          width: `${persen * 100}%`,
          backgroundImage: garis
            ? "repeating-linear-gradient(-59deg, rgba(185,28,28,0.18) 0 6px, transparent 6px 12px)"
            : "repeating-linear-gradient(-59deg, rgba(255,255,255,0.28) 0 6px, transparent 6px 12px)",
        }}
      />
      <span className={`relative ${ingatkan && !sibuk ? "opacity-0" : ""}`}>{sibuk ? "Mengirim…" : children}</span>
      <span role="status" className="pointer-events-none absolute inset-0 grid place-items-center">{ingatkan && !sibuk ? (kecil ? "Tahan" : "Tahan 1 detik") : ""}</span>
    </button>
  );
}

export function PetunjukTahan({ teks = "Tekan dan tahan tombol untuk mengonfirmasi." }: { teks?: string }) {
  return <p className="text-center text-[12px] text-samar">{teks}</p>;
}
