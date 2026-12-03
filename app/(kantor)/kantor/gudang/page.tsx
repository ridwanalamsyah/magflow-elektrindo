"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { bacaState23, ubahState23, type StateFase23 } from "@/lib/fase23/store";
import { formatRupiah } from "@/lib/format";
import { kirimMutasiDb } from "@/lib/db-mutasi";

/**
 * Modul Gudang & Pengadaan (W-Gudang hal-33 & W-Gudang2 hal-34):
 * - Alat uji & kalibrasi (lewat kalibrasi tidak boleh dipinjam)
 * - Material & mutasi antar proyek -> OTOMATIS buat Surat Jalan!
 * - PR & PO -> PO di atas Rp200 jt wajib persetujuan direktur!
 */
function IsiGudang() {
  const params = useSearchParams();
  const modeSurat = params.get("tab") === "surat";

  const [state, setState] = useState<StateFase23 | null>(null);
  const [sub, setSub] = useState<"alat" | "material" | "po" | "kendaraan">("alat");
  const [subSurat, setSubSurat] = useState<"sj" | "sewa">("sj");
  const [sewaKode, setSewaKode] = useState("MEP-AU-005");
  const [sewaPenyewa, setSewaPenyewa] = useState("");
  const [sewaHari, setSewaHari] = useState("5");
  const [mutasiTujuan, setMutasiTujuan] = useState("GI 150 kV Sukarame");
  const [mutasiIsi, setMutasiIsi] = useState("Kabel kontrol NYYHY 250 m, 40 skun");
  const [poVendor, setPoVendor] = useState("PT Kabel Nusantara");
  const [poNominal, setPoNominal] = useState("245000000");
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaState23());
    muat();
    window.addEventListener("magflow-sync-fase23", muat);
    return () => window.removeEventListener("magflow-sync-fase23", muat);
  }, []);

  if (!state) return null;

  function buatMutasi(e: React.FormEvent) {
    e.preventDefault();
    if (!mutasiIsi.trim()) return;
    const nomorSj = `SJ-2026-${Math.floor(120 + Math.random() * 800)}`;
    setState(
      ubahState23((s) => ({
        ...s,
        suratJalan: [
          { id: `sj-${Date.now()}`, nomor: nomorSj, tujuan: mutasiTujuan, isi: mutasiIsi.trim(), status: "Draf" },
          ...s.suratJalan,
        ],
      })),
    );
    void kirimMutasiDb("mutasi_surat_jalan", {
      nomor: nomorSj,
      tujuan: mutasiTujuan,
      isi: mutasiIsi.trim(),
    });
    setPesan(`Mutasi dicatat. Surat jalan ${nomorSj} otomatis dibuat di tab "Surat jalan dan sewa".`);
  }

  function buatPo(e: React.FormEvent) {
    e.preventDefault();
    const nom = Number(poNominal) || 0;
    const perluDir = nom > 200_000_000;
    const nomor = `PO-2026-${Math.floor(100 + Math.random() * 899)}`;
    setState(
      ubahState23((s) => ({
        ...s,
        purchaseOrders: [
          {
            id: `po-${Date.now()}`,
            nomor,
            vendor: poVendor,
            proyek: "GI 150 kV Sukarame",
            uraian: "Pengadaan material proyek",
            nominal: nom,
            perluDirektur: perluDir,
            status: perluDir ? "Menunggu direktur" : "Menunggu PM",
          },
          ...s.purchaseOrders,
        ],
        keputusanDirektur: perluDir
          ? [
              {
                id: `kd-po-${Date.now()}`,
                judul: `${nomor} ${poVendor}, ${formatRupiah(nom)}`,
                deskripsi: "Di atas batas Rp200 jt, wajib persetujuan direktur.",
                aksi: "Setujui",
                selesai: false,
              },
              ...s.keputusanDirektur,
            ]
          : s.keputusanDirektur,
      })),
    );
    void kirimMutasiDb("po_buat", {
      nomor,
      vendor: poVendor,
      proyek: "GI 150 kV Sukarame",
      uraian: "Pengadaan material proyek",
      nominal: nom,
    });
    setPesan(
      perluDir
        ? `${nomor} (${formatRupiah(nom)}) melebihi Rp200 jt — otomatis naik ke antrean persetujuan direktur.`
        : `${nomor} (${formatRupiah(nom)}) dikirim untuk persetujuan PM.`,
    );
  }

  return (
    <main className="space-y-5">
      {pesan && (
        <div role="status" className="rounded-daftar border border-baik/25 bg-[#E8F5EC] px-4 py-2.5 text-label text-baik">
          {pesan}
        </div>
      )}

      {!modeSurat ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-judul font-semibold text-teks">Gudang dan alat uji</h1>
            <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
              {(
                [
                  ["alat", "Alat uji"],
                  ["material", "Material & mutasi"],
                  ["po", "PR dan PO"],
                  ["kendaraan", "Kendaraan"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSub(id)}
                  className={`min-h-[36px] rounded-[7px] px-3.5 text-label font-medium ${
                    sub === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {sub === "alat" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-daftar border border-peringatan/25 bg-[#FFFBEB] px-4 py-3 text-label">
                <span>
                  <strong>Megger DLRO 200</strong> harus dikalibrasi dalam 24 hari, sedang dipakai di
                  Serpong sampai 10 Des.
                </span>
                <button
                  type="button"
                  onClick={() => setPesan("Kalibrasi Megger DLRO 200 dijadwalkan 11 Desember.")}
                  className="rounded-tombol bg-peringatan px-3.5 py-2 text-[12px] font-medium text-white"
                >
                  Jadwalkan kalibrasi 11 Des
                </button>
              </div>

              <section className="kartu overflow-x-auto">
                <table className="w-full text-left text-label">
                  <thead className="border-b border-garis text-samar">
                    <tr>
                      <th className="px-4 py-3 font-medium">Alat</th>
                      <th className="px-4 py-3 font-medium">Dipegang</th>
                      <th className="px-4 py-3 font-medium">Lokasi</th>
                      <th className="px-4 py-3 font-medium">Kalibrasi berlaku</th>
                      <th className="px-4 py-3 text-right font-medium">Kembali</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-garis">
                    {state.alatUji.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-3.5">
                          <p className="text-isi font-semibold text-teks">{a.nama}</p>
                          <p className="text-[11px] text-samar">{a.kode}</p>
                        </td>
                        <td className="px-4 py-3.5 text-teks-2">{a.dipegang}</td>
                        <td className="px-4 py-3.5 text-teks-2">{a.lokasi}</td>
                        <td
                          className={`px-4 py-3.5 font-medium ${
                            a.kalibrasiStatus === "lewat"
                              ? "text-bahaya"
                              : a.kalibrasiStatus === "segera"
                                ? "text-peringatan"
                                : "text-baik"
                          }`}
                        >
                          {a.kalibrasiTeks}
                        </td>
                        <td className="px-4 py-3.5 text-right text-teks-2">{a.kembali}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </>
          )}

          {sub === "material" && (
            <form onSubmit={buatMutasi} className="kartu space-y-3.5 p-5">
              <h2 className="text-isi font-semibold text-teks">Mutasi stok antar proyek → Surat jalan otomatis</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-label text-samar">Proyek tujuan</label>
                  <input
                    type="text"
                    value={mutasiTujuan}
                    onChange={(e) => setMutasiTujuan(e.target.value)}
                    className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-label text-samar">Isi material / barang</label>
                  <input
                    type="text"
                    value={mutasiIsi}
                    onChange={(e) => setMutasiIsi(e.target.value)}
                    className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
                  />
                </div>
              </div>
              <button type="submit" className="tombol tombol-utama">
                Catat mutasi & buat surat jalan otomatis
              </button>
            </form>
          )}

          {sub === "po" && (
            <div className="space-y-4">
              <form onSubmit={buatPo} className="kartu flex flex-wrap items-end gap-3 p-4">
                <div className="flex-1">
                  <label className="mb-1 block text-label text-samar">Vendor</label>
                  <input
                    type="text"
                    value={poVendor}
                    onChange={(e) => setPoVendor(e.target.value)}
                    className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
                  />
                </div>
                <div className="w-52">
                  <label className="mb-1 block text-label text-samar">Nominal PO (Rp)</label>
                  <input
                    type="number"
                    value={poNominal}
                    onChange={(e) => setPoNominal(e.target.value)}
                    className="h-11 w-full rounded-tombol border border-garis px-3 text-isi tabular-nums"
                  />
                </div>
                <button type="submit" className="tombol tombol-utama">
                  Buat PO
                </button>
              </form>

              <section className="kartu divide-y divide-garis text-label">
                {state.purchaseOrders.map((po) => (
                  <div key={po.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                    <div>
                      <p className="text-isi font-semibold text-teks">
                        {po.nomor} · {po.vendor}
                      </p>
                      <p className="text-samar">
                        {po.proyek} · {po.uraian}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-isi font-semibold text-teks tabular-nums">
                        {formatRupiah(po.nominal)}
                      </p>
                      <p className={po.perluDirektur ? "font-medium text-peringatan" : "text-baik"}>
                        {po.status}
                      </p>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          )}

          {sub === "kendaraan" && (
            <section className="kartu divide-y divide-garis text-label">
              <div className="flex justify-between px-4 py-3.5">
                <div><p className="text-isi font-semibold text-teks">Hilux Double Cabin B 9142 EBA</p><p className="text-samar">Site GI 150 kV Sukarame · Servis berikutnya 85.000 km</p></div>
                <span className="font-medium text-baik">Aktif</span>
              </div>
              <div className="flex justify-between px-4 py-3.5">
                <div><p className="text-isi font-semibold text-teks">Gran Max Blind Van B 9481 FCD</p><p className="text-samar">Gudang Tangerang · Angkut alat uji</p></div>
                <span className="font-medium text-baik">Tersedia</span>
              </div>
            </section>
          )}
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-judul font-semibold text-teks">Surat jalan dan sewa alat</h1>
              <p className="text-label text-samar">
                Barang keluar gudang (otomatis dari mutasi) dan penyewaan alat uji ke pihak lain.
              </p>
            </div>
            <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
              {(
                [
                  ["sj", "Surat jalan"],
                  ["sewa", "Sewa alat"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSubSurat(id)}
                  className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
                    subSurat === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {subSurat === "sj" ? (
            <section className="kartu divide-y divide-garis text-label">
              {state.suratJalan.map((sj) => (
                <div key={sj.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                  <div>
                    <p className="text-isi font-semibold text-teks">
                      {sj.nomor} → {sj.tujuan}
                    </p>
                    <p className="text-teks-2">{sj.isi}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={sj.status === "Diterima" ? "font-medium text-baik" : "font-medium text-peringatan"}>
                      {sj.status}
                    </span>
                    {sj.status === "Draf" && (
                      <button
                        type="button"
                        onClick={() => {
                          setState(
                            ubahState23((s) => ({
                              ...s,
                              suratJalan: s.suratJalan.map((x) =>
                                x.id === sj.id ? { ...x, status: "Dikirim" } : x,
                              ),
                            })),
                          );
                          void kirimMutasiDb("surat_jalan_kirim", { id: sj.id, nomor: sj.nomor });
                          setPesan(`Surat jalan ${sj.nomor} dicetak dan ditandai Dikirim.`);
                        }}
                        className="rounded-tombol bg-aksen px-3 py-1.5 text-[12px] font-medium text-white"
                      >
                        Cetak dan kirim
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </section>
          ) : (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const alat = state.alatUji.find((a) => a.kode === sewaKode);
                  if (!alat || !sewaPenyewa.trim()) return;
                  const hari = Math.max(1, Number(sewaHari) || 1);
                  const tarif = 4500000;
                  const res = await kirimMutasiDb("sewa_alat", {
                    assetId: alat.id,
                    kodeAlat: alat.kode,
                    penyewa: sewaPenyewa.trim(),
                    hari,
                    tarifHarian: tarif,
                  });
                  if (res.status === 422 || alat.kalibrasiStatus === "lewat") {
                    setPesan(
                      res.galat ??
                        `Diblokir: ${alat.nama} lewat kalibrasi dan tidak boleh disewakan.`,
                    );
                    return;
                  }
                  setState(
                    ubahState23((s) => ({
                      ...s,
                      sewaAlat: [
                        {
                          id: `sw-${Date.now()}`,
                          kodeAlat: alat.kode,
                          namaAlat: alat.nama,
                          penyewa: sewaPenyewa.trim(),
                          mulai: "Hari ini",
                          selesai: `+${hari} hari`,
                          hari,
                          tarifHarian: tarif,
                          status: "Aktif",
                        },
                        ...s.sewaAlat,
                      ],
                    })),
                  );
                  setPesan(`Sewa ${alat.nama} ke ${sewaPenyewa.trim()} (${formatRupiah(hari * tarif)}) berhasil dicatat.`);
                  setSewaPenyewa("");
                }}
                className="kartu flex flex-wrap items-end gap-3 p-4 text-label"
              >
                <div className="w-56">
                  <label className="mb-1 block text-samar">Alat uji</label>
                  <select
                    value={sewaKode}
                    onChange={(e) => setSewaKode(e.target.value)}
                    className="h-11 w-full rounded-tombol border border-garis bg-kartu px-3 text-isi"
                  >
                    {state.alatUji.map((a) => (
                      <option key={a.kode} value={a.kode}>
                        {a.nama} ({a.kalibrasiStatus === "lewat" ? "LEWAT KALIBRASI" : a.kode})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="mb-1 block text-samar">Perusahaan penyewa</label>
                  <input
                    type="text"
                    required
                    value={sewaPenyewa}
                    onChange={(e) => setSewaPenyewa(e.target.value)}
                    placeholder="mis. PT Karya Listrik Nusantara"
                    className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
                  />
                </div>
                <div className="w-24">
                  <label className="mb-1 block text-samar">Hari</label>
                  <input
                    type="number"
                    min={1}
                    value={sewaHari}
                    onChange={(e) => setSewaHari(e.target.value)}
                    className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
                  />
                </div>
                <button type="submit" className="tombol tombol-utama">
                  Catat sewa
                </button>
              </form>

              <section className="kartu divide-y divide-garis text-label">
                {state.sewaAlat.map((sw) => (
                  <div key={sw.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                    <div>
                      <p className="text-isi font-semibold text-teks">
                        {sw.namaAlat} <span className="font-normal text-samar">· {sw.kodeAlat}</span>
                      </p>
                      <p className="text-teks-2">
                        Penyewa: {sw.penyewa} · {sw.mulai} s.d. {sw.selesai} ({sw.hari} hari)
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-teks tabular-nums">
                        {formatRupiah(sw.hari * sw.tarifHarian)}
                      </p>
                      <p className={sw.status === "Aktif" ? "text-aksen" : "text-baik"}>{sw.status}</p>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          )}
        </div>
      )}
    </main>
  );
}

export default function HalamanGudangKantor() {
  return (
    <Suspense fallback={<div className="garis-memuat h-1 w-32 rounded-full" />}>
      <IsiGudang />
    </Suspense>
  );
}
