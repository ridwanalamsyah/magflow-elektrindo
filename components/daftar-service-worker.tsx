"use client";

import { useEffect } from "react";
import { kirimAntrean } from "@/lib/offline/sinkron";

/**
 * Mendaftarkan service worker (PWA) dan memicu pengiriman antrean offline
 * setiap kali sinyal kembali. Update otomatis: SW baru langsung aktif
 * (skipWaiting di public/sw.js) lalu halaman dimuat ulang sekali.
 */
export function DaftarServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;

    let sudahMuatUlang = false;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).then((reg) => {
      // Periksa versi baru tiap 30 menit selama aplikasi terbuka.
      setInterval(() => reg.update(), 30 * 60 * 1000);
    });
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (sudahMuatUlang) return;
      sudahMuatUlang = true;
      window.location.reload();
    });
  }, []);

  useEffect(() => {
    const kirim = () => void kirimAntrean();
    const dariSw = (e: MessageEvent) => e.data?.jenis === "kirim-antrean" && kirim();
    window.addEventListener("online", kirim);
    navigator.serviceWorker?.addEventListener("message", dariSw);
    kirim();
    return () => {
      window.removeEventListener("online", kirim);
      navigator.serviceWorker?.removeEventListener("message", dariSw);
    };
  }, []);

  return null;
}
