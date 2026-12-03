"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { bacaState23, ubahState23, type StateFase23 } from "@/lib/fase23/store";

/**
 * Layar M-Alat (Terima / pinjam alat uji) mengikuti kanvas hal-04:
 * - Alat lewat kalibrasi TIDAK bisa dipinjam (PRD Fase 3).
 */
export default function HalamanAlat() {
  const [state, setState] = useState<StateFase23 | null>(null);
  const [kode, setKode] = useState("MEP-AU-005");
  const [pesan, setPesan] = useState<{ teks: string; jenis: "baik" | "bahaya" } | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaState23());
    muat();
    window.addEventListener("magflow-sync-fase23", muat);
    return () => window.removeEventListener("magflow-sync-fase23", muat);
  }, []);

  if (!state) return null;

  function prosesPinjam(kodeInput: string) {
    const target = state!.alatUji.find(
      (a) => a.kode.toLowerCase() === kodeInput.trim().toLowerCase(),
    );
    if (!target) {
      setPesan({ teks: `Nomor aset ${kodeInput} tidak ditemukan di gudang.`, jenis: "bahaya" });
      return;
    }
    if (target.kalibrasiStatus === "lewat") {
      setPesan({
        teks: `Diblokir: ${target.nama} (${target.kode}) lewat masa kalibrasi dan tidak boleh dipinjam.`,
        jenis: "bahaya",
      });
      return;
    }
    const baru = ubahState23((s) => ({
      ...s,
      alatUji: s.alatUji.map((a) =>
        a.id === target.id
          ? { ...a, dipegang: "Andi Saputra", lokasi: "GI 150 kV Sukarame", kembali: "14 Des" }
          : a,
      ),
    }));
    setState(baru);
    setPesan({
      teks: `Serah terima ${target.nama} (${target.kode}) tercatat atas nama Andi Saputra.`,
      jenis: "baik",
    });
  }

  return (
    <main className="min-h-dvh bg-latar pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center gap-1 border-b border-garis bg-kartu px-2">
        <Link href="/menu" className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar">
          ‹
        </Link>
        <h1 className="text-isi font-medium text-teks">Terima alat uji</h1>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Bingkai pemindai barcode aset (hal-04) */}
        <div className="flex flex-col items-center justify-center rounded-kartu bg-pita px-6 py-10 text-white">
          <div className="flex h-24 w-56 items-center justify-center rounded-daftar border border-white/40 bg-white/5 px-6">
            <div className="flex h-12 w-full items-stretch justify-between gap-1">
              {[2, 4, 1, 3, 2, 1, 4, 2, 3, 1, 2, 4, 1, 2].map((w, i) => (
                <span key={i} className="bg-white/60" style={{ width: `${w * 2}px` }} />
              ))}
            </div>
          </div>
          <p className="mt-5 text-label text-white/80">Arahkan kamera ke label di badan alat</p>
        </div>

        {pesan && (
          <div
            role="status"
            className={`rounded-daftar border px-3.5 py-2.5 text-label ${
              pesan.jenis === "bahaya"
                ? "border-bahaya/30 bg-[#FEF2F2] text-bahaya"
                : "border-baik/25 bg-[#E8F5EC] text-baik"
            }`}
          >
            {pesan.teks}
          </div>
        )}

        <div className="kartu space-y-2.5 p-4">
          <label className="block text-label text-samar">Nomor aset (atau pilih alat untuk uji)</label>
          <input
            type="text"
            value={kode}
            onChange={(e) => setKode(e.target.value)}
            placeholder="mis. MEP-AU-005"
            className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
          />
          <div className="flex flex-wrap gap-1.5">
            {["MEP-AU-005", "MEP-AU-014"].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setKode(c);
                  prosesPinjam(c);
                }}
                className="rounded-md border border-garis bg-latar px-2.5 py-1 text-[12px] text-teks-2"
              >
                {c === "MEP-AU-014" ? "Uji lewat kalibrasi (MEP-AU-014)" : "Pinjam Kocos (MEP-AU-005)"}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => prosesPinjam(kode)}
            className="tombol tombol-utama w-full"
          >
            Pindai / terima alat
          </button>
        </div>

        <section className="space-y-1.5">
          <p className="px-1 text-label text-samar">Daftar alat uji & status kalibrasi</p>
          <div className="daftar">
            {state.alatUji.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-isi font-semibold text-teks">{a.nama}</p>
                  <p className="text-[12px] text-samar">
                    {a.kode} · {a.dipegang}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-[12px] font-medium ${
                    a.kalibrasiStatus === "lewat"
                      ? "text-bahaya"
                      : a.kalibrasiStatus === "segera"
                        ? "text-peringatan"
                        : "text-baik"
                  }`}
                >
                  {a.kalibrasiStatus === "lewat" ? "Lewat kalibrasi" : a.kembali}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
