"use client";

import { useState } from "react";
import Link from "next/link";
import { KanvasTtd } from "@/components/kanvas-ttd";
import { LayarSukses } from "@/components/layar-sukses";

const DAFTAR_ORANG = [
  { nama: "Hendra", peran: "Site lead", jam: "07.21 sampai 20.00" },
  { nama: "Andi Saputra", peran: "Teknisi", jam: "07.42 sampai 16.35" },
  { nama: "Dedi Saputra", peran: "Teknisi, luar area disetujui", jam: "07.40 sampai 16.30" },
  { nama: "Siti Rahma", peran: "HSE", jam: "07.15 sampai 16.40" },
];

/** Layar M-Timesheet (Timesheet harian ditandatangani klien) mengikuti kanvas hal-06. */
export default function HalamanTimesheet() {
  const [ttd, setTtd] = useState<string | null>(null);
  const [terkirim, setTerkirim] = useState(false);

  if (terkirim) {
    return (
      <LayarSukses
        judul="Timesheet ditandatangani"
        subjudul="PDF bertanda tangan terkirim ke email pengawas PLN UPT dan masuk lampiran tagihan."
        tombolUtama={{ label: "Kembali ke beranda", href: "/beranda" }}
      />
    );
  }

  return (
    <main className="min-h-dvh bg-latar pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center justify-between border-b border-garis bg-kartu px-2 pr-4">
        <div className="flex items-center gap-1">
          <Link href="/menu" className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar">
            ‹
          </Link>
          <h1 className="text-isi font-medium text-teks">Timesheet</h1>
        </div>
        <span className="text-label text-samar">1 Des</span>
      </header>

      <div className="space-y-4 px-4 pt-4">
        <div>
          <h2 className="text-judul font-semibold text-teks">Timesheet harian</h2>
          <p className="text-label text-samar">GI 150 kV Sukarame, diambil otomatis dari absen</p>
        </div>

        <div className="kartu grid grid-cols-3 divide-x divide-garis py-3.5 text-center">
          <div>
            <p className="text-[22px] font-semibold text-teks">12</p>
            <p className="text-[12px] text-samar">orang</p>
          </div>
          <div>
            <p className="text-[22px] font-semibold text-teks">104</p>
            <p className="text-[12px] text-samar">jam kerja</p>
          </div>
          <div>
            <p className="text-[22px] font-semibold text-teks">3,5</p>
            <p className="text-[12px] text-samar">jam lembur</p>
          </div>
        </div>

        <section className="space-y-1.5">
          <p className="px-1 text-label text-samar">Per orang</p>
          <div className="daftar">
            {DAFTAR_ORANG.map((o) => (
              <div key={o.nama} className="flex items-center justify-between gap-2 px-4 py-3">
                <div>
                  <p className="text-isi font-semibold text-teks">{o.nama}</p>
                  <p className="text-[12px] text-samar">{o.peran}</p>
                </div>
                <span className="text-label text-teks-2 tabular-nums">{o.jam}</span>
              </div>
            ))}
            <div className="flex items-center justify-between px-4 py-3 text-label text-samar">
              <span>8 orang lainnya</span>
              <span>Terlampir di PDF</span>
            </div>
          </div>
        </section>

        <section className="kartu space-y-3 p-4">
          <div>
            <p className="text-isi font-semibold text-teks">Ir. Bayu Setiawan</p>
            <p className="text-label text-samar">Pengawas PLN UPT</p>
          </div>
          <KanvasTtd label="Tanda tangan pengawas di sini" onUbah={setTtd} />
          <p className="text-[12px] text-samar">
            PDF bertanda tangan terkirim ke email pengawas dan masuk lampiran tagihan.
          </p>
        </section>

        <button
          type="button"
          disabled={!ttd}
          onClick={() => setTerkirim(true)}
          className="tombol tombol-utama w-full"
        >
          {ttd ? "Simpan & kirim PDF timesheet" : "Tunggu tanda tangan"}
        </button>
      </div>
    </main>
  );
}
