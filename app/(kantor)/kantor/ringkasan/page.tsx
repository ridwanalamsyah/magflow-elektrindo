"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { bacaState23, ubahState23, type StateFase23 } from "@/lib/fase23/store";

const ARUS_KAS = [
  { minggu: "14 Okt", masuk: 55, keluar: 42 },
  { minggu: "21 Okt", masuk: 26, keluar: 36 },
  { minggu: "28 Okt", masuk: 76, keluar: 52 },
  { minggu: "4 Nov", masuk: 20, keluar: 38 },
  { minggu: "11 Nov", masuk: 58, keluar: 44 },
  { minggu: "18 Nov", masuk: 30, keluar: 40 },
  { minggu: "25 Nov", masuk: 94, keluar: 48 },
  { minggu: "1 Des", masuk: 34, keluar: 50 },
];

const PROYEK_BERJALAN = [
  { nama: "GI 150 kV Sukarame", sub: "PLN UIT, T&C", progres: 72, margin: "21,4%", cat: "Sesuai jadwal" },
  { nama: "PLTS atap Cikupa", sub: "Swasta, EPC 400 kWp", progres: 38, margin: "17,2%", cat: "Material telat 5 hari", warn: true },
  { nama: "GITET 275 kV Lampung", sub: "PLN UIP, T&C", progres: 12, margin: "19,0%", cat: "Mobilisasi" },
  { nama: "Pemeliharaan GI Cengkareng", sub: "Kontrak tahunan", progres: 83, margin: "24,5%", cat: "Sesuai jadwal" },
];

/** Layar W-Direktur (Ringkasan perusahaan — Dashboard Direktur) mengikuti kanvas hal-11. */
export default function HalamanDirektur() {
  const [state, setState] = useState<StateFase23 | null>(null);
  const [rentang, setRentang] = useState<"minggu" | "bulan" | "tahun">("bulan");

  useEffect(() => {
    const muat = () => setState(bacaState23());
    muat();
    window.addEventListener("magflow-sync-fase23", muat);
    return () => window.removeEventListener("magflow-sync-fase23", muat);
  }, []);

  if (!state) return null;

  function setujui(id: string) {
    setState(
      ubahState23((s) => ({
        ...s,
        keputusanDirektur: s.keputusanDirektur.map((k) =>
          k.id === id ? { ...k, selesai: true } : k,
        ),
      })),
    );
  }

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-judul font-semibold text-teks">Ringkasan perusahaan</h1>
          <p className="text-label text-samar">Selasa, 1 Desember. Data terakhir masuk 07.42 dari 4 site.</p>
        </div>
        <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
          {(
            [
              ["minggu", "Minggu ini"],
              ["bulan", "Bulan ini"],
              ["tahun", "Tahun ini"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setRentang(id)}
              className={`min-h-[34px] rounded-[7px] px-3 text-label font-medium ${
                rentang === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 KPI utama */}
      <section className="kartu grid grid-cols-2 divide-x divide-y divide-garis lg:grid-cols-4 lg:divide-y-0">
        <div className="p-4">
          <p className="text-[12px] text-samar">Kas di bank</p>
          <p className="mt-1 text-[28px] font-semibold text-teks">Rp3,82 M</p>
          <p className="text-[12px] text-baik">Naik Rp640 jt dari November</p>
        </div>
        <div className="p-4">
          <p className="text-[12px] text-samar">Piutang jatuh tempo</p>
          <p className="mt-1 text-[28px] font-semibold text-teks">Rp1,14 M</p>
          <p className="text-[12px] text-peringatan">2 tagihan lewat 30 hari</p>
        </div>
        <div className="p-4">
          <p className="text-[12px] text-samar">Margin rata-rata</p>
          <p className="mt-1 text-[28px] font-semibold text-teks">19,8%</p>
          <p className="text-[12px] text-baik">Target 18%</p>
        </div>
        <div className="p-4">
          <p className="text-[12px] text-samar">Hutang vendor</p>
          <p className="mt-1 text-[28px] font-semibold text-teks">Rp1,06 M</p>
          <p className="text-[12px] text-samar">14 tagihan bulan ini</p>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Arus kas 8 minggu */}
        <section className="kartu space-y-4 p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-isi font-semibold text-teks">Arus kas 8 minggu</h2>
            <div className="flex gap-3 text-[12px] text-samar">
              <span className="text-aksen">Masuk</span>
              <span className="text-bahaya/80">Keluar</span>
            </div>
          </div>
          <div className="grid h-44 grid-cols-8 items-end gap-2.5 pt-2">
            {ARUS_KAS.map((a) => (
              <div key={a.minggu} className="flex h-full flex-col items-center justify-end gap-1.5">
                <div className="flex h-36 w-full items-end justify-center gap-1">
                  <div className="w-3 rounded-t bg-aksen/75" style={{ height: `${a.masuk}%` }} />
                  <div className="w-3 rounded-t bg-bahaya/45" style={{ height: `${a.keluar}%` }} />
                </div>
                <span className="text-[10px] text-samar">{a.minggu}</span>
              </div>
            ))}
          </div>
          <p className="rounded-tombol bg-latar px-3 py-2 text-[12px] text-teks-2">
            Minggu 1 Des: masuk Rp380 jt, keluar Rp530 jt, defisit Rp150 jt.
          </p>
        </section>

        {/* Perlu keputusan Bapak */}
        <section className="kartu space-y-3 p-5 lg:col-span-5">
          <h2 className="text-isi font-semibold text-teks">Perlu keputusan Bapak</h2>
          <div className="divide-y divide-garis">
            {state.keputusanDirektur.map((k) => (
              <div key={k.id} className="flex items-start justify-between gap-3 py-3 first:pt-0">
                <div>
                  <p className="text-label font-semibold text-teks">{k.judul}</p>
                  <p className="mt-0.5 text-[12px] text-samar">{k.deskripsi}</p>
                </div>
                {k.selesai ? (
                  <span className="shrink-0 text-[12px] font-medium text-baik">Disetujui</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setujui(k.id)}
                    className="shrink-0 rounded-tombol border border-garis bg-kartu px-3 py-1.5 text-[12px] font-medium text-teks hover:bg-latar"
                  >
                    {k.aksi}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Proyek berjalan */}
        <section className="kartu p-5 lg:col-span-7">
          <h2 className="mb-3 text-isi font-semibold text-teks">Proyek berjalan</h2>
          <div className="divide-y divide-garis text-label">
            {PROYEK_BERJALAN.map((p) => (
              <div key={p.nama} className="grid grid-cols-12 items-center gap-2 py-3">
                <div className="col-span-5">
                  <Link href="/kantor/proyek" className="font-semibold text-teks hover:text-aksen">
                    {p.nama}
                  </Link>
                  <p className="text-[11px] text-samar">{p.sub}</p>
                </div>
                <div className="col-span-3 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-latar">
                    <div className="h-full bg-aksen" style={{ width: `${p.progres}%` }} />
                  </div>
                  <span className="tabular-nums">{p.progres}%</span>
                </div>
                <span className="col-span-2 text-right font-medium text-teks">{p.margin}</span>
                <span
                  className={`col-span-2 text-right text-[12px] ${
                    p.warn ? "font-medium text-peringatan" : "text-samar"
                  }`}
                >
                  {p.cat}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* K3 bulan ini */}
        <section className="kartu space-y-3 p-5 lg:col-span-5">
          <h2 className="text-isi font-semibold text-teks">K3 bulan ini</h2>
          <p className="text-[30px] leading-none font-semibold text-teks">
            214 <span className="text-label font-normal text-samar">hari tanpa kecelakaan kerja</span>
          </p>
          <div className="divide-y divide-garis text-label">
            <div className="flex justify-between py-2.5">
              <div><p className="font-medium text-teks">Nyaris celaka</p><p className="text-[11px] text-samar">2 dilaporkan, 2 ditindaklanjuti</p></div>
              <span className="font-semibold text-teks">2</span>
            </div>
            <div className="flex justify-between py-2.5">
              <div><p className="font-medium text-teks">TBM terlaksana</p><p className="text-[11px] text-samar">Dari 22 hari kerja</p></div>
              <span className="font-semibold text-teks">21</span>
            </div>
            <div className="flex justify-between py-2.5">
              <div><p className="font-medium text-teks">Sertifikat AK3 hampir habis</p><p className="text-[11px] text-samar">Bayu, Fikri</p></div>
              <span className="font-semibold text-peringatan">2 ›</span>
            </div>
          </div>
          <Link href="/kantor/k3" className="inline-block text-label font-medium text-aksen hover:underline">
            Buka laporan K3
          </Link>
        </section>
      </div>
    </main>
  );
}
