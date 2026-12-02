"use client";

import { useEffect } from "react";
import { kirimAntrean } from "@/lib/offline/sinkron";

/**
 * Membersihkan Service Worker lama (tanpa PWA) dan tetap menjalankan
 * pengiriman antrean offline IndexedDB saat koneksi jaringan kembali aktif
 * pada Aplikasi Android (APK) maupun Web Kantor.
 */
export function SinkronOffline() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => {});
    }
    if ("caches" in window) {
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
        .catch(() => {});
    }

    const saatOnline = () => {
      void kirimAntrean();
    };
    window.addEventListener("online", saatOnline);
    return () => window.removeEventListener("online", saatOnline);
  }, []);

  return null;
}
