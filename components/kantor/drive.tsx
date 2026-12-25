"use client";

import { createContext, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { kabari } from "@/components/kantor/kabar";
import { KELOMPOK_DRIVE, SEMUA_KELOMPOK, tujuanManual, type KelompokDrive } from "@/lib/drive";

const KonteksDrive = createContext(false);
/** Di luar Panel Kantor nilainya selalu mati, jadi klien dan investor tidak melihat tombol Drive. */
export function PenyediaDrive({ aktif, children }: { aktif: boolean; children: React.ReactNode }) {
  return <KonteksDrive.Provider value={aktif}>{children}</KonteksDrive.Provider>;
}

async function kirim(isi: Record<string, unknown>) {
  const r = await fetch("/api/kantor/drive", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi) });
  const d = (await r.json().catch(() => null)) as ({ ok?: boolean; galat?: string } & Record<string, unknown>) | null;
  if (!r.ok || !d?.ok) throw new Error(d?.galat ?? "Google Drive tidak menjawab. Coba lagi.");
  return d;
}
const pesan = (e: unknown) => (e instanceof TypeError ? "Koneksi terputus. Coba lagi." : e instanceof Error ? e.message : "Gagal. Coba lagi.");

export function IkonDrive({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 4h6l6 10.5-3 5.5H6l-3-5.5z" />
      <path d="M9 4l6 10.5M15 4L6 20M3 14.5h18" />
    </svg>
  );
}

/** Pasangan tombol unduh: berkas yang sama disimpan ke Google Drive kantor. */
export function SimpanDrive({ href, nama }: { href: string; nama: string }) {
  const aktif = useContext(KonteksDrive);
  const [sibuk, setSibuk] = useState(false);
  if (!aktif || !tujuanManual(href)) return null;
  async function simpan() {
    if (sibuk) return;
    setSibuk(true);
    try {
      const d = await kirim({ aksi: "simpan", href });
      kabari(`Tersimpan di Drive, folder ${d.folder}`);
    } catch (e) {
      kabari(pesan(e), "bahaya");
    }
    setSibuk(false);
  }
  return (
    <button type="button" onClick={simpan} aria-busy={sibuk} aria-label={`Simpan ke Drive: ${nama}`} title="Simpan ke Drive" className="tombol tombol-kedua inline-flex !min-h-9 items-center gap-2 !px-2.5 text-label">
      {sibuk ? <span className="size-4 animate-spin rounded-full border-2 border-garis border-t-aksen" aria-hidden /> : <IkonDrive />}
    </button>
  );
}

/** Salin semua yang belum tersimpan sekarang juga, tanpa menunggu giliran tiap jam. */
export function ArsipkanSekarang() {
  const router = useRouter();
  const [n, setN] = useState<number | null>(null);
  async function jalan() {
    let jumlah = 0;
    setN(0);
    try {
      for (;;) {
        const d = (await kirim({ aksi: "jalan" })) as { aktif?: boolean; tersimpan?: number; lagi?: boolean };
        if (!d.aktif) throw new Error("Google Drive menolak sambungan. Lihat keterangannya di halaman ini.");
        jumlah += d.tersimpan ?? 0;
        setN(jumlah);
        if (!d.lagi) break;
      }
      kabari(jumlah ? `${jumlah.toLocaleString("id-ID")} berkas tersimpan di Drive` : "Semua dokumen sudah ada di Drive");
    } catch (e) {
      kabari(pesan(e), "bahaya");
    }
    setN(null);
    router.refresh();
  }
  return (
    <button type="button" className="tombol tombol-utama" onClick={jalan} disabled={n !== null}>
      {n === null ? "Salin sekarang" : `Menyalin… ${n.toLocaleString("id-ID")} berkas`}
    </button>
  );
}

export function PutusDrive() {
  const router = useRouter();
  const [tanya, setTanya] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  async function putus() {
    setSibuk(true);
    try {
      await kirim({ aksi: "putus" });
      kabari("Google Drive diputus");
      router.refresh();
    } catch (e) {
      kabari(pesan(e), "bahaya");
    }
    setSibuk(false);
    setTanya(false);
  }
  if (!tanya)
    return (
      <button type="button" className="tombol tombol-kedua" onClick={() => setTanya(true)}>
        Putuskan
      </button>
    );
  return (
    <div role="group" aria-label="Putuskan Google Drive" className="flex flex-wrap items-center gap-2">
      <p className="text-label text-teks-2">Berkas yang sudah ada di Drive tidak dihapus.</p>
      <button type="button" className="tombol tombol-kedua !text-bahaya" onClick={putus} disabled={sibuk}>
        Ya, putuskan
      </button>
      <button type="button" className="tombol tombol-kedua" onClick={() => setTanya(false)}>
        Batal
      </button>
    </div>
  );
}

export function PilihKelompok({ awal }: { awal: string[] }) {
  const router = useRouter();
  const [pilih, setPilih] = useState<string[]>(awal);
  const [sibuk, setSibuk] = useState(false);
  const berubah = pilih.length !== awal.length || pilih.some((p) => !awal.includes(p));
  async function simpan() {
    setSibuk(true);
    try {
      await kirim({ aksi: "atur", kelompok: SEMUA_KELOMPOK.filter((k) => pilih.includes(k)) });
      kabari("Pilihan arsip disimpan");
      router.refresh();
    } catch (e) {
      kabari(pesan(e), "bahaya");
    }
    setSibuk(false);
  }
  return (
    <fieldset>
      <legend className="text-label font-medium text-teks">Yang disalin otomatis</legend>
      <div className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {SEMUA_KELOMPOK.map((k: KelompokDrive) => (
          <label key={k} className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" checked={pilih.includes(k)} onChange={(e) => setPilih((p) => (e.target.checked ? [...p, k] : p.filter((x) => x !== k)))} className="mt-0.5 size-5 shrink-0 accent-aksen" />
            <span>
              <span className="block text-isi text-teks">{KELOMPOK_DRIVE[k].label}</span>
              <span className="block text-label text-teks-2">{KELOMPOK_DRIVE[k].ket}</span>
            </span>
          </label>
        ))}
      </div>
      {berubah && (
        <button type="button" className="tombol tombol-utama mt-4" onClick={simpan} disabled={sibuk}>
          {sibuk ? "Menyimpan…" : "Simpan pilihan"}
        </button>
      )}
    </fieldset>
  );
}
