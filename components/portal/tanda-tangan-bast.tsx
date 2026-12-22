"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { KanvasTtd } from "@/components/kanvas-ttd";
import { TombolUnduh } from "@/components/kantor/unduh";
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
  const [sudahBaca, setSudahBaca] = useState(false);
  const [mode, setMode] = useState<"tanda-tangan" | "perbaikan">("tanda-tangan");
  const [catatan, setCatatan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [selesai, setSelesai] = useState<string | null>(null);

  async function kirim() {
    if (!ttd || !nama.trim() || !sudahBaca) return;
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

  async function mintaPerbaikan() {
    if (catatan.trim().length < 5) {
      setGalat("Jelaskan bagian yang perlu diperbaiki.");
      return;
    }
    setSibuk(true);
    setGalat(null);
    const h = await kirimMutasiDb("bast_minta_perbaikan", { id: bast.id, catatan: catatan.trim() });
    setSibuk(false);
    if (!h.ok) {
      setGalat(h.galat ?? "Permintaan gagal dikirim.");
      return;
    }
    setSelesai("Permintaan perbaikan terkirim ke tim proyek.");
    setBuka(false);
    router.refresh();
  }

  function bukaDialog(m: typeof mode) {
    setMode(m);
    setGalat(null);
    setBuka(true);
  }

  // Selama dialog terbuka: latar tidak ikut bergulir dan Esc menutup.
  useEffect(() => {
    if (!buka) return;
    const awal = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !sibuk && setBuka(false);
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = awal;
      window.removeEventListener("keydown", esc);
    };
  }, [buka, sibuk]);

  if (selesai) {
    return (
      <p role="status" className="rounded-daftar bg-[#E8F5EC] px-3 py-2.5 text-label text-baik">
        {selesai}
      </p>
    );
  }

  return (
    <>
      <div className="flex shrink-0 flex-wrap gap-2">
        <TombolUnduh href={`/api/dokumen/bast/${bast.id}`} jenis="pdf" label="Baca BAST" buka besar />
        <button type="button" onClick={() => bukaDialog("perbaikan")} className="tombol tombol-kedua !min-h-10 text-label">
          Minta perbaikan
        </button>
        <button type="button" onClick={() => bukaDialog("tanda-tangan")} className="tombol tombol-utama !min-h-10 text-label">
          Tanda tangani
        </button>
      </div>
      {buka && createPortal(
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
            {mode === "perbaikan" ? (
              <>
                <label className="block space-y-1.5">
                  <span className="text-label text-teks-2">Apa yang perlu diperbaiki?</span>
                  <textarea
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    maxLength={500}
                    rows={4}
                    placeholder="Contoh: pekerjaan pelabelan panel belum selesai, mohon diselesaikan dulu"
                    className="w-full resize-none rounded-tombol border border-garis px-3.5 py-2.5 text-isi focus:border-aksen focus:outline-none"
                  />
                </label>
                <p className="text-label text-teks-2">Tim proyek menerima catatan ini dan mengirim ulang BAST setelah diperbaiki.</p>
                {galat && (
                  <p role="alert" className="text-label text-bahaya">
                    {galat}
                  </p>
                )}
                <div className="grid gap-2 sm:grid-cols-2">
                  <button type="button" onClick={() => setBuka(false)} disabled={sibuk} className="tombol tombol-kedua">
                    Batal
                  </button>
                  <button type="button" onClick={mintaPerbaikan} disabled={sibuk || !catatan.trim()} className="tombol tombol-utama">
                    {sibuk ? "Mengirim…" : "Kirim catatan"}
                  </button>
                </div>
              </>
            ) : (
              <>
            <TombolUnduh href={`/api/dokumen/bast/${bast.id}`} jenis="pdf" label="Baca isi BAST lengkap" buka besar />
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
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-label text-teks">
              <input type="checkbox" checked={sudahBaca} onChange={(e) => setSudahBaca(e.target.checked)} className="size-4 accent-[#15499a]" />
              Saya sudah membaca isi BAST ini dan menyetujuinya
            </label>
            {galat && (
              <p role="alert" className="text-label text-bahaya">
                {galat}
              </p>
            )}
            <div className="space-y-2">
              <TombolTahan onKonfirmasi={kirim} disabled={!ttd || !nama.trim() || !sudahBaca} sibuk={sibuk}>
                Tahan untuk menandatangani
              </TombolTahan>
              <PetunjukTahan />
              <button type="button" onClick={() => setBuka(false)} disabled={sibuk} className="tombol tombol-kedua w-full">
                Batal
              </button>
            </div>
              </>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
