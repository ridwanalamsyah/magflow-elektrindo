"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function TombolKeluar({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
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
      className={`text-label font-medium text-teks-2 hover:text-teks disabled:opacity-50 ${className}`}
    >
      {sibuk ? "Keluar…" : "Keluar"}
    </button>
  );
}
