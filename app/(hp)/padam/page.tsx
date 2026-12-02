"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TombolTahan } from "@/components/tombol-tahan";
import { LayarSukses } from "@/components/layar-sukses";

const BUTIR_ENERGIZE = [
  "Semua grounding lokal dilepas",
  "Alat uji dilepas dari terminal",
  "Semua orang keluar dari area bay",
  "Gembok dan tag LOTO dicabut pemasangnya",
  "Relai proteksi kembali ke setelan normal",
  "Pintu panel dan kunci switchyard ditutup",
];

/**
 * Layar M-Padam (Jendela padam & cek energize dua orang) mengikuti kanvas hal-06:
 * - Hitung mundur live + bar garis miring 31° (satu garis = 15 menit).
 * - Tombol tahan "Lapor siap energize" HANYA aktif bila dua orang (Andi & Hendra)
 *   mencentang semua 6 butir (12 dari 12 cek).
 */
export default function HalamanPadam() {
  const [sisaDetik, setSisaDetik] = useState(2 * 3600 + 14 * 60 + 26);
  const [andi, setAndi] = useState<boolean[]>(() => BUTIR_ENERGIZE.map(() => false));
  const [hendra, setHendra] = useState<boolean[]>(() => BUTIR_ENERGIZE.map(() => false));
  const [dilaporkan, setDilaporkan] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setSisaDetik((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  const jam = Math.floor(sisaDetik / 3600);
  const menit = Math.floor((sisaDetik % 3600) / 60);
  const detik = sisaDetik % 60;
  const waktuTeks = `${jam}:${String(menit).padStart(2, "0")}:${String(detik).padStart(2, "0")}`;

  const totalCek = andi.filter(Boolean).length + hendra.filter(Boolean).length;
  const semuaLengkap = totalCek === BUTIR_ENERGIZE.length * 2;
  const blokTersisa = Math.ceil(sisaDetik / (15 * 60));

  if (dilaporkan) {
    return (
      <LayarSukses
        judul="Siap energize dilaporkan"
        subjudul="Dispatcher UP2B dan pengawas PLN UPT menerima konfirmasi 12/12 cek dari Andi dan Hendra."
        rincian={{
          judul: "Izin UP2B nomor 1187 · Bay trafo 2",
          barisKedua: "Grounding & LOTO dipastikan lepas, area bay steril",
          statusTeks: "Terkirim ke Dispatcher UP2B",
          statusJenis: "baik",
        }}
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
          <h1 className="text-isi font-medium text-teks">Jendela padam</h1>
        </div>
        <span className="text-label text-samar">Bay trafo 2</span>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Kartu hitung mundur & bar miring 31° */}
        <section className="kartu space-y-3 p-4">
          <div className="flex items-center justify-between text-label">
            <span className="font-semibold text-teks">Padam sampai 10.00</span>
            <span className="text-samar">Izin UP2B nomor 1187</span>
          </div>
          <p className="text-[38px] leading-none font-semibold tracking-tight text-teks tabular-nums">
            {waktuTeks}
          </p>
          {/* 12 blok miring 31° (1 blok = 15 menit) */}
          <div className="flex gap-1.5" aria-hidden>
            {Array.from({ length: 12 }).map((_, i) => (
              <span
                key={i}
                className={`h-3 flex-1 -skew-x-[31deg] rounded-[2px] ${
                  i < blokTersisa ? "bg-aksen" : "bg-garis"
                }`}
              />
            ))}
          </div>
          <p className="text-[12px] text-samar">
            Lewat dari 10.00 perlu izin baru dari dispatcher. Satu garis sama dengan 15 menit.
          </p>
        </section>

        {/* Checklist 2 orang (Andi & Hendra) */}
        <section className="space-y-1.5">
          <div className="grid grid-cols-12 px-1 text-[12px] text-samar">
            <span className="col-span-8">Sebelum energize, dua orang cek</span>
            <span className="col-span-2 text-center">Andi</span>
            <span className="col-span-2 text-center">Hendra</span>
          </div>

          <div className="daftar">
            {BUTIR_ENERGIZE.map((butir, idx) => (
              <div key={butir} className="grid grid-cols-12 items-center gap-2 px-4 py-3">
                <span className="col-span-8 text-label font-medium text-teks">{butir}</span>
                <div className="col-span-2 flex justify-center">
                  <input
                    type="checkbox"
                    aria-label={`Andi: ${butir}`}
                    checked={andi[idx]}
                    onChange={() =>
                      setAndi((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                    }
                    className="h-6 w-6 cursor-pointer accent-[#15499A]"
                  />
                </div>
                <div className="col-span-2 flex justify-center">
                  <input
                    type="checkbox"
                    aria-label={`Hendra: ${butir}`}
                    checked={hendra[idx]}
                    onChange={() =>
                      setHendra((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                    }
                    className="h-6 w-6 cursor-pointer accent-[#15499A]"
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="px-1 text-[12px] text-samar">
            {totalCek} dari 12 cek. Tiap butir harus dicek Andi dan Hendra.
          </p>
        </section>

        <section className="kartu flex items-center justify-between px-4 py-3.5">
          <div>
            <p className="text-isi font-semibold text-teks">Dispatcher UP2B</p>
            <p className="text-[12px] text-samar">Telepon atau radio kanal 4</p>
          </div>
          <span className="text-label font-medium text-aksen">Hubungi ›</span>
        </section>

        <TombolTahan
          label={semuaLengkap ? "Tahan untuk lapor siap energize" : "Selesaikan cek dulu (12/12)"}
          disabled={!semuaLengkap}
          onSelesai={() => setDilaporkan(true)}
        />
      </div>
    </main>
  );
}
