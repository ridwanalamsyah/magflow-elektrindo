"use client";

import { useState } from "react";
import Link from "next/link";
import { ubahState23 } from "@/lib/fase23/store";

const BUTIR = [
  "Pagar dan rambu tegangan tinggi lengkap",
  "APAR terisi dan belum kedaluwarsa",
  "Kotak P3K lengkap",
  "Jalur evakuasi tidak terhalang",
  "Kabel sementara tidak melintang jalan",
  "Tangga dan perancah diberi tag",
];

/** Layar M-Inspeksi (Inspeksi K3, tamu, dan limbah B3) mengikuti kanvas hal-08. */
export default function HalamanInspeksi() {
  const [tab, setTab] = useState<"inspeksi" | "tamu" | "b3">("inspeksi");
  const [cek, setCek] = useState([true, true, false, true, false, true]);
  const [tamuNama, setTamuNama] = useState("");
  const [tamuList, setTamuList] = useState([
    { nama: "Ir. Bayu Setiawan", instansi: "PLN UPT", jam: "08.10 WIB", induksi: true },
  ]);
  const [pesan, setPesan] = useState<string | null>(null);

  const jumlahOk = cek.filter(Boolean).length;

  function simpanInspeksi() {
    const tidakOk = BUTIR.filter((_, i) => !cek[i]);
    ubahState23((s) => ({
      ...s,
      inspeksiK3Terakhir: { tanggal: "Hari ini", lulus: jumlahOk, total: BUTIR.length },
      temuan: [
        ...tidakOk.map((b, i) => ({
          id: `tm-k3-${Date.now()}-${i}`,
          nomor: `K3-${Math.floor(100 + Math.random() * 899)}`,
          kategori: "hambatan" as const,
          judul: `Temuan inspeksi K3: ${b}`,
          bay: "Switchyard",
          penanggungJawab: "Siti Rahma (HSE)",
          batasWaktu: "3 Des 2026",
          status: "Terbuka" as const,
        })),
        ...s.temuan,
      ],
    }));
    setPesan(
      tidakOk.length > 0
        ? `Inspeksi tersimpan (${jumlahOk}/6). ${tidakOk.length} butir tidak dicentang otomatis masuk daftar temuan & bukti audit SMK3.`
        : "Inspeksi tersimpan 6/6 dan masuk daftar bukti audit SMK3.",
    );
  }

  return (
    <main className="min-h-dvh bg-latar pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center justify-between border-b border-garis bg-kartu px-2 pr-4">
        <div className="flex items-center gap-1">
          <Link href="/k3" className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar">
            ‹
          </Link>
          <h1 className="text-isi font-medium text-teks">Inspeksi K3</h1>
        </div>
        <span className="text-label text-samar">Siti, HSE</span>
      </header>

      <div className="space-y-4 px-4 pt-4">
        <div>
          <h2 className="text-judul font-semibold text-teks">Inspeksi K3</h2>
          <p className="text-label text-samar">Inspeksi mingguan, tamu, dan limbah B3 di site.</p>
        </div>

        <div className="grid grid-cols-3 rounded-daftar bg-[#E4E4E7]/80 p-1">
          {(
            [
              ["inspeksi", "Inspeksi"],
              ["tamu", "Tamu"],
              ["b3", "Limbah B3"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[38px] rounded-[9px] text-label font-medium ${
                tab === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {pesan && (
          <div role="status" className="rounded-daftar bg-[#E8F5EC] p-3.5 text-label text-baik">
            {pesan}
          </div>
        )}

        {tab === "inspeksi" && (
          <>
            <div className="daftar">
              {BUTIR.map((b, i) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setCek((p) => p.map((v, idx) => (idx === i ? !v : v)))}
                  className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
                >
                  <span className="text-isi text-teks">{b}</span>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                      cek[i] ? "border-aksen bg-aksen text-white" : "border-garis"
                    }`}
                  >
                    {cek[i] ? "✓" : ""}
                  </span>
                </button>
              ))}
            </div>
            <p className="px-1 text-[12px] text-samar">
              {jumlahOk} dari {BUTIR.length} sudah dicentang. Butir yang tidak dicentang otomatis
              jadi temuan tindak lanjut.
            </p>
            <button type="button" onClick={simpanInspeksi} className="tombol tombol-utama w-full">
              Simpan inspeksi K3
            </button>
          </>
        )}

        {tab === "tamu" && (
          <div className="space-y-3">
            <div className="kartu flex gap-2 p-3">
              <input
                type="text"
                placeholder="Nama tamu / pengawas"
                value={tamuNama}
                onChange={(e) => setTamuNama(e.target.value)}
                className="h-11 flex-1 rounded-tombol border border-garis px-3 text-isi"
              />
              <button
                type="button"
                onClick={() => {
                  if (!tamuNama.trim()) return;
                  setTamuList((l) => [
                    { nama: tamuNama.trim(), instansi: "Tamu proyek", jam: "Baru saja", induksi: true },
                    ...l,
                  ]);
                  setTamuNama("");
                }}
                className="tombol tombol-utama"
              >
                Catat
              </button>
            </div>
            <div className="daftar">
              {tamuList.map((t) => (
                <div key={t.nama + t.jam} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-isi font-medium text-teks">{t.nama}</p>
                    <p className="text-[12px] text-samar">
                      {t.instansi} · Masuk {t.jam}
                    </p>
                  </div>
                  <span className="text-label font-medium text-baik">Induksi OK</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "b3" && (
          <div className="daftar">
            <div className="flex items-center justify-between px-4 py-3.5">
              <div>
                <p className="text-isi font-medium text-teks">Oli trafo bekas (drum 200 L)</p>
                <p className="text-[12px] text-samar">TPS B3 sementara · manifest PT Pengolah B3</p>
              </div>
              <span className="text-label font-medium text-baik">Tercatat</span>
            </div>
            <div className="flex items-center justify-between px-4 py-3.5">
              <div>
                <p className="text-isi font-medium text-teks">Majun & sarung tangan terkontaminasi</p>
                <p className="text-[12px] text-samar">2 karung · jadwal angkut 10 Des</p>
              </div>
              <span className="text-label font-medium text-peringatan">Siap angkut</span>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
