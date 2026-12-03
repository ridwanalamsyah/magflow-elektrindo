"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo, LogoNama } from "@/components/logo";
import { APK_DOWNLOAD_URL } from "@/components/situs/data";

function FormPortalMasuk() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [tahap2fa, setTahap2fa] = useState(false);
  const [namaTerdeteksi, setNamaTerdeteksi] = useState<string | null>(null);
  const [kode, setKode] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function lanjut(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);
    setMemuat(true);

    try {
      if (!tahap2fa) {
        const res = await fetch("/api/auth/portal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ aksi: "kirim_kode", email }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          nama?: string;
          jabatan?: string;
          galat?: string;
        };
        if (!res.ok || !data.ok) {
          setGalat(data.galat ?? "Email belum terdaftar aktif.");
          return;
        }
        setNamaTerdeteksi(data.nama ? `${data.nama}${data.jabatan ? ` · ${data.jabatan}` : ""}` : null);
        setKode("");
        setTahap2fa(true);
        return;
      }

      const res = await fetch("/api/auth/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aksi: "verifikasi", email, kode }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        tujuan?: string;
        galat?: string;
      };
      if (!res.ok || !data.ok) {
        setGalat(data.galat ?? "Kode verifikasi tidak sesuai.");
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
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col justify-between bg-kartu p-6 sm:p-12">
        <div className="flex items-center justify-between gap-3">
          <Link href="/">
            <LogoNama />
          </Link>
          <Link href="/" className="text-label font-medium text-samar transition hover:text-teks">
            ← Beranda
          </Link>
        </div>

        <form onSubmit={lanjut} className="mx-auto my-10 w-full max-w-sm space-y-5">
          <div>
            <h1 className="text-[28px] leading-9 font-semibold text-teks">Masuk</h1>
            <p className="mt-1.5 text-label text-teks-2">
              Untuk staf kantor dan klien. Teknisi lapangan masuk lewat{" "}
              <a href={APK_DOWNLOAD_URL} className="font-medium text-aksen hover:underline">
                aplikasi di HP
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

          {!tahap2fa ? (
            <div className="space-y-1.5">
              <label htmlFor="portal-email" className="block text-label text-samar">
                Email terdaftar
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
          ) : (
            <div className="space-y-3">
              <div className="rounded-daftar border border-garis bg-latar px-3.5 py-2.5 text-label">
                <p className="font-semibold text-teks">{namaTerdeteksi ?? email}</p>
                <p className="text-[12px] text-samar">{email}</p>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="portal-otp" className="block text-label text-samar">
                  Kode verifikasi 6 angka
                </label>
                <input
                  id="portal-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  placeholder="000000"
                  value={kode}
                  onChange={(e) => setKode(e.target.value.replace(/\D/g, ""))}
                  className="h-12 w-full rounded-tombol border border-garis bg-white px-3.5 text-isi tracking-[0.35em] text-teks placeholder:tracking-normal placeholder:text-samar/50 focus:border-aksen focus:outline-none"
                />
                <p className="text-[12px] text-samar">
                  Masukkan kode 6 angka yang dikirim ke nomor WhatsApp terdaftar Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTahap2fa(false);
                  setKode("");
                  setGalat(null);
                }}
                className="text-[12px] font-medium text-aksen hover:underline"
              >
                ← Ganti alamat email
              </button>
            </div>
          )}

          <button type="submit" disabled={memuat} className="tombol tombol-utama w-full disabled:opacity-60">
            {memuat
              ? "Memeriksa..."
              : tahap2fa
                ? "Verifikasi dan masuk"
                : "Kirim kode masuk"}
          </button>
        </form>

        <p className="text-[12px] text-samar">
          Masalah masuk? Hubungi Rina, HR, di +62 812-1061-6143.
        </p>
      </div>

      {/* Panel biru gelap kanan persis desain hal-43 */}
      <div className="relative hidden flex-col justify-end overflow-hidden bg-pita p-14 text-white lg:flex">
        <Logo
          aria-hidden
          className="pointer-events-none absolute -right-16 top-16 h-[420px] w-auto opacity-10"
        />

        <div className="relative z-10 max-w-md space-y-2.5">
          <p className="text-[24px] leading-8 font-semibold">
            Absen, laporan, persetujuan, dan tagihan dari seluruh site dalam satu tempat
          </p>
          <p className="text-label text-white/65">PT. Magflow Elektrindo Persada</p>
        </div>
      </div>
    </main>
  );
}

/** Halaman masuk portal (otomatis mengarahkan sesuai akun kantor atau klien). */
export default function PortalMasuk() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-kartu" />}>
      <FormPortalMasuk />
    </Suspense>
  );
}
