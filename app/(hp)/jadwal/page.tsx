"use client";

import { useState } from "react";
import Link from "next/link";

const JADWAL = [
  { hari: "Senin 30 Nov", site: "GI Sukarame", jam: "07.30 sampai 16.30" },
  { hari: "Selasa 1 Des", site: "GI Sukarame, hari ini", jam: "Hari ini 07.30" },
  { hari: "Rabu 2 Des", site: "GI Sukarame", jam: "07.30 sampai 16.30" },
  { hari: "Kamis 3 Des", site: "Saksi PLN uji proteksi", jam: "07.00 sampai 17.00" },
  { hari: "Jumat 4 Des", site: "Istirahat setelah 5 hari", jam: "Libur" },
  { hari: "Sabtu 5 Des", site: "Energize bay 3, shift malam", jam: "Malam 21.00" },
];

/** Layar M-Shift (Jadwal shift, batas jam kerja/kelelahan, dan cuti) mengikuti kanvas hal-07. */
export default function HalamanJadwal() {
  const [tab, setTab] = useState<"shift" | "cuti">("shift");
  const [tukarDikirim, setTukarDikirim] = useState(false);

  return (
    <main className="min-h-dvh bg-latar pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center gap-1 border-b border-garis bg-kartu px-2">
        <Link href="/menu" className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar">
          ‹
        </Link>
        <h1 className="text-isi font-medium text-teks">Jadwal saya</h1>
      </header>

      <div className="space-y-4 px-4 pt-4">
        <div>
          <h2 className="text-judul font-semibold text-teks">Jadwal dan cuti</h2>
          <p className="text-label text-samar">Shift, hari libur, dan jam kerja minggu ini.</p>
        </div>

        <div className="grid grid-cols-2 rounded-daftar bg-[#E4E4E7]/80 p-1">
          {(
            [
              ["shift", "Shift"],
              ["cuti", "Cuti"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[40px] rounded-[9px] text-label font-medium ${
                tab === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "shift" ? (
          <>
            <section className="kartu space-y-1 p-4">
              <p className="text-label text-samar">Minggu ini</p>
              <p className="text-[30px] leading-tight font-semibold text-teks">46 jam</p>
              <p className="text-label text-teks-2">
                Batas 56 jam per minggu. Sabtu kamu pindah ke shift malam untuk uji energize.
              </p>
            </section>

            <section className="space-y-1.5">
              <p className="px-1 text-label text-samar">1 sampai 7 Desember</p>
              <div className="daftar">
                {JADWAL.map((j) => (
                  <div key={j.hari} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="text-isi font-semibold text-teks">{j.hari}</p>
                      <p className="text-[12px] text-samar">{j.site}</p>
                    </div>
                    <span className="text-label text-teks-2">{j.jam}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-1.5">
              <p className="px-1 text-label text-samar">Kelelahan</p>
              <div className="daftar">
                <div className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-isi font-medium text-teks">Istirahat sebelum shift malam</p>
                    <p className="text-[12px] text-samar">Minimal 11 jam sejak pulang Kamis</p>
                  </div>
                  <span className="text-label font-medium text-baik">Aman</span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-isi font-medium text-teks">Hari kerja berturut</p>
                    <p className="text-[12px] text-samar">Batas 6 hari</p>
                  </div>
                  <span className="text-label text-teks-2">4 hari</span>
                </div>
              </div>
            </section>

            {tukarDikirim ? (
              <p className="rounded-daftar bg-[#E8F5EC] p-3 text-center text-label text-baik">
                Permintaan tukar shift dikirim ke site lead.
              </p>
            ) : (
              <button
                type="button"
                onClick={() => setTukarDikirim(true)}
                className="tombol tombol-utama w-full"
              >
                Minta tukar shift
              </button>
            )}
          </>
        ) : (
          <section className="kartu space-y-3 p-4">
            <p className="text-label text-samar">Saldo cuti tahunan 2026</p>
            <p className="text-[32px] font-semibold text-teks">8 hari</p>
            <p className="text-label text-teks-2">Terpakai 4 hari dari jatah 12 hari.</p>
            <Link href="/pengajuan" className="tombol tombol-utama w-full">
              Ajukan cuti
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
