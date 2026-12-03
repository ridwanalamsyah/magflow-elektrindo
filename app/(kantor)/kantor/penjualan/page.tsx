"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { bacaState23, ubahState23, type StateFase23 } from "@/lib/fase23/store";

/** Layar W-Jual (Pipeline, tender, kontrak rutin) mengikuti kanvas hal-20. */
export default function HalamanPenjualanKantor() {
  const [state, setState] = useState<StateFase23 | null>(null);
  const [tab, setTab] = useState<"pipeline" | "tender" | "kontrak">("pipeline");
  const [terpilihId, setTerpilihId] = useState("pl-1");

  useEffect(() => {
    const muat = () => setState(bacaState23());
    muat();
    window.addEventListener("magflow-sync-fase23", muat);
    return () => window.removeEventListener("magflow-sync-fase23", muat);
  }, []);

  if (!state) return null;

  const terpilih = state.pipeline.find((p) => p.id === terpilihId) ?? state.pipeline[0];

  function tandaiMenang(id: string) {
    setState(
      ubahState23((s) => ({
        ...s,
        pipeline: s.pipeline.map((p) =>
          p.id === id ? { ...p, tahap: "Menang", status: "Menang" } : p,
        ),
      })),
    );
  }

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-judul font-semibold text-teks">Penjualan</h1>
          <p className="text-label text-samar">
            Prospek (termasuk otomatis dari kalkulator PLTS website), tender, dan kontrak rutin.
          </p>
        </div>
        <Link href="/kantor/penjualan/penawaran" className="tombol tombol-utama">
          Buat penawaran & RAB
        </Link>
      </div>

      <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
        {(
          [
            ["pipeline", "Pipeline"],
            ["tender", "Tender"],
            ["kontrak", "Kontrak rutin"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
              tab === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="kartu grid grid-cols-3 divide-x divide-garis">
        <div className="p-4">
          <p className="text-[12px] text-samar">Nilai pipeline</p>
          <p className="mt-1 text-[26px] font-semibold text-teks">Rp38,4 M</p>
        </div>
        <div className="p-4">
          <p className="text-[12px] text-samar">Peluang</p>
          <p className="mt-1 text-[26px] font-semibold text-teks">{state.pipeline.length}</p>
        </div>
        <div className="p-4">
          <p className="text-[12px] text-samar">Menang 12 bulan</p>
          <p className="mt-1 text-[26px] font-semibold text-teks">42%</p>
        </div>
      </div>

      {tab === "pipeline" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="kartu overflow-x-auto lg:col-span-8">
            <table className="w-full text-left text-label">
              <thead className="border-b border-garis text-samar">
                <tr>
                  <th className="px-4 py-3 font-medium">Peluang</th>
                  <th className="px-4 py-3 font-medium">Nilai</th>
                  <th className="px-4 py-3 font-medium">Tahap</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {state.pipeline.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setTerpilihId(p.id)}
                    className={`cursor-pointer ${p.id === terpilih.id ? "bg-aksen/6" : "hover:bg-latar/60"}`}
                  >
                    <td className="px-4 py-3.5 text-isi font-semibold text-teks">{p.peluang}</td>
                    <td className="px-4 py-3.5 text-teks">{p.nilaiTeks}</td>
                    <td className="px-4 py-3.5 text-teks-2">{p.tahap}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`font-medium ${
                          p.status === "Menang"
                            ? "text-baik"
                            : p.status === "Kalah"
                              ? "text-bahaya"
                              : "text-peringatan"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <aside className="kartu h-fit space-y-4 p-5 lg:col-span-4">
            <div>
              <p className="text-label text-samar">Peluang</p>
              <h2 className="text-[20px] font-semibold text-teks">{terpilih.peluang}</h2>
            </div>
            <div className="space-y-1.5 text-label">
              <div className="flex justify-between"><span className="text-samar">Nilai</span><span className="font-semibold text-teks">{terpilih.nilaiTeks}</span></div>
              <div className="flex justify-between"><span className="text-samar">Tahap</span><span className="text-teks">{terpilih.tahap}</span></div>
              <div className="flex justify-between"><span className="text-samar">Status</span><span className="font-medium text-peringatan">{terpilih.status}</span></div>
            </div>
            <p className="text-label text-teks-2">{terpilih.catatan}</p>
            <button
              type="button"
              onClick={() => tandaiMenang(terpilih.id)}
              className="tombol tombol-utama w-full"
            >
              Tandai menang
            </button>
          </aside>
        </div>
      ) : (
        <section className="kartu divide-y divide-garis text-label">
          {(tab === "tender"
            ? [
                { n: "Tender GITET 275 kV Lampung — PLN UIP", k: "Pemasukan dokumen 9 Des · SBU EL004 & kalibrasi CPC 100 terlampir" },
                { n: "Tender pemeliharaan 8 GI Jawa Barat", k: "Evaluasi teknis · nilai Rp4,1 M" },
              ]
            : [
                { n: "Pemeliharaan GI 150/20 kV Bekaert Karawang (5 tahun)", k: "Tagihan rutin triwulanan · aktif s.d. 2027" },
                { n: "Pemeliharaan GI Cengkareng (tahunan)", k: "Perpanjangan 2027 sedang dalam penawaran" },
              ]
          ).map((r) => (
            <div key={r.n} className="p-4">
              <p className="text-isi font-semibold text-teks">{r.n}</p>
              <p className="text-teks-2">{r.k}</p>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
