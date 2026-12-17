"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo, LogoNama } from "@/components/logo";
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
        setGalat(
          data.galat ??
            "Periksa kembali alamat email dan kata sandi Anda, atau hubungi HR bila lupa sandi.",
        );
        return;
      }
      router.push(data.tujuan ?? "/kantor");
      router.refresh();
    } catch {
      setGalat("Koneksi terputus. Periksa jaringan internet Anda lalu coba masuk kembali.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col justify-between bg-kartu p-6 sm:p-12">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex min-h-[44px] items-center">
            <LogoNama />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center text-label font-medium text-samar transition-colors hover:text-teks"
          >
            ← Beranda
          </Link>
        </div>

        <form onSubmit={masuk} className="mx-auto my-10 w-full max-w-sm space-y-5">
          <div>
            <h1 className="text-[28px] leading-9 font-semibold text-teks">Masuk Portal</h1>
            <p className="mt-1.5 text-label text-teks-2">
              Untuk staf kantor, manajemen, dan pemilik proyek. Teknisi lapangan masuk melalui{" "}
              <a href={APK_DOWNLOAD_URL} className="font-medium text-aksen hover:underline">
                aplikasi Android FieldOps
              </a>
              .
            </p>
          </div>

          <div aria-live="polite">
            {galat && (
              <div
                role="alert"
                className="rounded-daftar border border-bahaya/25 bg-[#FEF2F2] px-3.5 py-2.5 text-label text-bahaya"
              >
                {galat}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="portal-email" className="block text-label font-medium text-teks">
              Email
            </label>
            <input
              id="portal-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              spellCheck={false}
              placeholder="nama@magflow.co.id…"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 w-full rounded-tombol border border-garis bg-white px-3.5 text-base text-teks placeholder:text-samar/60 focus:border-aksen focus:outline-none sm:text-isi"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="portal-sandi" className="block text-label font-medium text-teks">
                Kata sandi
              </label>
              <button
                type="button"
                onClick={() => setLihatSandi((v) => !v)}
                className="inline-flex min-h-[36px] items-center px-1 text-[12.5px] font-medium text-aksen hover:underline"
              >
                {lihatSandi ? "Sembunyikan" : "Tampilkan"}
              </button>
            </div>
            <input
              id="portal-sandi"
              name="password"
              type={lihatSandi ? "text" : "password"}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={sandi}
              onChange={(e) => setSandi(e.target.value)}
              className="h-12 w-full rounded-tombol border border-garis bg-white px-3.5 text-base text-teks placeholder:text-samar/60 focus:border-aksen focus:outline-none sm:text-isi"
            />
          </div>

          <button
            type="submit"
            disabled={memuat}
            className="tombol tombol-utama w-full disabled:opacity-60"
          >
            {memuat ? "Memeriksa…" : "Masuk Portal"}
          </button>
        </form>

        <p className="text-[12.5px] text-samar tabular-nums">
          Lupa kata sandi atau kendala akun? Hubungi HR di +62 812-1061-6143.
        </p>
      </div>

      <div className="relative hidden flex-col justify-end overflow-hidden bg-pita p-14 text-white lg:flex">
        <Logo
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 top-16 h-[420px] w-auto opacity-10"
        />

        <div className="relative z-10 max-w-md space-y-2.5">
          <p className="text-[24px] leading-8 font-semibold">
            Absensi lapangan, lembar uji ber-QR, persetujuan K3, dan tagihan proyek dalam satu portal
          </p>
          <p className="text-label text-white/70">PT. Magflow Elektrindo Persada</p>
        </div>
      </div>
    </main>
  );
}

export default function PortalMasuk() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-kartu" />}>
      <FormPortalMasuk />
    </Suspense>
  );
}
