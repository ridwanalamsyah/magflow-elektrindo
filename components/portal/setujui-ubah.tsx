"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { KanvasTtd } from "@/components/kanvas-ttd";
import { TombolUnduh } from "@/components/kantor/unduh";
import { PetunjukTahan, TombolTahan } from "@/components/web/tombol-tahan";
import { kirimMutasiDb } from "@/lib/db-mutasi";
import { formatRupiah } from "@/lib/format";

const KELAS = "w-full rounded-tombol border border-garis bg-kartu px-3.5 text-isi focus:border-aksen focus:outline-none";

/** Klien menyetujui (dengan tanda tangan) atau menolak pekerjaan tambah kurang. */
export function SetujuiUbah({ ubah, namaAwal }: { ubah: { id: string; nomor: string; judul: string; nilai: number; hari: number; nilaiBaru: number }; namaAwal: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"setuju" | "tolak" | null>(null);
  const [nama, setNama] = useState(namaAwal);
  const [ttd, setTtd] = useState<string | null>(null);
  const [baca, setBaca] = useState(false);
  const [catatan, setCatatan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function kirim(aksi: "ubah_setujui" | "ubah_tolak", isi: Record<string, unknown>) {
    setSibuk(true);
    setGalat(null);
    const h = await kirimMutasiDb(aksi, { id: ubah.id, ...isi });
    setSibuk(false);
    if (!h.ok) return setGalat(h.galat ?? "Gagal dikirim. Coba lagi.");
    setMode(null);
    router.refresh();
  }

  useEffect(() => {
    if (!mode) return;
    const awal = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !sibuk && setMode(null);
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = awal;
      window.removeEventListener("keydown", esc);
    };
  }, [mode, sibuk]);

  const buka = (m: "setuju" | "tolak") => {
    setGalat(null);
    setMode(m);
  };

  return (
    <>
      <button type="button" onClick={() => buka("tolak")} className="tombol tombol-kedua !min-h-10 text-label">
        Tolak
      </button>
      <button type="button" onClick={() => buka("setuju")} className="tombol tombol-utama !min-h-10 text-label">
        Setujui
      </button>
      {mode &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-labelledby={`ubah-${ubah.id}`} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center sm:p-4" onClick={() => !sibuk && setMode(null)}>
            <div className="animasi-masuk max-h-[92dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-kartu bg-kartu p-5 sm:rounded-kartu sm:p-6" onClick={(e) => e.stopPropagation()}>
              <div className="space-y-1">
                <p className="text-label text-samar">{ubah.nomor}</p>
                <h2 id={`ubah-${ubah.id}`} className="text-isi-lg font-semibold text-teks">{ubah.judul}</h2>
              </div>
              <div className="daftar text-label">
                <div className="flex justify-between gap-4 px-4 py-2.5">
                  <span className="text-teks-2">Perubahan nilai</span>
                  <span className="font-medium text-teks tabular-nums">{ubah.nilai < 0 ? "−" : "+"}{formatRupiah(Math.abs(ubah.nilai))}</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2.5">
                  <span className="text-teks-2">Nilai kontrak setelah disetujui</span>
                  <span className="font-medium text-teks tabular-nums">{formatRupiah(ubah.nilaiBaru)}</span>
                </div>
                {ubah.hari !== 0 && (
                  <div className="flex justify-between gap-4 px-4 py-2.5">
                    <span className="text-teks-2">Waktu pelaksanaan</span>
                    <span className="font-medium text-teks">{ubah.hari > 0 ? "Bertambah" : "Berkurang"} {Math.abs(ubah.hari)} hari</span>
                  </div>
                )}
              </div>
              {mode === "tolak" ? (
                <label className="block space-y-1.5">
                  <span className="text-label text-teks-2">Alasan penolakan</span>
                  <textarea value={catatan} onChange={(e) => setCatatan(e.target.value)} maxLength={500} rows={4} className={`${KELAS} resize-none py-2.5`} />
                </label>
              ) : (
                <>
                  <TombolUnduh href={`/api/dokumen/kontrak_ubah/${ubah.id}`} jenis="pdf" label="Baca rincian lengkap" buka besar />
                  <p className="text-label leading-relaxed text-teks-2">Nilai di atas belum termasuk PPN. Dengan menandatangani, Anda menyetujui perubahan pekerjaan ini menjadi bagian dari kontrak.</p>
                  <label className="block space-y-1.5">
                    <span className="text-label text-teks-2">Nama penandatangan</span>
                    <input value={nama} onChange={(e) => setNama(e.target.value)} maxLength={120} className={`${KELAS} h-11`} />
                  </label>
                  <KanvasTtd onUbah={setTtd} />
                  <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-label text-teks">
                    <input type="checkbox" checked={baca} onChange={(e) => setBaca(e.target.checked)} className="size-4 accent-[#15499a]" />
                    Saya sudah membaca rinciannya dan menyetujuinya
                  </label>
                </>
              )}
              {galat && <p role="alert" className="text-label text-bahaya">{galat}</p>}
              {mode === "tolak" ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <button type="button" onClick={() => setMode(null)} disabled={sibuk} className="tombol tombol-kedua">Batal</button>
                  <button type="button" onClick={() => kirim("ubah_tolak", { catatan: catatan.trim() })} disabled={sibuk || catatan.trim().length < 5} className="tombol tombol-utama">{sibuk ? "Mengirim…" : "Kirim penolakan"}</button>
                </div>
              ) : (
                <div className="space-y-2">
                  <TombolTahan onKonfirmasi={() => kirim("ubah_setujui", { penandatangan: nama.trim(), ttdDataUrl: ttd })} disabled={!ttd || !nama.trim() || !baca} sibuk={sibuk}>
                    Tahan untuk menandatangani
                  </TombolTahan>
                  <PetunjukTahan />
                  <button type="button" onClick={() => setMode(null)} disabled={sibuk} className="tombol tombol-kedua w-full">Batal</button>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
