"use client";

import { useState } from "react";
import { ubahState23 } from "@/lib/fase23/store";
import { formatRupiah } from "@/lib/format";

interface ItemRab {
  id: string;
  uraian: string;
  vol: number;
  satuan: string;
  harga: number;
}

const KATALOG = [
  { uraian: "Sistem monitoring daring", satuan: "lot", harga: 65000000 },
  { uraian: "Lightning arrester", satuan: "lot", harga: 42000000 },
  { uraian: "Pelatihan operator", satuan: "lot", harga: 25000000 },
];

/**
 * Layar W-Penawaran (Penawaran dan RAB interaktif) mengikuti kanvas hal-21:
 * Margin di bawah batas 15% OTOMATIS meminta persetujuan direktur (PRD Fase 2).
 */
export default function HalamanPenawaranKantor() {
  const [items, setItems] = useState<ItemRab[]>([
    { id: "r1", uraian: "Modul surya 550 Wp", vol: 910, satuan: "unit", harga: 2150000 },
    { id: "r2", uraian: "Inverter on-grid 100 kW", vol: 5, satuan: "unit", harga: 78000000 },
    { id: "r3", uraian: "Struktur mounting atap", vol: 1, satuan: "lot", harga: 412000000 },
    { id: "r4", uraian: "Kabel DC, AC, dan proteksi", vol: 1, satuan: "lot", harga: 236000000 },
    { id: "r5", uraian: "Jasa instalasi dan commissioning", vol: 1, satuan: "lot", harga: 485000000 },
  ]);
  const [pesan, setPesan] = useState<string | null>(null);

  const hpp = 2842800000;
  const subtotal = items.reduce((acc, i) => acc + i.vol * i.harga, 0);
  const ppn = Math.round(subtotal * 0.11);
  const total = subtotal + ppn;
  const margin = subtotal > 0 ? ((subtotal - hpp) / subtotal) * 100 : 0;
  const dibawahBatas = margin < 15;

  function kirim() {
    if (dibawahBatas) {
      ubahState23((s) => ({
        ...s,
        keputusanDirektur: [
          {
            id: `kd-${Date.now()}`,
            judul: `Penawaran PLTS atap 500 kWp, margin ${margin.toFixed(1)}%`,
            deskripsi: "Di bawah batas 15%. Otomatis masuk antrean persetujuan direktur.",
            aksi: "Setujui",
            selesai: false,
          },
          ...s.keputusanDirektur,
        ],
      }));
      setPesan(
        `Margin ${margin.toFixed(1)}% di bawah batas 15%. Penawaran otomatis dikirim ke Dashboard Direktur untuk persetujuan.`,
      );
    } else {
      setPesan("Penawaran Q-2026-118 berhasil dikirim ke klien PT Garmen Cikarang.");
    }
  }

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-label text-samar">Prospek dari kalkulator PLTS di website, 26 Nov</p>
          <h1 className="text-judul font-semibold text-teks">Penawaran PLTS atap 500 kWp</h1>
          <p className="text-label text-samar">Q-2026-118, untuk pabrik garmen di Cikarang.</p>
        </div>
        <button type="button" onClick={kirim} className="tombol tombol-utama">
          {dibawahBatas ? "Minta persetujuan direktur" : "Kirim ke klien"}
        </button>
      </div>

      {pesan && (
        <div
          role="status"
          className={`rounded-daftar border px-4 py-3 text-label ${
            dibawahBatas
              ? "border-peringatan/30 bg-[#FFFBEB] text-peringatan"
              : "border-baik/25 bg-[#E8F5EC] text-baik"
          }`}
        >
          {pesan}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="kartu space-y-4 p-5 lg:col-span-8">
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-12 items-center gap-2 border-b border-garis pb-3 text-label"
              >
                <span className="col-span-4 text-isi font-medium text-teks">{item.uraian}</span>
                <input
                  type="number"
                  min={1}
                  value={item.vol}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x) => (x.id === item.id ? { ...x, vol: Number(e.target.value) || 0 } : x)),
                    )
                  }
                  className="col-span-2 h-10 rounded-tombol border border-garis px-2 text-right tabular-nums"
                />
                <input
                  type="number"
                  step={50000}
                  value={item.harga}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x) =>
                        x.id === item.id ? { ...x, harga: Number(e.target.value) || 0 } : x,
                      ),
                    )
                  }
                  className="col-span-3 h-10 rounded-tombol border border-garis px-2 text-right tabular-nums"
                />
                <span className="col-span-2 text-right font-semibold text-teks tabular-nums">
                  {formatRupiah(item.vol * item.harga)}
                </span>
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                  aria-label="Hapus baris"
                  className="col-span-1 text-right text-samar hover:text-bahaya"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-label">
            <span className="text-samar">Tambah dari katalog:</span>
            {KATALOG.map((k) => (
              <button
                key={k.uraian}
                type="button"
                onClick={() =>
                  setItems((prev) => [
                    ...prev,
                    { id: `k-${Date.now()}`, uraian: k.uraian, vol: 1, satuan: k.satuan, harga: k.harga },
                  ])
                }
                className="rounded-tombol border border-aksen/30 bg-aksen/6 px-3 py-1.5 text-[12px] font-medium text-aksen"
              >
                + {k.uraian}
              </button>
            ))}
          </div>
        </section>

        {/* Ringkasan harga gelap sesuai hal-21 */}
        <aside className="h-fit space-y-4 rounded-kartu bg-pita p-5 text-white lg:col-span-4">
          <h2 className="text-isi font-semibold">Ringkasan harga</h2>
          <div className="space-y-1.5 text-label text-white/80">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatRupiah(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>PPN 11%</span>
              <span className="tabular-nums">{formatRupiah(ppn)}</span>
            </div>
          </div>
          <div className="border-t border-white/15 pt-3">
            <p className="text-[12px] text-white/70">Total penawaran</p>
            <p className="text-[26px] font-semibold tabular-nums">{formatRupiah(total)}</p>
          </div>

          <div className="space-y-2 rounded-daftar bg-white/8 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-white/75">Margin terhadap HPP</span>
              <span
                className={`text-[20px] font-semibold ${
                  dibawahBatas ? "text-[#FCA5A5]" : "text-[#4ADE80]"
                }`}
              >
                {margin.toFixed(1)}%
              </span>
            </div>
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className={`h-full ${dibawahBatas ? "bg-bahaya" : "bg-[#22C55E]"}`}
                style={{ width: `${Math.max(4, Math.min(100, margin * 3))}%` }}
              />
              {/* Garis putih batas margin 15% */}
              <span className="absolute top-0 bottom-0 left-[45%] w-0.5 bg-white" />
            </div>
            <p className="text-[11px] text-white/70">
              HPP {formatRupiah(hpp)}. Garis putih: batas margin 15%.
              {dibawahBatas ? " Di bawah batas — wajib persetujuan direktur." : ""}
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
