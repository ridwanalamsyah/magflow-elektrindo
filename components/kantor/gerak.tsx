"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const kurangiGerak = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Isi halaman masuk bertahap setiap kali pindah halaman (bukan saat ganti tab di halaman yang sama). */
export function HalamanMasuk({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="halaman-masuk">
      {children}
    </div>
  );
}

/** Angka naik dari nol saat pertama tampil; format (Rp, titik ribuan, koma desimal, satuan) dipertahankan. */
export function Hitung({ teks, durasi = 260 }: { teks: string; durasi?: number }) {
  const cocok = teks.match(/\d[\d.]*(?:,\d+)?/);
  const [tampil, setTampil] = useState(teks);
  const sudah = useRef(false);

  // Nilai baru setelah data dimuat ulang (mis. sesudah menyetujui) langsung ditampilkan.
  useEffect(() => {
    if (sudah.current) setTampil(teks);
  }, [teks]);

  useEffect(() => {
    if (sudah.current) return;
    sudah.current = true;
    if (!cocok || kurangiGerak()) return;
    const mentah = cocok[0];
    const desimal = mentah.includes(",") ? mentah.split(",")[1].length : 0;
    const target = Number(mentah.replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(target) || target === 0) return;
    const fmt = new Intl.NumberFormat("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal });
    const [depan, belakang] = [teks.slice(0, cocok.index), teks.slice((cocok.index ?? 0) + mentah.length)];
    const mulai = performance.now();
    let id = 0;
    const langkah = (t: number) => {
      const p = Math.min(1, (t - mulai) / durasi);
      const e = 1 - Math.pow(1 - p, 3);
      setTampil(p < 1 ? depan + fmt.format(target * e) + belakang : teks);
      if (p < 1) id = requestAnimationFrame(langkah);
    };
    setTampil(depan + fmt.format(0) + belakang);
    id = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <span className="tabular-nums">{tampil}</span>;
}

/** Garis progres tipis di atas layar sejak tautan diklik sampai halaman baru tampil. */
export function ProgresNavigasi() {
  const pathname = usePathname();
  const cari = useSearchParams().toString();
  const [tahap, setTahap] = useState<"diam" | "jalan" | "selesai">("diam");

  useEffect(() => {
    const klik = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("/api/")) return;
      const tujuan = new URL(href, location.href);
      if (tujuan.pathname + tujuan.search === location.pathname + location.search) return;
      setTahap("jalan");
    };
    document.addEventListener("click", klik);
    return () => document.removeEventListener("click", klik);
  }, []);

  useEffect(() => {
    setTahap((t) => (t === "jalan" ? "selesai" : t));
    const id = setTimeout(() => setTahap((t) => (t === "selesai" ? "diam" : t)), 240);
    return () => clearTimeout(id);
  }, [pathname, cari]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2.5px]">
      <div
        className="h-full bg-aksen shadow-[0_0_8px_rgba(21,73,154,0.6)]"
        style={{
          width: tahap === "diam" ? "0%" : tahap === "jalan" ? "85%" : "100%",
          opacity: tahap === "selesai" ? 0 : tahap === "diam" ? 0 : 1,
          transition:
            tahap === "jalan"
              ? "width 1.6s cubic-bezier(0.1, 0.7, 0.2, 1)"
              : tahap === "selesai"
                ? "width 120ms ease, opacity 160ms ease 60ms"
                : "none",
        }}
      />
    </div>
  );
}

/** Tab halaman dengan sorotan yang meluncur ke tab aktif. */
export function TabGeser({ item, aktif }: { item: { id: string; label: string; href: string; jumlah?: number }[]; aktif: string }) {
  const wadah = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; w: number; siap: boolean } | null>(null);
  useLayoutEffect(() => {
    const el = wadah.current?.querySelector<HTMLElement>(`[data-tab="${aktif}"]`);
    if (!el) return;
    setPos((p) => ({ x: el.offsetLeft, w: el.offsetWidth, siap: p !== null }));
  }, [aktif]);

  return (
    <nav aria-label="Bagian halaman" className="geser-pudar -mx-1 mb-5 overflow-x-auto px-1">
      <div ref={wadah} className="relative flex w-max gap-1 rounded-tombol bg-kartu p-1 ring-1 ring-kartu-garis">
        {pos && (
          <span
            aria-hidden
            className={`absolute top-1 bottom-1 left-0 rounded-lg bg-aksen shadow-[0_4px_12px_-4px_rgba(21,73,154,0.5)] ${pos.siap ? "sorot-tab" : ""}`}
            style={{ transform: `translateX(${pos.x}px)`, width: pos.w }}
          />
        )}
        {item.map((t) => {
          const ini = t.id === aktif;
          return (
            <Link
              prefetch={false}
              key={t.id}
              data-tab={t.id}
              href={t.href}
              scroll={false}
              aria-current={ini ? "page" : undefined}
              className={`relative rounded-lg px-3.5 py-1.5 text-label whitespace-nowrap transition-colors duration-150 ${
                ini ? (pos ? "text-white" : "bg-aksen text-white") : "text-teks-2 hover:bg-latar hover:text-teks"
              }`}
            >
              {t.label}
              {t.jumlah ? <span className={`ml-1.5 tabular-nums ${ini ? "text-white/80" : "text-samar"}`}>{t.jumlah}</span> : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
