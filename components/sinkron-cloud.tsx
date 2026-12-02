"use client";

import { useEffect } from "react";
import { sinkronDariServerFase1 } from "@/lib/fase1/store";
import { sinkronDariServer23 } from "@/lib/fase23/store";

/** Menyinkronkan state HP/Kantor/Portal dengan Supabase PostgreSQL saat dibuka & kembali fokus. */
export function SinkronCloudOtomatis() {
  useEffect(() => {
    const jalan = () => {
      void sinkronDariServerFase1();
      void sinkronDariServer23();
    };
    jalan();
    const onFocus = () => jalan();
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
    };
  }, []);

  return null;
}
