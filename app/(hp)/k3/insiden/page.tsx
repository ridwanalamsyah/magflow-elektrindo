"use client";

import { useState } from "react";
import Link from "next/link";
import { StatusSinkron } from "@/components/status-sinkron";
import { LayarSukses } from "@/components/layar-sukses";
import { kirimInsiden } from "@/lib/fase1/store";
import { buatFotoWatermark } from "@/lib/foto";
import { unggahBlobKeCloud } from "@/lib/media-upload";

const JENIS_INSIDEN = [
  { id: "Nyaris celaka", sub: "Tidak ada yang cedera" },
  { id: "Kecelakaan", sub: "Ada cedera atau kerusakan" },
  { id: "Kondisi tidak aman", sub: "Bahaya yang ditemukan" },
  { id: "Kerusakan alat", sub: "Alat atau instalasi rusak" },
] as const;

/** Layar M-Insiden (Lapor insiden) mengikuti kanvas hal-05. */
export default function HalamanInsiden() {
  const [jenis, setJenis] = useState<string>("Nyaris celaka");
  const [kronologi, setKronologi] = useState("");
  const [cedera, setCedera] = useState(false);
  const [tindakan, setTindakan] = useState("");
  const [fotos, setFotos] = useState<string[]>([]);
  const [memuat, setMemuat] = useState(false);
  const [hasil, setHasil] = useState<{ offline: boolean } | null>(null);

  async function tambahFoto(file: File) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await new Promise((res) => (img.onload = res));
    const blob = await buatFotoWatermark(img, {
      waktuTeks: `${new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
      }).format(new Date())} WIB`,
      namaSite: "GI 150 kV Sukarame, bay 2",
      lat: -5.3794,
      lng: 105.2953,
    });
    URL.revokeObjectURL(url);
    const up = await unggahBlobKeCloud(blob, "insiden", `insiden-${Date.now()}.jpg`);
    setFotos((prev) => [...prev, up.url].slice(0, 3));
  }

  async function handleKirim(e: React.FormEvent) {
    e.preventDefault();
    if (!kronologi.trim()) return;
    setMemuat(true);
    const res = await kirimInsiden({
      jenis,
      kronologi: kronologi.trim(),
      cedera,
      tindakan: tindakan.trim(),
      jumlahFoto: fotos.length,
    });
    setMemuat(false);
    setHasil(res);
  }

  if (hasil) {
    return (
      <LayarSukses
        judul={hasil.offline ? "Tersimpan sebagai draf" : "Laporan insiden terkirim"}
        subjudul={
          hasil.offline
            ? "Tidak ada sinyal. Laporan tersimpan di HP dan akan terkirim otomatis saat sinyal kembali."
            : "HSE officer (Wahyu) telah menerima laporan ini untuk tindak lanjut."
        }
        rincian={{
          judul: jenis,
          barisKedua: `GI 150 kV Sukarame, bay 2 · ${cedera ? "Ada cedera" : "Tanpa cedera"}`,
          statusTeks: hasil.offline ? "Tersimpan di HP (draf offline)" : "Terkirim ke HSE officer",
          statusJenis: hasil.offline ? "peringatan" : "baik",
        }}
        tombolUtama={{ label: "Kembali ke beranda", href: "/beranda" }}
      />
    );
  }

  return (
    <main className="min-h-dvh bg-latar pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center justify-between border-b border-garis bg-kartu px-2 pr-4">
        <div className="flex items-center gap-1">
          <Link
            href="/k3"
            aria-label="Kembali"
            className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar active:bg-latar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>
          <h1 className="text-isi font-medium text-teks">Lapor insiden</h1>
        </div>
        <StatusSinkron />
      </header>

      <form onSubmit={handleKirim} className="space-y-4 px-4 pt-4">
        <section className="space-y-1.5">
          <p className="px-1 text-label text-samar">Jenis kejadian</p>
          <div className="grid grid-cols-2 gap-2.5">
            {JENIS_INSIDEN.map((j) => {
              const aktif = jenis === j.id;
              return (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => {
                    setJenis(j.id);
                    if (j.id === "Kecelakaan") setCedera(true);
                  }}
                  className={`rounded-daftar border p-3 text-left transition-colors ${
                    aktif
                      ? "border-aksen bg-aksen/5"
                      : "border-garis bg-kartu"
                  }`}
                >
                  <p className="text-isi font-semibold text-teks">{j.id}</p>
                  <p className="mt-0.5 text-[12px] text-samar">{j.sub}</p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="daftar text-label">
          <div className="flex justify-between px-4 py-3">
            <span className="text-samar">Waktu</span>
            <span className="font-medium text-teks">Hari ini</span>
          </div>
          <div className="flex justify-between px-4 py-3">
            <span className="text-samar">Lokasi</span>
            <span className="font-medium text-teks">GI 150 kV Sukarame, bay 2</span>
          </div>
        </section>

        <section className="space-y-1.5">
          <label htmlFor="kronologi" className="block px-1 text-label text-samar">
            Apa yang terjadi
          </label>
          <textarea
            id="kronologi"
            rows={4}
            required
            value={kronologi}
            onChange={(e) => setKronologi(e.target.value)}
            placeholder="Urutan kejadian, siapa terlibat, alat apa"
            className="w-full rounded-daftar border border-garis bg-kartu p-3.5 text-isi text-teks focus:border-aksen focus:outline-none"
          />
        </section>

        <section className="kartu flex items-center justify-between px-4 py-3.5">
          <span className="text-isi text-teks">Ada yang cedera</span>
          <button
            type="button"
            role="switch"
            aria-checked={cedera}
            onClick={() => setCedera((v) => !v)}
            className={`relative h-7 w-12 rounded-full transition-colors ${
              cedera ? "bg-bahaya" : "bg-garis"
            }`}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-white transition-transform ${
                cedera ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </section>

        <section className="space-y-1.5">
          <p className="px-1 text-label text-samar">Foto, minimal 1 (kompres ≤ 400 KB + watermark)</p>
          <div className="grid grid-cols-3 gap-2.5">
            {[0, 1, 2].map((i) => (
              <label
                key={i}
                className="relative flex h-24 cursor-pointer items-center justify-center overflow-hidden rounded-daftar border border-dashed border-aksen/40 bg-kartu text-label font-medium text-aksen"
              >
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void tambahFoto(f);
                  }}
                />
                {fotos[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fotos[i]} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                ) : (
                  "+ Foto"
                )}
              </label>
            ))}
          </div>
        </section>

        <section className="space-y-1.5">
          <label htmlFor="tindakan" className="block px-1 text-label text-samar">
            Tindakan yang sudah diambil
          </label>
          <input
            id="tindakan"
            type="text"
            value={tindakan}
            onChange={(e) => setTindakan(e.target.value)}
            placeholder="Contoh: area dipagari, alat dimatikan"
            className="h-12 w-full rounded-daftar border border-garis bg-kartu px-3.5 text-isi focus:border-aksen focus:outline-none"
          />
        </section>

        <button
          type="submit"
          disabled={memuat || !kronologi.trim()}
          className="tombol tombol-utama w-full"
        >
          {memuat ? "Mengirim laporan..." : "Kirim laporan"}
        </button>
      </form>
    </main>
  );
}
