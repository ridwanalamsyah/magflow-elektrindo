"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

function acak(): string {
  const huruf = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const angka = "23456789";
  const semua = huruf + angka;
  const b = new Uint32Array(12);
  crypto.getRandomValues(b);
  let s = Array.from(b, (x) => semua[x % semua.length]).join("");
  s = s.slice(0, 10) + huruf[b[10] % huruf.length] + angka[b[11] % angka.length];
  return s;
}

/** Terbitkan atau atur ulang kata sandi. Sandi hanya tampil sekali untuk diserahkan langsung. */
export function FormSandi({ employeeId, nama, sudahAda }: { employeeId: string; nama: string; sudahAda: boolean }) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [sandi, setSandi] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [terbit, setTerbit] = useState<string | null>(null);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setSibuk(true);
    setGalat(null);
    const res = await fetch("/api/kantor/akun-aplikasi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeeId, sandi }),
    }).catch(() => null);
    const d = (await res?.json().catch(() => null)) as { ok?: boolean; galat?: string } | null;
    setSibuk(false);
    if (!res?.ok || !d?.ok) {
      setGalat(d?.galat ?? "Kata sandi gagal disimpan.");
      return;
    }
    setTerbit(sandi);
    setSandi("");
    router.refresh();
  }

  if (terbit) {
    return (
      <div className="space-y-1 rounded-tombol bg-[#E8F5EC] px-3 py-2 text-label">
        <p className="text-baik">Kata sandi {nama} tersimpan. Serahkan langsung, tidak lewat grup chat:</p>
        <p className="font-mono text-isi tracking-wide text-teks select-all">{terbit}</p>
        <button type="button" onClick={() => setTerbit(null)} className="text-[12px] text-teks-2 hover:text-teks">
          Tutup
        </button>
      </div>
    );
  }
  if (!buka) {
    return (
      <button type="button" onClick={() => { setBuka(true); setSandi(acak()); }} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
        {sudahAda ? "Atur ulang sandi" : "Buat akun"}
      </button>
    );
  }
  return (
    <form onSubmit={simpan} className="flex min-w-[260px] flex-col gap-2">
      <div className="flex gap-2">
        <input
          value={sandi}
          onChange={(e) => setSandi(e.target.value)}
          aria-label={`Kata sandi baru untuk ${nama}`}
          className="h-9 flex-1 rounded-tombol border border-garis px-3 font-mono text-label focus:border-aksen focus:outline-none"
        />
        <button type="button" onClick={() => setSandi(acak())} className="px-1 text-[12px] text-aksen">
          Acak
        </button>
      </div>
      <p className="text-[12px] text-samar">Minimal 10 karakter, berisi huruf dan angka.</p>
      {galat && <p className="text-[12px] text-bahaya">{galat}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={sibuk || sandi.length < 10} className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
          {sibuk ? "Menyimpan…" : "Simpan"}
        </button>
        <button type="button" onClick={() => setBuka(false)} className="px-2 text-label text-teks-2">
          Batal
        </button>
      </div>
    </form>
  );
}
