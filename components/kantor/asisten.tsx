"use client";

import { useEffect, useRef, useState } from "react";

type Pesan = { role: "user" | "assistant"; content: string };

/** Tampilkan teks jawaban: paragraf, daftar berpoin, dan **tebal** sederhana (tanpa HTML mentah). */
function Teks({ isi }: { isi: string }) {
  const tebal = (baris: string) =>
    baris.split(/(\*\*[^*]+\*\*)/g).map((b, i) => (b.startsWith("**") && b.endsWith("**") ? <strong key={i}>{b.slice(2, -2)}</strong> : b));
  const blok = isi.split(/\n{2,}/);
  return (
    <div className="space-y-2.5">
      {blok.map((b, i) => {
        const baris = b.split("\n");
        if (baris.every((x) => /^\s*([-*•]|\d+\.)\s+/.test(x)))
          return (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {baris.map((x, j) => (
                <li key={j}>{tebal(x.replace(/^\s*([-*•]|\d+\.)\s+/, ""))}</li>
              ))}
            </ul>
          );
        return (
          <p key={i} className="whitespace-pre-wrap">
            {tebal(b.replace(/^#+\s*/gm, ""))}
          </p>
        );
      })}
    </div>
  );
}

/** 20 pesan terakhir, selalu diawali pesan pengguna (syarat server). */
function riwayatTerakhir(p: Pesan[]) {
  let r = p.slice(-20);
  while (r.length > 1 && r[0].role !== "user") r = r.slice(1);
  return r;
}

const KUNCI_SIMPAN = "magflow-asisten";
const IKON = "M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3zM18.5 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z";

/** Asisten AI kecil yang mengambang di pojok kanan bawah semua halaman Panel Kantor. */
export function AsistenMengambang({ nama, saran }: { nama: string; saran: string[] }) {
  const [buka, setBuka] = useState(false);
  const [pesan, setPesan] = useState<Pesan[]>([]);
  const [isian, setIsian] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [sembunyi, setSembunyi] = useState(false);
  const bawahRef = useRef<HTMLDivElement>(null);
  const isianRef = useRef<HTMLTextAreaElement>(null);

  // Di HP, tombol menyingkir saat halaman digulir ke bawah atau formulir sedang diisi agar tidak menutupi isi.
  useEffect(() => {
    let akhir = window.scrollY;
    const gulir = () => {
      const y = window.scrollY;
      if (Math.abs(y - akhir) < 12) return;
      setSembunyi(y > akhir && y > 80);
      akhir = y;
    };
    const fokus = (e: FocusEvent) => {
      if (e.target instanceof HTMLElement && e.target.matches("input:not([type=checkbox],[type=radio]),textarea,select") && !e.target.closest(".asisten-panel")) setSembunyi(true);
    };
    window.addEventListener("scroll", gulir, { passive: true });
    document.addEventListener("focusin", fokus);
    return () => {
      window.removeEventListener("scroll", gulir);
      document.removeEventListener("focusin", fokus);
    };
  }, []);

  // Percakapan bertahan selama tab terbuka (pindah halaman tidak menghapusnya).
  useEffect(() => {
    try {
      const s = sessionStorage.getItem(KUNCI_SIMPAN);
      if (s) setPesan(JSON.parse(s) as Pesan[]);
    } catch {}
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(KUNCI_SIMPAN, JSON.stringify(pesan.slice(-30)));
    } catch {}
  }, [pesan]);

  useEffect(() => {
    if (!buka) return;
    bawahRef.current?.scrollIntoView({ block: "end" });
    isianRef.current?.focus();
    const tutup = (e: KeyboardEvent) => e.key === "Escape" && setBuka(false);
    window.addEventListener("keydown", tutup);
    return () => window.removeEventListener("keydown", tutup);
  }, [buka]);

  useEffect(() => {
    bawahRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [pesan, sibuk]);

  async function kirim(teks: string) {
    const t = teks.trim();
    if (!t || sibuk) return;
    const baru: Pesan[] = [...pesan, { role: "user", content: t }];
    setPesan(baru);
    setIsian("");
    setGalat("");
    setSibuk(true);
    try {
      const r = await fetch("/api/kantor/asisten", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pesan: riwayatTerakhir(baru) }),
      });
      const d = (await r.json().catch(() => null)) as { jawaban?: string; galat?: string } | null;
      if (!r.ok || !d?.jawaban) throw new Error(d?.galat ?? "Asisten AI tidak menjawab. Coba lagi.");
      setPesan([...baru, { role: "assistant", content: d.jawaban }]);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Asisten AI tidak menjawab. Coba lagi.");
      setPesan(pesan);
      setIsian(t);
    } finally {
      setSibuk(false);
    }
  }

  return (
    <>
      {buka && (
        <section
          role="dialog"
          aria-label="Asisten AI"
          className="asisten-panel fixed right-3 bottom-[calc(150px+env(safe-area-inset-bottom))] left-3 z-50 flex max-h-[min(600px,calc(100dvh-180px))] flex-col overflow-hidden rounded-2xl border border-garis bg-kartu shadow-[0_24px_60px_-20px_rgba(10,20,40,0.45)] sm:left-auto sm:w-[380px] md:right-6 md:bottom-24"
        >
          <header className="flex items-center gap-3 border-b border-garis px-4 py-3">
            <span className="asisten-lencana grid size-8 place-items-center rounded-xl text-white" aria-hidden>
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
                <path d={IKON} />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-label font-semibold text-teks">Asisten AI</p>
              <p className="truncate text-[11px] text-samar">Hanya melihat data yang boleh Anda lihat</p>
            </div>
            {pesan.length > 0 && (
              <button type="button" onClick={() => { setPesan([]); setGalat(""); }} className="rounded-lg px-2 py-1 text-[12px] text-samar hover:bg-latar hover:text-teks">
                Baru
              </button>
            )}
            <button type="button" onClick={() => setBuka(false)} aria-label="Tutup asisten" className="grid size-8 place-items-center rounded-lg text-samar hover:bg-latar hover:text-teks">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {pesan.length === 0 && (
              <div className="py-2">
                <p className="text-isi font-semibold text-teks">Halo {nama}, ada yang bisa dibantu?</p>
                <p className="mt-0.5 text-label text-teks-2">Tanya kondisi proyek, tagihan, K3, atau minta draf tulisan.</p>
                <div className="mt-4 grid gap-2">
                  {saran.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => kirim(s)}
                      className="rounded-xl border border-garis bg-latar px-3 py-2.5 text-left text-label text-teks-2 transition-colors hover:border-aksen/40 hover:text-teks"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {pesan.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="flex justify-end">
                  <div className="max-w-[88%] rounded-2xl rounded-br-md bg-aksen px-3.5 py-2 text-label whitespace-pre-wrap text-white">{m.content}</div>
                </div>
              ) : (
                <div key={i} className="max-w-[94%] rounded-2xl rounded-tl-md bg-latar px-3.5 py-2.5 text-label text-teks">
                  <Teks isi={m.content} />
                </div>
              ),
            )}
            {sibuk && (
              <div className="flex items-center gap-2 text-label text-samar" role="status">
                <span className="asisten-lencana grid size-6 place-items-center rounded-lg" aria-hidden>
                  <span className="asisten-titik" />
                </span>
                Menyiapkan jawaban…
              </div>
            )}
            <div ref={bawahRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              kirim(isian);
            }}
            className="border-t border-garis p-3"
          >
            {galat && (
              <p role="alert" className="mb-2 rounded-lg bg-[#FDECEC] px-3 py-2 text-[12px] text-bahaya">
                {galat}
              </p>
            )}
            <div className="flex items-end gap-2">
              <label className="flex-1">
                <span className="sr-only">Pertanyaan</span>
                <textarea
                  ref={isianRef}
                  value={isian}
                  onChange={(e) => setIsian(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      kirim(isian);
                    }
                  }}
                  rows={1}
                  maxLength={6000}
                  placeholder="Tulis pertanyaan…"
                  className="max-h-28 min-h-[42px] w-full resize-none rounded-xl border border-garis bg-latar px-3 py-2.5 text-label text-teks placeholder:text-samar focus:border-aksen focus:bg-kartu focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={sibuk || !isian.trim()}
                aria-label="Kirim"
                className="grid size-[42px] shrink-0 place-items-center rounded-xl bg-aksen text-white transition-opacity disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setBuka((b) => !b)}
        aria-label={buka ? "Tutup Asisten AI" : "Buka Asisten AI"}
        aria-expanded={buka}
        data-sembunyi={sembunyi && !buka ? "" : undefined}
        className="asisten-lencana asisten-tombol fixed right-4 bottom-[calc(84px+env(safe-area-inset-bottom))] z-50 grid size-[52px] place-items-center rounded-full text-white md:right-6 md:bottom-6"
      >
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinejoin="round" aria-hidden>
          {buka ? <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" strokeWidth={2} /> : <path d={IKON} />}
        </svg>
      </button>
    </>
  );
}
