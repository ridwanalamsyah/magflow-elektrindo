"use client";

import { useState } from "react";

/** Pembungkus tabel ringkas: di ponsel hanya baris awal yang tampil, sisanya dibuka dengan tombol. */
export function LipatTabel({ jumlah, batas, children }: { jumlah: number; batas: number; children: React.ReactNode }) {
  const [buka, setBuka] = useState(false);
  const lipat = jumlah > batas;
  return (
    <div className="tabel-tumpuk tabel-ringkas -mx-5 overflow-x-auto" data-lipat={lipat && !buka ? "" : undefined}>
      {children}
      {lipat && (
        <button type="button" onClick={() => setBuka((b) => !b)} aria-expanded={buka} className="block min-h-12 w-full border-t border-garis px-5 text-left text-label font-medium text-aksen sm:hidden">
          {buka ? "Tampilkan lebih sedikit" : `Tampilkan semua (${jumlah})`}
        </button>
      )}
    </div>
  );
}
