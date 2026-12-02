"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type KodeBahasa = "id" | "en";

interface KonteksBahasa {
  bahasa: KodeBahasa;
  setBahasa: (b: KodeBahasa) => void;
  t: (id: string, en: string) => string;
}

const Ctx = createContext<KonteksBahasa>({
  bahasa: "id",
  setBahasa: () => {},
  t: (id) => id,
});

const KUNCI_LANG = "magflow_lang_v1";

/** Penyedia bahasa Indonesia / English ringan (Fase 4). */
export function PenyediaBahasa({ children }: { children: React.ReactNode }) {
  const [bahasa, setBahasaState] = useState<KodeBahasa>("id");

  useEffect(() => {
    const tersimpan = localStorage.getItem(KUNCI_LANG);
    if (tersimpan === "en" || tersimpan === "id") {
      setBahasaState(tersimpan);
      document.documentElement.lang = tersimpan;
    }
  }, []);

  function setBahasa(b: KodeBahasa) {
    setBahasaState(b);
    localStorage.setItem(KUNCI_LANG, b);
    document.documentElement.lang = b;
  }

  return (
    <Ctx.Provider value={{ bahasa, setBahasa, t: (id, en) => (bahasa === "en" ? en : id) }}>
      {children}
    </Ctx.Provider>
  );
}

export function useBahasa() {
  return useContext(Ctx);
}
