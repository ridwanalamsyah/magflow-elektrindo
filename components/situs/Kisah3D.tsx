"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { TITIK_3D, type Mode3D } from "./data3d";
import type { Dwi } from "./isi-layanan";

const Adegan3D = dynamic(() => import("./Adegan3D"), { ssr: false, loading: () => null });

export interface BabKisah {
  t: Dwi;
  d: Dwi;
}

export const KISAH_GARDU: BabKisah[] = [
  {
    t: ["Instalasi gardu & PLTS", "Substation & solar installation"],
    d: ["Dari pondasi dan trafo sampai panel di pabrik Anda, dikerjakan oleh satu tim.", "From foundations and transformers to the panels in your plant, handled by one team."],
  },
  {
    t: ["Diuji sebelum menyala", "Tested before switch-on"],
    d: ["Setiap peralatan diperiksa dengan alat uji milik sendiri, supaya masalah ketahuan sebelum listrik masuk.", "Every device is checked with our own test equipment, so problems surface before the power goes on."],
  },
  {
    t: ["Siap dinyalakan", "Ready to switch on"],
    d: ["Pengujian disaksikan bersama, laporannya lengkap, dan semuanya bisa dibuka kapan saja di Portal Klien.", "Tests are witnessed together, reports are complete, and everything stays open to you in the Client Portal."],
  },
];

/** Kemajuan gulir 0..1 sebuah bagian tersemat; juga ditulis ke `--p` untuk dipakai CSS. */
export function useGulir(akar: React.RefObject<HTMLElement | null>, saat: (p: number) => void) {
  const panggil = useRef(saat);
  useEffect(() => {
    panggil.current = saat;
  });
  useEffect(() => {
    const el = akar.current;
    if (!el) return;
    let raf = 0;
    const hitung = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - (window.innerHeight || 800))));
      el.style.setProperty("--p", p.toFixed(4));
      panggil.current(p);
    };
    const jadwal = () => {
      if (!raf) raf = requestAnimationFrame(hitung);
    };
    hitung();
    window.addEventListener("scroll", jadwal, { passive: true });
    window.addEventListener("resize", jadwal);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", jadwal);
      window.removeEventListener("resize", jadwal);
    };
  }, [akar]);
}

/**
 * Cerita 3D tersemat: model menjadi latar penuh, kamera menyorot bagian yang sedang dibahas, dan teks bab berganti mengikuti gulir.
 * Di HP model berada di atas dan teks di bawah; di layar lebar teks di kiri. Titik pada model bisa disentuh untuk membaca fungsinya.
 */
export function Kisah3D({ isEn, mode = "gardu", bab = KISAH_GARDU, label, foto, puncak = false }: { isEn: boolean; mode?: Mode3D; bab?: BabKisah[]; label: Dwi; foto: string; /** Bagian pertama halaman: naik sampai ke balik navigasi. */ puncak?: boolean }) {
  const akar = useRef<HTMLElement>(null);
  const L = isEn ? 1 : 0;
  const [aktif, setAktif] = useState(0);
  const [bagian, setBagian] = useState<string | null>(null);
  const terpilih = TITIK_3D[mode].find((t) => t.id === bagian)?.awam;
  const adaTitik = TITIK_3D[mode].some((t) => t.awam);

  useGulir(akar, (p) => {
    const i = Math.min(bab.length - 1, Math.floor(p * bab.length));
    if (i !== aktif) {
      setAktif(i);
      setBagian(null);
    }
  });

  return (
    <section ref={akar} data-gulir className={`kisah3d relative bg-black text-white ${puncak ? "-mt-[60px] lg:-mt-[64px]" : ""}`} style={{ height: `${bab.length * 85 + 20}vh` }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_90%_50%_at_50%_34%,#1a2e50_0%,#0a1220_50%,#000_85%)] lg:bg-[radial-gradient(ellipse_at_64%_52%,#1a2e50_0%,#0a1220_45%,#000_80%)]" />
        <div className="absolute inset-0">
          <Adegan3D mode={mode} isEn={isEn} xray polos titikAwam={adaTitik} aktifId={bagian} onPilih={setBagian} fotoCadangan={foto} />
        </div>
        {/* Gradasi hanya di belakang teks agar model tetap terang */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-black via-black/80 to-transparent lg:inset-y-0 lg:right-auto lg:h-full lg:w-[46%] lg:bg-gradient-to-r lg:via-black/60" />

        <div className="ant-section pointer-events-none relative z-10 flex h-full flex-col justify-end pb-[max(1.75rem,env(safe-area-inset-bottom))] lg:justify-center lg:pb-0">
          <p className="mb-3 text-[14px] font-medium text-[#8AB8FF]">{label[L]}</p>
          <div className="grid max-w-[520px] lg:max-w-[430px]" aria-live="polite">
            {terpilih && (
              <div className="mf-pandu-isi pointer-events-auto z-10 [grid-area:1/1]">
                <h2 className="text-[32px] leading-[1.05] font-light tracking-[-0.015em] sm:text-[46px] lg:text-[50px]">{terpilih.nama[L]}</h2>
                <p className="mt-3 text-[16px] leading-[1.5] text-[#C7DCFA] sm:mt-4 sm:text-[17px]">{terpilih.isi[L]}</p>
                <button type="button" onClick={() => setBagian(null)} className="mt-1 inline-flex min-h-[44px] items-center text-[15px] font-medium underline underline-offset-4">
                  {isEn ? "Close" : "Tutup"}
                </button>
              </div>
            )}
            {bab.map((b, i) => (
              <div key={b.t[0]} aria-hidden={i !== aktif || !!terpilih} className={`kisah3d-bab [grid-area:1/1] ${i === aktif && !terpilih ? "kisah3d-bab--aktif" : ""}`}>
                <h2 className="text-[32px] leading-[1.05] font-light tracking-[-0.015em] text-balance sm:text-[46px] lg:text-[50px]">{b.t[L]}</h2>
                <p className="mt-3 text-[16px] leading-[1.5] text-[#C7DCFA] sm:mt-4 sm:text-[17px]">{b.d[L]}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 h-[2px] w-full max-w-[520px] bg-white/15 lg:max-w-[430px]" aria-hidden>
            <div className="kisah3d-garis h-full bg-[#8AB8FF]" />
          </div>
          {adaTitik && <p className="mt-3 text-[14px] text-white/65">{isEn ? "Tap a dot to see what the part does." : "Sentuh titik untuk tahu fungsi bagiannya."}</p>}
        </div>
      </div>
    </section>
  );
}
