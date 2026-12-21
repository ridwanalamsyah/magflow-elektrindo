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

export function ObrolanAsisten({ nama, saran }: { nama: string; saran: string[] }) {
  const [pesan, setPesan] = useState<Pesan[]>([]);
  const [isian, setIsian] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const bawahRef = useRef<HTMLDivElement>(null);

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
        body: JSON.stringify({ pesan: baru.slice(-20) }),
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
    <div className="kartu flex min-h-[calc(100dvh-220px)] flex-col overflow-hidden">
      <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
        {pesan.length === 0 && (
          <div className="mx-auto max-w-xl py-8 text-center">
            <span className="asisten-lencana mx-auto grid size-14 place-items-center rounded-2xl text-white">
              <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" aria-hidden>
                <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3zM18.5 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" />
              </svg>
            </span>
            <h2 className="mt-4 text-[20px] font-semibold text-teks">Halo {nama}, ada yang bisa dibantu?</h2>
            <p className="mt-1 text-label text-teks-2">Pilih contoh di bawah atau ketik pertanyaan Anda.</p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              {saran.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => kirim(s)}
                  className="rounded-xl border border-garis bg-kartu px-4 py-3 text-left text-label text-teks-2 transition-colors hover:border-aksen/40 hover:text-teks"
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
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-aksen px-4 py-2.5 text-isi whitespace-pre-wrap text-white">{m.content}</div>
            </div>
          ) : (
            <div key={i} className="flex gap-3">
              <span className="asisten-lencana mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl text-white" aria-hidden>
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
                  <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" />
                </svg>
              </span>
              <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-latar px-4 py-3 text-isi text-teks">
                <Teks isi={m.content} />
              </div>
            </div>
          ),
        )}
        {sibuk && (
          <div className="flex items-center gap-3 text-label text-samar" role="status">
            <span className="asisten-lencana grid size-8 place-items-center rounded-xl" aria-hidden>
              <span className="asisten-titik" />
            </span>
            Asisten sedang menyiapkan jawaban…
          </div>
        )}
        <div ref={bawahRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          kirim(isian);
        }}
        className="border-t border-garis bg-kartu p-3 sm:p-4"
      >
        {galat && (
          <p role="alert" className="mb-2 rounded-lg bg-[#FDECEC] px-3 py-2 text-label text-bahaya">
            {galat}
          </p>
        )}
        <div className="flex items-end gap-2">
          <label className="flex-1">
            <span className="sr-only">Pertanyaan</span>
            <textarea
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
              placeholder="Tulis pertanyaan… (Enter untuk kirim, Shift+Enter baris baru)"
              className="max-h-40 min-h-[46px] w-full resize-y rounded-xl border border-garis bg-latar px-4 py-3 text-isi text-teks placeholder:text-samar focus:border-aksen focus:bg-kartu focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={sibuk || !isian.trim()}
            className="h-[46px] shrink-0 rounded-xl bg-aksen px-5 text-label font-semibold text-white transition-opacity disabled:opacity-40"
          >
            Kirim
          </button>
        </div>
        {pesan.length > 0 && (
          <button type="button" onClick={() => { setPesan([]); setGalat(""); }} className="mt-2 text-[12px] text-samar hover:text-teks">
            Mulai percakapan baru
          </button>
        )}
      </form>
    </div>
  );
}
