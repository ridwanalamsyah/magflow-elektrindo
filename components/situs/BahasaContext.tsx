"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { Lang } from "./data";

interface BahasaCtx {
  lang: Lang;
  isEn: boolean;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
}

const Ctx = createContext<BahasaCtx>({
  lang: "id",
  isEn: false,
  setLang: () => {},
  toggleLang: () => {},
});

export function BahasaProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("id");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("magflow_lang");
      if (saved === "en" || saved === "id") setLangState(saved);
    } catch {
      // Abaikan jika storage tidak tersedia
    }
  }, []);

  function setLang(l: Lang) {
    setLangState(l);
    try {
      localStorage.setItem("magflow_lang", l);
    } catch {
      // Abaikan
    }
  }

  return (
    <Ctx.Provider
      value={{
        lang,
        isEn: lang === "en",
        setLang,
        toggleLang: () => setLang(lang === "id" ? "en" : "id"),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useBahasa() {
  return useContext(Ctx);
}
