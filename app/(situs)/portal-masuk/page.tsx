"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MagflowBrandLockup } from "@/components/logo";
import { APK_DOWNLOAD_URL } from "@/components/situs/data";

function FormPortalMasuk() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dariKlien = searchParams.get("tab") === "klien";

  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [lihatSandi, setLihatSandi] = useState(false);
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);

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
            "Email atau kata sandi tidak sesuai. Periksa kembali atau hubungi HR bila lupa kata sandi.",
        );
        emailRef.current?.focus();
        return;
      }
      router.push(data.tujuan ?? (dariKlien ? "/portal" : "/kantor"));
      router.refresh();
    } catch {
      setGalat("Koneksi terputus. Periksa jaringan internet Anda lalu coba kembali.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#F5F6F8] font-sans text-[#0F172A]">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="inline-flex min-h-[40px] items-center" aria-label="Beranda PT. Magflow Elektrindo Persada">
          <MagflowBrandLockup mode="original" size="compact" />
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-medium text-[#475569] transition-colors duration-150 hover:text-[#0F172A]"
        >
          <span aria-hidden="true">←</span>
          <span>Kembali ke situs</span>
        </Link>
      </header>

      <main id="konten-utama" className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-[392px]">
          <div className="rounded-[4px] border border-[#DCE1EA] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="border-b border-[#EEF1F6] px-7 pt-6 pb-5">
              <h1 className="text-[19px] leading-snug font-semibold tracking-[-0.015em] text-[#0F172A]">
                Masuk ke sistem
              </h1>
              <p className="mt-1 text-[13.5px] leading-normal text-[#64748B]">
                Panel Kantor dan Portal Klien Proyek
              </p>
            </div>

            <form onSubmit={masuk} className="space-y-4 px-7 py-6">
              {galat && (
                <div
                  role="alert"
                  className="rounded-[4px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] leading-snug text-[#991B1B]"
                >
                  {galat}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="portal-email" className="block text-[13px] font-medium text-[#1E293B]">
                  Alamat email
                </label>
                <input
                  ref={emailRef}
                  id="portal-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  spellCheck={false}
                  placeholder={dariKlien ? "nama@perusahaan.co.id" : "nama@magflow.co.id"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 text-base text-[#0F172A] transition-[border-color,box-shadow] duration-150 placeholder:text-[#94A3B8] focus:border-[#15499A] focus:ring-2 focus:ring-[#15499A]/12 focus:outline-none sm:text-[14px]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="portal-sandi" className="block text-[13px] font-medium text-[#1E293B]">
                    Kata sandi
                  </label>
                  <button
                    type="button"
                    onClick={() => setLihatSandi((v) => !v)}
                    className="text-[12.5px] font-medium text-[#64748B] transition-colors duration-150 hover:text-[#0F172A]"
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
                  value={sandi}
                  onChange={(e) => setSandi(e.target.value)}
                  className="h-10 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 text-base text-[#0F172A] transition-[border-color,box-shadow] duration-150 placeholder:text-[#94A3B8] focus:border-[#15499A] focus:ring-2 focus:ring-[#15499A]/12 focus:outline-none sm:text-[14px]"
                />
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={memuat}
                  className="inline-flex h-10 w-full items-center justify-center rounded-[4px] bg-[#15499A] px-4 text-[13.5px] font-medium text-white transition-colors duration-150 hover:bg-[#0D3677] active:bg-[#0A2B60] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {memuat ? "Memeriksa akun…" : "Masuk"}
                </button>
              </div>
            </form>

            <div className="border-t border-[#E8ECF2] bg-[#FAFBFD] px-7 py-3.5 text-[12.5px] leading-normal text-[#64748B]">
              Teknisi lapangan masuk melalui{" "}
              <a
                href={APK_DOWNLOAD_URL}
                className="font-medium text-[#15499A] hover:underline"
              >
                aplikasi Android FieldOps
              </a>
              .
            </div>
          </div>

          <p className="mt-4 text-center text-[12px] leading-relaxed text-[#64748B] tabular-nums">
            Kendala akses atau lupa kata sandi: hubungi HR &amp; Administrasi Proyek di +62 812-1061-6143.
          </p>
        </div>
      </main>
    </div>
  );
}

export default function PortalMasuk() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#F5F6F8]" />}>
      <FormPortalMasuk />
    </Suspense>
  );
}
