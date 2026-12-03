"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { bacaState23, type StateFase23 } from "@/lib/fase23/store";

/**
 * Modul K3 Web Kantor (W-K3 hal-38 & W-K3Stat hal-39):
 * - Laporan kecelakaan ke Disnaker terisi dari insiden + hitung mundur live 2 x 24 jam!
 * - Statistik K3, APD per orang, dan Audit SMK3 & ISO 45001 (bukti terisi dari inspeksi & TBM).
 */
function IsiK3Kantor() {
  const params = useSearchParams();
  const modeStat = params.get("tab") === "statistik";

  const [state, setState] = useState<StateFase23 | null>(null);
  const [sisaMenit, setSisaMenit] = useState(30 * 60 + 52);
  const [subStat, setSubStat] = useState<"stat" | "apd" | "audit">("stat");
  const [dibuat, setDibuat] = useState(false);

  useEffect(() => {
    const muat = () => setState(bacaState23());
    muat();
    const t = setInterval(() => setSisaMenit((m) => Math.max(0, m - 1)), 60000);
    window.addEventListener("magflow-sync-fase23", muat);
    return () => {
      clearInterval(t);
      window.removeEventListener("magflow-sync-fase23", muat);
    };
  }, []);

  if (!state) return null;

  const jamSisa = Math.floor(sisaMenit / 60);
  const menitSisa = sisaMenit % 60;

  return (
    <main className="space-y-5">
      {!modeStat ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div>
              <h1 className="text-judul font-semibold text-teks">Laporan kecelakaan kerja</h1>
              <p className="text-label text-samar">
                Kejadian di GI 150 kV Sukarame, Senin 30 November 14.20. Wajib dilaporkan ke Disnaker
                paling lambat 2 × 24 jam.
              </p>
            </div>

            <section className="kartu space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-isi font-semibold text-teks">Isi laporan</h2>
                <span className="text-[12px] text-samar">Diambil dari laporan insiden di HP, bisa diubah</span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 text-label">
                <div>
                  <label className="mb-1 block text-samar">Korban</label>
                  <input defaultValue="Fikri Ramadhan, helper, 24 tahun" className="h-11 w-full rounded-tombol border border-garis px-3 text-isi" />
                </div>
                <div>
                  <label className="mb-1 block text-samar">Jenis cedera</label>
                  <input defaultValue="Luka sobek telapak tangan kiri, 4 jahitan" className="h-11 w-full rounded-tombol border border-garis px-3 text-isi" />
                </div>
                <div>
                  <label className="mb-1 block text-samar">Tempat</label>
                  <input defaultValue="Bay trafo 2, area panel proteksi" className="h-11 w-full rounded-tombol border border-garis px-3 text-isi" />
                </div>
                <div>
                  <label className="mb-1 block text-samar">Hari kerja hilang</label>
                  <input defaultValue="2 hari" className="h-11 w-full rounded-tombol border border-garis px-3 text-isi" />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-label text-samar">Kronologi</label>
                <textarea
                  rows={3}
                  defaultValue="Saat menarik kabel kontrol ke panel proteksi, tangan kiri tergores tepi pelat besi panel yang belum diberi pelindung. Korban memakai sarung tangan katun, bukan sarung tangan kerja kulit. Pertolongan pertama oleh HSE, lalu dibawa ke RS Bumi Waras."
                  className="w-full rounded-daftar border border-garis p-3 text-isi"
                />
              </div>

              <div>
                <label className="mb-1 block text-label text-samar">Tindakan perbaikan</label>
                <textarea
                  rows={2}
                  defaultValue="Tepi pelat diberi karet pelindung. Sarung tangan kulit wajib untuk penarikan kabel, masuk daftar APD di TBM."
                  className="w-full rounded-daftar border border-garis p-3 text-isi"
                />
              </div>
            </section>

            <section className="kartu divide-y divide-garis text-label">
              <div className="px-4 py-3 text-isi font-semibold text-teks">Lampiran otomatis</div>
              {[
                { n: "Foto lokasi kejadian", k: "3 foto dari HP Siti, 30 Nov 14.31", v: "3 foto" },
                { n: "Surat keterangan dokter", k: "RS Bumi Waras", v: "PDF" },
                { n: "Daftar hadir TBM pagi itu", k: "12 orang, topik penarikan kabel", v: "PDF" },
                { n: "Kartu BPJS Ketenagakerjaan korban", k: "Untuk klaim JKK", v: "Terlampir" },
              ].map((l) => (
                <div key={l.n} className="flex items-center justify-between px-4 py-3">
                  <div><p className="font-medium text-teks">{l.n}</p><p className="text-[11px] text-samar">{l.k}</p></div>
                  <span className="text-samar">{l.v}</span>
                </div>
              ))}
            </section>
          </div>

          {/* Hitung mundur 2 x 24 jam */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="kartu space-y-3 p-5">
              <p className="text-label text-samar">Sisa waktu lapor (batas 2 × 24 jam)</p>
              <p className="text-[28px] font-semibold text-teks tabular-nums">
                {jamSisa} jam {menitSisa} menit
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-latar">
                <div className="h-full bg-aksen" style={{ width: `${(sisaMenit / (48 * 60)) * 100}%` }} />
              </div>
              <p className="text-[12px] text-samar">Batas Rabu 2 Desember 14.20.</p>
              <button
                type="button"
                onClick={() => setDibuat(true)}
                className="tombol tombol-utama w-full"
              >
                {dibuat ? "Formulir Disnaker siap diunduh" : "Buat formulir laporan"}
              </button>
            </div>

            <div className="kartu space-y-2.5 p-5 text-label">
              <p className="text-samar">Disetujui untuk dikirim</p>
              <div className="flex justify-between">
                <div><p className="font-semibold text-teks">Siti Rahma, HSE</p><p className="text-[11px] text-samar">Menyusun</p></div>
                <span className="font-medium text-baik">Selesai</span>
              </div>
              <div className="flex justify-between">
                <div><p className="font-semibold text-teks">Agus Prasetyo, PM</p><p className="text-[11px] text-samar">Persetujuan</p></div>
                <span className="text-samar">{dibuat ? "Diminta" : "Belum diminta"}</span>
              </div>
            </div>
          </aside>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <h1 className="text-judul font-semibold text-teks">Statistik K3</h1>
            <p className="text-label text-samar">Angka K3 perusahaan, APD per orang, dan kesiapan audit SMK3 / ISO 45001.</p>
          </div>

          <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
            {(
              [
                ["stat", "Statistik"],
                ["apd", "APD"],
                ["audit", "Audit SMK3 & ISO 45001"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubStat(id)}
                className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
                  subStat === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="kartu grid grid-cols-2 divide-x divide-garis sm:grid-cols-4">
            <div className="p-4"><p className="text-[12px] text-samar">Hari tanpa kecelakaan hilang waktu</p><p className="mt-1 text-[26px] font-semibold text-teks">214</p></div>
            <div className="p-4"><p className="text-[12px] text-samar">LTIFR 2026</p><p className="mt-1 text-[26px] font-semibold text-teks">0,00</p></div>
            <div className="p-4"><p className="text-[12px] text-samar">Nyaris celaka November</p><p className="mt-1 text-[26px] font-semibold text-teks">2</p></div>
            <div className="p-4"><p className="text-[12px] text-samar">TBM terlaksana</p><p className="mt-1 text-[26px] font-semibold text-teks">21 dari 22</p></div>
          </div>

          <section className="kartu divide-y divide-garis text-label">
            {(subStat === "stat"
              ? [
                  { a: "November 2026", b: "8.640 jam kerja · 2 nyaris celaka, 1 luka ringan", c: "Aman" },
                  { a: "Oktober 2026", b: "8.920 jam kerja · 1 nyaris celaka", c: "Aman" },
                  { a: "September 2026", b: "8.410 jam kerja · Tidak ada kejadian", c: "Aman" },
                ]
              : subStat === "apd"
                ? [
                    { a: "Kepatuhan cek 4 APD saat absen", b: "99,4% absen terverifikasi lengkap (helm, rompi, sepatu, sarung tangan)", c: "Lengkap" },
                  ]
                : [
                    { a: "Bukti rapat pagi (TBM) & daftar hadir", b: "Otomatis terisi dari laporan rapat pagi (TBM) tim lapangan", c: "Siap audit" },
                    { a: "Bukti inspeksi K3 mingguan", b: `Otomatis terisi dari inspeksi mingguan (${state.inspeksiK3Terakhir.tanggal}: ${state.inspeksiK3Terakhir.lulus}/${state.inspeksiK3Terakhir.total} butir)`, c: "Siap audit" },
                    { a: "Catatan limbah B3 & manifest", b: "Oli trafo bekas & majun tercatat di TPS B3", c: "Siap audit" },
                  ]
            ).map((r) => (
              <div key={r.a} className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div><p className="text-isi font-semibold text-teks">{r.a}</p><p className="text-samar">{r.b}</p></div>
                <span className="font-medium text-baik">{r.c}</span>
              </div>
            ))}
          </section>
        </div>
      )}
    </main>
  );
}

export default function HalamanK3Kantor() {
  return (
    <Suspense fallback={<div className="garis-memuat h-1 w-32 rounded-full" />}>
      <IsiK3Kantor />
    </Suspense>
  );
}
