"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { bacaStateFase1, ubahStateFase1, type StateFase1 } from "@/lib/fase1/store";
import { kirimMutasiDb } from "@/lib/db-mutasi";

type JenisTab = "izin" | "cuti" | "lembur" | "sppd";

const JAM_PILIHAN = [
  "16.30",
  "17.00",
  "17.30",
  "18.00",
  "18.30",
  "19.00",
  "19.30",
  "20.00",
  "20.30",
  "21.00",
  "21.30",
  "22.00",
];

function keMenit(jam: string): number {
  const [h, m] = jam.split(".").map(Number);
  return h * 60 + m;
}

/** Layar M-Pengajuan (Izin, cuti, lembur, SPPD) mengikuti kanvas hal-04. */
export default function HalamanPengajuan() {
  const [state, setState] = useState<StateFase1 | null>(null);
  const [tab, setTab] = useState<JenisTab>("lembur");
  const [mulaiJam, setMulaiJam] = useState("16.30");
  const [selesaiJam, setSelesaiJam] = useState("20.00");
  const [tanggalMulai, setTanggalMulai] = useState("2026-12-08");
  const [tanggalSelesai, setTanggalSelesai] = useState("2026-12-09");
  const [tujuanSppd, setTujuanSppd] = useState("GITET 275 kV Lampung");
  const [alasan, setAlasan] = useState(
    "Uji rasio belitan belum selesai, padam hanya sampai besok pagi.",
  );
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaStateFase1());
    muat();
    window.addEventListener("magflow-sync-fase1", muat);
    return () => window.removeEventListener("magflow-sync-fase1", muat);
  }, []);

  const totalMenitLembur = useMemo(
    () => Math.max(0, keMenit(selesaiJam) - keMenit(mulaiJam)),
    [mulaiJam, selesaiJam],
  );
  const jamLemburTeks = `${Math.floor(totalMenitLembur / 60)} jam${
    totalMenitLembur % 60 ? ` ${totalMenitLembur % 60} menit` : ""
  }`;

  if (!state) return null;

  function handleAjukan(e: React.FormEvent) {
    e.preventDefault();
    if (!alasan.trim()) return;

    const ringkasan =
      tab === "lembur"
        ? `Lembur hari ini`
        : tab === "cuti"
          ? `Cuti ${tanggalMulai} s.d. ${tanggalSelesai}`
          : tab === "sppd"
            ? `SPPD ${tujuanSppd}`
            : `Izin ${tanggalMulai}`;

    const detail =
      tab === "lembur"
        ? `${jamLemburTeks}, ${alasan.slice(0, 42)}`
        : alasan.slice(0, 56);

    const baru = ubahStateFase1((s) => ({
      ...s,
      pengajuan: [
        {
          id: `req-${Date.now()}`,
          employeeId: "00000000-0000-0000-0000-000000000005",
          namaPemohon: "Andi Saputra",
          jenis: tab,
          ringkasan,
          detail,
          alasan: alasan.trim(),
          jamLembur: tab === "lembur" ? Number((totalMenitLembur / 60).toFixed(2)) : undefined,
          status: "menunggu",
          labelStatus: tab === "sppd" ? "Menunggu HR" : "Menunggu PM",
          dibuatPada: "Hari ini",
        },
        ...s.pengajuan,
      ],
      persetujuan: [
        {
          id: `apr-${Date.now()}`,
          objek: "requests",
          kategori: tab.toUpperCase(),
          judul: `Andi Saputra mengajukan ${ringkasan.toLowerCase()}`,
          alasan: alasan.trim(),
          catatanTambahan:
            tab === "lembur"
              ? `Total ${jamLemburTeks}. Jam dibayar mengikuti absen pulang server.`
              : "Menunggu keputusan penyetuju.",
          site: "GI 150 kV Sukarame",
          status: "menunggu",
        },
        ...s.persetujuan,
      ],
    }));
    setState(baru);
    void kirimMutasiDb("pengajuan_buat", {
      jenis: tab,
      mulai: tab === "lembur" ? new Date().toISOString() : `${tanggalMulai}T08:00:00+07:00`,
      selesai: tab === "lembur" ? null : `${tanggalSelesai}T17:00:00+07:00`,
      jam: tab === "lembur" ? Number((totalMenitLembur / 60).toFixed(2)) : null,
      alasan: tab === "sppd" ? `[${tujuanSppd}] ${alasan.trim()}` : alasan.trim(),
    });
    setPesan(`Pengajuan ${tab} berhasil dikirim.`);
  }

  return (
    <main className="min-h-dvh bg-latar pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center justify-between border-b border-garis bg-kartu px-2 pr-4">
        <div className="flex items-center gap-1">
          <Link
            href="/beranda"
            aria-label="Kembali"
            className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar active:bg-latar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>
          <h1 className="text-isi font-medium text-teks">Pengajuan</h1>
        </div>
        <span className="text-label text-samar">Sisa cuti 8 hari</span>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Segmented control: Izin | Cuti | Lembur | SPPD */}
        <div className="grid grid-cols-4 rounded-daftar bg-[#E4E4E7]/80 p-1">
          {(
            [
              ["izin", "Izin"],
              ["cuti", "Cuti"],
              ["lembur", "Lembur"],
              ["sppd", "SPPD"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setPesan(null);
              }}
              className={`min-h-[40px] rounded-[9px] text-label font-medium ${
                tab === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {pesan && (
          <div role="status" className="rounded-daftar border border-baik/25 bg-[#E8F5EC] px-3.5 py-2.5 text-label text-baik">
            {pesan}
          </div>
        )}

        <form onSubmit={handleAjukan} className="space-y-4">
          {tab === "lembur" ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-label text-samar">Mulai</label>
                  <select
                    value={mulaiJam}
                    onChange={(e) => setMulaiJam(e.target.value)}
                    className="h-12 w-full rounded-tombol border border-garis bg-kartu px-3 text-isi text-teks"
                  >
                    {JAM_PILIHAN.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-label text-samar">Selesai</label>
                  <select
                    value={selesaiJam}
                    onChange={(e) => setSelesaiJam(e.target.value)}
                    className="h-12 w-full rounded-tombol border border-garis bg-kartu px-3 text-isi text-teks"
                  >
                    {JAM_PILIHAN.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-daftar bg-aksen/8 px-4 py-3.5">
                <span className="text-label text-teks-2">Total lembur</span>
                <span className="text-[22px] font-semibold text-aksen">{jamLemburTeks}</span>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              {tab === "sppd" && (
                <div className="space-y-1">
                  <label className="block text-label text-samar">Lokasi tujuan</label>
                  <input
                    type="text"
                    value={tujuanSppd}
                    onChange={(e) => setTujuanSppd(e.target.value)}
                    className="h-12 w-full rounded-tombol border border-garis bg-kartu px-3.5 text-isi"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-label text-samar">Mulai</label>
                  <input
                    type="date"
                    value={tanggalMulai}
                    onChange={(e) => setTanggalMulai(e.target.value)}
                    className="h-12 w-full rounded-tombol border border-garis bg-kartu px-3 text-isi"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-label text-samar">Selesai</label>
                  <input
                    type="date"
                    value={tanggalSelesai}
                    onChange={(e) => setTanggalSelesai(e.target.value)}
                    className="h-12 w-full rounded-tombol border border-garis bg-kartu px-3 text-isi"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="alasan-req" className="block px-1 text-label text-samar">
              Alasan
            </label>
            <textarea
              id="alasan-req"
              rows={3}
              required
              value={alasan}
              onChange={(e) => setAlasan(e.target.value)}
              className="w-full rounded-daftar border border-garis bg-kartu p-3.5 text-isi text-teks focus:border-aksen focus:outline-none"
            />
            {tab === "lembur" && (
              <p className="px-1 text-[12px] text-samar">
                Disetujui PM. Jam yang dibayar mengikuti catatan absen pulang.
              </p>
            )}
          </div>

          <button type="submit" className="tombol tombol-utama w-full">
            Ajukan {tab}
          </button>
        </form>

        {/* Riwayat pengajuan (hal-04) */}
        <section className="space-y-1.5 pt-2">
          <h2 className="px-1 text-label text-samar">Riwayat pengajuan</h2>
          <div className="daftar">
            {state.pengajuan.map((item) => (
              <div
                key={item.id}
                className="flex min-h-[58px] items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-isi font-semibold text-teks">{item.ringkasan}</p>
                  <p className="truncate text-label text-samar">{item.detail}</p>
                </div>
                <span
                  className={`shrink-0 text-label font-medium ${
                    item.status === "disetujui"
                      ? "text-baik"
                      : item.status === "ditolak"
                        ? "text-bahaya"
                        : "text-peringatan"
                  }`}
                >
                  {item.labelStatus}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
