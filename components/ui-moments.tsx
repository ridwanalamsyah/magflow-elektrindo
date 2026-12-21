"use client";

import { useEffect, useState } from "react";

/**
 * Kumpulan primitif mikro-interaksi taktil (terinspirasi guanmo-ai/ui-moments)
 * yang tetap 100% patuh pada token desain PRD PT. Magflow Elektrindo Persada
 * (#15499A, Inter 400–600, sudut miring 31 derajat, dan prefers-reduced-motion).
 */

/** OdometerAngka: transisi angka bergulir halus untuk KPI, progres, & nominal Rupiah. */
export function OdometerAngka({
  nilai,
  format,
  desimal = 0,
  akhiran = "",
  durasiMs = 220,
  className = "",
}: {
  nilai: number;
  format?: (n: number) => string;
  desimal?: number;
  akhiran?: string;
  durasiMs?: number;
  className?: string;
}) {
  const [tampil, setTampil] = useState(nilai);

  useEffect(() => {
    const startVal = tampil;
    const diff = nilai - startVal;
    if (diff === 0) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setTampil(nilai);
      return;
    }

    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / durasiMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setTampil(startVal + diff * eased);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nilai, durasiMs]);

  const teks = format
    ? format(tampil)
    : desimal > 0
      ? `${tampil.toLocaleString("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal })}${akhiran}`
      : `${Math.round(tampil).toLocaleString("id-ID")}${akhiran}`;

  return <span className={`tabular-nums ${className}`}>{teks}</span>;
}

/** TombolSalin: salin nomor dokumen/NIK/QR satu ketuk dengan animasi centang. */
export function TombolSalin({
  teks,
  label = "Salin",
  className = "",
}: {
  teks: string;
  label?: string;
  className?: string;
}) {
  const [tersalin, setTersalin] = useState(false);

  async function salin() {
    try {
      await navigator.clipboard.writeText(teks);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 1800);
    } catch {
      // Abaikan bila clipboard diblokir browser
    }
  }

  return (
    <button
      type="button"
      onClick={salin}
      className={`inline-flex items-center gap-1.5 rounded-tombol border px-2.5 py-1 text-[12px] font-medium transition-all duration-150 active:scale-95 ${
        tersalin
          ? "border-baik/30 bg-[#E8F5EC] text-baik"
          : "border-garis bg-kartu text-teks-2 hover:border-aksen/40 hover:text-aksen"
      } ${className}`}
    >
      <span>{tersalin ? "✓" : "⧉"}</span>
      <span>{tersalin ? "Tersalin" : label}</span>
    </button>
  );
}

/** ProgresMiring: batang progres bermotif garis miring 31° dari logo Magflow (Tide Progress). */
export function ProgresMiring({
  persen,
  className = "",
}: {
  persen: number;
  className?: string;
}) {
  const aman = Math.max(0, Math.min(100, persen));
  return (
    <div className={`h-2 w-full overflow-hidden rounded-[2px] bg-garis ${className}`}>
      <div
        className="h-full rounded-[2px] bg-aksen transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          width: `${aman}%`,
          backgroundImage:
            "repeating-linear-gradient(-59deg, rgba(255,255,255,0.22) 0 6px, transparent 6px 12px)",
        }}
      />
    </div>
  );
}

/** PilSegmenSpring: segmented control PRD dengan pil aktif bergeser halus (spring glide). */
export function PilSegmenSpring<T extends string>({
  opsi,
  nilai,
  onUbah,
  className = "",
}: {
  opsi: readonly { id: T; label: string }[];
  nilai: T;
  onUbah: (id: T) => void;
  className?: string;
}) {
  const idx = Math.max(
    0,
    opsi.findIndex((o) => o.id === nilai),
  );
  return (
    <div
      className={`relative grid rounded-daftar bg-[#E4E4E7]/85 p-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${opsi.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-[9px] bg-kartu shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          width: `calc((100% - 8px) / ${opsi.length})`,
          transform: `translateX(${idx * 100}%)`,
        }}
      />
      {opsi.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onUbah(o.id)}
          className={`relative z-10 min-h-[38px] rounded-[9px] px-1 whitespace-nowrap text-label font-medium transition-colors duration-200 ${
            o.id === nilai ? "text-teks" : "text-teks-2 hover:text-teks"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
