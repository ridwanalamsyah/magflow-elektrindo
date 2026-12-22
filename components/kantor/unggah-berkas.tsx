"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { kabari } from "@/components/kantor/kabar";

type Isian = { nama: string; label: string; tipe?: "teks" | "pilih" | "centang"; opsi?: { nilai: string; label: string }[]; wajib?: boolean };

/** Form unggah berkas umum ke /api/kantor/unggah (dokumen proyek, salinan jaminan). */
export function UnggahBerkas({ tetap, isian = [], label = "Unggah berkas", tombol = "Unggah" }: { tetap: Record<string, string>; isian?: Isian[]; label?: string; tombol?: string }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const kelas = "h-10 w-full rounded-lg border border-garis bg-white px-3 text-isi focus:border-aksen focus:outline-none";

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSibuk(true);
    setGalat(null);
    const fd = new FormData(e.currentTarget);
    for (const [k, v] of Object.entries(tetap)) fd.set(k, v);
    const res = await fetch("/api/kantor/unggah", { method: "POST", body: fd }).catch(() => null);
    const d = (await res?.json().catch(() => null)) as { ok?: boolean; galat?: string } | null;
    setSibuk(false);
    if (!res?.ok || !d?.ok) {
      setGalat(d?.galat ?? "Unggah gagal. Coba lagi.");
      return;
    }
    form.current?.reset();
    setBuka(false);
    kabari("Berkas terunggah");
    router.refresh();
  }

  if (!buka) {
    return (
      <button type="button" onClick={() => setBuka(true)} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
        {label}
      </button>
    );
  }
  return (
    <form ref={form} onSubmit={kirim} className="w-full space-y-3 text-left">
      {isian.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {isian.map((i) => (
            <label key={i.nama} className={`space-y-1 ${i.tipe === "centang" ? "flex items-center gap-2 space-y-0 self-end pb-2" : ""}`}>
              {i.tipe === "centang" ? (
                <>
                  <input type="checkbox" name={i.nama} value="ya" defaultChecked className="size-4 accent-aksen" />
                  <span className="text-label text-teks-2">{i.label}</span>
                </>
              ) : (
                <>
                  <span className="text-label text-teks-2">{i.label}</span>
                  {i.tipe === "pilih" ? (
                    <select name={i.nama} required={i.wajib} className={kelas}>
                      {i.opsi?.map((o) => (
                        <option key={o.nilai} value={o.nilai}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input name={i.nama} required={i.wajib} className={kelas} />
                  )}
                </>
              )}
            </label>
          ))}
        </div>
      )}
      <label className="block space-y-1">
        <span className="text-label text-teks-2">Berkas (PDF, JPG, PNG; maks 15 MB)</span>
        <input type="file" name="berkas" required accept="application/pdf,image/jpeg,image/png" className="block w-full text-label text-teks-2 file:mr-3 file:rounded-lg file:border file:border-garis file:bg-kartu file:px-3 file:py-2 file:text-label file:text-teks" />
      </label>
      {galat && <p className="text-label text-bahaya">{galat}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={sibuk} className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
          {sibuk ? "Mengunggah…" : tombol}
        </button>
        <button type="button" onClick={() => setBuka(false)} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
          Batal
        </button>
      </div>
    </form>
  );
}
