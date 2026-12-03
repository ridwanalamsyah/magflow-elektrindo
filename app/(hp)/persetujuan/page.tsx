"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  bacaStateFase1,
  ubahStateFase1,
  type KartuPersetujuan,
  type StateFase1,
} from "@/lib/fase1/store";
import { kirimMutasiDb } from "@/lib/db-mutasi";

/**
 * Layar M-Setuju (Persetujuan PM/Site lead dengan kartu geser) mengikuti kanvas hal-05:
 * - Geser kartu ke kanan untuk setuju, ke kiri untuk tolak (plus tombol langsung).
 * - Dapat dibatalkan dalam 5 detik setelah keputusan (PRD 1.6).
 * - Setiap keputusan tercatat di approvals & audit_log.
 */
export default function HalamanPersetujuan() {
  const [state, setState] = useState<StateFase1 | null>(null);
  const [geserX, setGeserX] = useState(0);
  const [menyeret, setMenyeret] = useState(false);
  const awalXRef = useRef(0);

  // Undo 5 detik
  const [undo, setUndo] = useState<{
    kartu: KartuPersetujuan;
    keputusan: "disetujui" | "ditolak";
    sisa: number;
  } | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaStateFase1());
    muat();
    window.addEventListener("magflow-sync-fase1", muat);
    return () => window.removeEventListener("magflow-sync-fase1", muat);
  }, []);

  useEffect(() => {
    if (!undo) return;
    if (undo.sisa <= 0) {
      setUndo(null);
      return;
    }
    const t = setTimeout(() => setUndo((u) => (u ? { ...u, sisa: u.sisa - 1 } : null)), 1000);
    return () => clearTimeout(t);
  }, [undo]);

  if (!state) return null;

  const antrean = state.persetujuan.filter((k) => k.status === "menunggu");
  const aktif = antrean[0] ?? null;

  function putuskan(kartu: KartuPersetujuan, keputusan: "disetujui" | "ditolak") {
    setGeserX(0);
    setMenyeret(false);
    const baru = ubahStateFase1((s) => ({
      ...s,
      persetujuan: s.persetujuan.map((k) => (k.id === kartu.id ? { ...k, status: keputusan } : k)),
      riwayatAudit: [
        {
          id: `au-${Date.now()}`,
          judul: `Agus ${keputusan === "disetujui" ? "menyetujui" : "menolak"}: ${kartu.judul}`,
          waktu: "Baru saja",
        },
        ...s.riwayatAudit,
      ],
    }));
    setState(baru);
    setUndo({ kartu, keputusan, sisa: 5 });
    void kirimMutasiDb("pengajuan_putuskan", {
      id: kartu.id,
      objek: kartu.objek,
      keputusan,
      catatan: kartu.alasan,
    });
  }

  function batalkanKeputusan() {
    if (!undo) return;
    const baru = ubahStateFase1((s) => ({
      ...s,
      persetujuan: s.persetujuan.map((k) =>
        k.id === undo.kartu.id ? { ...k, status: "menunggu" } : k,
      ),
      riwayatAudit: [
        {
          id: `au-${Date.now()}`,
          judul: `Keputusan dibatalkan dalam 5 detik: ${undo.kartu.judul}`,
          waktu: "Baru saja",
        },
        ...s.riwayatAudit,
      ],
    }));
    setState(baru);
    setUndo(null);
  }

  return (
    <main className="flex min-h-dvh flex-col bg-latar pb-8">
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
          <h1 className="text-isi font-medium text-teks">Persetujuan</h1>
        </div>
        <span className="text-label text-samar">Agus, PM</span>
      </header>

      <div className="flex flex-1 flex-col gap-4 px-4 pt-4">
        <div>
          <h2 className="text-[22px] leading-7 font-semibold text-teks">
            {antrean.length} menunggu keputusanmu
          </h2>
          <p className="text-label text-samar">
            Geser kartu ke kanan untuk setujui, ke kiri untuk tolak.
          </p>
        </div>

        {/* Toast batalkan dalam 5 detik */}
        {undo && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-daftar bg-pita px-4 py-3 text-label text-white"
          >
            <span>
              {undo.keputusan === "disetujui" ? "Disetujui" : "Ditolak"} ({undo.sisa} dtk)
            </span>
            <button
              type="button"
              onClick={batalkanKeputusan}
              className="font-semibold text-[#93C5FD] underline"
            >
              Batalkan
            </button>
          </div>
        )}

        {aktif ? (
          <div className="flex flex-1 flex-col justify-between gap-4">
            {/* Kartu geser (swipeable) */}
            <article
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                awalXRef.current = e.clientX;
                setMenyeret(true);
              }}
              onPointerMove={(e) => {
                if (!menyeret) return;
                setGeserX(e.clientX - awalXRef.current);
              }}
              onPointerUp={() => {
                if (!menyeret) return;
                if (geserX > 95) {
                  putuskan(aktif, "disetujui");
                } else if (geserX < -95) {
                  putuskan(aktif, "ditolak");
                } else {
                  setGeserX(0);
                  setMenyeret(false);
                }
              }}
              onPointerCancel={() => {
                setGeserX(0);
                setMenyeret(false);
              }}
              style={{
                transform: `translateX(${geserX}px) rotate(${geserX * 0.03}deg)`,
                transition: menyeret ? "none" : "transform 0.22s ease",
              }}
              className="kartu relative touch-pan-y select-none space-y-4 p-5"
            >
              {/* Indikator arah geser */}
              {geserX > 35 && (
                <span className="absolute top-4 right-4 rounded-md bg-[#E8F5EC] px-2.5 py-1 text-label font-semibold text-baik">
                  Setujui
                </span>
              )}
              {geserX < -35 && (
                <span className="absolute top-4 left-4 rounded-md bg-[#FEE2E2] px-2.5 py-1 text-label font-semibold text-bahaya">
                  Tolak
                </span>
              )}

              <span className="inline-block rounded-md bg-aksen/10 px-2.5 py-1 text-[12px] font-medium text-aksen">
                {aktif.kategori}
              </span>

              <div className="space-y-1.5">
                <h3 className="text-[20px] leading-7 font-semibold text-teks">{aktif.judul}</h3>
                <p className="text-isi text-teks-2">{aktif.alasan}</p>
              </div>

              {/* Kotak bukti foto wajah & titik lokasi (sesuai hal-05) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex h-24 flex-col items-center justify-center rounded-daftar bg-latar text-label text-aksen">
                  <span>Foto wajah</span>
                  {aktif.wajahCocok && (
                    <span className="text-[12px] text-samar">Cocok {aktif.wajahCocok}</span>
                  )}
                </div>
                <div className="flex h-24 flex-col items-center justify-center rounded-daftar bg-latar text-label text-aksen">
                  <span>Titik lokasi</span>
                  {aktif.gps && <span className="text-[12px] text-samar">{aktif.gps}</span>}
                </div>
              </div>

              <p className="text-label text-teks-2">{aktif.catatanTambahan}</p>

              <div className="space-y-1.5 rounded-daftar bg-latar p-3.5 text-label">
                <div className="flex justify-between">
                  <span className="text-samar">Site</span>
                  <span className="font-medium text-teks">{aktif.site}</span>
                </div>
                {aktif.wajahCocok && (
                  <div className="flex justify-between">
                    <span className="text-samar">Wajah cocok</span>
                    <span className="font-medium text-teks">{aktif.wajahCocok}</span>
                  </div>
                )}
                {aktif.gps && (
                  <div className="flex justify-between">
                    <span className="text-samar">GPS</span>
                    <span className="font-medium text-teks">{aktif.gps}</span>
                  </div>
                )}
              </div>
            </article>

            {/* Tombol Tolak / Setujui langsung */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => putuskan(aktif, "ditolak")}
                className="tombol border border-bahaya/40 bg-kartu text-bahaya active:bg-[#FEF2F2]"
              >
                Tolak
              </button>
              <button
                type="button"
                onClick={() => putuskan(aktif, "disetujui")}
                className="tombol bg-baik text-white active:opacity-90"
              >
                Setujui
              </button>
            </div>
          </div>
        ) : (
          <div className="kartu flex flex-col items-center gap-2 p-8 text-center">
            <p className="text-isi-lg font-semibold text-teks">Semua sudah diputuskan</p>
            <p className="text-label text-samar">
              Seluruh keputusan tersimpan di riwayat persetujuan dan audit log.
            </p>
            <Link href="/beranda" className="tombol tombol-utama mt-3 w-full">
              Kembali ke beranda
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
