import type { SVGProps } from "react";

/**
 * Logo PT. Magflow Elektrindo Persada, dipisah menjadi bagian biru (tiga garis
 * miring 31°) dan merah (tiga pita). Bagian bisa dipakai terpisah lewat prop `bagian`,
 * mis. untuk animasi gelombang di layar sukses.
 *
 * CATATAN: ini rekonstruksi vektor dari kanvas desain. Ganti path di bawah
 * dengan file logo asli (SVG) begitu tersedia.
 */
export const LOGO_BIRU = [
  "M3 104 L20 104 L76.5 10 L59.5 10 Z",
  "M28 104 L45 104 L101.5 10 L84.5 10 Z",
  "M53 104 L70 104 L126.5 10 L109.5 10 Z",
];

export const LOGO_MERAH = [0, 1, 2].map((k) => {
  const y = 18 + 14 * k;
  const sx = 126.5 - 0.6 * (8 + 14 * k) + 5;
  const t = 7;
  return `M${sx} ${y} C${sx + 25} ${y - 6} ${sx + 50} ${y + 4} 206 ${y - 3}
          L201 ${y - 3 + t} C${sx + 48} ${y + t + 4} ${sx + 22} ${y + t - 6} ${sx - 4} ${y + t} Z`;
});

type Props = SVGProps<SVGSVGElement> & { bagian?: "semua" | "biru" | "merah" };

export function Logo({ bagian = "semua", ...props }: Props) {
  return (
    <svg viewBox="0 0 210 110" role="img" aria-label="PT. Magflow Elektrindo Persada" {...props}>
      {bagian !== "merah" && (
        <g fill="#15499A">
          {LOGO_BIRU.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      )}
      {bagian !== "biru" && (
        <g fill="#D7262F">
          {LOGO_MERAH.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      )}
    </svg>
  );
}

/** Logo + nama lengkap, seperti header kanvas. */
export function LogoNama({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Logo className="h-6 w-auto" />
      <span className="text-label leading-tight font-semibold text-aksen">
        PT. Magflow
        <br />
        Elektrindo Persada
      </span>
    </span>
  );
}
