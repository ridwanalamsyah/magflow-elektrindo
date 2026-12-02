"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { batalkanSos, kirimSos } from "@/lib/fase1/store";

const JENIS_DARURAT = ["Cedera", "Sengatan listrik", "Kebakaran", "Lainnya"] as const;

const PENERIMA = [
  { nama: "Wahyu, HSE officer", ket: "Di site, 80 m dari kamu", status: "Langsung" },
  { nama: "Hendra, site lead", ket: "Di site, bay 3", status: "Langsung" },
  { nama: "Agus Prasetyo, PM", ket: "Notifikasi HP & web kantor", status: "Langsung" },
  { nama: "RS Bumi Waras", ket: "Ambulans, 14 menit", status: "Bila cedera" },
];

/**
 * Layar M-SOS (Darurat SOS) mengikuti kanvas hal-03:
 * - Tombol merah bundar ditahan 2 detik agar tidak terkirim tanpa sengaja.
 * - Setelah terkirim, dapat dibatalkan dalam 5 detik (PRD 1.4).
 */
export default function HalamanSos() {
  const [jenis, setJenis] = useState<string>("Lainnya");
  const [progres, setProgres] = useState(0);
  const [menahan, setMenahan] = useState(false);
  const [sosId, setSosId] = useState<string | null>(null);
  const [sisaBatal, setSisaBatal] = useState(0);
  const [dibatalkan, setDibatalkan] = useState(false);

  const rafRef = useRef<number | null>(null);
  const mulaiRef = useRef(0);
  const selesaiRef = useRef(false);

  useEffect(() => {
    if (sisaBatal <= 0) return;
    const t = setTimeout(() => setSisaBatal((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [sisaBatal]);

  const hentikan = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setMenahan(false);
    setProgres(0);
    selesaiRef.current = false;
  };

  async function picuSos() {
    setDibatalkan(false);
    let lat: number | null = -5.3794;
    let lng: number | null = 105.2953;
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
        },
        () => {},
        { timeout: 2000 },
      );
    }
    const id = await kirimSos({ jenis, lat, lng });
    setSosId(id);
    setSisaBatal(5);
  }

  const mulaiTahan = () => {
    if (menahan || sosId) return;
    setMenahan(true);
    selesaiRef.current = false;
    mulaiRef.current = performance.now();

    const step = (now: number) => {
      const r = Math.min(1, (now - mulaiRef.current) / 2000);
      setProgres(r * 100);
      if (r >= 1) {
        if (!selesaiRef.current) {
          selesaiRef.current = true;
          if ("vibrate" in navigator) navigator.vibrate([100, 60, 150]);
          setMenahan(false);
          setProgres(0);
          void picuSos();
        }
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  async function handleBatalkan() {
    if (!sosId || sisaBatal <= 0) return;
    await batalkanSos(sosId);
    setSosId(null);
    setSisaBatal(0);
    setDibatalkan(true);
  }

  const keliling = 2 * Math.PI * 86;

  return (
    <main className="min-h-dvh bg-kartu pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center gap-1 border-b border-garis bg-kartu px-2">
        <Link
          href="/beranda"
          aria-label="Kembali"
          className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar active:bg-latar"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </Link>
        <h1 className="text-isi font-medium text-teks">Darurat</h1>
      </header>

      <div className="space-y-6 px-5 pt-5">
        <div>
          <h2 className="text-judul font-semibold text-teks">Apa yang terjadi?</h2>
          <p className="text-label text-samar">Boleh dilewati. Lokasimu tetap terkirim.</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {JENIS_DARURAT.map((j) => {
            const aktif = jenis === j;
            return (
              <button
                key={j}
                type="button"
                disabled={Boolean(sosId)}
                onClick={() => setJenis(j)}
                className={`min-h-[46px] rounded-tombol border px-3 text-isi font-medium transition-colors ${
                  aktif
                    ? "border-bahaya bg-[#FEF2F2] text-bahaya"
                    : "border-garis bg-kartu text-teks"
                }`}
              >
                {j}
              </button>
            );
          })}
        </div>

        {/* Tombol SOS bundar tahan 2 detik */}
        <div className="flex flex-col items-center gap-4 py-2">
          {sosId ? (
            <div className="w-full space-y-3 rounded-kartu border border-bahaya/30 bg-[#FEF2F2] p-5 text-center">
              <p className="text-[20px] font-semibold text-bahaya">Sinyal SOS terkirim</p>
              <p className="text-label text-teks-2">
                Lokasi GI 150 kV Sukarame dan jenis kejadian ({jenis}) sudah dikirim ke HSE, site
                lead, PM, dan papan kantor.
              </p>
              {sisaBatal > 0 ? (
                <button
                  type="button"
                  onClick={() => void handleBatalkan()}
                  className="tombol tombol-kedua w-full text-bahaya"
                >
                  Batalkan SOS ({sisaBatal} detik)
                </button>
              ) : (
                <p className="text-[12px] text-samar">
                  Batas pembatalan 5 detik berakhir. Tetap di tempat aman, tim segera menuju lokasi.
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="relative flex h-[196px] w-[196px] items-center justify-center">
                <svg
                  viewBox="0 0 196 196"
                  className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                  aria-hidden
                >
                  <circle cx="98" cy="98" r="86" fill="none" stroke="#FEE2E2" strokeWidth="8" />
                  <circle
                    cx="98"
                    cy="98"
                    r="86"
                    fill="none"
                    stroke="#B91C1C"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={keliling}
                    strokeDashoffset={keliling - (keliling * progres) / 100}
                  />
                </svg>

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    mulaiTahan();
                  }}
                  onPointerUp={hentikan}
                  onPointerCancel={hentikan}
                  onPointerLeave={hentikan}
                  onContextMenu={(e) => e.preventDefault()}
                  className="flex h-[160px] w-[160px] select-none flex-col items-center justify-center rounded-full bg-bahaya text-white shadow-md active:scale-[0.98]"
                >
                  <span className="text-[32px] font-semibold tracking-wide">SOS</span>
                  <span className="text-label text-white/85">
                    {menahan ? "Tahan terus..." : "Tahan 2 detik"}
                  </span>
                </button>
              </div>
              <p className="text-center text-label text-samar">
                Ditahan agar tidak terkirim tanpa sengaja di saku.
              </p>
            </>
          )}

          {dibatalkan && (
            <p role="status" className="text-label font-medium text-baik">
              Sinyal SOS berhasil dibatalkan.
            </p>
          )}
        </div>

        {/* Ikut menerima sinyal */}
        <section className="space-y-1.5">
          <h3 className="px-1 text-label text-samar">Ikut menerima sinyal</h3>
          <div className="daftar">
            {PENERIMA.map((p) => (
              <div key={p.nama} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-isi font-medium text-teks">{p.nama}</p>
                  <p className="text-[12px] text-samar">{p.ket}</p>
                </div>
                <span className="shrink-0 text-label text-teks-2">{p.status}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
