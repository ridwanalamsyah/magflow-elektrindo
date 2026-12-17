"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface Props {
  nilai: string;
  ukuran?: number;
  className?: string;
  alt?: string;
}

/** Merender kode QR tajam berformat SVG langsung di perangkat (bisa offline). */
export function KodeQr({
  nilai,
  ukuran = 84,
  className = "",
  alt = "Kode QR verifikasi resmi Magflow",
}: Props) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let aktif = true;
    QRCode.toDataURL(nilai, {
      width: ukuran * 2,
      margin: 1,
      color: { dark: "#0B1A33", light: "#FFFFFF" },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (aktif) setDataUrl(url);
      })
      .catch(() => {});
    return () => {
      aktif = false;
    };
  }, [nilai, ukuran]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: ukuran, height: ukuran }}
        className={`bg-latar ${className}`}
        aria-label="Memuat kode QR"
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={dataUrl}
      width={ukuran}
      height={ukuran}
      alt={alt}
      className={`block ${className}`}
    />
  );
}
