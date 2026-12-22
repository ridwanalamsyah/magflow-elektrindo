"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { TITIK_3D } from "./data3d";

const Adegan3D = dynamic(() => import("./Adegan3D"), { ssr: false, loading: () => null });

const BAB = [
  {
    no: "01",
    judul: ["Instalasi gardu & PLTS", "Substation & solar installation"],
    isi: [
      "Dari pondasi dan trafo sampai panel di pabrik Anda, dikerjakan oleh satu tim.",
      "From foundations and transformers to the panels in your plant, handled by one team.",
    ],
  },
  {
    no: "02",
    judul: ["Diuji sebelum menyala", "Tested before switch-on"],
    isi: [
      "Setiap peralatan diperiksa dengan alat uji milik sendiri, supaya masalah ketahuan sebelum listrik masuk.",
      "Every device is checked with our own test equipment, so problems surface before the power goes on.",
    ],
  },
  {
    no: "03",
    judul: ["Siap dinyalakan", "Ready to switch on"],
    isi: [
      "Pengujian disaksikan bersama, laporannya lengkap, dan semuanya bisa dibuka kapan saja di Portal Klien.",
      "Tests are witnessed together, reports are complete, and everything stays open to you in the Client Portal.",
    ],
  },
];

/**
 * Bagian tersemat (sticky) setinggi 3 layar: model 3D gardu induk menjadi latar penuh tanpa bingkai,
 * kamera berputar mengikuti gulir, dan tiga bab teks muncul bergantian. Titik kecil pada gardu bisa disentuh untuk membaca fungsi tiap bagian.
 */
export function Kisah3D({ isEn }: { isEn: boolean }) {
  const akar = useRef<HTMLElement>(null);
  const L = isEn ? 1 : 0;
  const [bagian, setBagian] = useState<string | null>(null);
  const terpilih = TITIK_3D.gardu.find((t) => t.id === bagian)?.awam;

  useEffect(() => {
    const el = akar.current;
    if (!el) return;
    let raf = 0;
    const hitung = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - vh)));
      el.style.setProperty("--p", p.toFixed(4));
      const aktif = String(Math.min(BAB.length - 1, Math.floor(p * BAB.length * 0.999)));
      if (el.dataset.bab !== aktif) {
        el.dataset.bab = aktif;
        setBagian(null);
      }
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
  }, []);

  return (
    <section ref={akar} data-gulir data-bab="0" className="kisah3d relative h-[320vh] bg-black text-white">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_62%_58%,#0d1626_0%,#030407_50%,#000_75%)]" />
        <div className="kisah3d-adegan absolute inset-0 lg:left-[22%]">
          <Adegan3D mode="gardu" isEn={isEn} xray polos titikAwam aktifId={bagian} onPilih={setBagian} />
        </div>
        {/* Gradasi agar teks selalu terbaca, menyatu ke latar tanpa garis tepi */}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/70 lg:bg-gradient-to-r lg:from-black lg:via-black/30 lg:to-transparent" />

        <div className="ant-section pointer-events-none relative z-10 flex h-full flex-col justify-end pb-[max(2.5rem,env(safe-area-inset-bottom))] lg:justify-center lg:pb-0">
          <p className="mb-3 text-[11.5px] font-semibold tracking-[0.16em] text-[#8AB8FF] uppercase">{isEn ? "How we deliver · 70–500 kV" : "Cara kami bekerja · 70–500 kV"}</p>
          <div className="relative min-h-[210px] max-w-[520px] sm:min-h-[230px]" aria-live="polite">
            {terpilih && (
              <div className="mf-pandu-isi pointer-events-auto absolute inset-x-0 top-0">
                <h2 className="text-[34px] leading-[1.05] font-light tracking-[-0.015em] text-white sm:text-[46px] lg:text-[56px]">{terpilih.nama[L]}</h2>
                <p className="mt-4 text-[16px] leading-[1.55] text-[#C7DCFA] sm:text-[17px]">{terpilih.isi[L]}</p>
                <button type="button" onClick={() => setBagian(null)} className="mt-2 inline-flex min-h-[44px] items-center text-[15px] font-medium text-white underline underline-offset-4">
                  {isEn ? "Close" : "Tutup"}
                </button>
              </div>
            )}
            {BAB.map((b, i) => (
              <div key={b.no} hidden={!!terpilih} className="kisah3d-bab absolute inset-x-0 top-0" data-i={i}>
                <p className="text-[13px] font-medium text-white/55 tabular-nums">
                  {b.no} <span className="text-white/30">/ 03</span>
                </p>
                <h2 className="mt-2 text-[34px] leading-[1.05] font-light tracking-[-0.015em] text-white sm:text-[46px] lg:text-[56px]">{b.judul[L]}</h2>
                <p className="mt-4 text-[16px] leading-[1.55] text-[#C7DCFA] sm:text-[17px]">{b.isi[L]}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 h-[2px] w-full max-w-[520px] bg-white/12" aria-hidden>
            <div className="kisah3d-garis h-full bg-[#8AB8FF]" />
          </div>
          <p className="mt-4 text-[14px] text-white/60">{isEn ? "Tap a dot to see what each part does." : "Sentuh titik di gardu untuk tahu fungsinya."}</p>
        </div>
      </div>
    </section>
  );
}
