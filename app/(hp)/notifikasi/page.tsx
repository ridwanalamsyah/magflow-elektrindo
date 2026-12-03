"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { bacaStateFase1, ubahStateFase1, type NotifikasiItem } from "@/lib/fase1/store";

const FILTER = [
  { id: "semua", label: "Semua" },
  { id: "persetujuan", label: "Persetujuan" },
  { id: "k3", label: "K3" },
  { id: "tugas", label: "Tugas" },
] as const;

/** Layar M-Notif (Notifikasi) mengikuti kanvas hal-04. */
export default function HalamanNotifikasi() {
  const [daftar, setDaftar] = useState<NotifikasiItem[]>([]);
  const [filter, setFilter] = useState<(typeof FILTER)[number]["id"]>("semua");

  useEffect(() => {
    const muat = () => setDaftar(bacaStateFase1().notifikasi);
    muat();
    window.addEventListener("magflow-sync-fase1", muat);
    return () => window.removeEventListener("magflow-sync-fase1", muat);
  }, []);

  const belumDibaca = daftar.filter((n) => !n.dibaca).length;
  const tampil =
    filter === "semua" ? daftar : daftar.filter((n) => n.kategori === filter);

  function tandaiSemua() {
    const baru = ubahStateFase1((s) => ({
      ...s,
      notifikasi: s.notifikasi.map((n) => ({ ...n, dibaca: true })),
    }));
    setDaftar(baru.notifikasi);
  }

  function tandaiSatu(id: string) {
    const baru = ubahStateFase1((s) => ({
      ...s,
      notifikasi: s.notifikasi.map((n) => (n.id === id ? { ...n, dibaca: true } : n)),
    }));
    setDaftar(baru.notifikasi);
  }

  return (
    <main className="min-h-dvh bg-latar pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center gap-1 border-b border-garis bg-kartu px-2">
        <Link
          href="/beranda"
          aria-label="Kembali"
          className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar active:bg-latar"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </Link>
        <h1 className="text-isi font-medium text-teks">Notifikasi</h1>
      </header>

      <div className="space-y-4 px-4 pt-4">
        <div className="flex flex-wrap gap-2">
          {FILTER.map((f) => {
            const aktif = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`min-h-[36px] rounded-tombol px-3.5 text-label font-medium ${
                  aktif ? "bg-aksen text-white" : "border border-garis bg-kartu text-teks-2"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between px-1 text-label">
          <span className="text-samar">{belumDibaca} belum dibaca</span>
          {belumDibaca > 0 && (
            <button type="button" onClick={tandaiSemua} className="font-medium text-aksen">
              Tandai semua dibaca
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {tampil.map((n) => {
            const isi = (
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-isi font-semibold text-teks">{n.judul}</p>
                  <p className="text-label text-teks-2">{n.isi}</p>
                  <p className="text-[12px] text-samar">{n.waktu}</p>
                </div>
                {!n.dibaca && (
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-aksen" aria-label="Belum dibaca" />
                )}
              </div>
            );

            return n.tautan ? (
              <Link
                key={n.id}
                href={n.tautan}
                onClick={() => tandaiSatu(n.id)}
                className="kartu block p-4 active:bg-latar"
              >
                {isi}
              </Link>
            ) : (
              <button
                key={n.id}
                type="button"
                onClick={() => tandaiSatu(n.id)}
                className="kartu block w-full p-4 text-left active:bg-latar"
              >
                {isi}
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
