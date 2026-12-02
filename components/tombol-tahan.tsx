"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  label: string;
  labelMenahan?: string;
  durasiMs?: number;
  disabled?: boolean;
  varian?: "utama" | "bahaya";
  onSelesai: () => void;
  className?: string;
}

/**
 * Tombol tahan (hold-to-confirm) untuk aksi penting: absen, SOS, lapor siap energize.
 * Progres memakai pola garis miring 31 derajat sesuai Panduan desain.
 */
export function TombolTahan({
  label,
  labelMenahan = "Tahan terus...",
  durasiMs = 1100,
  disabled = false,
  varian = "utama",
  onSelesai,
  className = "",
}: Props) {
  const [progres, setProgres] = useState(0);
  const [menahan, setMenahan] = useState(false);
  const rafRef = useRef<number | null>(null);
  const mulaiRef = useRef<number>(0);
  const selesaiRef = useRef(false);

  const hentikan = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setMenahan(false);
    setProgres(0);
    selesaiRef.current = false;
  };

  useEffect(() => hentikan, []);

  const mulaiTahan = () => {
    if (disabled || menahan) return;
    selesaiRef.current = false;
    setMenahan(true);
    mulaiRef.current = performance.now();

    const langkah = (sekarang: number) => {
      const rasio = Math.min(1, (sekarang - mulaiRef.current) / durasiMs);
      setProgres(rasio * 100);
      if (rasio >= 1) {
        if (!selesaiRef.current) {
          selesaiRef.current = true;
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            navigator.vibrate(35);
          }
          setMenahan(false);
          setProgres(0);
          onSelesai();
        }
        return;
      }
      rafRef.current = requestAnimationFrame(langkah);
    };
    rafRef.current = requestAnimationFrame(langkah);
  };

  const warnaDasar = varian === "bahaya" ? "bg-bahaya text-white" : "bg-aksen text-white";

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={(e) => {
        if (disabled) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        mulaiTahan();
      }}
      onPointerUp={hentikan}
      onPointerCancel={hentikan}
      onPointerLeave={hentikan}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          mulaiTahan();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === "Enter" || e.key === " ") hentikan();
      }}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={label}
      className={`tombol relative w-full select-none overflow-hidden ${warnaDasar} ${className}`}
    >
      {/* Lapisan progres garis miring 31 derajat */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 transition-none"
        style={{
          width: `${progres}%`,
          backgroundImage:
            "repeating-linear-gradient(-59deg, rgba(255,255,255,0.28) 0 8px, rgba(255,255,255,0.12) 8px 16px)",
        }}
      />
      <span className="relative z-10">{menahan ? labelMenahan : label}</span>
    </button>
  );
}
