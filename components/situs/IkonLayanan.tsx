/** Ikon garis enam layanan, digambar satu gaya: goresan utama biru tua, satu aksen kuning. */
const GAMBAR: Record<string, React.ReactNode> = {
  "instalasi-listrik": (
    <>
      <rect x="10" y="7" width="36" height="42" rx="4" />
      <path d="M17 16h22M17 42h22M20 23v12M28 23v12M36 23v12" />
      <path data-aksen d="M17.5 27h5M25.5 31h5M33.5 27h5" />
    </>
  ),
  tc: (
    <>
      <path d="M47 27v-13a4 4 0 0 0-4-4H13a4 4 0 0 0-4 4v24a4 4 0 0 0 4 4h12" />
      <path data-aksen d="M15 27h6l3.5-9 6 16 3.5-7h6" />
      <circle cx="39" cy="41" r="9" />
      <path d="m35 41 3 3 5-6" />
    </>
  ),
  "gardu-induk": (
    <>
      <path d="M20 49 26 7h4l6 42M23 28h10M21.5 39h13M22 49l12.5-10M34 49 21.5 39M33 28l-9.5 0" />
      <path d="M12 15h32M12 15l14-6M44 15 30 9M15 24h26" />
      <path data-aksen d="M14 15v6M42 15v6M18 24v5M38 24v5" />
    </>
  ),
  plts: (
    <>
      <path d="M14 26h28l6 19H8zM28 26v19M11.5 35.5h33M28 45v5M21 50h14M20.5 26 18 45M35.5 26 38 45" />
      <g data-aksen>
        <circle cx="28" cy="13" r="4.5" />
        <path d="M28 4v1.5M19 13h1.5M35.5 13H37M21.7 6.7l1 1M34.3 6.7l-1 1" />
      </g>
    </>
  ),
  pemeliharaan: (
    <>
      <path d="M28 6 46 12v14c0 11.5-7.5 19.5-18 24-10.5-4.5-18-12.5-18-24V12z" />
      <path data-aksen d="m30.5 17-9 12.5h6.5l-2.5 10 9.5-13H28z" />
    </>
  ),
  "otomasi-gardu": (
    <>
      <rect x="7" y="9" width="42" height="28" rx="4" />
      <path d="M28 37v8M18 47h20M14 30h28" />
      <path data-aksen d="m14 25 7-5 6 3.5 7-8 8 4" />
    </>
  ),
};

export function IkonLayanan({ href, className = "" }: { href: string; className?: string }) {
  const kunci = href.split("/").pop() ?? "";
  return (
    <svg viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`ikon-layanan ${className}`}>
      {GAMBAR[kunci] ?? GAMBAR["instalasi-listrik"]}
    </svg>
  );
}
