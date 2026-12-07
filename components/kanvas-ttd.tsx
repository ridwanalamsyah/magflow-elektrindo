"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  label?: string;
  onUbah: (dataUrl: string | null) => void;
}

/**
 * Kanvas tanda tangan jari/mouse. Resolusi mengikuti lebar elemen × devicePixelRatio
 * sehingga goresan tetap tajam di HP dan koordinat sentuh tidak bergeser.
 */
export function KanvasTtd({ label = "Tanda tangan di sini", onUbah }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gambarRef = useRef(false);
  const panjangRef = useRef(0);
  const [adaTtd, setAdaTtd] = useState(false);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const atur = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const w = Math.round(r.width * dpr);
      const h = Math.round(r.height * dpr);
      if (c.width === w && c.height === h) return;
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Ukuran berubah = gambar terhapus; minta tanda tangan ulang.
      panjangRef.current = 0;
      setAdaTtd(false);
      onUbah(null);
    };
    atur();
    const ro = new ResizeObserver(atur);
    ro.observe(c);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function titik(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function mulai(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = canvasRef.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    c.setPointerCapture?.(e.pointerId);
    const p = titik(e);
    ctx.strokeStyle = "#18181B";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    gambarRef.current = true;
  }

  function gerak(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!gambarRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const p = titik(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    panjangRef.current += 1;
  }

  function selesai() {
    if (!gambarRef.current || !canvasRef.current) return;
    gambarRef.current = false;
    // Titik/ketukan tunggal tidak dianggap tanda tangan.
    if (panjangRef.current < 8) return;
    setAdaTtd(true);
    onUbah(canvasRef.current.toDataURL("image/png"));
  }

  function hapus() {
    const c = canvasRef.current;
    if (!c) return;
    c.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    panjangRef.current = 0;
    setAdaTtd(false);
    onUbah(null);
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-label text-teks-2">Tanda tangan</span>
        <button type="button" onClick={hapus} disabled={!adaTtd} className="text-label font-medium text-aksen disabled:text-samar">
          Ulangi
        </button>
      </div>
      <div className="relative overflow-hidden rounded-daftar border border-garis bg-kartu">
        {!adaTtd && (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-label text-samar">
            {label}
          </p>
        )}
        <canvas
          ref={canvasRef}
          onPointerDown={mulai}
          onPointerMove={gerak}
          onPointerUp={selesai}
          onPointerCancel={selesai}
          aria-label="Area tanda tangan"
          className="block h-[160px] w-full cursor-crosshair touch-none"
        />
      </div>
    </div>
  );
}
