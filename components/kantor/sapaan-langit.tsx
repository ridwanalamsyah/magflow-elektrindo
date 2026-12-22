import { Suspense } from "react";
import { ambilCuaca } from "@/lib/cuaca";

/** Kepala halaman Hari ini: gambar langit dan jaringan listrik yang warnanya mengikuti jam (WIB). */

export type WaktuHari = "pagi" | "siang" | "sore" | "malam";
export const waktuHari = (jam: number): WaktuHari => (jam >= 4 && jam < 11 ? "pagi" : jam >= 11 && jam < 15 ? "siang" : jam >= 15 && jam < 19 ? "sore" : "malam");

const BENDA: Record<WaktuHari, { x: number; y: number; r: number }> = {
  pagi: { x: 610, y: 170, r: 28 },
  siang: { x: 590, y: 120, r: 28 },
  sore: { x: 610, y: 205, r: 28 },
  malam: { x: 600, y: 120, r: 20 },
};
const MENARA =
  "M-22 0L-7-92L0-150L7-92L22 0M-17-30L12-60M17-30L-12-60M-12-60L7-92M12-60L-7-92M-7-92L4-120M7-92L-4-120M-38-92H38M-38-92L-6-104M38-92L6-104M-29-120H29M-29-120L-3-132M29-120L3-132M-38-92v9M38-92v9M-29-120v9M29-120v9";

export interface LokasiCuaca {
  nama: string;
  lat: number;
  lng: number;
}

async function Cuaca({ site }: { site: LokasiCuaca }) {
  const c = await ambilCuaca(site.lat, site.lng);
  if (!c) return null;
  const petir = c.peringatanPetir?.match(/\d\d\.\d\d–\d\d\.\d\d/)?.[0];
  const hujan = Math.max(0, ...c.perJam.slice(0, 6).map((p) => p.peluangHujan));
  const ket = petir ? `, waspada petir pukul ${petir}` : hujan >= 50 ? `, peluang hujan ${hujan}%` : "";
  return (
    <p className="langit-cuaca">
      <b>{c.suhuC}°</b> {c.kondisi} di {site.nama}
      {ket}
    </p>
  );
}

export function SapaanLangit({ waktu, tanggal, sapaan, children, site }: { waktu: WaktuHari; tanggal: string; sapaan: string; children: React.ReactNode; site: LokasiCuaca | null }) {
  const b = BENDA[waktu];
  return (
    <div className="langit" data-waktu={waktu}>
      <svg viewBox="0 0 800 280" preserveAspectRatio="xMaxYMax slice" aria-hidden className="langit-gambar">
        <defs>
          <radialGradient id="cahaya-langit">
            <stop offset="0" stopColor="var(--langit-benda)" stopOpacity=".55" />
            <stop offset="1" stopColor="var(--langit-benda)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={b.x} cy={b.y} r="120" fill="url(#cahaya-langit)" />
        <circle cx={b.x} cy={b.y} r={b.r} fill="var(--langit-benda)" />
        <g opacity=".55" fill="none" stroke="var(--langit-garis)" strokeLinecap="round" strokeLinejoin="round">
          {[
            [250, 262, 0.62],
            [470, 264, 0.95],
            [745, 270, 1.35],
          ].map(([x, y, k]) => (
            <path key={x} d={MENARA} transform={`translate(${x} ${y}) scale(${k})`} strokeWidth={1.7 / k} />
          ))}
          <path strokeWidth="1.3" d="M274 193Q360 222 434 185M268 211Q360 236 434 176M506 176Q600 214 694 158M498 158Q600 196 706 120" />
        </g>
      </svg>
      <div className="relative z-[1]">
        <p className="langit-redup text-label">{tanggal}</p>
        <h1 className="mt-1.5 text-[31px] leading-[1.16] font-semibold tracking-[-0.028em] sm:text-[42px]">{sapaan}</h1>
        <p className="mt-2.5 max-w-[17em] text-[16px] leading-snug text-pretty sm:max-w-none sm:text-[18px]">{children}</p>
        <div className="langit-tempat">
          {site && (
            <Suspense fallback={null}>
              <Cuaca site={site} />
            </Suspense>
          )}
        </div>
      </div>
    </div>
  );
}
