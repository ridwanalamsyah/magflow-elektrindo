"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

/** Unggah dokumen baru, atau lampirkan berkas ke dokumen yang sudah tercatat (`id`). */
export function UnggahDokumen({ id, label = "Unggah dokumen" }: { id?: string; label?: string }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSibuk(true);
    setGalat(null);
    const fd = new FormData(e.currentTarget);
    if (id) fd.set("id", id);
    const res = await fetch("/api/kantor/dokumen", { method: "POST", body: fd }).catch(() => null);
    const d = (await res?.json().catch(() => null)) as { ok?: boolean; galat?: string } | null;
    setSibuk(false);
    if (!res?.ok || !d?.ok) {
      setGalat(d?.galat ?? "Unggah gagal. Coba lagi.");
      return;
    }
    form.current?.reset();
    setBuka(false);
    router.refresh();
  }

  const kelasIsian = "h-10 w-full rounded-tombol border border-garis px-3 text-isi focus:border-aksen focus:outline-none";
  if (!buka) {
    return (
      <button type="button" onClick={() => setBuka(true)} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
        {label}
      </button>
    );
  }
  return (
    <form ref={form} onSubmit={kirim} className="w-full space-y-3 text-left">
      {!id && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="text-label text-teks-2">Kategori</span>
            <input name="kategori" required placeholder="Contoh: SBU, ISO, Bank Garansi" className={kelasIsian} />
          </label>
          <label className="space-y-1">
            <span className="text-label text-teks-2">Nomor dokumen</span>
            <input name="nomor" required className={kelasIsian} />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-label text-teks-2">Nama dokumen</span>
            <input name="nama" required className={kelasIsian} />
          </label>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-label text-teks-2">Berlaku sampai {id ? "(opsional)" : ""}</span>
          <input name="berlakuSampai" type="date" className={kelasIsian} />
        </label>
        <label className="space-y-1">
          <span className="text-label text-teks-2">Berkas PDF, JPG, atau PNG (maks. 10 MB)</span>
          <input
            name="berkas"
            type="file"
            required={Boolean(id)}
            accept="application/pdf,image/jpeg,image/png"
            className="block w-full text-label text-teks-2 file:mr-3 file:rounded-tombol file:border file:border-garis file:bg-kartu file:px-3 file:py-2 file:text-label file:text-teks"
          />
        </label>
      </div>
      {galat && (
        <p role="alert" className="text-label text-bahaya">
          {galat}
        </p>
      )}
      <div className="flex gap-3">
        <button type="submit" disabled={sibuk} className="tombol tombol-utama !min-h-10 text-label">
          {sibuk ? "Mengunggah…" : "Simpan"}
        </button>
        <button type="button" onClick={() => setBuka(false)} className="text-label text-teks-2">
          Batal
        </button>
      </div>
    </form>
  );
}
