"use client";

import { useState } from "react";
import Link from "next/link";
import { LayarSukses } from "@/components/layar-sukses";
import { ubahStateFase1 } from "@/lib/fase1/store";
import { formatRupiah } from "@/lib/format";

/**
 * Layar M-Reimburse (Reimburse dengan baca struk otomatis) mengikuti kanvas hal-03.
 */
export default function HalamanReimburse() {
  const [terbaca, setTerbaca] = useState(false);
  const [kategori, setKategori] = useState("BBM kendaraan operasional");
  const [nominal, setNominal] = useState("350000");
  const [tanggal, setTanggal] = useState("2026-12-02");
  const [selesai, setSelesai] = useState(false);

  function pindaiStruk() {
    // Ekstraksi OCR otomatis dari foto struk
    setTerbaca(true);
    setKategori("BBM Pertamax — SPBU Sukarame");
    setNominal("350000");
  }

  function kirim(e: React.FormEvent) {
    e.preventDefault();
    const angka = Number(nominal.replace(/\D/g, "")) || 0;
    ubahStateFase1((s) => ({
      ...s,
      persetujuan: [
        {
          id: `apr-${Date.now()}`,
          objek: "reimburse",
          kategori: "Reimburse",
          judul: `Reimburse ${kategori} ${formatRupiah(angka)}`,
          alasan: `Struk terbaca otomatis tanggal ${tanggal}.`,
          catatanTambahan: "Menunggu persetujuan site lead dan PM.",
          site: "GI 150 kV Sukarame",
          status: "menunggu",
        },
        ...s.persetujuan,
      ],
    }));
    setSelesai(true);
  }

  if (selesai) {
    return (
      <LayarSukses
        judul="Reimburse terkirim"
        subjudul="Struk dan nominal telah diteruskan ke site lead, lalu otomatis masuk realisasi biaya proyek."
        tombolUtama={{ label: "Kembali ke beranda", href: "/beranda" }}
      />
    );
  }

  return (
    <main className="min-h-dvh bg-latar pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center gap-1 border-b border-garis bg-kartu px-2">
        <Link href="/menu" className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar">
          ‹
        </Link>
        <h1 className="text-isi font-medium text-teks">Reimburse</h1>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Bingkai kamera struk sesuai hal-03 */}
        <div className="flex flex-col items-center justify-between rounded-kartu bg-pita p-6 text-white">
          <div className="flex h-44 w-32 flex-col justify-between rounded-lg bg-white p-3.5 text-teks">
            <div className="space-y-1.5">
              <div className="h-1.5 w-10 rounded bg-teks" />
              <div className="h-1 w-full rounded bg-garis" />
              <div className="h-1 w-4/5 rounded bg-garis" />
            </div>
            <div className="flex justify-between">
              <div className="h-1.5 w-8 rounded bg-teks" />
              <div className="h-1.5 w-10 rounded bg-aksen" />
            </div>
          </div>
          <p className="mt-4 text-label text-white/80">
            {terbaca ? "Struk terbaca otomatis" : "Letakkan struk di dalam bingkai"}
          </p>
        </div>

        {!terbaca ? (
          <div className="space-y-2.5">
            <label className="tombol tombol-utama w-full cursor-pointer">
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={pindaiStruk}
              />
              Foto struk
            </label>
            <button type="button" onClick={pindaiStruk} className="tombol tombol-kedua w-full text-label">
              Isi detail struk secara manual
            </button>
          </div>
        ) : (
          <form onSubmit={kirim} className="kartu space-y-3.5 p-4">
            <p className="text-label font-medium text-baik">
              Nominal dan tanggal terbaca otomatis dari struk
            </p>
            <div>
              <label className="mb-1 block text-label text-samar">Keterangan</label>
              <input
                type="text"
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-label text-samar">Nominal (Rp)</label>
                <input
                  type="number"
                  value={nominal}
                  onChange={(e) => setNominal(e.target.value)}
                  className="h-11 w-full rounded-tombol border border-garis px-3 text-isi tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-label text-samar">Tanggal struk</label>
                <input
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
                />
              </div>
            </div>
            <button type="submit" className="tombol tombol-utama w-full">
              Ajukan reimburse {formatRupiah(Number(nominal) || 0)}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
