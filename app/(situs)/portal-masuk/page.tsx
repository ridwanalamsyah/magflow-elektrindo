/* eslint-disable @next/next/no-img-element */
"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MagflowBrandLockup } from "@/components/logo";
import { APK_DOWNLOAD_URL } from "@/components/situs/data";

type ModeMasuk = "karyawan" | "klien";

function FormPortalMasuk() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabUrl: ModeMasuk = searchParams.get("tab") === "klien" ? "klien" : "karyawan";

  const [mode, setMode] = useState<ModeMasuk>(tabUrl);
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [lihatSandi, setLihatSandi] = useState(false);
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMode(tabUrl);
  }, [tabUrl]);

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
        emailRef.current?.focus();
        return;
      }
      router.push(data.tujuan ?? (mode === "klien" ? "/portal" : "/kantor"));
      router.refresh();
    } catch {
      setGalat("Koneksi terputus. Periksa jaringan internet Anda lalu coba masuk kembali.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <main className="grid min-h-dvh bg-white text-[#0B192F] lg:grid-cols-12">
      <div className="flex flex-col justify-between border-r border-[#15499A]/14 bg-white p-6 sm:p-12 lg:col-span-6 xl:col-span-5 xl:p-14">
        <div className="flex items-center justify-between gap-3 border-b border-[#15499A]/12 pb-5">
          <Link href="/" className="inline-flex min-h-[44px] items-center">
            <MagflowBrandLockup mode="original" size="header" />
          </Link>
          <Link
            href="/"
            className="group inline-flex min-h-[44px] items-center gap-2 text-[13.5px] font-medium text-[#15499A]"
          >
            <svg
              width="11"
              height="9"
              viewBox="0 0 11 9"
              fill="none"
              aria-hidden="true"
              className="rotate-180 transition-transform duration-150 group-hover:-translate-x-0.5"
            >
              <path
                d="M0.5 4.5H10M10 4.5L6.25 0.75M10 4.5L6.25 8.25"
                stroke="currentColor"
                strokeWidth="1.35"
              />
            </svg>
            <span className="ant-draw-link">Beranda</span>
          </Link>
        </div>

        <form onSubmit={masuk} className="mx-auto my-10 w-full max-w-[408px] space-y-6">
          <div>
            <h1 className="u-h4 text-[#0B192F]">
              <span className="ant-line-mask">
                <span className="ant-line-inner">MASUK SISTEM MAGFLOW</span>
              </span>
            </h1>
            <p className="ant-hero-follow mt-2.5 text-[14.5px] leading-[1.5] text-[#243247]">
              Akses terpadu Panel Kantor dan Portal Klien Proyek. Teknisi lapangan menggunakan{" "}
              <a href={APK_DOWNLOAD_URL} className="ant-draw-link font-medium text-[#15499A]">
                aplikasi Android FieldOps
              </a>
              .
            </p>
          </div>

          {/* Context-Aware Sliding Architectural Role Selector */}
          <div
            role="tablist"
            aria-label="Pilih jalur akses"
            className="ant-hero-follow relative grid grid-cols-2 border border-[#15499A]/22 bg-[#F6F5F0] p-1"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] bg-[#0B1A33] transition-transform duration-240 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: mode === "klien" ? "translateX(100%)" : "translateX(0%)" }}
            />
            <button
              type="button"
              role="tab"
              aria-selected={mode === "karyawan"}
              onClick={() => setMode("karyawan")}
              className={`relative z-10 min-h-[40px] px-3 text-[13px] font-medium transition-colors duration-200 ${
                mode === "karyawan" ? "text-white" : "text-[#243247] hover:text-[#0B192F]"
              }`}
            >
              Panel Kantor
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "klien"}
              onClick={() => setMode("klien")}
              className={`relative z-10 min-h-[40px] px-3 text-[13px] font-medium transition-colors duration-200 ${
                mode === "klien" ? "text-white" : "text-[#243247] hover:text-[#0B192F]"
              }`}
            >
              Portal Klien
            </button>
          </div>

          <div aria-live="polite">
            {galat && (
              <div
                role="alert"
                className="ant-tab-panel border border-bahaya/35 bg-[#FEF2F2] px-4 py-3 text-[13.5px] leading-[1.45] text-bahaya"
              >
                {galat}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label htmlFor="portal-email" className="block text-[13.5px] font-medium text-[#0B192F]">
              {mode === "klien" ? "Email perwakilan proyek" : "Email kantor"}
            </label>
            <input
              ref={emailRef}
              id="portal-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              spellCheck={false}
              placeholder={
                mode === "klien" ? "perwakilan@perusahaan.co.id…" : "nama@magflow.co.id…"
              }
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-[50px] w-full rounded-none border border-[#15499A]/25 bg-[#F6F5F0]/55 px-4 text-base text-[#0B192F] transition-[border-color,background-color] duration-150 placeholder:text-[#243247]/45 focus:border-[#15499A] focus:bg-white focus:outline-none sm:text-[15px]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="portal-sandi" className="block text-[13.5px] font-medium text-[#0B192F]">
                Kata sandi
              </label>
              <button
                type="button"
                onClick={() => setLihatSandi((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1.5 px-1 text-[12.5px] font-medium text-[#15499A] transition-colors hover:text-[#0B1A33]"
              >
                <span className="ant-icon-swap" aria-hidden="true">
                  <span className={`ant-icon-layer ${lihatSandi ? "is-shown" : "is-hidden"}`}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                      <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.1A10.7 10.7 0 0112 5c6 0 9.8 5.3 10 7-.2 1-1.3 2.8-3.2 4.3M6.2 6.2C4 7.7 2.4 9.9 2 12c.2 1.7 4 7 10 7 1.6 0 3.1-.4 4.4-1" />
                    </svg>
                  </span>
                  <span className={`ant-icon-layer ${lihatSandi ? "is-hidden" : "is-shown"}`}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                      <path d="M2 12c.2-1.7 4-7 10-7s9.8 5.3 10 7c-.2 1.7-4 7-10 7S2.2 13.7 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </span>
                </span>
                <span>{lihatSandi ? "Sembunyikan" : "Tampilkan"}</span>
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
              className="h-[50px] w-full rounded-none border border-[#15499A]/25 bg-[#F6F5F0]/55 px-4 text-base text-[#0B192F] transition-[border-color,background-color] duration-150 placeholder:text-[#243247]/45 focus:border-[#15499A] focus:bg-white focus:outline-none sm:text-[15px]"
            />
          </div>

          <button
            type="submit"
            disabled={memuat}
            className="ant-button ant-button--black-solid w-full disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="ant-button-text flex-1 justify-center !px-5">
              {memuat
                ? "Memverifikasi kredensial…"
                : mode === "klien"
                  ? "Masuk Portal Klien"
                  : "Masuk Panel Kantor"}
            </span>
            <span className="ant-button-icon">
              {memuat ? (
                <span className="size-4 animate-spin rounded-full border-2 border-white/35 border-t-white" aria-hidden="true" />
              ) : (
                <svg width="12" height="10" viewBox="0 0 12 10" fill="none" aria-hidden="true">
                  <path
                    d="M0.75 5H10.5M10.5 5L6.5 1M10.5 5L6.5 9"
                    stroke="currentColor"
                    strokeWidth="1.35"
                  />
                </svg>
              )}
            </span>
          </button>
        </form>

        <div className="border-t border-[#15499A]/12 pt-4 text-[12.5px] leading-[1.5] text-[#243247]/75 tabular-nums">
          Kendala akun atau pengaturan ulang kata sandi ditangani HR &amp; Administrasi Proyek di +62 812-1061-6143.
        </div>
      </div>

      {/* Right Architectural Engineering Pane */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#0B1A33] p-14 text-white lg:col-span-6 lg:flex xl:col-span-7 xl:p-20">
        <img
          src="/assets/generated/img-e58d3287bac51485.jpg"
          alt="Gardu Induk Tegangan Tinggi PLN"
          width={1440}
          height={960}
          className="ant-hero-media pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-42"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07152B]/94 via-[#0B1A33]/72 to-[#0B1A33]/48"
        />

        <div className="relative z-10 flex items-center justify-between border-b border-white/18 pb-6">
          <span className="u-pilat-15 text-[#8AB8FF]">FIELDOPS &amp; ENTERPRISE PORTAL</span>
          <span className="text-[13px] text-white/75">70–500 kV · T&amp;C · PLTS</span>
        </div>

        <div className="ant-hero-follow relative z-10 max-w-xl space-y-8">
          <p className="u-h4 text-white">
            KENDALI OPERASI LAPANGAN, SERTIFIKAT UJI BER-QR, DAN PROGRES KLIEN DALAM SATU SISTEM
          </p>

          <div className="grid gap-5 border-t border-white/20 pt-6 sm:grid-cols-3">
            <div>
              <p className="u-pilat-15 text-[#8AB8FF]">PANEL KANTOR</p>
              <p className="mt-1.5 text-[13.5px] leading-[1.45] text-white/80">
                Persetujuan pengajuan, K3 &amp; AK3, absensi site, penagihan kontrak, dan payroll.
              </p>
            </div>
            <div>
              <p className="u-pilat-15 text-[#8AB8FF]">PORTAL KLIEN</p>
              <p className="mt-1.5 text-[13.5px] leading-[1.45] text-white/80">
                Pantau progres harian berfoto, unduh laporan hasil uji QR, dan tanda tangan BAST.
              </p>
            </div>
            <div>
              <p className="u-pilat-15 text-[#8AB8FF]">JEJAK TERUKUR</p>
              <p className="mt-1.5 text-[13.5px] leading-[1.45] text-white/80">
                Seluruh dokumen komisioning tersimpan utuh dengan riwayat saksi dan kalibrasi alat.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function PortalMasuk() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-white" />}>
      <FormPortalMasuk />
    </Suspense>
  );
}
