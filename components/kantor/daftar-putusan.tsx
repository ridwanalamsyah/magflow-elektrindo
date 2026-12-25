"use client";

import { Children, createContext, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { kabari } from "@/components/kantor/kabar";
import { TombolTahan } from "@/components/web/tombol-tahan";
import { kirimMutasiDb } from "@/lib/db-mutasi";

export type KelompokPutusan = "orang" | "uang" | "lapangan";
const LABEL: Record<KelompokPutusan, string> = { orang: "Orang", uang: "Uang", lapangan: "Lapangan" };

/** Baris yang boleh disetujui bersama baris lain. Tindakannya sama dengan tombol Setujui di baris itu. */
export interface BisaBersama {
  kunci: string;
  kelompok: KelompokPutusan;
  judul: string;
  aksi: string;
  payload: Record<string, unknown>;
}

const Pilihan = createContext<{ aktif: boolean; dipilih: Set<string>; ubah: (kunci: string) => void; sibuk: boolean } | null>(null);

/** Kotak pilih di awal baris; hanya tampil selama memilih beberapa. */
export function PilihBaris({ kunci, judul }: { kunci: string; judul: string }) {
  const p = useContext(Pilihan);
  if (!p?.aktif) return null;
  return (
    <label className="-m-2 grid size-11 shrink-0 cursor-pointer place-items-center self-center">
      <input type="checkbox" checked={p.dipilih.has(kunci)} disabled={p.sibuk} onChange={() => p.ubah(kunci)} aria-label={`Pilih ${judul}`} className="size-5 accent-aksen" />
    </label>
  );
}

/** Satu daftar keputusan dengan saringan. Barisnya dirender server; saringan hanya menyembunyikan lewat CSS. */
export function DaftarPutusan({ jumlah, bersama, tampil, children }: { jumlah: Record<KelompokPutusan, number>; bersama: BisaBersama[]; /** Jumlah baris yang langsung terlihat; sisanya dibuka dengan tombol. */ tampil?: number; children: React.ReactNode }) {
  const router = useRouter();
  const [pilih, setPilih] = useState<KelompokPutusan | "semua">("semua");
  const [buka, setBuka] = useState(false);
  const [memilih, setMemilih] = useState(false);
  const [dipilih, setDipilih] = useState<Set<string>>(new Set());
  const [maju, setMaju] = useState<{ ke: number; dari: number } | null>(null);
  const [gagal, setGagal] = useState<{ judul: string; galat: string }[]>([]);
  const ada = (Object.keys(LABEL) as KelompokPutusan[]).filter((k) => jumlah[k] > 0);
  const total = ada.reduce((n, k) => n + jumlah[k], 0);
  // Kelompok yang baru habis diputuskan kembali ke semua.
  const aktif = pilih !== "semua" && !ada.includes(pilih) ? "semua" : pilih;
  // Yang tidak terlihat tidak pernah ikut disetujui.
  // Saat menyaring atau memilih beberapa, semua baris dibuka.
  const lipat = tampil !== undefined && !buka && !memilih && aktif === "semua" && total > tampil;
  const terlihat = bersama.filter((b) => aktif === "semua" || b.kelompok === aktif);
  const terpilih = terlihat.filter((b) => dipilih.has(b.kunci));

  const ubah = (kunci: string) =>
    setDipilih((s) => {
      const baru = new Set(s);
      if (!baru.delete(kunci)) baru.add(kunci);
      return baru;
    });
  const tutup = () => {
    setMemilih(false);
    setDipilih(new Set());
  };

  async function setujui() {
    if (maju || !terpilih.length) return;
    const tidak: typeof gagal = [];
    const sisa = new Set<string>();
    setGagal([]);
    // Satu per satu, supaya tiap persetujuan diperiksa dan dicatat server seperti biasa.
    for (const [i, b] of terpilih.entries()) {
      setMaju({ ke: i + 1, dari: terpilih.length });
      const h = await kirimMutasiDb(b.aksi, b.payload);
      if (h.ok) continue;
      tidak.push({ judul: b.judul, galat: h.galat ?? "Gagal. Coba lagi." });
      sisa.add(b.kunci);
    }
    const beres = terpilih.length - tidak.length;
    setMaju(null);
    setGagal(tidak);
    setDipilih(sisa);
    if (!tidak.length) setMemilih(false);
    if (beres) kabari(`${beres} pengajuan disetujui`);
    router.refresh();
  }

  return (
    <Pilihan.Provider value={{ aktif: memilih, dipilih, ubah, sibuk: maju !== null }}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-teks">Menunggu keputusan</h2>
        <div className="flex flex-wrap items-center gap-x-5">
          {ada.length > 1 && (
            <div role="group" aria-label="Saring keputusan" className="flex gap-5">
              {(["semua", ...ada] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={k === aktif}
                  disabled={maju !== null}
                  onClick={() => setPilih(k)}
                  className={`min-h-11 border-b-2 text-label transition-colors ${k === aktif ? "border-aksen font-semibold text-aksen" : "border-transparent text-teks-2 hover:text-teks"}`}
                >
                  {k === "semua" ? "Semua" : LABEL[k]} <span className="tabular-nums">{k === "semua" ? total : jumlah[k]}</span>
                </button>
              ))}
            </div>
          )}
          {bersama.length > 1 && !memilih && (
            <button type="button" onClick={() => { setGagal([]); setMemilih(true); }} className="min-h-11 text-label font-medium text-aksen hover:underline">
              Pilih beberapa
            </button>
          )}
        </div>
      </div>
      {gagal.length > 0 && (
        <div role="alert" className="mt-2 rounded-xl bg-lembut-bahaya px-4 py-3 text-label text-teks">
          <p className="font-medium">{gagal.length} belum bisa disetujui</p>
          <ul className="mt-1 space-y-0.5 text-teks-2">
            {gagal.map((g, i) => (
              <li key={i}>{g.judul}: {g.galat}</li>
            ))}
          </ul>
        </div>
      )}
      {memilih && (
        <div className="bilah-pilih">
          <p className="text-label text-teks" role="status">
            {maju ? `Menyetujui ${maju.ke} dari ${maju.dari}…` : terpilih.length ? `${terpilih.length} dipilih` : "Pilih yang ingin disetujui"}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {!maju && (
              <>
                <button type="button" onClick={() => setDipilih(terpilih.length === terlihat.length ? new Set() : new Set(terlihat.map((b) => b.kunci)))} disabled={!terlihat.length} className="min-h-9 text-label font-medium text-aksen hover:underline disabled:opacity-40">
                  {terpilih.length > 0 && terpilih.length === terlihat.length ? "Kosongkan" : `Pilih semua (${terlihat.length})`}
                </button>
                <button type="button" onClick={tutup} className="min-h-9 text-label text-teks-2 hover:text-teks">
                  Batal
                </button>
              </>
            )}
            <TombolTahan kecil disabled={!terpilih.length} sibuk={maju !== null} onKonfirmasi={() => void setujui()}>
              {terpilih.length ? `Setujui ${terpilih.length}` : "Setujui"}
            </TombolTahan>
          </div>
        </div>
      )}
      <ul className="daftar-putusan mt-1 divide-y divide-garis" data-saring={aktif} data-memilih={memilih ? "" : undefined}>
        {lipat ? Children.toArray(children).slice(0, tampil) : children}
      </ul>
      {lipat && (
        <button type="button" onClick={() => setBuka(true)} className="min-h-11 w-full border-t border-garis text-left text-label font-medium text-aksen hover:underline">
          Lihat {total - tampil} keputusan lain
        </button>
      )}
    </Pilihan.Provider>
  );
}
