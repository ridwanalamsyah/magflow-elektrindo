"use client";

import { usePathname, useSearchParams } from "next/navigation";

/** Bagian utama yang halaman depannya berfoto. Halaman lain memakai kepala polos. */
const FOTO: Record<string, string> = { proyek: "proyek", penjualan: "penjualan", layanan: "layanan", keuangan: "keuangan", gudang: "gudang", k3: "k3", tim: "karyawan" };
/** Di bagian ini tiap tab adalah menu sendiri, jadi hanya tab pertamanya yang berfoto. */
const TAB_DEPAN: Record<string, string> = { keuangan: "tagihan", gudang: "alat", tim: "" };

function fotoUntuk(alamat: string, tab: string | null) {
  const [, , bagian, anak] = alamat.split("/");
  if (!bagian) return null;
  if (anak || (bagian in TAB_DEPAN && tab && tab !== TAB_DEPAN[bagian])) return null;
  return FOTO[bagian] ?? null;
}

export function LatarPanel({ children }: { children: React.ReactNode }) {
  const alamat = usePathname();
  const foto = fotoUntuk(alamat, useSearchParams().get("tab"));
  return (
    <div
      className="panel min-h-dvh"
      data-polos={foto ? undefined : ""}
      style={foto ? ({ "--foto": `url("/assets/judul/panel/${foto}.webp")` } as React.CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}
