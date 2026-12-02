"use client";

import Link from "next/link";
import { Logo } from "@/components/logo";

interface Props {
  judul: string;
  subjudul: string;
  rincian?: {
    judul: string;
    barisKedua: string;
    statusTeks: string;
    statusJenis: "baik" | "peringatan";
  };
  tombolUtama: { label: string; href: string };
  tautanKedua?: { label: string; href: string };
}

/**
 * Layar sukses dengan pita biru gelap (#0E1A33) dan logo besar terpotong 10%
 * yang muncul bergelombang dari kiri ke kanan sambil zoom pelan, lalu centang
 * hijau (PRD › Panduan desain › Gerak & kanvas hal-09 `done`).
 */
export function LayarSukses({ judul, subjudul, rincian, tombolUtama, tautanKedua }: Props) {
  return (
    <div className="flex min-h-dvh flex-col bg-kartu">
      {/* Pita biru gelap di atas */}
      <div className="relative flex h-[38vh] min-h-[240px] items-center justify-center overflow-hidden bg-pita">
        <Logo
          aria-hidden
          className="animasi-logo-gelombang pointer-events-none absolute -right-12 -bottom-10 h-[270px] w-auto select-none"
        />

        <div className="animasi-centang relative z-10 flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-sm">
          <svg
            width="36"
            height="36"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#15803D"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-label="Berhasil"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
      </div>

      {/* Isi bawah */}
      <div className="flex flex-1 flex-col justify-between px-5 pt-7 pb-6">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <h1 className="text-judul font-semibold text-teks">{judul}</h1>
            <p className="text-isi text-teks-2">{subjudul}</p>
          </div>

          {rincian && (
            <div className="space-y-1 rounded-daftar bg-latar p-4 text-label">
              <p className="font-semibold text-teks">{rincian.judul}</p>
              <p className="text-teks-2">{rincian.barisKedua}</p>
              <p
                className={`font-medium ${
                  rincian.statusJenis === "baik" ? "text-baik" : "text-peringatan"
                }`}
              >
                {rincian.statusTeks}
              </p>
            </div>
          )}
        </div>

        <div className="mt-8 space-y-3">
          <Link href={tombolUtama.href} className="tombol tombol-utama w-full">
            {tombolUtama.label}
          </Link>
          {tautanKedua && (
            <Link
              href={tautanKedua.href}
              className="block min-h-ketuk py-2 text-center text-label font-medium text-aksen underline underline-offset-4"
            >
              {tautanKedua.label}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
