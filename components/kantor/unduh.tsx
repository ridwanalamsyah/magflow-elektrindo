"use client";

import { useState } from "react";
import { SimpanDrive } from "@/components/kantor/drive";
import { kabari } from "@/components/kantor/kabar";

/**
 * Tombol unduh berkas (Excel/PDF) dari API. Menampilkan status "Menyiapkan…", dan bila server menolak
 * (mis. periode belum direkap) pesan galatnya muncul sebagai kabar, bukan berkas JSON yang terunduh.
 * Di Panel Kantor yang tersambung ke Google Drive, tombol "Simpan ke Drive" muncul di sebelahnya.
 */
export function TombolUnduh({
  href,
  label,
  jenis = "xlsx",
  besar = false,
  buka = false,
}: {
  href: string;
  label?: string;
  jenis?: "xlsx" | "pdf";
  /** Tinggi 40 px, untuk Portal Klien. */
  besar?: boolean;
  /** PDF: buka di tab baru alih-alih mengunduh. */
  buka?: boolean;
}) {
  const [sibuk, setSibuk] = useState(false);
  const teks = label ?? (jenis === "pdf" ? "Unduh PDF" : "Unduh Excel");

  async function unduh(e: React.MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (sibuk) return;
    // Tab dibuka sinkron agar tidak diblokir peramban; isinya diisi setelah berkas siap.
    const tab = buka ? window.open("", "_blank") : null;
    setSibuk(true);
    try {
      const res = await fetch(href, { credentials: "same-origin" });
      const tipe = res.headers.get("Content-Type") ?? "";
      if (!res.ok || tipe.includes("application/json")) {
        const d = (await res.json().catch(() => null)) as { galat?: string } | null;
        tab?.close();
        kabari(d?.galat ?? "Berkas gagal dibuat. Coba lagi.", "bahaya");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      if (tab) {
        tab.location.href = url;
      } else {
        const nama = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? `Magflow.${jenis}`;
        const a = document.createElement("a");
        a.href = url;
        a.download = nama;
        document.body.appendChild(a);
        a.click();
        a.remove();
        kabari(`${nama} diunduh`);
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      tab?.close();
      kabari("Koneksi terputus. Coba lagi.", "bahaya");
    } finally {
      setSibuk(false);
    }
  }

  const tombol = (
    <a
      href={href}
      onClick={unduh}
      aria-busy={sibuk}
      className={`tombol tombol-kedua inline-flex items-center gap-2 whitespace-nowrap ${besar ? "!min-h-10" : "!min-h-9 !px-3.5"} text-label`}
    >
      {sibuk ? (
        <span className="size-4 animate-spin rounded-full border-2 border-garis border-t-aksen" aria-hidden />
      ) : jenis === "pdf" ? (
        <svg viewBox="0 0 24 24" className="size-4 text-[#B91C1C]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
          <path d="M14 3v5h5M9 13h6M9 17h4" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="size-4 text-[#15803D]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M4 9h16M4 15h16M10 3v18" />
        </svg>
      )}
      {sibuk ? "Menyiapkan…" : teks}
    </a>
  );
  return (
    <span className="inline-flex items-center gap-1.5">
      {tombol}
      <SimpanDrive href={href} nama={teks} />
    </span>
  );
}
