"use client";

import { useState } from "react";
import Link from "next/link";
import { LayarSukses } from "@/components/layar-sukses";

const FOTO_SURVEI = [
  "Atap dari 4 sisi",
  "Rangka dan gording",
  "Panel utama dan trafo",
  "Jalur kabel ke panel",
];

/** Layar M-Survei (Survei atap PLTS) mengikuti kanvas hal-08. */
export default function HalamanSurvei() {
  const [checked, setChecked] = useState([true, true, false, false]);
  const [luas, setLuas] = useState(2340);
  const [selesai, setSelesai] = useState(false);

  const kwp = Math.round(luas * 0.18);
  const kurang = checked.filter((c) => !c).length;

  if (selesai) {
    return (
      <LayarSukses
        judul="Survei atap terkirim"
        subjudul={`Data luas ${luas.toLocaleString("id-ID")} m² (±${kwp} kWp) siap dijadikan penawaran RAB di Web Kantor.`}
        tombolUtama={{ label: "Buka penawaran (W-Penawaran)", href: "/kantor/penjualan/penawaran" }}
        tautanKedua={{ label: "Kembali ke beranda", href: "/beranda" }}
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
          <h1 className="text-isi font-medium text-teks">Survei PLTS</h1>
        </div>
        <span className="text-label text-samar">PT Garmen Cikarang</span>
      </header>

      <div className="space-y-4 px-4 pt-4">
        <div>
          <h2 className="text-judul font-semibold text-teks">Survei atap</h2>
          <p className="text-label text-samar">Data untuk hitung kapasitas dan penawaran PLTS.</p>
        </div>

        <section className="kartu space-y-2 p-4">
          <p className="text-label text-samar">Luas atap yang bisa dipakai</p>
          <p className="text-[32px] leading-tight font-semibold text-teks">
            {luas.toLocaleString("id-ID")} m²
          </p>
          <input
            type="range"
            min={500}
            max={5000}
            step={20}
            value={luas}
            onChange={(e) => setLuas(Number(e.target.value))}
            className="w-full accent-[#15499A]"
          />
          <p className="text-label text-teks-2">
            Atap metal, kemiringan 10°, menghadap utara. Cukup untuk sekitar{" "}
            <span className="font-semibold text-teks">{kwp} kWp</span>.
          </p>
        </section>

        <section className="space-y-1.5">
          <p className="px-1 text-label text-samar">Foto wajib</p>
          <div className="daftar">
            {FOTO_SURVEI.map((item, i) => (
              <button
                key={item}
                type="button"
                onClick={() => setChecked((p) => p.map((v, idx) => (idx === i ? !v : v)))}
                className="flex min-h-[50px] w-full items-center justify-between px-4 py-3 text-left"
              >
                <span className="text-isi text-teks">{item}</span>
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-md border ${
                    checked[i] ? "border-aksen bg-aksen text-white" : "border-garis"
                  }`}
                >
                  {checked[i] ? "✓" : ""}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-1.5">
          <p className="px-1 text-label text-samar">Catatan</p>
          <div className="daftar text-label">
            <div className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="text-isi font-medium text-teks">Bayangan cerobong sisi timur</p>
                <p className="text-samar">Hindari 120 m² sisi timur</p>
              </div>
              <span className="text-peringatan">Perlu cek</span>
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="text-isi font-medium text-teks">Kekuatan rangka</p>
                <p className="text-samar">Minta gambar struktur ke klien</p>
              </div>
              <span className="text-peringatan">Belum</span>
            </div>
          </div>
        </section>

        <button
          type="button"
          disabled={kurang > 0}
          onClick={() => setSelesai(true)}
          className="tombol tombol-utama w-full"
        >
          {kurang > 0 ? `Lengkapi ${kurang} foto lagi` : "Kirim data survei ke penjualan"}
        </button>
      </div>
    </main>
  );
}
