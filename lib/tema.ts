/** Tema panel. Disimpan di peramban masing-masing; situs publik dan portal selalu terang. */
export const KUNCI_TEMA = "magflow-tema";
export const TEMA = { terang: "Terang", gelap: "Gelap", ikut: "Ikuti perangkat" } as const;
export type Tema = keyof typeof TEMA;
export const temaSah = (v: unknown): v is Tema => typeof v === "string" && Object.hasOwn(TEMA, v);

/** Dijalankan sebelum halaman digambar, supaya panel gelap tidak berkedip putih saat dibuka. */
export const SKRIP_TEMA = `try{var t=localStorage.getItem("${KUNCI_TEMA}");if(t==="gelap"||(t==="ikut"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.dataset.tema="gelap"}catch(e){}`;
