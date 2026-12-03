"use client";

import { useEffect, useState } from "react";
import {
  bacaStateFase1,
  ubahStateFase1,
  type StateFase1,
  type TimSertifikatItem,
} from "@/lib/fase1/store";

const SITE_PILIHAN = [
  { nama: "GI 150 kV Sukarame", syarat: "Wajib AK3 listrik" },
  { nama: "PLTS atap", syarat: "Wajib AK3 listrik, kerja di ketinggian" },
  { nama: "GITET 275 kV", syarat: "Wajib AK3 listrik" },
  { nama: "Panel room", syarat: "Wajib AK3 listrik" },
];

/**
 * Layar W-Tim (Tim dan sertifikat) mengikuti kanvas hal-25:
 * - Sertifikat AK3 kedaluwarsa MEMBLOKIR penugasan ke site (PRD 1.7).
 */
export default function HalamanTimKantor() {
  const [state, setState] = useState<StateFase1 | null>(null);
  const [filter, setFilter] = useState<"semua" | "perpanjang" | "siap">("semua");
  const [terpilihId, setTerpilihId] = useState<string>("t-2"); // default Rudi Hartono seperti hal-25
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaStateFase1());
    muat();
    window.addEventListener("magflow-sync-fase1", muat);
    return () => window.removeEventListener("magflow-sync-fase1", muat);
  }, []);

  if (!state) return null;

  const tampil = state.tim.filter((t) => {
    if (filter === "perpanjang") {
      return t.ak3Habis || t.sertifikat.some((c) => c.status !== "baik");
    }
    if (filter === "siap") return !t.ak3Habis;
    return true;
  });

  const terpilih: TimSertifikatItem =
    state.tim.find((t) => t.id === terpilihId) ?? state.tim[0];

  function tugaskan(siteNama: string) {
    if (terpilih.ak3Habis) {
      setPesan(
        `Diblokir: ${terpilih.nama} belum bisa ditugaskan ke ${siteNama} karena sertifikat AK3 kedaluwarsa.`,
      );
      return;
    }
    const baru = ubahStateFase1((s) => ({
      ...s,
      tim: s.tim.map((t) => (t.id === terpilih.id ? { ...t, siteSekarang: siteNama } : t)),
      riwayatAudit: [
        {
          id: `au-${Date.now()}`,
          judul: `Rina menugaskan ${terpilih.nama} ke ${siteNama}`,
          waktu: "Baru saja",
        },
        ...s.riwayatAudit,
      ],
    }));
    setState(baru);
    setPesan(`${terpilih.nama} berhasil ditugaskan ke ${siteNama}.`);
  }

  function mulaiPerpanjangan() {
    const baru = ubahStateFase1((s) => ({
      ...s,
      riwayatAudit: [
        {
          id: `au-${Date.now()}`,
          judul: `Rina memulai perpanjangan AK3 listrik untuk ${terpilih.nama}`,
          waktu: "Baru saja",
        },
        ...s.riwayatAudit,
      ],
    }));
    setState(baru);
    setPesan(`Permintaan perpanjangan AK3 listrik untuk ${terpilih.nama} masuk antrean HR.`);
  }

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-judul font-semibold text-teks">Tim dan sertifikat</h1>
          <p className="text-label text-samar">
            Siapa bertugas di mana, dan apakah sertifikatnya masih berlaku.
          </p>
        </div>

        <div className="flex gap-2">
          {(
            [
              ["semua", "Semua"],
              ["perpanjang", "Perlu perpanjang"],
              ["siap", "Siap ditugaskan"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`min-h-[38px] rounded-tombol px-3.5 text-label font-medium ${
                filter === id ? "bg-aksen text-white" : "border border-garis bg-kartu text-teks-2"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {pesan && (
        <div role="status" className="rounded-daftar border border-garis bg-kartu px-4 py-3 text-label text-teks">
          {pesan}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Tabel tim */}
        <section className="kartu overflow-x-auto lg:col-span-8">
          <table className="w-full text-left text-label">
            <thead className="border-b border-garis text-samar">
              <tr>
                <th className="px-4 py-3 font-medium">Nama</th>
                <th className="px-4 py-3 font-medium">Bertugas di</th>
                <th className="px-4 py-3 font-medium">Sertifikat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-garis">
              {tampil.map((t) => {
                const aktif = t.id === terpilih.id;
                return (
                  <tr
                    key={t.id}
                    onClick={() => {
                      setTerpilihId(t.id);
                      setPesan(null);
                    }}
                    className={`cursor-pointer transition-colors ${
                      aktif ? "bg-aksen/6" : "hover:bg-latar/60"
                    } ${t.ak3Habis ? "border-b-2 border-b-bahaya/50" : ""}`}
                  >
                    <td className="px-4 py-3.5">
                      <p className="text-isi font-semibold text-teks">{t.nama}</p>
                      <p className="text-[12px] text-samar">{t.jabatan}</p>
                    </td>
                    <td className="px-4 py-3.5 text-teks-2">{t.siteSekarang}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {t.sertifikat.length === 0 ? (
                          <span className="text-samar">-</span>
                        ) : (
                          t.sertifikat.map((c) => (
                            <span
                              key={c.nama}
                              className={`rounded-md px-2 py-0.5 text-[12px] font-medium ${
                                c.status === "habis"
                                  ? "bg-[#FEE2E2] text-bahaya"
                                  : c.status === "peringatan"
                                    ? "bg-[#FEF3C7] text-peringatan"
                                    : "bg-[#E8F5EC] text-baik"
                              }`}
                            >
                              {c.nama}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        {/* Panel kanan: Tugaskan ke site (blokir jika AK3 habis) */}
        <aside className="kartu h-fit space-y-4 p-5 lg:col-span-4">
          <div>
            <p className="text-label text-samar">Tugaskan ke site</p>
            <h2 className="text-[20px] font-semibold text-teks">{terpilih.nama}</h2>
          </div>

          <div className="space-y-2">
            {SITE_PILIHAN.map((site) => {
              const sedangDiSini = terpilih.siteSekarang === site.nama;
              return (
                <button
                  key={site.nama}
                  type="button"
                  disabled={terpilih.ak3Habis}
                  onClick={() => tugaskan(site.nama)}
                  className={`w-full rounded-daftar border p-3.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                    sedangDiSini
                      ? "border-aksen bg-aksen/6"
                      : "border-garis bg-kartu hover:bg-latar"
                  }`}
                >
                  <p className="text-isi font-semibold text-teks">{site.nama}</p>
                  <p className="text-[12px] text-samar">{site.syarat}</p>
                </button>
              );
            })}
          </div>

          {terpilih.ak3Habis ? (
            <div className="space-y-3">
              <div role="alert" className="rounded-daftar bg-[#FEF2F2] p-3.5 text-label text-bahaya">
                {terpilih.pesanBlokirAk3 ??
                  `${terpilih.nama} belum bisa ditugaskan karena sertifikat AK3 kedaluwarsa.`}
              </div>
              <button
                type="button"
                onClick={mulaiPerpanjangan}
                className="tombol w-full bg-peringatan text-white"
              >
                Mulai perpanjangan AK3
              </button>
            </div>
          ) : (
            <p className="text-label text-samar">
              Sertifikat aktif. Ketuk salah satu site di atas untuk memindahkan penugasan{" "}
              {terpilih.nama}.
            </p>
          )}
        </aside>
      </div>
    </main>
  );
}
