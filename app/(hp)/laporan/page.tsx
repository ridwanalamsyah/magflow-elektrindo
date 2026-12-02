"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { NavBawahHp } from "@/components/nav-bawah-hp";
import { StatusSinkron } from "@/components/status-sinkron";
import { LayarSukses } from "@/components/layar-sukses";
import { bacaStateFase1, kirimLaporanHarian, type LaporanHarianItem } from "@/lib/fase1/store";
import { buatFotoWatermark, buatFotoWatermarkPlaceholder } from "@/lib/foto";
import { formatJam } from "@/lib/format";

type SlotFoto = "sebelum" | "progres" | "sesudah";

const LABEL_SLOT: { id: SlotFoto; label: string }[] = [
  { id: "sebelum", label: "Sebelum" },
  { id: "progres", label: "Progres" },
  { id: "sesudah", label: "Sesudah" },
];

/**
 * Layar M-Laporan (Laporan harian) mengikuti kanvas hal-03 & hal-09 (`lapdone`):
 * - Penggeser progres, uraian, dan 3 foto wajib (sebelum, progres, sesudah).
 * - Setiap foto dikompres <= 400 KB dan diberi watermark jam server, nama site, koordinat.
 * - Menampilkan alasan pengembalian dari site lead bila laporan dikembalikan.
 */
export default function HalamanLaporan() {
  const [laporanAda, setLaporanAda] = useState<LaporanHarianItem | null>(null);
  const [progres, setProgres] = useState(72);
  const [uraian, setUraian] = useState(
    "Uji tahanan isolasi trafo 60 MVA selesai. Uji rasio belitan tap 1 sampai 9.",
  );
  const [fotos, setFotos] = useState<Partial<Record<SlotFoto, { url: string; kb: number }>>>({});
  const [memuat, setMemuat] = useState(false);
  const [selesai, setSelesai] = useState<{ offline: boolean } | null>(null);

  useEffect(() => {
    const s = bacaStateFase1();
    const lap = s.laporanTim.find((l) => l.id === "lap-1") ?? null;
    setLaporanAda(lap);
    if (lap) {
      setProgres(lap.progresPersen);
      if (lap.uraian) setUraian(lap.uraian);
    }
  }, []);

  const progresKemarin = laporanAda?.progresKemarin ?? 68;
  const selisih = progres - progresKemarin;
  const jumlahFoto = Object.keys(fotos).length;

  async function unggahFoto(slot: SlotFoto, file: File) {
    const urlAsli = URL.createObjectURL(file);
    const img = new Image();
    img.src = urlAsli;
    await new Promise((res) => (img.onload = res));
    const blob = await buatFotoWatermark(img, {
      waktuTeks: `${formatJam(new Date(), "Asia/Jakarta")} WIB`,
      namaSite: "GI 150 kV Sukarame · Bay trafo 2",
      lat: -5.3794,
      lng: 105.2953,
    });
    URL.revokeObjectURL(urlAsli);
    setFotos((prev) => ({
      ...prev,
      [slot]: { url: URL.createObjectURL(blob), kb: Math.round(blob.size / 1024) },
    }));
  }

  async function isiFotoContoh() {
    const hasil: Partial<Record<SlotFoto, { url: string; kb: number }>> = {};
    for (const s of LABEL_SLOT) {
      const blob = await buatFotoWatermarkPlaceholder({
        waktuTeks: `${formatJam(new Date(), "Asia/Jakarta")} WIB · ${s.label}`,
        namaSite: "GI 150 kV Sukarame · Bay trafo 2",
        lat: -5.3794,
        lng: 105.2953,
      });
      hasil[s.id] = { url: URL.createObjectURL(blob), kb: Math.round(blob.size / 1024) };
    }
    setFotos(hasil);
  }

  async function handleKirim(e: React.FormEvent) {
    e.preventDefault();
    if (!uraian.trim() || jumlahFoto < 3) return;
    setMemuat(true);
    const res = await kirimLaporanHarian({
      progresPersen: progres,
      uraian: uraian.trim(),
      fotoSebelum: fotos.sebelum?.url,
      fotoProgres: fotos.progres?.url,
      fotoSesudah: fotos.sesudah?.url,
    });
    setMemuat(false);
    setSelesai(res);
  }

  if (selesai) {
    return (
      <LayarSukses
        judul="Laporan terkirim"
        subjudul={
          selesai.offline
            ? "Tersimpan di HP tanpa sinyal. Akan dikirim otomatis ke site lead saat sinyal kembali."
            : "Hendra (site lead) akan memeriksa laporan ini. Progres proyek di web ikut diperbarui."
        }
        rincian={{
          judul: `GI 150 kV Sukarame · Progres ${progres}%`,
          barisKedua: "3 foto berwatermark (sebelum, progres, sesudah) terkompres ≤ 400 KB",
          statusTeks: selesai.offline ? "Tersimpan di HP (offline)" : "Menunggu pemeriksaan site lead",
          statusJenis: selesai.offline ? "peringatan" : "baik",
        }}
        tombolUtama={{ label: "Kembali ke beranda", href: "/beranda" }}
        tautanKedua={{ label: "Lihat pemeriksaan site lead (M-Periksa)", href: "/periksa" }}
      />
    );
  }

  return (
    <main className="min-h-dvh bg-latar pb-24">
      <header className="sticky top-0 z-10 flex h-13 items-center justify-between border-b border-garis bg-kartu px-2 pr-4">
        <div className="flex items-center gap-1">
          <Link
            href="/beranda"
            aria-label="Kembali"
            className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar active:bg-latar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>
          <h1 className="text-isi font-medium text-teks">Laporan harian</h1>
        </div>
        <StatusSinkron />
      </header>

      <form onSubmit={handleKirim} className="space-y-4 px-4 pt-4">
        <div>
          <h2 className="text-[22px] leading-7 font-semibold text-teks">GI 150 kV Sukarame</h2>
          <p className="text-label text-samar">Selasa 1 Desember, bay trafo 2</p>
        </div>

        {/* Banner jika laporan dikembalikan site lead (PRD 1.5) */}
        {laporanAda?.status === "dikembalikan" && (
          <div role="alert" className="rounded-daftar border border-bahaya/30 bg-[#FEF2F2] p-3.5 text-label">
            <p className="font-semibold text-bahaya">Laporan dikembalikan oleh site lead</p>
            <p className="mt-0.5 text-teks-2">
              Alasan: {laporanAda.alasanPengembalian ?? "Mohon lengkapi foto dan uraian pekerjaan."}
            </p>
          </div>
        )}

        {/* Penggeser progres pekerjaan */}
        <section className="kartu space-y-3 p-4">
          <div className="flex items-center justify-between">
            <label htmlFor="slider-progres" className="text-label text-samar">
              Progres pekerjaan
            </label>
            <span className="text-[28px] leading-none font-semibold text-aksen tabular-nums">
              {progres}%
            </span>
          </div>
          <input
            id="slider-progres"
            type="range"
            min={0}
            max={100}
            value={progres}
            onChange={(e) => setProgres(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-[#15499A]"
          />
          <p className="text-label font-medium text-baik">
            {selisih >= 0
              ? `Naik ${selisih}% dari kemarin (${progresKemarin}%)`
              : `Turun ${Math.abs(selisih)}% dari kemarin (${progresKemarin}%)`}
          </p>
        </section>

        {/* Uraian pekerjaan */}
        <section className="space-y-1.5">
          <label htmlFor="uraian-lap" className="block px-1 text-label text-samar">
            Yang dikerjakan hari ini
          </label>
          <textarea
            id="uraian-lap"
            rows={4}
            required
            value={uraian}
            onChange={(e) => setUraian(e.target.value)}
            className="w-full rounded-daftar border border-garis bg-kartu p-3.5 text-isi text-teks focus:border-aksen focus:outline-none"
          />
        </section>

        {/* 3 foto wajib (sebelum, progres, sesudah) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <p className="text-label text-samar">Foto, wajib 3 ({jumlahFoto}/3)</p>
            {jumlahFoto < 3 && (
              <button
                type="button"
                onClick={() => void isiFotoContoh()}
                className="text-label font-medium text-aksen"
              >
                Isi foto contoh
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {LABEL_SLOT.map((slot) => {
              const f = fotos[slot.id];
              return (
                <label
                  key={slot.id}
                  className="relative flex h-28 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-daftar border border-dashed border-aksen/40 bg-kartu text-center"
                >
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void unggahFoto(slot.id, file);
                    }}
                  />
                  {f ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.url} alt={slot.label} className="h-full w-full object-cover" />
                      <span className="absolute right-1 bottom-1 rounded bg-black/65 px-1.5 py-0.5 text-[10px] text-white">
                        {slot.label} · {f.kb} KB
                      </span>
                    </>
                  ) : (
                    <span className="px-2 text-label font-medium text-aksen">+ {slot.label}</span>
                  )}
                </label>
              );
            })}
          </div>
          <p className="px-1 text-[12px] text-samar">
            Tiap foto otomatis dikompres ≤ 400 KB dan diberi watermark jam server, lokasi, dan
            proyek.
          </p>
        </section>

        <button
          type="submit"
          disabled={memuat || !uraian.trim() || jumlahFoto < 3}
          className="tombol tombol-utama w-full"
        >
          {memuat
            ? "Mengirim laporan..."
            : jumlahFoto < 3
              ? `Lengkapi 3 foto dulu (${jumlahFoto}/3)`
              : "Kirim ke site lead"}
        </button>
      </form>

      <NavBawahHp />
    </main>
  );
}
