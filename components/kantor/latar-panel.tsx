"use client";

import { usePathname, useSearchParams } from "next/navigation";

const KEUANGAN: Record<string, string> = { kontrak: "kontrak", po: "kontrak", jaminan: "kontrak", profil: "kontrak", arsip: "dokumen", arus: "kas", bank: "kas" };
const GUDANG: Record<string, string> = { surat: "kirim", kendaraan: "kirim" };
const TIM: Record<string, string> = { pengajuan: "jadwal", pelatihan: "pelatihan", kinerja: "kinerja", pengumuman: "pelatihan" };
const BAGIAN: Record<string, string> = { proyek: "proyek", penjualan: "penjualan", layanan: "layanan", k3: "k3", dokumen: "dokumen", payroll: "gaji", dana: "keuangan", rekrutmen: "rekrutmen", akses: "akses", akun: "akses", situs: "situs" };

/** Foto kepala mengikuti bagian yang sedang dibuka. Kosong berarti foto gardu bawaan. */
function fotoUntuk(alamat: string, tab: string) {
  const [, , bagian = "", anak = ""] = alamat.split("/");
  if (bagian === "keuangan") return anak === "kontrak" ? "kontrak" : (KEUANGAN[tab] ?? "keuangan");
  if (bagian === "gudang") return GUDANG[tab] ?? "gudang";
  if (bagian === "tim") return anak === "absensi" ? "jadwal" : (TIM[tab] ?? "karyawan");
  return BAGIAN[bagian];
}

export function LatarPanel({ children }: { children: React.ReactNode }) {
  const foto = fotoUntuk(usePathname(), useSearchParams().get("tab") ?? "");
  return (
    <div className="panel min-h-dvh" style={foto ? ({ "--foto": `url("/assets/judul/panel/${foto}.webp")` } as React.CSSProperties) : undefined}>
      {children}
    </div>
  );
}
