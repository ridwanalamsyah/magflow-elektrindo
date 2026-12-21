"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MagflowBrandLockup } from "@/components/logo";
import { APK_DOWNLOAD_URL } from "@/components/situs/data";

function FormPortalMasuk() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [lihatSandi, setLihatSandi] = useState(false);
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [perluKode, setPerluKode] = useState(false);
  const [kode, setKode] = useState("");

  async function masuk(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);
    setMemuat(true);

    try {
      const res = await fetch("/api/auth/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, sandi, ...(perluKode ? { kode } : {}) }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        tujuan?: string;
        galat?: string;
        perluKode?: boolean;
      };
      if (data.perluKode) {
        setPerluKode(true);
        setKode("");
        if (data.galat) setGalat(data.galat);
        return;
      }
      if (!res.ok || !data.ok) {
        setGalat(data.galat ?? "Email atau kata sandi tidak sesuai.");
        return;
      }
      router.push(data.tujuan ?? "/kantor");
      router.refresh();
    } catch {
      setGalat("Gagal terhubung. Periksa koneksi internet Anda.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-black text-white">
      <JejakCahaya />

      <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-5 py-10">
        <div className="masuk-kartu w-full max-w-[420px]">
          <Link href="/" aria-label="Beranda Magflow" className="mb-7 flex justify-center">
            <MagflowBrandLockup mode="hero-top" size="footer" />
          </Link>

          <div className="masuk-kaca rounded-[28px] p-6 sm:p-8">
          <h1 className="text-[30px] leading-tight font-light tracking-[-0.02em] sm:text-[34px]">Selamat datang</h1>
          <p className="mt-2 text-[14.5px] leading-relaxed text-white/60">
            Masuk ke Panel Kantor atau Portal Klien. Teknisi lapangan memakai{" "}
            <a href={APK_DOWNLOAD_URL} className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
              aplikasi Android
            </a>
            .
          </p>

          <form onSubmit={masuk} className="mt-7 space-y-3">
            {galat && (
              <div role="alert" className="rounded-[10px] border border-[#ff6b6b]/30 bg-[#3a0d0d]/70 px-4 py-3 text-[14px] text-[#ffb4b4] backdrop-blur">
                {galat}
              </div>
            )}

            <label className="masuk-isian block">
              <span className="sr-only">Email</span>
              <input
                id="portal-email"
                type="email"
                required
                autoComplete="email"
                placeholder="Email kantor, mis. nama@magflow.co.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="masuk-isian relative block">
              <span className="sr-only">Kata sandi</span>
              <input
                id="portal-sandi"
                type={lihatSandi ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Kata sandi"
                value={sandi}
                onChange={(e) => setSandi(e.target.value)}
                className="!pr-24"
              />
              <button
                type="button"
                onClick={() => setLihatSandi((v) => !v)}
                className="absolute top-1/2 right-2 h-9 -translate-y-1/2 rounded-[7px] px-3 text-[12.5px] text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                {lihatSandi ? "Sembunyikan" : "Tampilkan"}
              </button>
            </label>

            {perluKode && (
              <div className="masuk-kartu space-y-2 pt-1">
                <p className="text-[13.5px] text-white/70">Verifikasi dua langkah aktif. Masukkan 6 angka dari aplikasi autentikator di HP Anda.</p>
                <label className="masuk-isian block">
                  <span className="sr-only">Kode verifikasi</span>
                  <input
                    id="portal-kode"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    autoFocus
                    placeholder="000000"
                    value={kode}
                    onChange={(e) => setKode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="!text-center !text-[24px] !tracking-[0.5em] tabular-nums"
                  />
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={memuat}
              className="masuk-tombol group mt-2 flex h-[52px] w-full items-center justify-between rounded-2xl px-5 text-[15px] font-medium text-white transition-transform active:scale-[0.99] disabled:opacity-60"
            >
              <span>{memuat ? "Memeriksa…" : perluKode ? "Verifikasi & masuk" : "Masuk"}</span>
              <svg width="14" height="12" viewBox="0 0 14 12" fill="none" aria-hidden="true" className="transition-transform group-hover:translate-x-1">
                <path d="M0.75 6H12.5M12.5 6L7.75 1.25M12.5 6L7.75 10.75" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </form>

          <p className="mt-6 border-t border-white/10 pt-5 text-[13px] leading-relaxed text-white/50">
            Lupa kata sandi atau kendala akun? Hubungi HR di{" "}
            <a href="https://wa.me/6281210616143" className="text-white/80 hover:text-white">
              +62 812-1061-6143
            </a>
            .
          </p>
          </div>
          <p className="mt-6 text-center">
            <Link href="/" className="text-[13.5px] text-white/55 transition hover:text-white">
              ← Kembali ke situs
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

/**
 * Latar hidup: jejak cahaya biru-putih yang mengalir di sepanjang lengkung, seperti arus pada penghantar.
 * Kanvas 2D ringan; berhenti saat tab tersembunyi dan menjadi gambar diam bila pengguna memilih kurangi gerak.
 */
function JejakCahaya() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const kanvas = ref.current;
    const ctx = kanvas?.getContext("2d");
    if (!kanvas || !ctx) return;
    const diam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const JALUR = Array.from({ length: 9 }, (_, i) => ({
      y: 0.18 + i * 0.085 + (i % 2 ? 0.02 : 0),
      amp: 0.05 + (i % 3) * 0.035,
      k: 1.4 + (i % 4) * 0.45,
      fase: i * 1.7,
      laju: 0.045 + (i % 5) * 0.012,
      panjang: 0.22 + (i % 3) * 0.1,
      warna: i % 3 === 0 ? [255, 255, 255] : i % 3 === 1 ? [92, 140, 255] : [47, 107, 255],
      mulai: (i * 0.37) % 1,
    }));

    const ukur = () => {
      w = kanvas.clientWidth;
      h = kanvas.clientHeight;
      kanvas.width = Math.round(w * dpr);
      kanvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const titik = (j: (typeof JALUR)[number], u: number, t: number) => {
      const x = -0.1 * w + u * 1.2 * w;
      const y = (j.y + Math.sin(u * j.k * Math.PI + j.fase + t * 0.12) * j.amp) * h;
      return [x, y] as const;
    };

    const gambar = (ms: number) => {
      const t = ms / 1000;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (const j of JALUR) {
        // garis rel samar
        ctx.beginPath();
        for (let s = 0; s <= 60; s++) {
          const [x, y] = titik(j, s / 60, t);
          if (s) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.strokeStyle = `rgba(${j.warna.join(",")},0.05)`;
        ctx.lineWidth = 1;
        ctx.stroke();

        // kepala cahaya yang mengalir
        const kepala = ((j.mulai + t * j.laju) % 1.4) - 0.2;
        const ruas = 28;
        for (let s = 0; s < ruas; s++) {
          const u0 = kepala - j.panjang * (1 - s / ruas);
          const u1 = kepala - j.panjang * (1 - (s + 1) / ruas);
          if (u1 < 0 || u0 > 1) continue;
          const [x0, y0] = titik(j, Math.max(0, u0), t);
          const [x1, y1] = titik(j, Math.min(1, u1), t);
          const a = (s + 1) / ruas;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.strokeStyle = `rgba(${j.warna.join(",")},${0.07 * a})`;
          ctx.lineWidth = 14 * a;
          ctx.lineCap = "round";
          ctx.stroke();
          ctx.strokeStyle = `rgba(${j.warna.join(",")},${0.75 * a * a})`;
          ctx.lineWidth = 1.6 * a + 0.4;
          ctx.stroke();
        }
      }
    };

    const putar = (ms: number) => {
      gambar(ms);
      raf = requestAnimationFrame(putar);
    };
    const saatTampak = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !diam) raf = requestAnimationFrame(putar);
    };

    ukur();
    gambar(9000);
    saatTampak();
    window.addEventListener("resize", ukur);
    document.addEventListener("visibilitychange", saatTampak);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", ukur);
      document.removeEventListener("visibilitychange", saatTampak);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="masuk-aurora masuk-aurora-1" />
      <div className="masuk-aurora masuk-aurora-2" />
      <div className="masuk-aurora masuk-aurora-3" />
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(0,0,0,0.35)_0%,transparent_60%)]" />
    </div>
  );
}

/** Halaman masuk Panel Kantor & Portal Klien (otomatis mengarahkan sesuai jenis akun). */
export default function PortalMasuk() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-black" />}>
      <FormPortalMasuk />
    </Suspense>
  );
}
