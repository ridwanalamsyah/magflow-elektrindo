"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { bacaState23, ubahState23, type StateFase23 } from "@/lib/fase23/store";

/**
 * Layar M-Temuan (Punch list dan hambatan) mengikuti kanvas hal-07:
 * Setiap catatan wajib memiliki penanggung jawab dan batas waktu (PRD Fase 2).
 */
export default function HalamanTemuan() {
  const [state, setState] = useState<StateFase23 | null>(null);
  const [tab, setTab] = useState<"punch_list" | "hambatan">("punch_list");
  const [bukaForm, setBukaForm] = useState(false);
  const [judul, setJudul] = useState("");
  const [pj, setPj] = useState("Andi Saputra");
  const [batas, setBatas] = useState("11 Des 2026");

  useEffect(() => {
    const muat = () => setState(bacaState23());
    muat();
    window.addEventListener("magflow-sync-fase23", muat);
    return () => window.removeEventListener("magflow-sync-fase23", muat);
  }, []);

  if (!state) return null;

  const list = state.temuan.filter((t) =>
    tab === "punch_list" ? t.kategori === "punch_list" : t.kategori === "hambatan" || t.kategori === "ncr",
  );
  const terbuka = list.filter((t) => t.status === "Terbuka");
  const ditutup = list.filter((t) => t.status === "Ditutup");

  function tambah(e: React.FormEvent) {
    e.preventDefault();
    if (!judul.trim() || !pj.trim() || !batas.trim()) return;
    const baru = ubahState23((s) => ({
      ...s,
      temuan: [
        {
          id: `tm-${Date.now()}`,
          nomor: `PL-${Math.floor(100 + Math.random() * 899)}`,
          kategori: tab,
          judul: judul.trim(),
          bay: "Bay 2",
          penanggungJawab: pj.trim(),
          batasWaktu: batas.trim(),
          status: "Terbuka",
        },
        ...s.temuan,
      ],
    }));
    setState(baru);
    setJudul("");
    setBukaForm(false);
  }

  function tutupTemuan(id: string) {
    setState(
      ubahState23((s) => ({
        ...s,
        temuan: s.temuan.map((t) => (t.id === id ? { ...t, status: "Ditutup" } : t)),
      })),
    );
  }

  return (
    <main className="min-h-dvh bg-latar pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center justify-between border-b border-garis bg-kartu px-2 pr-4">
        <div className="flex items-center gap-1">
          <Link href="/menu" className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar">
            ‹
          </Link>
          <h1 className="text-isi font-medium text-teks">Temuan</h1>
        </div>
        <span className="text-label text-samar">GI Sukarame</span>
      </header>

      <div className="space-y-4 px-4 pt-4">
        <div>
          <h2 className="text-judul font-semibold text-teks">Temuan lapangan</h2>
          <p className="text-label text-samar">Punch list sebelum BAST, ketidaksesuaian, dan hambatan.</p>
        </div>

        <div className="grid grid-cols-2 rounded-daftar bg-[#E4E4E7]/80 p-1">
          {(
            [
              ["punch_list", "Punch list"],
              ["hambatan", "NCR & hambatan"],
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

        <section className="kartu p-4">
          <p className="text-label text-samar">Sebelum BAST tahap 2</p>
          <p className="text-[28px] font-semibold text-teks">{terbuka.length} terbuka</p>
          <p className="text-label text-teks-2">Target ditutup semua Jumat 11 Desember.</p>
        </section>

        <section className="space-y-1.5">
          <p className="px-1 text-label text-samar">Terbuka</p>
          <div className="daftar">
            {terbuka.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-isi font-semibold text-teks">{t.judul}</p>
                  <p className="text-[12px] text-samar">
                    PJ: {t.penanggungJawab} · Batas {t.batasWaktu}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => tutupTemuan(t.id)}
                  className="shrink-0 rounded-md bg-[#FEF3C7] px-2.5 py-1 text-[12px] font-medium text-peringatan"
                >
                  Tutup
                </button>
              </div>
            ))}
          </div>
        </section>

        {ditutup.length > 0 && (
          <section className="space-y-1.5">
            <p className="px-1 text-label text-samar">Baru ditutup</p>
            <div className="daftar">
              {ditutup.map((t) => (
                <div key={t.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-isi font-medium text-teks">{t.judul}</p>
                    <p className="text-[12px] text-samar">PJ: {t.penanggungJawab}</p>
                  </div>
                  <span className="rounded-md bg-[#E8F5EC] px-2.5 py-1 text-[12px] font-medium text-baik">
                    Selesai
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {bukaForm ? (
          <form onSubmit={tambah} className="kartu space-y-3 p-4">
            <input
              type="text"
              required
              placeholder="Uraian temuan"
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                placeholder="Penanggung jawab"
                value={pj}
                onChange={(e) => setPj(e.target.value)}
                className="h-11 rounded-tombol border border-garis px-3 text-label"
              />
              <input
                type="text"
                required
                placeholder="Batas waktu"
                value={batas}
                onChange={(e) => setBatas(e.target.value)}
                className="h-11 rounded-tombol border border-garis px-3 text-label"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setBukaForm(false)} className="tombol tombol-kedua">
                Batal
              </button>
              <button type="submit" className="tombol tombol-utama">
                Simpan temuan
              </button>
            </div>
          </form>
        ) : (
          <button type="button" onClick={() => setBukaForm(true)} className="tombol tombol-utama w-full">
            Tambah temuan dengan foto
          </button>
        )}
      </div>
    </main>
  );
}
