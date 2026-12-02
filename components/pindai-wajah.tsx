"use client";

import { useEffect, useRef, useState } from "react";
import { ekstrakVektorDariVideo, buatVektorSimulasi } from "@/lib/wajah";
import { ambilTemplateWajah, cocokkanDenganTemplate } from "@/lib/absen/layanan";
import {
  buatFotoWatermark,
  buatFotoWatermarkPlaceholder,
  type InfoWatermark,
} from "@/lib/foto";
import { isModeDemo } from "@/lib/akun/layanan";

export interface HasilPindaiWajah {
  wajahCocok: boolean;
  skorWajah: number; // 0..100
  perluPeriksaHr: boolean;
  fotoBlob: Blob;
}

interface Props {
  infoWatermark: InfoWatermark;
  onKembali: () => void;
  onSelesai: (hasil: HasilPindaiWajah) => Promise<void>;
}

const MAKS_PERCOBAAN = 3;

/**
 * Layar pemindaian wajah & tes kedip (Langkah 2 dari 2), mengikuti kanvas hal-09 (`scan`).
 * - Tes kedip liveness langsung di perangkat (deteksi perubahan luminansi area mata).
 * - Pencocokan vektor wajah terhadap 3 sudut tersimpan di HP (bisa offline).
 * - Wajah tidak cocok setelah 3 kali: TIDAK memblokir, ditandai untuk diperiksa HR.
 */
export function PindaiWajah({ infoWatermark, onKembali, onSelesai }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const baselineMataRef = useRef<number | null>(null);
  const turunTerdeteksiRef = useRef(false);

  const [kameraSiap, setKameraSiap] = useState(false);
  const [galatKamera, setGalatKamera] = useState<string | null>(null);
  const [sudahBerkedip, setSudahBerkedip] = useState(false);
  const [percobaan, setPercobaan] = useState(1);
  const [pesan, setPesan] = useState<string | null>(null);
  const [memproses, setMemproses] = useState(false);
  const [templates, setTemplates] = useState<number[][]>([]);

  useEffect(() => {
    void ambilTemplateWajah().then(setTemplates);
  }, []);

  useEffect(() => {
    let batal = false;
    async function buka() {
      setGalatKamera(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setGalatKamera("Kamera tidak tersedia di perangkat ini.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 640 } },
          audio: false,
        });
        if (batal) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setKameraSiap(true);
        }
      } catch {
        setGalatKamera("Izin kamera ditolak atau kamera tidak ditemukan.");
      }
    }
    void buka();
    return () => {
      batal = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  // Detektor tes kedip ringan pada area mata di bingkai oval
  useEffect(() => {
    if (!kameraSiap || sudahBerkedip || !videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = 24;
    canvas.height = 12;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const timer = setInterval(() => {
      const v = videoRef.current;
      if (!v || !v.videoWidth || !v.videoHeight) return;
      const sx = v.videoWidth * 0.32;
      const sy = v.videoHeight * 0.34;
      const sw = v.videoWidth * 0.36;
      const sh = v.videoHeight * 0.14;
      ctx.drawImage(v, sx, sy, sw, sh, 0, 0, 24, 12);
      const data = ctx.getImageData(0, 0, 24, 12).data;
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }
      const rata = sum / (24 * 12);

      if (baselineMataRef.current === null) {
        baselineMataRef.current = rata;
        return;
      }
      const selisih = baselineMataRef.current - rata;
      // Perubahan luminansi cepat (~3.5%) menandakan kedipan kelopak mata
      if (selisih > 4.5) {
        turunTerdeteksiRef.current = true;
      } else if (turunTerdeteksiRef.current && selisih < 2.2) {
        setSudahBerkedip(true);
      } else {
        baselineMataRef.current = baselineMataRef.current * 0.92 + rata * 0.08;
      }
    }, 110);

    return () => clearInterval(timer);
  }, [kameraSiap, sudahBerkedip]);

  async function cocokkan(opsi: { simulasiCocok?: boolean; simulasiGagal?: boolean } = {}) {
    if (memproses) return;
    setMemproses(true);
    setPesan(null);

    try {
      let cocok = false;
      let skorPersen = 0;

      if (opsi.simulasiCocok) {
        const v = buatVektorSimulasi("depan", "magflow-demo");
        const res = cocokkanDenganTemplate(v, templates);
        cocok = true;
        skorPersen = Math.max(93, res.skorPersen);
      } else if (opsi.simulasiGagal) {
        cocok = false;
        skorPersen = 71;
      } else if (videoRef.current && kameraSiap) {
        const eks = ekstrakVektorDariVideo(videoRef.current);
        if (!eks.ok) {
          setPesan(eks.alasan ?? "Wajah belum terbaca jelas.");
          setMemproses(false);
          return;
        }
        const res = cocokkanDenganTemplate(eks.vektor, templates);
        cocok = res.cocok;
        skorPersen = res.skorPersen;
      } else {
        setPesan("Kamera belum siap.");
        setMemproses(false);
        return;
      }

      if (!cocok && percobaan < MAKS_PERCOBAAN) {
        setPesan(
          `Wajah cocok ${skorPersen}% (di bawah 85%). Coba lagi — percobaan ${percobaan} dari ${MAKS_PERCOBAAN}.`,
        );
        setPercobaan((p) => p + 1);
        setSudahBerkedip(false);
        turunTerdeteksiRef.current = false;
        setMemproses(false);
        return;
      }

      // Cocok ATAU sudah percobaan ke-3 (tidak diblokir, ditandai untuk diperiksa HR)
      const fotoBlob =
        videoRef.current && kameraSiap
          ? await buatFotoWatermark(videoRef.current, infoWatermark)
          : await buatFotoWatermarkPlaceholder(infoWatermark);

      await onSelesai({
        wajahCocok: cocok,
        skorWajah: skorPersen,
        perluPeriksaHr: !cocok,
        fotoBlob,
      });
    } catch (e) {
      setPesan(e instanceof Error ? e.message : "Gagal memproses pemindaian wajah.");
      setMemproses(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col justify-between bg-pita px-5 py-6 text-white">
      {/* Header gelap hal-09 */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onKembali}
          aria-label="Kembali ke cek APD"
          className="flex h-11 w-11 items-center justify-center rounded-tombol text-white/80 active:bg-white/10"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <span className="text-label text-white/70">Langkah 2 dari 2</span>
      </div>

      {/* Bingkai oval kamera + status tes kedip */}
      <div className="flex flex-col items-center gap-6 py-4">
        <div className="relative flex h-[270px] w-[216px] items-center justify-center">
          <div className="relative h-[254px] w-[200px] overflow-hidden rounded-[999px] bg-[#162547]">
            <video
              ref={videoRef}
              playsInline
              muted
              className="h-full w-full -scale-x-100 object-cover"
            />
            {!kameraSiap && (
              <div className="absolute inset-0 flex items-center justify-center p-5 text-center text-label text-white/70">
                {galatKamera ?? "Menyiapkan kamera..."}
              </div>
            )}
            {kameraSiap && (
              <div className="pointer-events-none absolute inset-x-4 top-1/2 h-px bg-white/55" />
            )}
          </div>

          <svg
            viewBox="0 0 216 270"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
            aria-hidden
          >
            <ellipse
              cx="108"
              cy="135"
              rx="102"
              ry="129"
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="2.5"
            />
            <ellipse
              cx="108"
              cy="135"
              rx="102"
              ry="129"
              fill="none"
              stroke={sudahBerkedip ? "#22C55E" : "#FFFFFF"}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="690"
              strokeDashoffset={sudahBerkedip ? 0 : 210}
              className="transition-all duration-300"
            />
          </svg>
        </div>

        <div className="max-w-xs space-y-1.5 text-center">
          <h1 className="text-[22px] font-medium text-white">
            {memproses ? "Mencocokkan wajah" : sudahBerkedip ? "Kedipan terdeteksi" : "Mencocokkan wajah"}
          </h1>
          <p className="text-label text-white/70">
            {sudahBerkedip
              ? "Dibandingkan dengan data wajahmu di HP."
              : "Kedipkan mata sekali untuk memastikan bukan foto."}
          </p>
          {percobaan > 1 && (
            <p className="text-label text-[#FDE68A]">
              Percobaan {percobaan} dari {MAKS_PERCOBAAN}. Bila belum cocok di percobaan ke-3, absen
              tetap dicatat untuk diperiksa HR.
            </p>
          )}
        </div>

        {pesan && (
          <p role="alert" className="max-w-xs text-center text-label text-[#FCA5A5]">
            {pesan}
          </p>
        )}
      </div>

      {/* Tombol konfirmasi */}
      <div className="space-y-2.5">
        <button
          type="button"
          disabled={memproses || !kameraSiap}
          onClick={() => void cocokkan()}
          className="tombol tombol-utama w-full"
        >
          {memproses
            ? "Memverifikasi..."
            : sudahBerkedip
              ? "Konfirmasi & kirim absen"
              : "Kedipkan mata lalu ketuk di sini"}
        </button>

        {isModeDemo() && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={memproses}
              onClick={() => void cocokkan({ simulasiCocok: true })}
              className="min-h-ketuk rounded-tombol border border-white/20 bg-white/10 px-3 text-label text-white"
            >
              Simulasi cocok (93%)
            </button>
            <button
              type="button"
              disabled={memproses}
              onClick={() => void cocokkan({ simulasiGagal: true })}
              className="min-h-ketuk rounded-tombol border border-white/20 bg-white/10 px-3 text-label text-white/85"
            >
              Simulasi gagal (71%)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
