"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo, LogoNama } from "@/components/logo";
import { APK_DOWNLOAD_URL } from "@/components/situs/data";

const AKUN_KANTOR = [
  { label: "Rina · HR", email: "rina@magflow.co.id" },
  { label: "Direktur", email: "direktur@magflow.co.id" },
  { label: "Budi · PM", email: "pm@magflow.co.id" },
  { label: "Sari · Finance", email: "finance@magflow.co.id" },
  { label: "Wahyu · HSE", email: "hse@magflow.co.id" },
];

const AKUN_KLIEN = [{ label: "Bu Lestari · PT Garmen Cikarang", email: "lestari@garmencikarang.co.id" }];

function FormPortalMasuk() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "klien" ? "klien" : "karyawan";

  const [peran, setPeran] = useState<"karyawan" | "klien">(initialTab);
  const [email, setEmail] = useState(
    initialTab === "klien" ? "lestari@garmencikarang.co.id" : "rina@magflow.co.id",
  );
  const [tahap2fa, setTahap2fa] = useState(false);
  const [namaTerdeteksi, setNamaTerdeteksi] = useState<string | null>(null);
  const [kode, setKode] = useState("123456");
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "klien") {
      setPeran("klien");
      setEmail("lestari@garmencikarang.co.id");
      setTahap2fa(false);
      setGalat(null);
    } else if (t === "karyawan") {
      setPeran("karyawan");
      setEmail("rina@magflow.co.id");
      setTahap2fa(false);
      setGalat(null);
    }
  }, [searchParams]);

  function gantiTab(baru: "karyawan" | "klien") {
    setPeran(baru);
    setEmail(baru === "karyawan" ? "rina@magflow.co.id" : "lestari@garmencikarang.co.id");
    setTahap2fa(false);
    setNamaTerdeteksi(null);
    setGalat(null);
  }

  async function lanjut(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);
    setMemuat(true);

    try {
      if (!tahap2fa) {
        const res = await fetch("/api/auth/portal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ aksi: "kirim_kode", peran, email }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          nama?: string;
          jabatan?: string;
          galat?: string;
        };
        if (!res.ok || !data.ok) {
          setGalat(data.galat ?? "Email tidak ditemukan.");
          return;
        }
        setNamaTerdeteksi(data.nama ? `${data.nama}${data.jabatan ? ` · ${data.jabatan}` : ""}` : null);
        setTahap2fa(true);
        return;
      }

      const res = await fetch("/api/auth/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aksi: "verifikasi", peran, email, kode }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        tujuan?: string;
        galat?: string;
      };
      if (!res.ok || !data.ok) {
        setGalat(data.galat ?? "Verifikasi 2FA gagal.");
        return;
      }
      router.push(data.tujuan ?? (peran === "klien" ? "/portal" : "/kantor"));
      router.refresh();
    } catch {
      setGalat("Gagal menghubungi server autentikasi. Periksa koneksi internet Anda.");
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
          <Link href="/" className="text-label font-medium text-aksen hover:underline">
            ← Website utama
          </Link>
        </div>

        <form onSubmit={lanjut} className="mx-auto my-8 w-full max-w-md space-y-5">
          <div>
            <h1 className="text-judul font-semibold text-teks">
              {peran === "karyawan" ? "Masuk Web Kantor" : "Masuk Portal Klien"}
            </h1>
            <p className="mt-1 text-label text-teks-2">
              Untuk staf kantor (HR, PM, Finance, HSE, Direktur) dan klien. Teknisi lapangan masuk
              lewat{" "}
              <Link href="/masuk" className="font-medium text-aksen underline">
                aplikasi HP
              </Link>
              .
            </p>
          </div>

          {/* Segmented Control Panel Kantor vs Panel Klien */}
          <div className="grid grid-cols-2 rounded-daftar bg-[#E4E4E7]/85 p-1">
            {(
              [
                ["karyawan", "Panel Kantor"],
                ["klien", "Panel Klien"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => gantiTab(id)}
                className={`min-h-[40px] rounded-[9px] text-label font-medium transition ${
                  peran === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2 hover:text-teks"
                }`}
              >
                {label}
              </button>
            ))}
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
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="portal-email" className="block text-label text-samar">
                  {peran === "karyawan" ? "Email kantor terdaftar" : "Email perwakilan klien"}
                </label>
                <input
                  id="portal-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 w-full rounded-tombol border border-garis bg-white px-3.5 text-isi focus:border-aksen focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-[12px] text-samar">Akun aktif di Supabase (klik untuk pilih):</p>
                <div className="flex flex-wrap gap-1.5">
                  {(peran === "karyawan" ? AKUN_KANTOR : AKUN_KLIEN).map((a) => (
                    <button
                      key={a.email}
                      type="button"
                      onClick={() => {
                        setEmail(a.email);
                        setGalat(null);
                      }}
                      className={`rounded-tombol border px-2.5 py-1 text-[12px] font-medium transition ${
                        email.toLowerCase() === a.email
                          ? "border-aksen bg-aksen/10 text-aksen"
                          : "border-garis bg-latar text-teks-2 hover:border-aksen/40"
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-daftar border border-garis bg-latar px-3.5 py-2.5 text-label">
                <p className="font-semibold text-teks">{namaTerdeteksi ?? email}</p>
                <p className="text-[12px] text-samar">{email}</p>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="portal-otp" className="block text-label text-samar">
                  Kode verifikasi dua langkah (2FA — WhatsApp)
                </label>
                <input
                  id="portal-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={kode}
                  onChange={(e) => setKode(e.target.value.replace(/\D/g, ""))}
                  className="h-12 w-full rounded-tombol border border-garis bg-white px-3.5 text-isi tracking-[0.35em] focus:border-aksen focus:outline-none"
                />
                <p className="text-[12px] text-samar">
                  Gunakan kode <strong className="text-teks">123456</strong> selama gateway WhatsApp
                  belum diaktifkan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTahap2fa(false);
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
              ? "Memverifikasi ke Supabase..."
              : tahap2fa
                ? peran === "karyawan"
                  ? "Verifikasi & buka Web Kantor"
                  : "Verifikasi & buka Portal Klien"
                : "Kirim kode verifikasi (2FA)"}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-garis pt-4 text-[12px] text-samar">
            <span>Teknisi / Site Lead lapangan?</span>
            <div className="flex items-center gap-3">
              <Link href="/masuk" className="font-medium text-aksen hover:underline">
                Masuk Aplikasi HP
              </Link>
              <span>·</span>
              <a href={APK_DOWNLOAD_URL} className="font-medium text-aksen hover:underline">
                Unduh APK v1.0
              </a>
            </div>
          </div>
        </form>

        <p className="text-[12px] text-samar">
          Masalah masuk? Hubungi Rina (HR) di +62 812-1061-6143 atau magflow.e.persada@gmail.com.
        </p>
      </div>

      {/* Panel biru gelap kanan sesuai hal-43 */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-pita p-14 text-white lg:flex">
        <div className="relative z-10 inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3.5 py-1 text-[12px] text-white/80">
          <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
          Tersambung langsung ke Supabase PostgreSQL (Singapura)
        </div>

        <Logo
          aria-hidden
          className="pointer-events-none absolute -right-16 top-16 h-[420px] w-auto opacity-10"
        />

        <div className="relative z-10 max-w-md space-y-3">
          <p className="text-[24px] leading-8 font-semibold">
            {peran === "karyawan"
              ? "Absen, laporan lapangan, persetujuan, payroll, dan tagihan dari seluruh site dalam satu panel kantor"
              : "Pantau progres harian proyek, dokumen uji ber-QR, dan tanda tangan BAST digital langsung dari portal klien"}
          </p>
          <p className="text-label text-white/70">
            PT. Magflow Elektrindo Persada · 8 peran terpisah dengan Row Level Security
          </p>
        </div>
      </div>
    </main>
  );
}

/** Layar P-Masuk (Masuk Web Kantor + 2FA & Portal Klien) mengikuti kanvas hal-43 & PRD. */
export default function PortalMasuk() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-latar" />}>
      <FormPortalMasuk />
    </Suspense>
  );
}
