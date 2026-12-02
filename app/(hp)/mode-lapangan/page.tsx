"use client";

import { useState } from "react";
import Link from "next/link";
import { LogoNama } from "@/components/logo";
import { TombolTahan } from "@/components/tombol-tahan";
import { LayarSukses } from "@/components/layar-sukses";
import { DAFTAR_APD, type IdApd } from "@/lib/absen/layanan";

/**
 * Layar B-Mobile (Mode lapangan — teks besar, kontras tinggi, tahan absen
 * untuk pemakaian dengan sarung tangan di bawah terik matahari) — hal-05.
 */
export default function ModeLapangan() {
  const [apd, setApd] = useState<Record<IdApd, boolean>>({
    helm: true,
    rompi: true,
    sepatu: true,
    sarung_tangan: false,
  });
  const [selesai, setSelesai] = useState(false);

  const lengkap = Object.values(apd).every(Boolean);

  if (selesai) {
    return (
      <LayarSukses
        judul="Kamu sudah masuk"
        subjudul="Absen mode lapangan tercatat (42 m dari titik pusat, APD 4 dari 4)."
        tombolUtama={{ label: "Kembali ke beranda", href: "/beranda" }}
      />
    );
  }

  return (
    <main className="flex min-h-dvh flex-col bg-kartu pb-8">
      <header className="flex items-center justify-between border-b border-garis px-3 py-3">
        <div className="flex items-center gap-1">
          <Link href="/menu" className="flex h-11 w-11 items-center justify-center text-[22px] text-samar">
            ‹
          </Link>
          <LogoNama />
        </div>
        <Link
          href="/k3/sos"
          className="flex h-11 items-center rounded-tombol bg-bahaya px-4 text-isi font-semibold text-white"
        >
          SOS
        </Link>
      </header>

      <div className="flex flex-1 flex-col gap-5 px-5 pt-5">
        <div>
          <h1 className="text-[24px] font-semibold text-teks">GI 150 kV Sukarame</h1>
          <p className="text-isi text-teks-2">Bay trafo 2, jam server 07.42</p>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline gap-3">
            <span className="text-[48px] leading-none font-semibold text-teks tabular-nums">
              42 m
            </span>
            <span className="text-isi text-teks-2">dari titik pusat, batas 200 m</span>
          </div>
          <span className="inline-block rounded-md bg-[#E8F5EC] px-3 py-1 text-isi font-semibold text-baik">
            Di dalam area kerja
          </span>
        </div>

        <div className="space-y-2.5">
          <p className="text-isi font-semibold text-teks">APD yang kamu pakai</p>
          {DAFTAR_APD.map((item) => {
            const ok = apd[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setApd((p) => ({ ...p, [item.id]: !p[item.id] }))}
                className={`flex min-h-[62px] w-full items-center justify-between rounded-daftar border-2 px-4 text-left ${
                  ok ? "border-aksen bg-aksen/6" : "border-teks/40 bg-kartu"
                }`}
              >
                <span className="text-[18px] font-semibold text-teks">{item.nama}</span>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-md border-2 ${
                    ok ? "border-aksen bg-aksen text-white" : "border-teks/50 bg-white"
                  }`}
                >
                  {ok ? "✓" : ""}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-auto space-y-2 pt-4">
          <TombolTahan
            label={lengkap ? "Tahan untuk absen masuk" : "Centang keempat APD dulu"}
            disabled={!lengkap}
            onSelesai={() => setSelesai(true)}
            className="min-h-[60px] text-[18px]"
          />
          <p className="text-center text-label text-samar">
            Ditahan agar tidak tertekan tanpa sengaja saat memakai sarung tangan.
          </p>
        </div>
      </div>
    </main>
  );
}
