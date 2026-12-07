"use client";

import { useEffect } from "react";

/** Mencabut service worker & cache dari versi web lama (sebelum aplikasi Android native). */
export function BersihkanPwaLama() {
  useEffect(() => {
    navigator.serviceWorker?.getRegistrations().then((r) => r.forEach((x) => x.unregister())).catch(() => {});
    if ("caches" in window) caches.keys().then((k) => k.forEach((c) => caches.delete(c))).catch(() => {});
  }, []);
  return null;
}
