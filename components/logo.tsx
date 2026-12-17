import type { SVGProps } from "react";

/**
 * Logo PT. Magflow Elektrindo Persada: tiga batang biru miring dan tiga pita merah.
 * Vektor direkonstruksi dari logo asli perusahaan (geometri batang dari tepi lurus,
 * pita dari lengkung halus). Bagian bisa dipakai terpisah lewat prop `bagian`,
 * mis. untuk animasi gelombang di layar sukses.
 */
export const LOGO_WARNA = { biru: "#0549A4", merah: "#B6302A" };
export const LOGO_VIEWBOX = "0 0 200 99.07";

export const LOGO_BIRU = [
  "M53.32 8.80L73.02 8.80L19.66 99.07L0.00 99.07Z",
  "M81.20 4.80L97.33 4.80L42.08 95.61L26.00 95.61Z",
  "M105.40 0.00L122.73 0.00L65.59 91.74L49.91 91.74Z",
];

export const LOGO_MERAH = [
  "M128.47 6.20C130.45 6.21 136.41 6.04 140.39 6.23C144.36 6.42 148.34 6.89 152.31 7.32C156.28 7.75 160.26 8.39 164.23 8.81C168.21 9.24 172.18 9.68 176.16 9.87C180.13 10.06 184.10 10.05 188.08 9.97C192.05 9.89 198.01 9.50 200.00 9.41L194.99 17.99C192.96 18.28 186.86 19.49 182.80 19.75C178.73 20.00 174.67 19.87 170.61 19.51C166.54 19.16 162.48 18.27 158.41 17.61C154.35 16.96 150.29 15.98 146.22 15.57C142.16 15.17 138.09 14.85 134.03 15.18C129.97 15.51 123.87 17.16 121.84 17.56Z",
  "M114.59 24.87C116.57 24.62 122.54 23.56 126.51 23.40C130.49 23.24 134.47 23.57 138.44 23.90C142.42 24.23 146.39 24.94 150.37 25.38C154.35 25.82 158.32 26.32 162.30 26.54C166.27 26.75 170.25 26.67 174.23 26.67C178.20 26.66 184.16 26.54 186.15 26.51L181.47 34.54C179.41 34.76 173.23 35.57 169.11 35.87C164.99 36.17 160.87 36.39 156.75 36.33C152.63 36.26 148.51 35.95 144.40 35.48C140.28 35.02 136.16 34.04 132.04 33.54C127.92 33.04 123.80 31.87 119.68 32.50C115.56 33.13 109.38 36.51 107.32 37.31Z",
  "M102.90 42.35C104.88 42.18 110.82 41.38 114.79 41.30C118.75 41.23 122.72 41.56 126.68 41.91C130.64 42.25 134.61 42.88 138.57 43.35C142.54 43.83 146.50 44.46 150.46 44.76C154.43 45.07 158.39 45.37 162.35 45.18C166.32 44.98 172.26 43.84 174.25 43.57L169.29 52.07C167.27 52.37 161.20 53.46 157.16 53.84C153.12 54.22 149.08 54.49 145.03 54.35C140.99 54.21 136.95 53.54 132.91 52.99C128.86 52.45 124.82 51.49 120.78 51.11C116.74 50.73 112.69 50.35 108.65 50.71C104.61 51.07 98.55 52.84 96.53 53.26Z",
];

type Props = SVGProps<SVGSVGElement> & { bagian?: "semua" | "biru" | "merah" };

export function Logo({ bagian = "semua", ...props }: Props) {
  return (
    <svg viewBox={LOGO_VIEWBOX} role="img" aria-label="PT. Magflow Elektrindo Persada" {...props}>
      {bagian !== "merah" && (
        <g fill={LOGO_WARNA.biru}>
          {LOGO_BIRU.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      )}
      {bagian !== "biru" && (
        <g fill={LOGO_WARNA.merah}>
          {LOGO_MERAH.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      )}
    </svg>
  );
}

export function MagflowBrandLockup({
  mode = "original",
  size = "header",
  sublabel,
  className = "",
}: {
  mode?: "hero-top" | "original" | "navy-surface";
  size?: "header" | "footer" | "compact";
  sublabel?: string;
  className?: string;
}) {
  const iconCls =
    size === "footer"
      ? "h-[30px] sm:h-[36px] w-auto shrink-0"
      : size === "compact"
        ? "h-[20px] w-auto shrink-0"
        : "h-[20px] sm:h-[24px] w-auto shrink-0";
  const titleSize =
    size === "footer"
      ? "text-[20px] sm:text-[23px]"
      : size === "compact"
        ? "text-[13.5px]"
        : "text-[13.5px] sm:text-[15.5px]";
  const subSize =
    size === "footer"
      ? "mt-[3px] sm:mt-[4px] text-[9.5px] sm:text-[10.5px] tracking-[0.13em] sm:tracking-[0.15em]"
      : size === "compact"
        ? "mt-[2px] text-[7.5px] tracking-[0.12em]"
        : "mt-[2px] sm:mt-[2.5px] text-[7.5px] sm:text-[8.5px] tracking-[0.11em] sm:tracking-[0.14em]";

  const fillBiru =
    mode === "hero-top"
      ? "#FFFFFF"
      : mode === "navy-surface"
        ? "#4C92FF"
        : LOGO_WARNA.biru;
  const fillMerah =
    mode === "hero-top"
      ? "#FFFFFF"
      : mode === "navy-surface"
        ? "#E44841"
        : LOGO_WARNA.merah;

  const warnaUtama =
    mode === "hero-top"
      ? "text-white"
      : mode === "navy-surface"
        ? "text-white"
        : "text-[#0549A4]";
  const warnaSub =
    mode === "hero-top"
      ? "text-white/90"
      : mode === "navy-surface"
        ? "text-[#8AB8FF]"
        : "text-[#0B1A33]";

  const displayStyle = {
    fontFamily: "var(--font-pilat), Helvetica, Arial, sans-serif",
    fontWeight: 600,
    fontStretch: "116%",
    fontVariationSettings: '"wdth" 116',
  } as const;

  return (
    <span
      translate="no"
      className={`inline-flex items-center gap-2 sm:gap-2.5 transition-opacity duration-150 ${
        mode === "hero-top" ? "opacity-80 hover:opacity-100" : "opacity-100"
      } ${className}`.trim()}
    >
      <svg
        viewBox={LOGO_VIEWBOX}
        role="img"
        aria-label="PT. Magflow Elektrindo Persada"
        className={iconCls}
      >
        <g fill={fillBiru} className="transition-colors duration-150">
          {LOGO_BIRU.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        <g fill={fillMerah} className="transition-colors duration-150">
          {LOGO_MERAH.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </svg>
      <span className="flex flex-col">
        <span
          style={displayStyle}
          className={`block leading-[0.95] tracking-[0.06em] whitespace-nowrap uppercase transition-colors duration-150 ${titleSize} ${warnaUtama}`}
        >
          MAGFLOW
        </span>
        <span
          style={displayStyle}
          className={`block leading-none whitespace-nowrap uppercase transition-colors duration-150 ${subSize} ${warnaSub}`}
        >
          {sublabel ?? "ELEKTRINDO PERSADA"}
        </span>
      </span>
    </span>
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
