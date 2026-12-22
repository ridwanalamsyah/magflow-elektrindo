"use client";

import { useState } from "react";

const ISIAN = [
  { nama: "lama", label: "Kata sandi sekarang", auto: "current-password" },
  { nama: "baru", label: "Kata sandi baru", auto: "new-password" },
  { nama: "ulang", label: "Ulangi kata sandi baru", auto: "new-password" },
] as const;

/** Ganti kata sandi sendiri; setelah berhasil semua perangkat harus masuk lagi. */
export function GantiSandi({ langsung = false }: { langsung?: boolean }) {
  const [buka, setBuka] = useState(langsung);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function simpan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("baru") !== f.get("ulang")) {
      setGalat("Ulangan kata sandi baru belum sama.");
      return;
    }
    setSibuk(true);
    setGalat(null);
    const res = await fetch("/api/auth/sandi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lama: f.get("lama"), baru: f.get("baru") }),
    }).catch(() => null);
    const d = (await res?.json().catch(() => null)) as { ok?: boolean; galat?: string } | null;
    if (!res?.ok || !d?.ok) {
      setSibuk(false);
      setGalat(d?.galat ?? "Kata sandi gagal diganti. Coba lagi.");
      return;
    }
    await fetch("/api/auth/portal", { method: "DELETE" }).catch(() => {});
    window.location.assign("/portal-masuk");
  }

  if (!buka) {
    return (
      <button type="button" onClick={() => setBuka(true)} className="tombol tombol-kedua">
        Ganti kata sandi
      </button>
    );
  }
  return (
    <form onSubmit={simpan} className="max-w-md space-y-4">
      {ISIAN.map((i) => (
        <label key={i.nama} className="block">
          <span className="mb-1.5 block text-label font-medium text-teks">{i.label}</span>
          <input
            name={i.nama}
            type="password"
            autoComplete={i.auto}
            required
            minLength={i.nama === "lama" ? undefined : 10}
            className="h-11 w-full rounded-lg border border-garis bg-kartu px-3 text-isi focus:border-aksen focus:outline-none"
          />
        </label>
      ))}
      <p className="text-label text-samar">Minimal 10 karakter, berisi huruf dan angka. Setelah diganti, Anda perlu masuk lagi di semua perangkat.</p>
      {galat && (
        <p role="alert" className="text-label text-bahaya">
          {galat}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={sibuk} className="tombol tombol-utama">
          {sibuk ? "Menyimpan…" : "Simpan kata sandi"}
        </button>
        {!langsung && (
          <button type="button" onClick={() => setBuka(false)} className="tombol tombol-kedua">
            Batal
          </button>
        )}
      </div>
    </form>
  );
}
