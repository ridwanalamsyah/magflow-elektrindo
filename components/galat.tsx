"use client";

import { useEffect } from "react";

type Sumber = "situs" | "panel" | "portal";
const sumberDari = (jalur: string): Sumber => (jalur.startsWith("/kantor") ? "panel" : jalur.startsWith("/investor") || (jalur.startsWith("/portal") && !jalur.startsWith("/portal-masuk")) ? "portal" : "situs");

/** Bukan kesalahan kami: ekstensi browser, koneksi putus, dan pemberitahuan ukuran dari browser. */
const ABAIKAN = /ResizeObserver|^Script error|Failed to fetch|NetworkError|Load failed|network error|AbortError|extension:\/\//i;
/** Berkas halaman versi lama sudah diganti setelah situs diperbarui; cukup dimuat ulang. */
const VERSI_LAMA = /ChunkLoadError|Loading (CSS )?chunk|dynamically imported module/i;

const terkirim = new Set<string>();

export function laporkanGalat(e: unknown, tambahan?: string) {
  const g = e instanceof Error ? e : new Error(String(e));
  const pesan = `${g.name}: ${g.message}`;
  if (ABAIKAN.test(pesan) || ABAIKAN.test(g.stack ?? "") || terkirim.has(pesan) || terkirim.size >= 5) return;
  terkirim.add(pesan);
  const isi = { sumber: sumberDari(location.pathname), pesan: pesan.slice(0, 900), lokasi: location.pathname, rincian: [tambahan, g.stack].filter(Boolean).join("\n").slice(0, 6000) };
  void fetch("/api/publik/galat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi), keepalive: true }).catch(() => undefined);
}

/** Memuat ulang sekali bila halaman yang terbuka berasal dari versi lama. Mengembalikan true bila dimuat ulang. */
function muatUlangVersiLama(e: unknown): boolean {
  if (!(e instanceof Error) || !VERSI_LAMA.test(`${e.name} ${e.message}`)) return false;
  try {
    const kini = Date.now();
    if (kini - Number(sessionStorage.getItem("muat-ulang") ?? 0) < 60_000) return false;
    sessionStorage.setItem("muat-ulang", String(kini));
  } catch {
    return false;
  }
  location.reload();
  return true;
}

/** Mendengarkan galat yang lolos dari halaman (dipasang sekali di layout paling luar). */
export function PemantauGalat() {
  useEffect(() => {
    const galat = (e: ErrorEvent) => e.error && !muatUlangVersiLama(e.error) && laporkanGalat(e.error);
    const janji = (e: PromiseRejectionEvent) => e.reason instanceof Error && !muatUlangVersiLama(e.reason) && laporkanGalat(e.reason);
    window.addEventListener("error", galat);
    window.addEventListener("unhandledrejection", janji);
    return () => {
      window.removeEventListener("error", galat);
      window.removeEventListener("unhandledrejection", janji);
    };
  }, []);
  return null;
}

/** Tampilan saat satu halaman gagal dibuka. */
export function HalamanGalat({ error, reset, beranda, penuh = false }: { error: Error & { digest?: string }; reset: () => void; beranda: { href: string; label: string }; penuh?: boolean }) {
  useEffect(() => {
    if (!muatUlangVersiLama(error)) laporkanGalat(error, error.digest ? `Kode server ${error.digest}` : undefined);
  }, [error]);
  return (
    <section className={`mx-auto flex max-w-xl flex-col justify-center px-6 ${penuh ? "min-h-[100svh]" : "min-h-[60vh]"}`}>
      <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-[#0B192F] sm:text-[34px]">Halaman ini gagal dibuka.</h1>
      <p className="mt-3 text-[16px] leading-relaxed text-[#4A5568]">Kesalahannya sudah tercatat dan akan kami periksa. Coba buka lagi. Data yang sudah Anda simpan tidak hilang.</p>
      <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" onClick={reset} className="min-h-12 rounded-[10px] bg-[#15499A] px-6 text-[15px] font-semibold text-white hover:bg-[#0F3A7D]">
          Coba lagi
        </button>
        {/* Muat penuh: keadaan halaman yang rusak tidak ikut terbawa. */}
        <a href={beranda.href} className="py-3 text-[15px] font-medium text-[#15499A] hover:underline">
          {beranda.label}
        </a>
      </div>
      {error.digest && <p className="mt-8 text-[13px] text-[#6B7688]">Kode {error.digest}</p>}
    </section>
  );
}
