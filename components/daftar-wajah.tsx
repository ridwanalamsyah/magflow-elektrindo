"use client";

import { useEffect, useRef, useState } from "react";
import {
  buatVektorSimulasi,
  DAFTAR_SUDUT,
  ekstrakVektorDariVideo,
  type SudutWajah,
} from "@/lib/wajah";
import { isModeDemo } from "@/lib/akun/layanan";

interface Props {
  onKembali: () => void;
  onSelesai: (vektor: Record<SudutWajah, number[]>) => Promise<void>;
}

/**
 * Layar pendaftaran wajah dari 3 sudut (depan, kiri, kanan).
 * Mengikuti tampilan layar gelap (#0E1A33) dengan bingkai oval dari kanvas hal-09.
 * Hanya vektor 128 dimensi yang diambil di HP; foto mentah tidak pernah disimpan.
 */
export function DaftarWajah({ onKembali, onSelesai }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [indeks, setIndeks] = useState(0);
  const [hasil, setHasil] = useState<Partial<Record<SudutWajah, number[]>>>({});
  const [kameraSiap, setKameraSiap] = useState(false);
  const [galatKamera, setGalatKamera] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);

  const sudutAktif = DAFTAR_SUDUT[indeks];
  const progres = (indeks / DAFTAR_SUDUT.length) * 100;

  useEffect(() => {
    let batal = false;
    async function bukaKamera() {
      setGalatKamera(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setGalatKamera("Perangkat ini tidak mendukung akses kamera dari browser.");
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
    void bukaKamera();
    return () => {
      batal = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  async function rekamSudut(pakaiSimulasi = false) {
    setPesan(null);
    let vektor: number[];

    if (pakaiSimulasi) {
      vektor = buatVektorSimulasi(sudutAktif.id, "magflow-demo");
    } else {
      if (!videoRef.current || !kameraSiap) {
        setPesan("Kamera belum siap.");
        return;
      }
      const res = ekstrakVektorDariVideo(videoRef.current);
      if (!res.ok) {
        setPesan(res.alasan ?? "Wajah belum terbaca.");
        return;
      }
      vektor = res.vektor;
    }

    const berikutnya = { ...hasil, [sudutAktif.id]: vektor };
    setHasil(berikutnya);

    if (indeks < DAFTAR_SUDUT.length - 1) {
      setIndeks((i) => i + 1);
      return;
    }

    // Ketiga sudut lengkap -> simpan vektor ke server & lokal.
    setMenyimpan(true);
    try {
      await onSelesai(berikutnya as Record<SudutWajah, number[]>);
    } catch (e) {
      setPesan(e instanceof Error ? e.message : "Gagal menyimpan data wajah.");
      setMenyimpan(false);
    }
  }

  const kelilingOval = 690;
  const offsetArc = kelilingOval - (kelilingOval * Math.max(progres, 12)) / 100;

  return (
    <div className="flex min-h-dvh flex-col justify-between bg-pita px-5 py-6 text-white">
      {/* Header gelap mengikuti hal-09 */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onKembali}
          aria-label="Kembali"
          className="flex h-11 w-11 items-center justify-center rounded-tombol text-white/80 active:bg-white/10"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <span className="text-label text-white/70">
          Sudut {indeks + 1} dari {DAFTAR_SUDUT.length}
        </span>
      </div>

      {/* Bingkai oval kamera */}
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
            {/* Garis pindai tipis */}
            {kameraSiap && !menyimpan && (
              <div className="pointer-events-none absolute inset-x-4 top-1/2 h-px bg-white/50" />
            )}
          </div>

          {/* Busur progres di sekeliling oval */}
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
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={kelilingOval}
              strokeDashoffset={offsetArc}
              className="transition-all duration-300"
            />
          </svg>
        </div>

        <div className="max-w-xs space-y-1.5 text-center">
          <h1 className="text-[22px] font-medium text-white">{sudutAktif.judul}</h1>
          <p className="text-label text-white/70">{sudutAktif.petunjuk}</p>
        </div>

        {/* 3 pil status sudut */}
        <div className="flex items-center gap-2">
          {DAFTAR_SUDUT.map((s, i) => {
            const selesai = Boolean(hasil[s.id]);
            const aktif = i === indeks;
            return (
              <span
                key={s.id}
                className={`rounded-full px-3 py-1 text-label ${
                  selesai
                    ? "bg-baik/30 text-white"
                    : aktif
                      ? "bg-white/15 text-white"
                      : "bg-white/5 text-white/50"
                }`}
              >
                {s.id === "depan" ? "Depan" : s.id === "kiri" ? "Kiri" : "Kanan"}
              </span>
            );
          })}
        </div>

        {pesan && (
          <p role="alert" className="text-center text-label text-[#FCA5A5]">
            {pesan}
          </p>
        )}
      </div>

      {/* Tombol rekam */}
      <div className="space-y-3">
        <button
          type="button"
          disabled={menyimpan || !kameraSiap}
          onClick={() => void rekamSudut(false)}
          className="tombol tombol-utama w-full"
        >
          {menyimpan
            ? "Menyimpan data wajah..."
            : `Rekam sudut ${sudutAktif.id === "depan" ? "depan" : sudutAktif.id}`}
        </button>

        {galatKamera && isModeDemo() && (
          <button
            type="button"
            disabled={menyimpan}
            onClick={() => void rekamSudut(true)}
            className="tombol w-full border border-white/25 bg-white/10 text-white"
          >
            Lanjut dengan simulasi (tanpa kamera)
          </button>
        )}

        <p className="text-center text-label text-white/55">
          Hanya vektor angka yang disimpan. Foto tidak dikirim ke server.
        </p>
      </div>
    </div>
  );
}
