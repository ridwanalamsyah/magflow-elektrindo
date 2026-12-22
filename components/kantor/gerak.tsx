"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { PilihBagian } from "@/components/kantor/pilih-bagian";

const kurangiGerak = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Isi halaman masuk sigap setiap kali pindah halaman (bukan saat ganti tab di halaman yang sama). */
export function HalamanMasuk({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="halaman-masuk">
      {children}
    </div>
  );
}

/** Angka naik sigap saat pertama tampil; format (Rp, titik ribuan, koma desimal, satuan) dipertahankan. */
export function Hitung({ teks, durasi = 140 }: { teks: string; durasi?: number }) {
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
      // Cap waktu frame pertama bisa lebih awal dari `mulai`; tanpa batas bawah angka sempat minus.
      const p = Math.min(1, Math.max(0, (t - mulai) / durasi));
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

/**
 * Garis progres tipis di atas layar hanya bila perpindahan belum selesai setelah 90 ms
 * (navigasi yang sudah di-prefetch tampil instan tanpa kilatan bilah muat).
 */
export function ProgresNavigasi() {
  const pathname = usePathname();
  const cari = useSearchParams().toString();
  const [tahap, setTahap] = useState<"diam" | "jalan" | "selesai">("diam");
  const tundaRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const klik = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("/api/")) return;
      const tujuan = new URL(href, location.href);
      if (tujuan.pathname + tujuan.search === location.pathname + location.search) return;
      if (tundaRef.current) clearTimeout(tundaRef.current);
      tundaRef.current = setTimeout(() => setTahap("jalan"), 90);
    };
    document.addEventListener("click", klik);
    return () => {
      document.removeEventListener("click", klik);
      if (tundaRef.current) clearTimeout(tundaRef.current);
    };
  }, []);

  useEffect(() => {
    if (tundaRef.current) {
      clearTimeout(tundaRef.current);
      tundaRef.current = null;
    }
    setTahap((t) => (t === "jalan" ? "selesai" : "diam"));
    const id = setTimeout(() => setTahap((t) => (t === "selesai" ? "diam" : t)), 180);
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
              ? "width 900ms cubic-bezier(0.1, 0.7, 0.2, 1)"
              : tahap === "selesai"
                ? "width 100ms ease, opacity 130ms ease 40ms"
                : "none",
        }}
      />
    </div>
  );
}

/** Letakkan di dalam deret `geser-pudar`: menggeser deret agar pilihan aktif terlihat di layar sempit. */
export function GeserKeAktif({ aktif }: { aktif?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const deret = ref.current?.closest<HTMLElement>(".geser-pudar");
    const el = deret?.querySelector<HTMLElement>("[aria-current]");
    if (!deret || !el || deret.scrollWidth <= deret.clientWidth) return;
    const d = deret.getBoundingClientRect();
    const e = el.getBoundingClientRect();
    deret.scrollLeft += e.left - d.left - (d.width - e.width) / 2;
  }, [aktif]);
  // Pudar di tepi kanan dilepas saat deret sudah di ujung, supaya pilihan terakhir terbaca jelas.
  useEffect(() => {
    const deret = ref.current?.closest<HTMLElement>(".geser-pudar");
    if (!deret) return;
    const cek = () => deret.toggleAttribute("data-ujung", deret.scrollLeft + deret.clientWidth >= deret.scrollWidth - 4);
    cek();
    deret.addEventListener("scroll", cek, { passive: true });
    window.addEventListener("resize", cek);
    return () => {
      deret.removeEventListener("scroll", cek);
      window.removeEventListener("resize", cek);
    };
  }, [aktif]);
  return <span ref={ref} hidden />;
}

/** Tab halaman dengan sorotan yang langsung meluncur seketika saat diklik dan di-prefetch penuh. */
export function TabGeser({ item, aktif }: { item: { id: string; label: string; href: string; jumlah?: number }[]; aktif: string }) {
  const wadah = useRef<HTMLDivElement>(null);
  const [aktifTampil, setAktifTampil] = useState(aktif);
  const [pos, setPos] = useState<{ x: number; w: number; siap: boolean } | null>(null);

  useEffect(() => {
    setAktifTampil(aktif);
  }, [aktif]);

  useLayoutEffect(() => {
    const el = wadah.current?.querySelector<HTMLElement>(`[data-tab="${aktifTampil}"]`);
    if (!el) return;
    setPos((p) => ({ x: el.offsetLeft, w: el.offsetWidth, siap: p !== null }));
  }, [aktifTampil]);

  // Lebih dari tiga tab tidak muat di ponsel: tampilkan sebagai satu tombol pilihan.
  const banyak = item.length > 3;
  return (
    <>
    {banyak && <PilihBagian item={item} aktif={aktif} judul="Pilih bagian" className="mb-5 md:hidden" />}
    <nav aria-label="Bagian halaman" className={`geser-pudar -mx-1 mb-5 overflow-x-auto px-1 ${banyak ? "hidden md:block" : ""}`}>
      <GeserKeAktif aktif={aktifTampil} />
      <div ref={wadah} className="relative flex w-max gap-1 rounded-tombol bg-kartu p-1 ring-1 ring-kartu-garis">
        {pos && (
          <span
            aria-hidden
            className={`absolute top-1 bottom-1 left-0 rounded-lg bg-aksen shadow-[0_4px_12px_-4px_rgba(21,73,154,0.5)] ${pos.siap ? "sorot-tab" : ""}`}
            style={{ transform: `translateX(${pos.x}px)`, width: pos.w }}
          />
        )}
        {item.map((t) => {
          const ini = t.id === aktifTampil;
          return (
            <Link
              prefetch={true}
              key={t.id}
              data-tab={t.id}
              href={t.href}
              onClick={(e) => {
                if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                setAktifTampil(t.id);
              }}
              scroll={false}
              aria-current={ini ? "page" : undefined}
              className={`relative rounded-lg px-3.5 py-1.5 text-label whitespace-nowrap transition-colors duration-120 ${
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
    </>
  );
}
