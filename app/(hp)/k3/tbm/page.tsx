"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { bacaStateFase1, ubahStateFase1, type StateFase1 } from "@/lib/fase1/store";

const AKUN_SEKARANG_ID = "00000000-0000-0000-0000-000000000005"; // Andi Saputra

/**
 * Layar M-TBM (Toolbox meeting, PTW, LOTO) mengikuti kanvas hal-03:
 * - Peserta yang belum absen tidak bisa dicentang (PRD 1.4).
 * - Izin kerja & LOTO: hanya pemasang gembok yang bisa menandai dicabut.
 */
export default function HalamanTbm() {
  const [state, setState] = useState<StateFase1 | null>(null);
  const [topik, setTopik] = useState("Bahaya tegangan induksi saat uji bay 2");
  const [hadirIds, setHadirIds] = useState<string[]>([
    "p1",
    "p2",
    "p3",
    "p4",
    "p5",
    "p6",
    "p7",
    "p8",
    "p9",
    "p10",
  ]);
  const [fotoNama, setFotoNama] = useState("Foto TBM 07.30, GI 150 kV Sukarame");
  const [simulasiPenggunaLain, setSimulasiPenggunaLain] = useState(false);
  const [pesan, setPesan] = useState<{ teks: string; jenis: "baik" | "bahaya" } | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaStateFase1());
    muat();
    window.addEventListener("magflow-sync-fase1", muat);
    return () => window.removeEventListener("magflow-sync-fase1", muat);
  }, []);

  if (!state) return null;

  const peserta = state.pesertaSite;
  const jumlahAbsen = peserta.filter((p) => p.sudahAbsen).length;
  const loto = state.loto;
  const idAktif = simulasiPenggunaLain ? "emp-hendra" : AKUN_SEKARANG_ID;
  const adalahPemasang = loto.pemasangId === idAktif;

  function togglePeserta(id: string, sudahAbsen: boolean) {
    if (!sudahAbsen) {
      setPesan({
        teks: "Peserta yang belum absen tidak bisa dicentang di daftar hadir TBM.",
        jenis: "bahaya",
      });
      return;
    }
    setPesan(null);
    setHadirIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function toggleLoto() {
    setPesan(null);
    if (loto.status === "aktif") {
      // PRD 1.4: Hanya pemasang gembok yang bisa menandai dicabut!
      if (!adalahPemasang) {
        setPesan({
          teks: `Hanya pemasang gembok (${loto.pemasangNama}) yang bisa menandai LOTO dicabut.`,
          jenis: "bahaya",
        });
        return;
      }
      const jam = new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
      }).format(new Date());
      const baru = ubahStateFase1((s) => ({
        ...s,
        loto: { ...s.loto, status: "dicabut", dicabutPada: `${jam} WIB` },
        riwayatAudit: [
          { id: `au-${Date.now()}`, judul: `Gembok LOTO ${s.loto.nomorIzin} dicabut oleh ${s.loto.pemasangNama}`, waktu: `Hari ini ${jam}` },
          ...s.riwayatAudit,
        ],
      }));
      setState(baru);
      setPesan({ teks: "Gembok LOTO ditandai dicabut oleh pemasang.", jenis: "baik" });
    } else {
      const jam = new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
      }).format(new Date());
      const baru = ubahStateFase1((s) => ({
        ...s,
        loto: {
          ...s.loto,
          pemasangId: idAktif,
          pemasangNama: simulasiPenggunaLain ? "Hendra Wijaya" : "Andi Saputra",
          terpasangSejak: `${jam} WIB`,
          status: "aktif",
          dicabutPada: undefined,
        },
      }));
      setState(baru);
      setPesan({ teks: "Gembok LOTO dipasang dan tercatat.", jenis: "baik" });
    }
  }

  function togglePembumian() {
    const baru = ubahStateFase1((s) => ({
      ...s,
      loto: { ...s.loto, pembumianTerpasang: !s.loto.pembumianTerpasang },
    }));
    setState(baru);
  }

  function simpanTbm() {
    const baru = ubahStateFase1((s) => ({
      ...s,
      tbmHariIniTersimpan: true,
      notifikasi: s.notifikasi.map((n) => (n.id === "n-1" ? { ...n, dibaca: true } : n)),
      riwayatAudit: [
        {
          id: `au-${Date.now()}`,
          judul: `TBM disimpan (${hadirIds.length} peserta, ${s.loto.nomorIzin})`,
          waktu: "Baru saja",
        },
        ...s.riwayatAudit,
      ],
    }));
    setState(baru);
    setPesan({
      teks: `TBM tersimpan dengan ${hadirIds.length} peserta hadir dan izin kerja ${loto.nomorIzin}.`,
      jenis: "baik",
    });
  }

  return (
    <main className="min-h-dvh bg-latar pb-8">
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
          <h1 className="text-isi font-medium text-teks">Toolbox meeting</h1>
        </div>
        <span className="text-label text-samar">HSE / Site lead</span>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {pesan && (
          <div
            role="status"
            className={`rounded-daftar border px-3.5 py-2.5 text-label ${
              pesan.jenis === "bahaya"
                ? "border-bahaya/30 bg-[#FEF2F2] text-bahaya"
                : "border-baik/25 bg-[#E8F5EC] text-baik"
            }`}
          >
            {pesan.teks}
          </div>
        )}

        {/* Foto TBM */}
        <label className="relative flex h-36 cursor-pointer flex-col justify-end overflow-hidden rounded-kartu bg-pita p-3.5 text-white">
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setFotoNama(`Foto TBM diunggah: ${f.name}`);
            }}
          />
          <span className="text-[12px] text-white/75">Ketuk untuk ambil foto rapat pagi</span>
          <span className="text-label font-medium text-white">{fotoNama}</span>
        </label>

        {/* Topik */}
        <section className="space-y-1.5">
          <label htmlFor="topik-tbm" className="block px-1 text-label text-samar">
            Topik
          </label>
          <input
            id="topik-tbm"
            type="text"
            value={topik}
            onChange={(e) => setTopik(e.target.value)}
            className="h-12 w-full rounded-daftar border border-garis bg-kartu px-3.5 text-isi text-teks focus:border-aksen focus:outline-none"
          />
        </section>

        {/* Peserta hadir (yang belum absen terkunci tidak bisa dicentang) */}
        <section className="kartu space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-isi font-semibold text-teks">Peserta hadir</h2>
            <span className="text-label font-medium text-baik">
              {hadirIds.length} dari {jumlahAbsen} absen
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {peserta.map((p) => {
              const dicentang = hadirIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePeserta(p.id, p.sudahAbsen)}
                  className={`min-h-[38px] rounded-tombol border px-3 text-label font-medium transition-colors ${
                    !p.sudahAbsen
                      ? "cursor-not-allowed border-garis bg-latar text-samar line-through opacity-60"
                      : dicentang
                        ? "border-baik/40 bg-[#E8F5EC] text-baik"
                        : "border-garis bg-kartu text-teks-2"
                  }`}
                >
                  {p.namaPendek}
                </button>
              );
            })}
          </div>
          <p className="text-[12px] text-samar">
            Ketuk nama untuk menandai hadir. Peserta yang belum absen (dicoret) tidak bisa
            dicentang.
          </p>
        </section>

        {/* Izin kerja & LOTO (hal-03) */}
        <section className="daftar">
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="text-isi text-teks-2">Nomor izin kerja</span>
            <span className="text-isi font-semibold text-teks">{loto.nomorIzin}</span>
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div>
              <p className="text-isi font-medium text-teks">{loto.jenis}</p>
              <p className="text-[12px] text-samar">
                {loto.status === "aktif"
                  ? `Dipasang ${loto.pemasangNama} (${loto.terpasangSejak}) · hanya pemasang yang bisa mencabut`
                  : `Dicabut ${loto.dicabutPada ?? "tadi"} oleh ${loto.pemasangNama}`}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={loto.status === "aktif"}
              onClick={toggleLoto}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                loto.status === "aktif" ? "bg-aksen" : "bg-garis"
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white transition-transform ${
                  loto.status === "aktif" ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <span className="text-isi text-teks">Pembumian sementara terpasang</span>
            <button
              type="button"
              role="switch"
              aria-checked={loto.pembumianTerpasang}
              onClick={togglePembumian}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                loto.pembumianTerpasang ? "bg-aksen" : "bg-garis"
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white transition-transform ${
                  loto.pembumianTerpasang ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </section>

        {/* Uji aturan LOTO pemasang */}
        <label className="flex min-h-ketuk cursor-pointer items-center gap-2.5 px-1 text-label text-samar">
          <input
            type="checkbox"
            checked={simulasiPenggunaLain}
            onChange={(e) => setSimulasiPenggunaLain(e.target.checked)}
            className="h-4 w-4 accent-[#15499A]"
          />
          <span>Simulasi masuk sebagai orang lain (untuk uji blokir cabut LOTO)</span>
        </label>

        <button type="button" onClick={simpanTbm} className="tombol tombol-utama w-full">
          Simpan TBM dan izin kerja
        </button>
      </div>
    </main>
  );
}
