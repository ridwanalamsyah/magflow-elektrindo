"use client";

import { useEffect, useState } from "react";
import { bacaState23, ubahState23, type StateFase23 } from "@/lib/fase23/store";

/** Layar W-SDM (Pelatihan & jadwal sertifikasi otomatis, kinerja, tenaga harian) — hal-28. */
export default function HalamanPengembangan() {
  const [state, setState] = useState<StateFase23 | null>(null);
  const [tab, setTab] = useState<"latih" | "kinerja" | "harian">("latih");
  const [terpilihId, setTerpilihId] = useState("tr-1");
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaState23());
    muat();
    window.addEventListener("magflow-sync-fase23", muat);
    return () => window.removeEventListener("magflow-sync-fase23", muat);
  }, []);

  if (!state) return null;

  const terpilih = state.pelatihan.find((t) => t.id === terpilihId) ?? state.pelatihan[0];

  function daftarkan() {
    setState(
      ubahState23((s) => ({
        ...s,
        pelatihan: s.pelatihan.map((p) =>
          p.id === terpilih.id ? { ...p, status: "Dijadwalkan" } : p,
        ),
      })),
    );
    setPesan(`Peserta (${terpilih.peserta}) didaftarkan untuk ${terpilih.nama}.`);
  }

  return (
    <main className="space-y-5">
      <div>
        <h1 className="text-judul font-semibold text-teks">Pengembangan karyawan</h1>
        <p className="text-label text-samar">
          Pelatihan, jadwal sertifikasi (otomatis masuk jika habis &lt; 30 hari), penilaian kinerja,
          dan tenaga harian.
        </p>
      </div>

      <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
        {(
          [
            ["latih", "Pelatihan"],
            ["kinerja", "Kinerja"],
            ["harian", "Tenaga harian"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
              tab === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {pesan && (
        <div role="status" className="rounded-daftar bg-[#E8F5EC] px-4 py-2.5 text-label text-baik">
          {pesan}
        </div>
      )}

      {tab === "latih" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="kartu overflow-x-auto lg:col-span-8">
            <table className="w-full text-left text-label">
              <thead className="border-b border-garis text-samar">
                <tr>
                  <th className="px-4 py-3 font-medium">Pelatihan</th>
                  <th className="px-4 py-3 font-medium">Peserta</th>
                  <th className="px-4 py-3 font-medium">Jadwal</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {state.pelatihan.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setTerpilihId(p.id)}
                    className={`cursor-pointer ${p.id === terpilih.id ? "bg-aksen/6" : "hover:bg-latar/60"}`}
                  >
                    <td className="px-4 py-3.5 text-isi font-semibold text-teks">{p.nama}</td>
                    <td className="px-4 py-3.5 text-teks-2">{p.peserta}</td>
                    <td className="px-4 py-3.5 text-teks-2">{p.jadwal}</td>
                    <td className="px-4 py-3.5">
                      <span className={p.status === "Selesai" ? "font-medium text-baik" : "font-medium text-peringatan"}>
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <aside className="kartu h-fit space-y-4 p-5 lg:col-span-4">
            <div>
              <p className="text-label text-samar">Pelatihan</p>
              <h2 className="text-[20px] font-semibold text-teks">{terpilih.nama}</h2>
            </div>
            <div className="space-y-1.5 text-label">
              <div className="flex justify-between"><span className="text-samar">Peserta</span><span className="font-medium text-teks">{terpilih.peserta}</span></div>
              <div className="flex justify-between"><span className="text-samar">Jadwal</span><span className="text-teks">{terpilih.jadwal}</span></div>
              <div className="flex justify-between"><span className="text-samar">Biaya</span><span className="text-teks">{terpilih.biaya}</span></div>
            </div>
            <p className="text-label text-teks-2">{terpilih.catatan}</p>
            <button type="button" onClick={daftarkan} className="tombol tombol-utama w-full">
              Daftarkan peserta
            </button>
          </aside>
        </div>
      ) : tab === "kinerja" ? (
        <section className="kartu divide-y divide-garis text-label">
          {[
            { n: "Andi Saputra — Skor Q4: 92/100", k: "Ketepatan absen 98%, laporan harian 100%, nol pelanggaran K3." },
            { n: "Hendra Wijaya — Skor Q4: 95/100", k: "Pemeriksaan laporan tim tepat waktu, progres GI Sukarame sesuai target." },
          ].map((r) => (
            <div key={r.n} className="p-4">
              <p className="text-isi font-semibold text-teks">{r.n}</p>
              <p className="text-teks-2">{r.k}</p>
            </div>
          ))}
        </section>
      ) : (
        <section className="kartu divide-y divide-garis text-label">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-isi font-semibold text-teks">
              Pelamar tenaga harian per proyek (dari halaman /karier)
            </span>
            <a href="/karier" className="font-medium text-aksen hover:underline">
              Buka halaman karier →
            </a>
          </div>
          {state.lamaranHarian.map((lam) => (
            <div key={lam.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
              <div>
                <p className="text-isi font-semibold text-teks">
                  {lam.nama} <span className="font-normal text-samar">· {lam.posisi}</span>
                </p>
                <p className="text-teks-2">
                  {lam.noHp} · {lam.domisili} · {lam.pengalaman}
                </p>
                <p className="text-[12px] text-samar">
                  {lam.punyaAk3 ? "Sertifikat AK3 aktif" : "Belum punya AK3"} · Melamar {lam.tanggal}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {lam.status === "Diterima" ? (
                  <span className="font-medium text-baik">Diterima</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setState(
                        ubahState23((s) => ({
                          ...s,
                          lamaranHarian: s.lamaranHarian.map((x) =>
                            x.id === lam.id ? { ...x, status: "Diterima" } : x,
                          ),
                        })),
                      );
                      setPesan(`${lam.nama} diterima sebagai tenaga harian proyek (${lam.posisi}).`);
                    }}
                    className="rounded-tombol bg-aksen px-3 py-1.5 text-[12px] font-medium text-white"
                  >
                    Terima ke proyek
                  </button>
                )}
              </div>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
