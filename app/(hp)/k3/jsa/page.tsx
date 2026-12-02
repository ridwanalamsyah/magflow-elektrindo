"use client";

import { useState } from "react";
import Link from "next/link";
import { kirimFitToWork } from "@/lib/fase1/store";

const PERTANYAAN = [
  { id: "tidurCukup", label: "Tidur minimal 6 jam" },
  { id: "tidakSakit", label: "Tidak demam, pusing, atau mual" },
  { id: "tidakObatKantuk", label: "Tidak minum obat yang membuat kantuk" },
  {
    id: "siapKetinggian",
    label: "Siap bekerja di ketinggian",
    ket: "Hanya untuk pekerjaan di atas 1,8 m",
  },
] as const;

const BAHAYA_BAY = [
  { bahaya: "Tegangan induksi bay berdekatan", kendali: "Pasang pembumian sementara & cek detektor tegangan." },
  { bahaya: "Jatuh dari tangga/trafo > 1,8 m", kendali: "Full body harness terkait di titik angkur." },
  { bahaya: "Hujan petir di switchyard", kendali: "Hentikan pekerjaan dan evakuasi ke ruang kontrol." },
];

/** Layar M-JSA (Fit to work dan analisis bahaya) mengikuti kanvas hal-07. */
export default function HalamanJsa() {
  const [tab, setTab] = useState<"fit" | "jsa">("fit");
  const [jawaban, setJawaban] = useState({
    tidurCukup: true,
    tidakSakit: true,
    tidakObatKantuk: false,
    siapKetinggian: false,
  });
  const [terkirim, setTerkirim] = useState<{ perluHse: boolean } | null>(null);
  const [memuat, setMemuat] = useState(false);

  const semuaSesuai = Object.values(jawaban).every(Boolean);

  async function handleKirim() {
    setMemuat(true);
    const res = await kirimFitToWork(jawaban);
    setMemuat(false);
    setTerkirim(res);
  }

  return (
    <main className="flex min-h-dvh flex-col bg-latar pb-6">
      <header className="sticky top-0 z-10 flex h-13 items-center justify-between border-b border-garis bg-kartu px-2 pr-4">
        <div className="flex items-center gap-1">
          <Link
            href="/k3"
            aria-label="Kembali"
            className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar active:bg-latar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>
          <span className="text-isi font-medium text-teks">Sebelum mulai kerja</span>
        </div>
        <span className="text-label text-samar">Bay trafo 2</span>
      </header>

      <div className="flex flex-1 flex-col gap-4 px-4 pt-4">
        <div>
          <h1 className="text-judul font-semibold text-teks">Siap kerja</h1>
          <p className="text-label text-samar">Isi sebelum TBM. Dua menit, setiap pagi.</p>
        </div>

        {/* Segmented control: Fit to work | Analisis bahaya */}
        <div className="grid grid-cols-2 rounded-daftar bg-[#E4E4E7]/80 p-1">
          {(
            [
              ["fit", "Fit to work"],
              ["jsa", "Analisis bahaya"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[40px] rounded-[9px] text-label font-medium ${
                tab === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "fit" ? (
          <>
            {terkirim && (
              <div
                role="status"
                className={`rounded-daftar border p-3.5 text-label ${
                  terkirim.perluHse
                    ? "border-peringatan/30 bg-[#FFFBEB] text-peringatan"
                    : "border-baik/25 bg-[#E8F5EC] text-baik"
                }`}
              >
                {terkirim.perluHse
                  ? "Terkirim. Notifikasi telah diteruskan ke HSE (Wahyu) untuk menghubungi kamu sebelum TBM — akses kerjamu tidak diblokir."
                  : "Fit to work tersimpan. Kamu siap mengikuti toolbox meeting pagi ini."}
              </div>
            )}

            <section className="space-y-1.5">
              <h2 className="px-1 text-label text-samar">Kondisi saya pagi ini</h2>
              <div className="daftar">
                {PERTANYAAN.map((p) => {
                  const ok = jawaban[p.id];
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        setJawaban((prev) => ({ ...prev, [p.id]: !prev[p.id] }))
                      }
                      className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left active:bg-latar"
                    >
                      <div>
                        <p className="text-isi font-medium text-teks">{p.label}</p>
                        {"ket" in p && p.ket && (
                          <p className="text-[12px] text-samar">{p.ket}</p>
                        )}
                      </div>
                      <span
                        aria-hidden
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          ok
                            ? "border-aksen bg-aksen text-white"
                            : "border-garis bg-kartu"
                        }`}
                      >
                        {ok && (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="px-1 text-label text-samar">
                Jika ada yang tidak sesuai, HSE akan menghubungi kamu sebelum TBM.
              </p>
            </section>

            <div className="mt-auto pt-4">
              <button
                type="button"
                disabled={memuat}
                onClick={() => void handleKirim()}
                className="tombol tombol-utama w-full"
              >
                {memuat
                  ? "Mengirim..."
                  : semuaSesuai
                    ? "Kirim, saya siap kerja"
                    : "Kirim, HSE akan menghubungi"}
              </button>
            </div>
          </>
        ) : (
          <section className="daftar">
            {BAHAYA_BAY.map((b) => (
              <div key={b.bahaya} className="space-y-1 p-4">
                <p className="text-isi font-medium text-teks">{b.bahaya}</p>
                <p className="text-label text-teks-2">{b.kendali}</p>
              </div>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
