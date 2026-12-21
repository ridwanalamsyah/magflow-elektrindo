"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/logo";
import { APK_DOWNLOAD_URL } from "@/components/situs/data";

function FormPortalMasuk() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [lihatSandi, setLihatSandi] = useState(false);
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function masuk(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);
    setMemuat(true);

    try {
      const res = await fetch("/api/auth/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, sandi }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        tujuan?: string;
        galat?: string;
      };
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
    <main className="masuk-latar relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
      <LatarBergerak />
      <div className="masuk-kartu relative z-10 w-full max-w-[420px]">
        <div className="mb-6 flex justify-center">
          <Link href="/" aria-label="Beranda Magflow" className="text-white">
            <span className="inline-flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-white shadow-lg">
                <Logo className="h-7 w-auto" />
              </span>
              <span className="text-[15px] leading-tight font-semibold text-white">
                PT. Magflow
                <br />
                Elektrindo Persada
              </span>
            </span>
          </Link>
        </div>
        <div className="rounded-[20px] border border-white/60 bg-white/92 p-6 shadow-[0_24px_80px_-20px_rgba(4,18,45,0.55)] backdrop-blur-xl sm:p-8">
        <form onSubmit={masuk} className="space-y-5">
          <div>
            <h1 className="text-[26px] leading-9 font-semibold text-teks">Masuk ke Magflow</h1>
            <p className="mt-1.5 text-label text-teks-2">
              Untuk admin kantor, manajemen, dan klien. Teknisi lapangan masuk lewat{" "}
              <a href={APK_DOWNLOAD_URL} className="font-medium text-aksen hover:underline">
                aplikasi Android
              </a>
              .
            </p>
          </div>

          {galat && (
            <div
              role="alert"
              className="rounded-daftar border border-bahaya/25 bg-[#FEF2F2] px-3.5 py-2.5 text-label text-bahaya"
            >
              {galat}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="portal-email" className="block text-label text-samar">
              Email
            </label>
            <input
              id="portal-email"
              type="email"
              required
              autoComplete="email"
              placeholder="nama@magflow.co.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 w-full rounded-tombol border border-garis bg-white px-3.5 text-isi text-teks placeholder:text-samar/60 focus:border-aksen focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="portal-sandi" className="block text-label text-samar">
                Kata sandi
              </label>
              <button
                type="button"
                onClick={() => setLihatSandi((v) => !v)}
                className="text-[12px] font-medium text-aksen hover:underline"
              >
                {lihatSandi ? "Sembunyikan" : "Tampilkan"}
              </button>
            </div>
            <input
              id="portal-sandi"
              type={lihatSandi ? "text" : "password"}
              required
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              value={sandi}
              onChange={(e) => setSandi(e.target.value)}
              className="h-12 w-full rounded-tombol border border-garis bg-white px-3.5 text-isi text-teks placeholder:text-samar/60 focus:border-aksen focus:outline-none"
            />
          </div>

          <button type="submit" disabled={memuat} className="tombol tombol-utama w-full disabled:opacity-60">
            {memuat ? "Memeriksa..." : "Masuk"}
          </button>
        </form>
          <p className="mt-6 border-t border-garis pt-4 text-center text-[12px] text-samar">
            Lupa kata sandi atau kendala akun? Hubungi HR di +62 812-1061-6143.
          </p>
        </div>
        <p className="mt-5 text-center text-label">
          <Link href="/" className="text-white/75 transition hover:text-white">
            ← Kembali ke beranda
          </Link>
        </p>
      </div>
    </main>
  );
}

/** Latar animasi: cahaya biru yang bergerak pelan dan garis aliran listrik. Mati bila pengguna memilih kurangi gerak. */
function LatarBergerak() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="masuk-cahaya masuk-cahaya-1" />
      <div className="masuk-cahaya masuk-cahaya-2" />
      <div className="masuk-cahaya masuk-cahaya-3" />
      <svg className="absolute inset-0 h-full w-full opacity-[0.18]" preserveAspectRatio="none" viewBox="0 0 1200 800">
        {[120, 260, 400, 540, 680].map((y, i) => (
          <path key={y} className="masuk-aliran" style={{ animationDelay: `${i * -1.7}s` }} d={`M-50 ${y} C 250 ${y - 60}, 450 ${y + 60}, 650 ${y} S 1050 ${y - 60}, 1250 ${y}`} fill="none" stroke="#8AB8FF" strokeWidth="1.2" />
        ))}
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(3,12,30,0.55)_100%)]" />
    </div>
  );
}

/** Halaman masuk Panel Kantor & Portal Klien (otomatis mengarahkan sesuai jenis akun). */
export default function PortalMasuk() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-kartu" />}>
      <FormPortalMasuk />
    </Suspense>
  );
}
