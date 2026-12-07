"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KanvasTtd } from "@/components/kanvas-ttd";
import { TombolTahan, PetunjukTahan } from "@/components/web/tombol-tahan";
import { kirimMutasiDb } from "@/lib/db-mutasi";

const rupiah = (n: number) => `Rp${n.toLocaleString("id-ID")}`;

export function TandaTanganBast({
  bast,
  namaAwal,
}: {
  bast: { id: string; nomor: string; judul: string; terminPersen: number; nilaiTermin: number };
  namaAwal: string;
}) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [nama, setNama] = useState(namaAwal);
  const [ttd, setTtd] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [selesai, setSelesai] = useState<string | null>(null);

  async function kirim() {
    if (!ttd || !nama.trim()) return;
    setSibuk(true);
    setGalat(null);
    const h = await kirimMutasiDb<{ bastNomor?: string; invoiceNomor?: string | null }>("bast_tandatangani", {
      id: bast.id,
      penandatangan: nama.trim(),
      ttdDataUrl: ttd,
    });
    setSibuk(false);
    if (!h.ok) {
      setGalat(h.galat ?? "BAST gagal ditandatangani.");
      return;
    }
    setSelesai(`${bast.nomor} sudah ditandatangani.`);
    setBuka(false);
    const q = new URLSearchParams(window.location.search);
    q.set("ttd", bast.id);
    router.replace(`/portal?${q.toString()}`, { scroll: true });
  }

  if (selesai) {
    return (
      <p role="status" className="rounded-daftar bg-[#E8F5EC] px-3 py-2.5 text-label text-baik">
        {selesai}
      </p>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setBuka(true)} className="tombol tombol-utama w-full sm:w-auto">
        Baca dan tanda tangani
      </button>
      {buka && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`bast-${bast.id}`}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
          onClick={() => !sibuk && setBuka(false)}
        >
          <div
            className="animasi-masuk max-h-[92dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-kartu bg-kartu p-5 sm:rounded-kartu sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <p className="text-label text-samar">{bast.nomor}</p>
              <h2 id={`bast-${bast.id}`} className="text-isi-lg font-semibold text-teks">
                {bast.judul}
              </h2>
            </div>
            <div className="daftar text-label">
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-teks-2">Termin</span>
                <span className="font-medium text-teks tabular-nums">{bast.terminPersen}%</span>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-teks-2">Nilai termin</span>
                <span className="font-medium text-teks tabular-nums">{rupiah(bast.nilaiTermin)}</span>
              </div>
            </div>
            <p className="text-label leading-relaxed text-teks-2">
              Dengan menandatangani, Anda menyatakan pekerjaan pada termin ini telah diterima. Tagihan termin akan
              diterbitkan oleh bagian keuangan PT. Magflow Elektrindo Persada.
            </p>
            <label className="block space-y-1.5">
              <span className="text-label text-teks-2">Nama penandatangan</span>
              <input
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                maxLength={120}
                className="h-11 w-full rounded-tombol border border-garis px-3.5 text-isi focus:border-aksen focus:outline-none"
              />
            </label>
            <KanvasTtd onUbah={setTtd} />
            {galat && (
              <p role="alert" className="text-label text-bahaya">
                {galat}
              </p>
            )}
            <div className="space-y-2">
              <TombolTahan onKonfirmasi={kirim} disabled={!ttd || !nama.trim()} sibuk={sibuk}>
                Tahan untuk menandatangani
              </TombolTahan>
              <PetunjukTahan />
              <button type="button" onClick={() => setBuka(false)} disabled={sibuk} className="tombol tombol-kedua w-full">
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
