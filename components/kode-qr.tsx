"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface Props {
  nilai: string;
  ukuran?: number;
  className?: string;
}

/** Merender kode QR tajam berformat SVG langsung di perangkat (bisa offline). */
export function KodeQr({ nilai, ukuran = 84, className = "" }: Props) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let aktif = true;
    QRCode.toDataURL(nilai, {
      width: ukuran * 2,
      margin: 1,
      color: { dark: "#18181B", light: "#FFFFFF" },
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
        className={`rounded-md bg-latar ${className}`}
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
      alt="Kode QR kartu identitas"
      className={`block rounded-md ${className}`}
    />
  );
}
