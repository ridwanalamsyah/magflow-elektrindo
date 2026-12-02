"use client";

import { useState } from "react";
import Link from "next/link";

const PENGUMUMAN = [
  { judul: "Libur cuti bersama 24 Desember", ket: "Dari Rina, HR, kemarin", baru: true },
  { judul: "Kalibrasi CPC 100 ke Jakarta", ket: "Dari Agus, 28 Nov", baru: false },
  { judul: "Gaji November cair 25 November", ket: "Dari Yoga, Finance", baru: false },
];

const PANDUAN = [
  { judul: "Panduan 1 menit: Absen masuk & cek APD", durasi: "01:02" },
  { judul: "Panduan 1 menit: Mengirim laporan harian + foto", durasi: "00:58" },
  { judul: "Panduan 1 menit: Pindah HP ke perangkat baru", durasi: "00:54" },
];

const DOKUMEN_OFFLINE = [
  { nama: "Single line diagram", ket: "Revisi 3, 2,1 MB", status: "Tersimpan" },
  { nama: "Wiring panel proteksi bay 3", ket: "Revisi 2, 4,8 MB", status: "Tersimpan" },
  { nama: "Setting relai disetujui PLN", ket: "20 Nov, 0,6 MB", status: "Tersimpan" },
  { nama: "Layout switchyard", ket: "Revisi 1, 3,3 MB", status: "Belum diunduh" },
];

/** Gabungan layar M-Bantuan & M-Arsip (pengumuman, panduan 1 menit, gambar/SOP offline). */
export default function HalamanBantuan() {
  const [tab, setTab] = useState<"pengumuman" | "panduan" | "arsip">("pengumuman");
  const [semuaDibaca, setSemuaDibaca] = useState(false);
  const [semuaDiunduh, setSemuaDiunduh] = useState(false);

  return (
    <main className="min-h-dvh bg-latar pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center justify-between border-b border-garis bg-kartu px-2 pr-4">
        <div className="flex items-center gap-1">
          <Link href="/menu" className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar">
            ‹
          </Link>
          <h1 className="text-isi font-medium text-teks">Bantuan dan arsip</h1>
        </div>
        <span className="text-label text-samar">Bisa offline</span>
      </header>

      <div className="space-y-4 px-4 pt-4">
        <div className="grid grid-cols-3 rounded-daftar bg-[#E4E4E7]/80 p-1">
          {(
            [
              ["pengumuman", "Pengumuman"],
              ["panduan", "Panduan"],
              ["arsip", "Gambar & SOP"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[38px] rounded-[9px] text-[12px] font-medium ${
                tab === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "pengumuman" && (
          <>
            <div className="daftar">
              {PENGUMUMAN.map((p) => (
                <div key={p.judul} className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <div>
                    <p className="text-isi font-semibold text-teks">{p.judul}</p>
                    <p className="text-[12px] text-samar">{p.ket}</p>
                  </div>
                  <span className={`text-[12px] font-medium ${p.baru && !semuaDibaca ? "text-aksen" : "text-samar"}`}>
                    {p.baru && !semuaDibaca ? "Baru" : "Dibaca"}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSemuaDibaca(true)}
              className="tombol tombol-utama w-full"
            >
              Tandai semua dibaca
            </button>
          </>
        )}

        {tab === "panduan" && (
          <div className="daftar">
            {PANDUAN.map((p) => (
              <div key={p.judul} className="flex items-center justify-between gap-3 px-4 py-3.5">
                <p className="text-isi font-medium text-teks">{p.judul}</p>
                <span className="shrink-0 rounded-md bg-aksen/10 px-2 py-0.5 text-[12px] font-medium text-aksen">
                  {p.durasi}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === "arsip" && (
          <>
            <div className="daftar">
              {DOKUMEN_OFFLINE.map((d) => {
                const simpan = semuaDiunduh || d.status === "Tersimpan";
                return (
                  <div key={d.nama} className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div>
                      <p className="text-isi font-semibold text-teks">{d.nama}</p>
                      <p className="text-[12px] text-samar">{d.ket}</p>
                    </div>
                    <span className={`text-[12px] font-medium ${simpan ? "text-baik" : "text-peringatan"}`}>
                      {simpan ? "Tersimpan" : "Belum diunduh"}
                    </span>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setSemuaDiunduh(true)}
              className="tombol tombol-utama w-full"
            >
              {semuaDiunduh ? "Semua gambar tersimpan offline" : "Unduh semua untuk offline"}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
