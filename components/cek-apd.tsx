"use client";

import { useState } from "react";
import { DAFTAR_APD, type IdApd } from "@/lib/absen/layanan";

interface Props {
  onBatal: () => void;
  onLanjut: (hasil: Record<IdApd, boolean>) => void;
}

function IkonApd({ id }: { id: IdApd }) {
  const cls = "h-5 w-5 shrink-0 text-teks-2";
  if (id === "helm") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 15a8 8 0 0 1 16 0" />
        <path d="M12 7v4M2 15h20v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2Z" />
      </svg>
    );
  }
  if (id === "rompi") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 3 4 7v13h16V7l-3-4-2.5 3.5h-5L7 3Z" />
        <path d="M12 6.5V20M4 13h16" />
      </svg>
    );
  }
  if (id === "sepatu") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 4v10l-1 4h15v-3l-5-2-2-9H6Z" />
        <path d="M5 18h15v2H5z" />
      </svg>
    );
  }
  return (
    <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 11V6a2 2 0 0 0-4 0v4M14 10V4a2 2 0 0 0-4 0v6M10 10V5a2 2 0 0 0-4 0v9c0 4 3 6 7 6h1a6 6 0 0 0 6-6v-3a2 2 0 0 0-2-2" />
    </svg>
  );
}

/**
 * Layar Cek APD (Langkah 1 dari 2), mengikuti kanvas hal-09 (`apd`).
 * Jika APD belum lengkap, tombol lanjut redup dan mengetuknya membuat item yang
 * kurang bergetar merah (PRD 1.2).
 */
export function CekApd({ onBatal, onLanjut }: Props) {
  const [centang, setCentang] = useState<Record<IdApd, boolean>>({
    helm: false,
    rompi: false,
    sepatu: false,
    sarung_tangan: false,
  });
  const [getar, setGetar] = useState(false);

  const jumlah = DAFTAR_APD.filter((a) => centang[a.id]).length;
  const lengkap = jumlah === DAFTAR_APD.length;

  function toggle(id: IdApd) {
    setGetar(false);
    setCentang((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function cobaLanjut() {
    if (!lengkap) {
      setGetar(false);
      // Picu ulang animasi getar merah pada item yang belum dicentang
      requestAnimationFrame(() => setGetar(true));
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([40, 40, 40]);
      }
      return;
    }
    onLanjut(centang);
  }

  return (
    <div className="flex min-h-dvh flex-col justify-between bg-kartu px-5 pt-4 pb-6">
      <div>
        {/* Bar atas sesuai hal-09 */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBatal}
            aria-label="Tutup cek APD"
            className="flex h-11 w-11 items-center justify-center rounded-tombol text-teks active:bg-latar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
          <span className="text-label text-samar">Langkah 1 dari 2</span>
        </div>

        <div className="mt-4 space-y-1">
          <h1 className="text-judul font-semibold text-teks">APD sudah dipakai?</h1>
          <p className="text-isi text-teks-2">Ketuk yang sudah kamu pakai.</p>
        </div>

        {/* Daftar 4 item APD wajib */}
        <div className="mt-6 space-y-2.5">
          {DAFTAR_APD.map((item) => {
            const aktif = centang[item.id];
            const kurangMerah = getar && !aktif;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggle(item.id)}
                className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-daftar border px-4 py-3 text-left transition-colors ${
                  kurangMerah
                    ? "animasi-getar border-bahaya bg-[#FEF2F2]"
                    : aktif
                      ? "border-aksen/30 bg-kartu"
                      : "border-garis bg-kartu"
                }`}
              >
                <span className="flex items-center gap-3">
                  <IkonApd id={item.id} />
                  <span
                    className={`text-isi font-medium ${
                      kurangMerah ? "text-bahaya" : "text-teks"
                    }`}
                  >
                    {item.nama}
                  </span>
                </span>

                <span
                  aria-hidden
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    aktif
                      ? "border-aksen bg-aksen text-white"
                      : kurangMerah
                        ? "border-bahaya bg-white"
                        : "border-garis bg-white"
                  }`}
                >
                  {aktif && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {getar && !lengkap && (
          <p role="alert" className="mt-3 text-label text-bahaya">
            Lengkapi keempat APD sebelum lanjut ke pemindaian wajah.
          </p>
        )}
      </div>

      {/* Footer progres & tombol lanjut */}
      <div className="mt-8 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-label">
            <span className={getar && !lengkap ? "text-bahaya" : "text-samar"}>
              Keempatnya wajib
            </span>
            <span className="text-samar">
              {jumlah} dari {DAFTAR_APD.length}
            </span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-latar">
            <div
              className="h-full rounded-full bg-aksen transition-all duration-200"
              style={{ width: `${(jumlah / DAFTAR_APD.length) * 100}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={cobaLanjut}
          aria-disabled={!lengkap}
          className={`tombol tombol-utama w-full ${!lengkap ? "opacity-45" : ""}`}
        >
          Lanjut ke foto wajah
        </button>
      </div>
    </div>
  );
}
