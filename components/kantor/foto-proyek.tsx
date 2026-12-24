"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TombolAksi } from "@/components/kantor/aksi";
import { kabari } from "@/components/kantor/kabar";

/** Foto HP diperkecil ke 1920 px sebelum dikirim supaya cepat di jaringan lapangan; format lain ikut jadi JPG. */
async function kecilkan(f: File): Promise<Blob> {
  const url = URL.createObjectURL(f);
  try {
    const g = new Image();
    g.src = url;
    await g.decode();
    const skala = Math.min(1, 1920 / Math.max(g.naturalWidth, g.naturalHeight));
    const k = document.createElement("canvas");
    k.width = Math.round(g.naturalWidth * skala);
    k.height = Math.round(g.naturalHeight * skala);
    const c = k.getContext("2d");
    if (!c) return f;
    c.fillStyle = "#fff";
    c.fillRect(0, 0, k.width, k.height);
    c.drawImage(g, 0, 0, k.width, k.height);
    return (await new Promise<Blob | null>((ok) => k.toBlob(ok, "image/jpeg", 0.85))) ?? f;
  } catch {
    return f;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Unggah foto satu per satu. Mengembalikan pesan galat pertama, atau null bila semua berhasil. */
export async function unggahFotoProyek(id: string, foto: File[]): Promise<string | null> {
  for (const f of foto) {
    const fd = new FormData();
    fd.set("tujuan", "foto-proyek");
    fd.set("id", id);
    const isi = await kecilkan(f);
    fd.set("berkas", isi, isi === f ? f.name : "foto.jpg");
    const res = await fetch("/api/kantor/unggah", { method: "POST", body: fd }).catch(() => null);
    const d = (await res?.json().catch(() => null)) as { ok?: boolean; galat?: string } | null;
    if (!d?.ok) return d?.galat ?? "Unggah gagal. Periksa jaringan lalu coba lagi.";
  }
  return null;
}

const alamat = (p: string) => `/api/kantor/berkas?path=${encodeURIComponent(p)}`;

/** Foto proyek: yang pertama menjadi sampul di daftar proyek. */
export function FotoProyek({ id, foto, kelola }: { id: string; foto: string[]; kelola: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function pilih(e: React.ChangeEvent<HTMLInputElement>) {
    const f = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!f.length) return;
    setSibuk(true);
    setGalat(null);
    const g = await unggahFotoProyek(id, f);
    setSibuk(false);
    setGalat(g);
    if (!g) kabari(f.length > 1 ? `${f.length} foto ditambahkan` : "Foto ditambahkan");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {foto.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {foto.map((p, n) => (
            <li key={p} className="space-y-2">
              <a href={alamat(p)} target="_blank" rel="noreferrer" className="relative block aspect-[4/3] overflow-hidden rounded-lg bg-latar">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={alamat(p)} alt={`Foto proyek ${n + 1}`} loading="lazy" className="h-full w-full object-cover" />
                {n === 0 && <span className="absolute bottom-2 left-2 rounded-md bg-black/60 px-2 py-0.5 text-[12px] text-white">Sampul</span>}
              </a>
              {kelola && (
                <div className="flex flex-wrap gap-2">
                  {n > 0 && <TombolAksi aksi="proyek_foto" payload={{ id, path: p, aksi: "sampul" }} label="Jadikan sampul" />}
                  <TombolAksi aksi="proyek_foto" payload={{ id, path: p, aksi: "hapus" }} label="Hapus" varian="bahaya" tahan />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-label text-teks-2">Belum ada foto.</p>
      )}
      {kelola && foto.length < 12 && (
        <div className="flex flex-wrap items-center gap-3">
          <input ref={input} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void pilih(e)} />
          <button type="button" disabled={sibuk} onClick={() => input.current?.click()} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
            {sibuk ? "Mengunggah…" : "Tambah foto"}
          </button>
          <span className="text-[12px] text-samar">JPG atau PNG, paling banyak 12 foto</span>
        </div>
      )}
      {galat && <p role="alert" className="text-label text-bahaya">{galat}</p>}
    </div>
  );
}
