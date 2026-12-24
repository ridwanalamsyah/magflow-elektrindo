"use client";

import { useEffect, useState } from "react";
import { KUNCI_TEMA, TEMA, temaSah, type Tema } from "@/lib/tema";

const gelapPerangkat = () => window.matchMedia("(prefers-color-scheme: dark)");
function pasang(t: Tema) {
  const gelap = t === "gelap" || (t === "ikut" && gelapPerangkat().matches);
  if (gelap) document.documentElement.dataset.tema = "gelap";
  else delete document.documentElement.dataset.tema;
}
function baca(): Tema {
  try {
    const t = localStorage.getItem(KUNCI_TEMA);
    return temaSah(t) ? t : "terang";
  } catch {
    return "terang";
  }
}

/** Menjaga tema panel mengikuti pilihan, dan melepasnya saat pindah ke situs atau portal. */
export function PenjagaTema() {
  useEffect(() => {
    const ikuti = () => pasang(baca());
    ikuti();
    const media = gelapPerangkat();
    media.addEventListener("change", ikuti);
    window.addEventListener("storage", ikuti);
    return () => {
      media.removeEventListener("change", ikuti);
      window.removeEventListener("storage", ikuti);
      delete document.documentElement.dataset.tema;
    };
  }, []);
  return null;
}

export function PilihTema() {
  const [tema, setTema] = useState<Tema>("terang");
  useEffect(() => setTema(baca()), []);
  return (
    <div role="radiogroup" aria-label="Tema tampilan" className="flex flex-wrap gap-2">
      {(Object.keys(TEMA) as Tema[]).map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={t === tema}
          onClick={() => {
            try {
              localStorage.setItem(KUNCI_TEMA, t);
            } catch {
              // Penyimpanan peramban dimatikan: tema tetap berlaku selama halaman terbuka.
            }
            setTema(t);
            pasang(t);
          }}
          className={`min-h-11 rounded-lg border px-4 text-label transition-colors ${t === tema ? "border-aksen font-semibold text-aksen" : "border-garis text-teks-2 hover:text-teks"}`}
        >
          {TEMA[t]}
        </button>
      ))}
    </div>
  );
}
