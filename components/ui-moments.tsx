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
