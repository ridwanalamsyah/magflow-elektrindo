"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { kabari } from "@/components/kantor/kabar";
import { kecilkanFoto } from "@/lib/kecilkan-foto";

const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

/** Klien mengirim bukti transfer untuk satu tagihan. */
export function BuktiBayar({ invoiceId, nomor, sudahAda }: { invoiceId: string; nomor: string; sudahAda: boolean }) {
  const router = useRouter();
  const pilih = useRef<HTMLInputElement>(null);
  const [berkas, setBerkas] = useState<File | null>(null);
  const [tanggal, setTanggal] = useState(hariIni);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function kirim() {
    if (!berkas) return;
    setSibuk(true);
    setGalat(null);
    const fd = new FormData();
    fd.set("tujuan", "bukti");
    fd.set("invoiceId", invoiceId);
    fd.set("tanggal", tanggal);
    fd.set("berkas", await kecilkanFoto(berkas));
    const r = await fetch("/api/portal/unggah", { method: "POST", body: fd }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { ok?: boolean; galat?: string } | null;
    setSibuk(false);
    if (!r?.ok || !j?.ok) return setGalat(j?.galat ?? "Bukti gagal dikirim. Periksa koneksi Anda.");
    setBerkas(null);
    kabari("Bukti transfer terkirim");
    router.refresh();
  }

  return (
    <>
      <input
        ref={pilih}
        type="file"
        accept="image/*,application/pdf"
        className="sr-only"
        tabIndex={-1}
        aria-label={`Bukti transfer ${nomor}`}
        onChange={(e) => {
          setBerkas(e.target.files?.[0] ?? null);
          setGalat(null);
          e.target.value = "";
        }}
      />
      {!berkas ? (
        <button type="button" onClick={() => pilih.current?.click()} className="tombol tombol-kedua !min-h-10 !px-3.5 text-label">
          {sudahAda ? "Kirim bukti lain" : "Kirim bukti bayar"}
        </button>
      ) : (
        <div className="w-full basis-full space-y-3 rounded-daftar bg-latar p-4">
          <p className="text-label break-words text-teks">{berkas.name}</p>
          <label className="block text-label text-teks-2">
            Tanggal transfer
            <input
              type="date"
              value={tanggal}
              max={hariIni()}
              onChange={(e) => setTanggal(e.target.value)}
              className="mt-1 block h-11 w-full max-w-52 rounded-tombol border border-garis bg-kartu px-3 text-isi text-teks focus:border-aksen focus:outline-none"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={kirim} disabled={sibuk || !tanggal} className="tombol tombol-utama !min-h-10 !px-4 text-label">
              {sibuk ? "Mengirim…" : "Kirim ke bagian keuangan"}
            </button>
            <button type="button" onClick={() => setBerkas(null)} disabled={sibuk} className="tombol tombol-kedua !min-h-10 !px-4 text-label">
              Batal
            </button>
          </div>
          {galat && (
            <p role="alert" className="text-label text-bahaya">
              {galat}
            </p>
          )}
        </div>
      )}
    </>
  );
}
