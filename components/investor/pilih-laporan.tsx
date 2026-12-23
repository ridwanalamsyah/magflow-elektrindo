"use client";

import { useState } from "react";
import { TombolUnduh } from "@/components/kantor/unduh";

/** Pilih bulan atau tahun, lalu buka PDF-nya. */
export function PilihLaporan({ jenis, opsi, investor }: { jenis: "bulanan" | "tahunan"; opsi: { nilai: string; label: string }[]; investor?: string }) {
  const [nilai, setNilai] = useState(opsi[0]?.nilai ?? "");
  const kunci = jenis === "bulanan" ? "bulan" : "tahun";
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <select
        value={nilai}
        onChange={(e) => setNilai(e.target.value)}
        aria-label={jenis === "bulanan" ? "Bulan laporan" : "Tahun rekap"}
        className="h-10 min-w-40 rounded-lg border border-garis bg-white px-3 text-label focus:border-aksen focus:outline-none"
      >
        {opsi.map((o) => (
          <option key={o.nilai} value={o.nilai}>
            {o.label}
          </option>
        ))}
      </select>
      <TombolUnduh href={`/api/investor/pdf?jenis=${jenis}&${kunci}=${nilai}${investor ? `&investor=${investor}` : ""}`} jenis="pdf" label={jenis === "bulanan" ? "Unduh laporan" : "Unduh rekap"} besar />
    </div>
  );
}
