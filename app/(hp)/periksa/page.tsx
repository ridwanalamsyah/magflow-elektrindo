"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  bacaStateFase1,
  ubahStateFase1,
  type LaporanHarianItem,
  type StateFase1,
} from "@/lib/fase1/store";
import { kirimMutasiDb } from "@/lib/db-mutasi";

const ALASAN_KEMBALI = [
  "Foto sesudah belum lengkap",
  "Foto kurang jelas / blur",
  "Uraian pekerjaan terlalu singkat",
  "Angka progres perlu disesuaikan",
];

/**
 * Layar M-Periksa (Site lead memeriksa laporan tim) mengikuti kanvas hal-06:
 * - Site lead menerima atau mengembalikan dengan alasan pilihan (PRD 1.5).
 * - Laporan yang dikembalikan langsung muncul lagi di HP teknisi dengan alasannya.
 */
export default function HalamanPeriksa() {
  const [state, setState] = useState<StateFase1 | null>(null);
  const [terpilih, setTerpilih] = useState<LaporanHarianItem | null>(null);
  const [alasan, setAlasan] = useState(ALASAN_KEMBALI[0]);
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaStateFase1());
    muat();
    window.addEventListener("magflow-sync-fase1", muat);
    return () => window.removeEventListener("magflow-sync-fase1", muat);
  }, []);

  if (!state) return null;

  const perluDicek = state.laporanTim.filter((l) => l.status === "dikirim").length;

  function putuskan(lap: LaporanHarianItem, status: "diterima" | "dikembalikan") {
    const baru = ubahStateFase1((s) => ({
      ...s,
      laporanTim: s.laporanTim.map((item) =>
        item.id === lap.id
          ? {
              ...item,
              status,
              alasanPengembalian: status === "dikembalikan" ? alasan : undefined,
              diperiksaOleh: "Hendra",
            }
          : item,
      ),
      notifikasi: [
        {
          id: `n-${Date.now()}`,
          kategori: "tugas",
          judul:
            status === "diterima"
              ? `Laporan harian ${lap.namaTeknisi} diterima site lead`
              : `Laporan harian dikembalikan site lead`,
          isi:
            status === "diterima"
              ? `Progres ${lap.progresPersen}% masuk ke laporan proyek mingguan.`
              : `Alasan: ${alasan}. Silakan perbaiki dan kirim ulang.`,
          waktu: "Baru saja",
          dibaca: false,
          tautan: "/laporan",
        },
        ...s.notifikasi,
      ],
      riwayatAudit: [
        {
          id: `au-${Date.now()}`,
          judul: `Hendra ${status === "diterima" ? "menerima" : "mengembalikan"} laporan ${lap.namaTeknisi}`,
          waktu: "Baru saja",
        },
        ...s.riwayatAudit,
      ],
    }));
    setState(baru);
    setTerpilih(null);
    void kirimMutasiDb("laporan_periksa", {
      id: lap.id,
      status,
      alasan: status === "dikembalikan" ? alasan : undefined,
    });
    setPesan(
      status === "diterima"
        ? `Laporan ${lap.namaTeknisi} diterima.`
        : `Laporan ${lap.namaTeknisi} dikembalikan dengan alasan "${alasan}".`,
    );
  }

  return (
    <main className="min-h-dvh bg-latar pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center justify-between border-b border-garis bg-kartu px-2 pr-4">
        <div className="flex items-center gap-1">
          <Link
            href="/menu"
            aria-label="Kembali"
            className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar active:bg-latar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>
          <h1 className="text-isi font-medium text-teks">Periksa laporan</h1>
        </div>
        <span className="text-label text-samar">Hendra</span>
      </header>

      <div className="space-y-4 px-4 pt-4">
        <div>
          <h2 className="text-judul font-semibold text-teks">Laporan tim</h2>
          <p className="text-label text-samar">{perluDicek} perlu kamu cek, batas 18.00.</p>
        </div>

        {pesan && (
          <div role="status" className="rounded-daftar border border-baik/25 bg-[#E8F5EC] px-3.5 py-2.5 text-label text-baik">
            {pesan}
          </div>
        )}

        <section className="space-y-1.5">
          <p className="px-1 text-label text-samar">Hari ini, GI 150 kV Sukarame</p>
          <div className="daftar">
            {state.laporanTim.map((l) => (
              <button
                key={l.id}
                type="button"
                disabled={l.status === "belum_kirim"}
                onClick={() => setTerpilih(l)}
                className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left active:bg-latar disabled:opacity-75"
              >
                <div>
                  <p className="text-isi font-semibold text-teks">{l.namaTeknisi}</p>
                  <p className="text-label text-samar">
                    {l.status === "belum_kirim"
                      ? l.dikirimJam
                      : `Dikirim ${l.dikirimJam}, progres ${l.progresPersen}%`}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-md px-2.5 py-1 text-[12px] font-medium ${
                    l.status === "diterima"
                      ? "bg-[#E8F5EC] text-baik"
                      : l.status === "dikembalikan"
                        ? "bg-[#FEE2E2] text-bahaya"
                        : l.status === "dikirim"
                          ? "bg-[#FEF3C7] text-peringatan"
                          : "bg-latar text-samar"
                  }`}
                >
                  {l.status === "diterima"
                    ? "Diterima"
                    : l.status === "dikembalikan"
                      ? "Dikembalikan"
                      : l.status === "dikirim"
                        ? "Perlu dicek"
                        : "Belum kirim"}
                </span>
              </button>
            ))}
          </div>
          <p className="px-1 text-label text-samar">
            Laporan yang diterima masuk ke laporan proyek mingguan untuk PM dan klien.
          </p>
        </section>
      </div>

      {/* Modal pemeriksaan detail */}
      {terpilih && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center"
          onClick={() => setTerpilih(null)}
        >
          <div
            className="kartu w-full max-w-sm space-y-4 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-label text-samar">{terpilih.siteNama}</p>
                <h3 className="text-isi-lg font-semibold text-teks">{terpilih.namaTeknisi}</h3>
                <p className="text-label text-aksen">Progres {terpilih.progresPersen}%</p>
              </div>
              <button
                type="button"
                onClick={() => setTerpilih(null)}
                className="min-h-ketuk px-2 text-label text-samar"
              >
                Tutup
              </button>
            </div>

            <p className="rounded-daftar bg-latar p-3.5 text-isi text-teks">{terpilih.uraian}</p>

            <div className="space-y-1.5">
              <p className="text-label text-samar">Alasan bila dikembalikan</p>
              <div className="flex flex-wrap gap-1.5">
                {ALASAN_KEMBALI.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAlasan(a)}
                    className={`rounded-tombol border px-2.5 py-1.5 text-[12px] ${
                      alasan === a
                        ? "border-aksen bg-aksen/10 font-medium text-aksen"
                        : "border-garis bg-kartu text-teks-2"
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => putuskan(terpilih, "dikembalikan")}
                className="tombol tombol-kedua text-bahaya"
              >
                Kembalikan
              </button>
              <button
                type="button"
                onClick={() => putuskan(terpilih, "diterima")}
                className="tombol tombol-utama"
              >
                Terima
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
