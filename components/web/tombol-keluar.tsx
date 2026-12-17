"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function TombolKeluar({
  className = "",
  varian = "terang",
}: {
  className?: string;
  varian?: "terang" | "gelap";
}) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  const warna =
    varian === "gelap"
      ? "text-white/75 hover:text-white"
      : "text-teks-2 hover:text-teks";
  return (
    <button
      type="button"
      disabled={sibuk}
      onClick={async () => {
        setSibuk(true);
        await fetch("/api/auth/portal", { method: "DELETE" }).catch(() => {});
        router.replace("/portal-masuk");
        router.refresh();
      }}
      className={`text-label font-medium transition-colors duration-150 disabled:opacity-50 ${warna} ${className}`}
    >
      {sibuk ? "Keluar…" : "Keluar"}
    </button>
  );
}
