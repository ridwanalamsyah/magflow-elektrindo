"use client";

import { useRef, useState } from "react";

interface Props {
  label?: string;
  onUbah: (dataUrl: string | null) => void;
}

/** Kanvas tanda tangan jari (dipakai di M-BAST, M-Timesheet, dan Portal Klien). */
export function KanvasTtd({ label = "Tanda tangan di sini dengan jari", onUbah }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gambarRef = useRef(false);
  const [adaTtd, setAdaTtd] = useState(false);

  function titik(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function mulai(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = canvasRef.current;
    if (!c) return;
    c.setPointerCapture?.(e.pointerId);
    const ctx = c.getContext("2d");
    if (!ctx) return;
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
    if (!gambarRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    const p = titik(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    if (!adaTtd) setAdaTtd(true);
  }

  function selesai() {
    if (!gambarRef.current || !canvasRef.current) return;
    gambarRef.current = false;
    onUbah(canvasRef.current.toDataURL("image/png"));
  }

  function hapus() {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    ctx?.clearRect(0, 0, c.width, c.height);
    setAdaTtd(false);
    onUbah(null);
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-label text-samar">Tanda tangan</span>
        <button type="button" onClick={hapus} className="text-label font-medium text-aksen">
          Hapus
        </button>
      </div>
      <div className="relative overflow-hidden rounded-daftar border border-aksen/40 bg-kartu">
        {!adaTtd && (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-label text-samar/70">
            {label}
          </p>
        )}
        <canvas
          ref={canvasRef}
          width={380}
          height={150}
          onPointerDown={mulai}
          onPointerMove={gerak}
          onPointerUp={selesai}
          onPointerCancel={selesai}
          className="h-[150px] w-full touch-none"
        />
      </div>
    </div>
  );
}
