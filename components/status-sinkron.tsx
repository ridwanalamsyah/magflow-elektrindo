"use client";

import { useEffect, useState } from "react";
import { ambilRingkasanSinkron, type RingkasanSinkron } from "@/lib/offline/sinkron";

interface Props {
  paksaOffline?: boolean;
}

/**
 * Status sinkron yang selalu terlihat di HP (PRD › Offline dan jaringan):
 * "Tersimpan di HP", "Sedang dikirim", atau "Terkirim".
 */
export function StatusSinkron({ paksaOffline = false }: Props) {
  const [online, setOnline] = useState(true);
  const [ringkasan, setRingkasan] = useState<RingkasanSinkron>({
    tersimpan: 0,
    dikirim: 0,
    gagal: 0,
    terkirim: 0,
    statusUtama: "terkirim",
  });

  useEffect(() => {
    setOnline(navigator.onLine);
    const segarkan = () => void ambilRingkasanSinkron().then(setRingkasan);
    const onOnline = () => {
      setOnline(true);
      segarkan();
    };
    const onOffline = () => {
      setOnline(false);
      segarkan();
    };
    segarkan();
    const t = setInterval(segarkan, 2500);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      clearInterval(t);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const antre = ringkasan.tersimpan + ringkasan.gagal;
  const sedangKirim = ringkasan.dikirim > 0;
  const offline = paksaOffline || !online;

  if (sedangKirim) {
    return (
      <span className="rounded-full bg-latar px-2.5 py-1 text-[12px] font-medium text-aksen">
        Sedang dikirim
      </span>
    );
  }
  if (offline || antre > 0) {
    return (
      <span className="rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[12px] font-medium text-peringatan">
        {antre > 0 ? `Tersimpan di HP (${antre})` : "Offline · tersimpan di HP"}
      </span>
    );
  }
  return (
    <span className="rounded-full bg-[#E8F5EC] px-2.5 py-1 text-[12px] font-medium text-baik">
      Terkirim
    </span>
  );
}
