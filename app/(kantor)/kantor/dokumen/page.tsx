"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { bacaState23, ubahState23, type StateFase23 } from "@/lib/fase23/store";

/**
 * Modul Dokumen (W-Dokumen hal-35, W-Legal hal-36, W-Template hal-37):
 * - Brankas dokumen dengan pengingat 60 hari sebelum habis
 * - Kontrak, nomor surat, SLO & NIDI
 * - Template form uji -> buat & terbitkan ke HP teknisi tanpa ubah kode!
 */
function IsiDokumen() {
  const params = useSearchParams();
  const tab = params.get("tab") ?? "brankas";

  const [state, setState] = useState<StateFase23 | null>(null);
  const [cari, setCari] = useState("");
  const [subLegal, setSubLegal] = useState<"kontrak" | "surat" | "slo">("kontrak");
  const [tplNama, setTplNama] = useState("");
  const [tplBatas, setTplBatas] = useState("1.0");
  const [tplNominal, setTplNominal] = useState("100");
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaState23());
    muat();
    window.addEventListener("magflow-sync-fase23", muat);
    return () => window.removeEventListener("magflow-sync-fase23", muat);
  }, []);

  if (!state) return null;

  function terbitkanTemplate(id: string) {
    setState(
      ubahState23((s) => ({
        ...s,
        templatesUji: s.templatesUji.map((t) => (t.id === id ? { ...t, status: "Aktif" } : t)),
      })),
    );
    setPesan("Template diterbitkan dan langsung tersedia di HP teknisi (/uji) tanpa ubah kode.");
  }

  function tambahTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!tplNama.trim()) return;
    setState(
      ubahState23((s) => ({
        ...s,
        templatesUji: [
          {
            id: `tpl-${Date.now()}`,
            nama: tplNama.trim(),
            kolomCount: 12,
            dipakai: 0,
            batasGalat: Number(tplBatas) || 1,
            rasioNominal: Number(tplNominal) || 100,
            satuan: "Unit uji",
            status: "Aktif",
          },
          ...s.templatesUji,
        ],
      })),
    );
    setPesan(`Template "${tplNama.trim()}" dibuat & langsung aktif di HP teknisi (/uji).`);
    setTplNama("");
  }

  return (
    <main className="space-y-5">
      {pesan && (
        <div role="status" className="rounded-daftar border border-baik/25 bg-[#E8F5EC] px-4 py-2.5 text-label text-baik">
          {pesan}
        </div>
      )}

      {/* 1. Brankas dokumen (W-Dokumen) */}
      {tab === "brankas" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-judul font-semibold text-teks">Brankas dokumen</h1>
              <p className="text-label text-samar">
                Dokumen perusahaan untuk tender dan audit. Pengingat otomatis dikirim 60 hari sebelum
                habis.
              </p>
            </div>
            <input
              type="search"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Cari dokumen..."
              className="h-11 w-64 rounded-tombol border border-garis bg-kartu px-3.5 text-isi"
            />
          </div>

          <section className="kartu overflow-x-auto">
            <table className="w-full text-left text-label">
              <thead className="border-b border-garis text-samar">
                <tr>
                  <th className="px-4 py-3 font-medium">Dokumen</th>
                  <th className="px-4 py-3 font-medium">Nomor</th>
                  <th className="px-4 py-3 font-medium">Berlaku sampai</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {state.dokumen
                  .filter(
                    (d) =>
                      !cari.trim() ||
                      `${d.nama} ${d.nomor} ${d.kategori}`.toLowerCase().includes(cari.toLowerCase()),
                  )
                  .map((d) => (
                    <tr key={d.id}>
                      <td className="px-4 py-3.5">
                        <p className="text-isi font-semibold text-teks">{d.nama}</p>
                        <p className="text-[11px] text-samar">{d.kategori}</p>
                      </td>
                      <td className="px-4 py-3.5 text-teks-2">{d.nomor}</td>
                      <td
                        className={`px-4 py-3.5 font-medium ${
                          d.status === "lewat"
                            ? "text-bahaya"
                            : d.status === "peringatan"
                              ? "text-peringatan"
                              : "text-teks-2"
                        }`}
                      >
                        {d.berlakuTeks}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setPesan(
                              d.status === "aman"
                                ? `Mengunduh salinan ${d.nama}.`
                                : `Tugas perpanjangan ${d.nama} ditambahkan ke antrean HR.`,
                            )
                          }
                          className="rounded-tombol border border-garis px-3 py-1.5 text-[12px] font-medium text-teks hover:bg-latar"
                        >
                          {d.status === "aman" ? "Unduh" : "Perpanjang"}
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* 2. Kontrak, nomor surat, SLO & NIDI (W-Legal) */}
      {tab === "legal" && (
        <div className="space-y-4">
          <h1 className="text-judul font-semibold text-teks">Kontrak dan surat</h1>
          <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
            {(
              [
                ["kontrak", "Kontrak"],
                ["surat", "Nomor surat"],
                ["slo", "SLO dan NIDI"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubLegal(id)}
                className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
                  subLegal === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <section className="kartu divide-y divide-garis text-label">
            {(subLegal === "kontrak"
              ? [
                  { n: "GI 150 kV Sukarame · Rp4,25 M", k: "Adendum 1: tambahan uji SCADA Rp180 jt, waktu tetap.", s: "Aktif" },
                  { n: "PLTS atap Cikupa · Rp5,7 M", k: "Menunggu tanda tangan elektronik klien.", s: "Menunggu TTD" },
                  { n: "Pemeliharaan Bekaert 5 tahun · Rp9,5 M", k: "2 adendum tercatat.", s: "Aktif" },
                ]
              : subLegal === "surat"
                ? [
                    { n: "0412/MEP/EXT/XII/2026", k: "Undangan saksi PLN UPT uji proteksi bay 3", s: "Terbit" },
                    { n: "0411/MEP/EXT/XII/2026", k: "Pengajuan izin padam UP2B nomor 1187", s: "Terbit" },
                  ]
                : [
                    { n: "NIDI & SLO PLTS 500 kWp — PT Garmen Cikarang", k: "Pengajuan DJK ESDM tahap verifikasi lapangan.", s: "Proses" },
                  ]
            ).map((r) => (
              <div key={r.n} className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div>
                  <p className="text-isi font-semibold text-teks">{r.n}</p>
                  <p className="text-teks-2">{r.k}</p>
                </div>
                <span className="font-medium text-aksen">{r.s}</span>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* 3. Template form uji (W-Template — terbit tanpa ubah kode!) */}
      {tab === "template" && (
        <div className="space-y-4">
          <div>
            <h1 className="text-judul font-semibold text-teks">Template form uji</h1>
            <p className="text-label text-samar">
              Form uji di HP teknisi (/uji) dibuat otomatis dari template ini tanpa ubah kode.
            </p>
          </div>

          <form onSubmit={tambahTemplate} className="kartu flex flex-wrap items-end gap-3 p-4">
            <div className="flex-1">
              <label className="mb-1 block text-label text-samar">Nama template baru</label>
              <input
                type="text"
                required
                value={tplNama}
                onChange={(e) => setTplNama(e.target.value)}
                placeholder="mis. Uji tahanan kontak PMT"
                className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
              />
            </div>
            <div className="w-36">
              <label className="mb-1 block text-label text-samar">Nilai nominal</label>
              <input
                type="number"
                value={tplNominal}
                onChange={(e) => setTplNominal(e.target.value)}
                className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
              />
            </div>
            <div className="w-36">
              <label className="mb-1 block text-label text-samar">Batas galat (%)</label>
              <input
                type="number"
                step="0.1"
                value={tplBatas}
                onChange={(e) => setTplBatas(e.target.value)}
                className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
              />
            </div>
            <button type="submit" className="tombol tombol-utama">
              Terbitkan ke HP teknisi
            </button>
          </form>

          <section className="kartu overflow-x-auto">
            <table className="w-full text-left text-label">
              <thead className="border-b border-garis text-samar">
                <tr>
                  <th className="px-4 py-3 font-medium">Template</th>
                  <th className="px-4 py-3 font-medium">Batas galat</th>
                  <th className="px-4 py-3 font-medium">Dipakai</th>
                  <th className="px-4 py-3 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {state.templatesUji.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3.5 text-isi font-semibold text-teks">{t.nama}</td>
                    <td className="px-4 py-3.5 text-teks-2">±{t.batasGalat}% ({t.satuan})</td>
                    <td className="px-4 py-3.5 text-teks-2">{t.dipakai} kali</td>
                    <td className="px-4 py-3.5 text-right">
                      {t.status === "Aktif" ? (
                        <span className="font-medium text-baik">Aktif di HP</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => terbitkanTemplate(t.id)}
                          className="rounded-tombol bg-aksen px-3 py-1.5 text-[12px] font-medium text-white"
                        >
                          Terbitkan
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </main>
  );
}

export default function HalamanDokumenKantor() {
  return (
    <Suspense fallback={<div className="garis-memuat h-1 w-32 rounded-full" />}>
      <IsiDokumen />
    </Suspense>
  );
}
