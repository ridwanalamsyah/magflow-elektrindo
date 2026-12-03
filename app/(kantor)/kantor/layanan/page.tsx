"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { bacaState23, ubahState23, type StateFase23 } from "@/lib/fase23/store";

/** Layar W-Layanan (Tiket SLA, Perawatan, Aset) & W-LapKlien (Laporan klien) — hal-22 & hal-23. */
function IsiLayanan() {
  const params = useSearchParams();
  const mode = params.get("tab") === "laporan" ? "laporan" : "purna";

  const [state, setState] = useState<StateFase23 | null>(null);
  const [sub, setSub] = useState<"tiket" | "rawat" | "aset">("tiket");
  const [subLap, setSubLap] = useState<"mingguan" | "plts" | "puas">("mingguan");
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaState23());
    muat();
    window.addEventListener("magflow-sync-fase23", muat);
    return () => window.removeEventListener("magflow-sync-fase23", muat);
  }, []);

  if (!state) return null;

  function tugaskanTeknisi(id: string) {
    setState(
      ubahState23((s) => ({
        ...s,
        tiket: s.tiket.map((t) =>
          t.id === id ? { ...t, status: "Ditangani", teknisi: "Joko Susilo" } : t,
        ),
      })),
    );
    setPesan("Joko Susilo ditugaskan ke lokasi klien. Notifikasi dikirim ke HP teknisi.");
  }

  return (
    <main className="space-y-5">
      {pesan && (
        <div role="status" className="rounded-daftar border border-baik/25 bg-[#E8F5EC] px-4 py-2.5 text-label text-baik">
          {pesan}
        </div>
      )}

      {mode === "purna" ? (
        <>
          <div>
            <h1 className="text-judul font-semibold text-teks">Layanan purna jual</h1>
            <p className="text-label text-samar">
              Gangguan dari klien dengan batas respons SLA, perawatan terjadwal, dan riwayat aset.
            </p>
          </div>

          <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
            {(
              [
                ["tiket", "Tiket"],
                ["rawat", "Perawatan"],
                ["aset", "Aset & garansi"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSub(id)}
                className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
                  sub === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {sub === "tiket" && (
            <>
              <div className="kartu grid grid-cols-3 divide-x divide-garis">
                <div className="p-4">
                  <p className="text-[12px] text-samar">Terbuka</p>
                  <p className="mt-1 text-[26px] font-semibold text-teks">
                    {state.tiket.filter((t) => t.status === "Terbuka").length}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-[12px] text-samar">Respons rata-rata</p>
                  <p className="mt-1 text-[26px] font-semibold text-teks">3 jam</p>
                </div>
                <div className="p-4">
                  <p className="text-[12px] text-samar">Dalam batas waktu SLA</p>
                  <p className="mt-1 text-[26px] font-semibold text-baik">100%</p>
                </div>
              </div>

              <section className="kartu divide-y divide-garis">
                {state.tiket.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div>
                      <p className="text-isi font-semibold text-teks">
                        {t.judul} <span className="font-normal text-samar">· {t.klien}</span>
                      </p>
                      <p className="text-label text-teks-2">{t.catatan}</p>
                      <p className="mt-0.5 text-[12px] text-peringatan">
                        Batas respons: {t.batasRespons} (lewat batas naik otomatis ke PM)
                      </p>
                    </div>
                    {t.status === "Terbuka" ? (
                      <button
                        type="button"
                        onClick={() => tugaskanTeknisi(t.id)}
                        className="tombol tombol-utama text-label"
                      >
                        Tugaskan teknisi
                      </button>
                    ) : (
                      <span className="text-label font-medium text-baik">
                        {t.status} {t.teknisi ? `(${t.teknisi})` : ""}
                      </span>
                    )}
                  </div>
                ))}
              </section>
            </>
          )}

          {sub === "rawat" && (
            <section className="kartu divide-y divide-garis text-label">
              {[
                { k: "Bekaert Karawang — Purifikasi oli trafo 30 MVA", j: "Jadwal 14 Des 2026" },
                { k: "Indofood Bekasi — Pembersihan & cek string PLTS 500 kWp", j: "Jadwal 18 Des 2026" },
              ].map((r) => (
                <div key={r.k} className="flex items-center justify-between p-4">
                  <span className="text-isi font-medium text-teks">{r.k}</span>
                  <span className="text-aksen">{r.j}</span>
                </div>
              ))}
            </section>
          )}

          {sub === "aset" && (
            <section className="kartu divide-y divide-garis text-label">
              {[
                { n: "Trafo 60 MVA — GI 150 kV Sukarame", sn: "SN TR-60M-2026-04 · Garansi s.d. Des 2028 · 6 riwayat uji" },
                { n: "Inverter 100 kW #1–#5 — Indofood Bekasi", sn: "SN INV-SG100-01..05 · Garansi s.d. Agu 2031 · 2 riwayat uji" },
              ].map((a) => (
                <div key={a.n} className="p-4">
                  <p className="text-isi font-semibold text-teks">{a.n}</p>
                  <p className="text-samar">{a.sn}</p>
                </div>
              ))}
            </section>
          )}
        </>
      ) : (
        <>
          <div>
            <h1 className="text-judul font-semibold text-teks">Laporan untuk klien</h1>
            <p className="text-label text-samar">
              Laporan mingguan otomatis, laporan produksi PLTS bulanan klien, dan survei kepuasan.
            </p>
          </div>

          <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
            {(
              [
                ["mingguan", "Mingguan"],
                ["plts", "Produksi PLTS"],
                ["puas", "Kepuasan"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubLap(id)}
                className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
                  subLap === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {subLap === "mingguan" && (
            <section className="kartu divide-y divide-garis">
              {[
                { klien: "PLN UPT, GI Sukarame", isi: "Progres, foto, hasil uji", kirim: "Senin 07.00" },
                { klien: "PT Garmen Cikarang", isi: "Survei dan desain", kirim: "Jumat 16.00" },
                { klien: "Bekaert", isi: "Ringkasan pemeliharaan", kirim: "Bulanan" },
              ].map((l) => (
                <div key={l.klien} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="text-isi font-semibold text-teks">{l.klien}</p>
                    <p className="text-label text-samar">
                      {l.isi} · Jadwal otomatis {l.kirim}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPesan(`Laporan mingguan otomatis dikirim ke ${l.klien}.`)}
                    className="tombol tombol-utama text-label"
                  >
                    Kirim sekarang
                  </button>
                </div>
              ))}
            </section>
          )}

          {subLap === "plts" && (
            <div className="space-y-4">
              <div className="kartu grid grid-cols-3 divide-x divide-garis">
                <div className="p-4">
                  <p className="text-[12px] text-samar">Produksi 6 bulan (Indofood 500 kWp)</p>
                  <p className="mt-1 text-[26px] font-semibold text-teks">
                    {state.produksiPlts.reduce((a, b) => a + b.aktualKwh, 0).toLocaleString("id-ID")} kWh
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-[12px] text-samar">Estimasi hemat tagihan PLN</p>
                  <p className="mt-1 text-[26px] font-semibold text-baik">Rp496,6 jt</p>
                </div>
                <div className="p-4">
                  <p className="text-[12px] text-samar">Emisi CO₂ dihindari</p>
                  <p className="mt-1 text-[26px] font-semibold text-teks">292,9 ton</p>
                </div>
              </div>

              <section className="kartu space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-isi font-semibold text-teks">Produksi PLTS bulanan vs target (kWh)</h2>
                  <button
                    type="button"
                    onClick={() => setPesan("Laporan produksi PLTS bulanan dikirim ke Portal Klien & email.")}
                    className="rounded-tombol bg-aksen px-3.5 py-2 text-[12px] font-medium text-white"
                  >
                    Kirim laporan bulanan ke klien
                  </button>
                </div>
                <div className="grid h-44 grid-cols-6 items-end gap-4 pt-2">
                  {state.produksiPlts.map((b) => (
                    <div key={b.bulan} className="flex h-full flex-col items-center justify-end gap-1.5">
                      <span className="text-[11px] font-medium text-teks tabular-nums">
                        {(b.aktualKwh / 1000).toFixed(1)}k
                      </span>
                      <div className="flex h-32 w-full items-end justify-center gap-1.5">
                        <div
                          className="w-5 rounded-t bg-aksen"
                          style={{ height: `${Math.round((b.aktualKwh / 65000) * 100)}%` }}
                          title={`Aktual ${b.aktualKwh} kWh`}
                        />
                        <div
                          className="w-3 rounded-t bg-garis"
                          style={{ height: `${Math.round((b.targetKwh / 65000) * 100)}%` }}
                          title={`Target ${b.targetKwh} kWh`}
                        />
                      </div>
                      <span className="text-[12px] text-samar">{b.bulan}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {subLap === "puas" && (
            <section className="kartu p-5 text-label text-teks-2">
              Skor kepuasan klien Q4 2026: <strong className="text-teks">4,8 / 5,0</strong> dari 11
              proyek selesai (PLN UPT, Indofood, Bekaert, Siemens Energy).
            </section>
          )}
        </>
      )}
    </main>
  );
}

export default function HalamanLayananKantor() {
  return (
    <Suspense fallback={<div className="garis-memuat h-1 w-32 rounded-full" />}>
      <IsiLayanan />
    </Suspense>
  );
}
