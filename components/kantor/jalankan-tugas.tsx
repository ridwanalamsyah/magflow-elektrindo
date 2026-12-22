"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Menjalankan satu tugas terjadwal sekarang (khusus direktur, diperiksa di server). */
export function JalankanTugas({ jenis, label }: { jenis: string; label: string }) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  async function jalan() {
    setSibuk(true);
    setGalat(null);
    const r = await fetch(`/api/kantor/tugas?jenis=${jenis}`, { method: "POST" })
      .then((x) => x.json() as Promise<{ ok: boolean; galat?: string }>)
      .catch(() => ({ ok: false, galat: "Tidak ada koneksi. Coba lagi." }));
    setSibuk(false);
    if (!r.ok) return setGalat(r.galat ?? "Gagal dibuat. Coba lagi.");
    router.refresh();
  }
  return (
    <>
      <button type="button" className="tombol tombol-utama" onClick={jalan} disabled={sibuk}>
        {sibuk ? "Membuat…" : label}
      </button>
      {galat && (
        <p role="alert" className="mt-2 text-label text-bahaya">
          {galat}
        </p>
      )}
    </>
  );
}
