"use client";

import { useEffect, useState } from "react";
import {
  bacaStateFase1,
  ubahStateFase1,
  type StateFase1,
  type TimSertifikatItem,
} from "@/lib/fase1/store";
import { formatRupiah } from "@/lib/format";

/** Layar W-Karyawan (Data karyawan, BPJS, gaji) mengikuti kanvas hal-26. */
export default function HalamanKaryawanKantor() {
  const [state, setState] = useState<StateFase1 | null>(null);
  const [cari, setCari] = useState("");
  const [filter, setFilter] = useState<"semua" | "kontrak" | "segera">("semua");
  const [terpilihId, setTerpilihId] = useState("t-1");
  const [bukaTambah, setBukaTambah] = useState(false);
  const [baruNama, setBaruNama] = useState("");
  const [baruNik, setBaruNik] = useState("");
  const [baruJabatan, setBaruJabatan] = useState("Teknisi T&C");
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaStateFase1());
    muat();
    window.addEventListener("magflow-sync-fase1", muat);
    return () => window.removeEventListener("magflow-sync-fase1", muat);
  }, []);

  if (!state) return null;

  const tampil = state.tim.filter((k) => {
    const cocokCari =
      !cari.trim() ||
      k.nama.toLowerCase().includes(cari.toLowerCase()) ||
      k.nik.toLowerCase().includes(cari.toLowerCase());
    if (!cocokCari) return false;
    if (filter === "kontrak") return k.statusKontrak !== "Tetap";
    if (filter === "segera") return Boolean(k.kontrakSegeraHabis);
    return true;
  });

  const terpilih: TimSertifikatItem =
    state.tim.find((k) => k.id === terpilihId) ?? state.tim[0];
  const perkiraanGaji =
    terpilih.gajiPokok +
    terpilih.tunjanganJabatan +
    terpilih.tunjanganLapangan -
    terpilih.potonganBpjs;

  function tambahKaryawan(e: React.FormEvent) {
    e.preventDefault();
    if (!baruNama.trim() || !baruNik.trim()) return;
    const item: TimSertifikatItem = {
      id: `t-${Date.now()}`,
      nik: baruNik.trim().toUpperCase(),
      nama: baruNama.trim(),
      jabatan: baruJabatan.trim(),
      siteSekarang: "GI 150 kV Sukarame",
      statusKontrak: "PKWT",
      kontrakSampai: "31 Des 2027",
      bpjsTk: "Menunggu pendaftaran",
      bpjsKes: "Menunggu pendaftaran",
      npwp: "-",
      rekening: "Belum diisi",
      gajiPokok: 5500000,
      tunjanganJabatan: 0,
      tunjanganLapangan: 3000000,
      potonganBpjs: 220000,
      sertifikat: [{ nama: "AK3 listrik, Des 2027", berlakuTeks: "Des 2027", status: "baik" }],
      ak3Habis: false,
    };
    const baru = ubahStateFase1((s) => ({
      ...s,
      tim: [item, ...s.tim],
      riwayatAudit: [
        { id: `au-${Date.now()}`, judul: `Rina menambahkan karyawan ${item.nama} (${item.nik})`, waktu: "Baru saja" },
        ...s.riwayatAudit,
      ],
    }));
    setState(baru);
    setTerpilihId(item.id);
    setBaruNama("");
    setBaruNik("");
    setBukaTambah(false);
    setPesan(`Karyawan ${item.nama} berhasil ditambahkan.`);
  }

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-judul font-semibold text-teks">Data karyawan</h1>
          <p className="text-label text-samar">
            {state.tim.length} orang ditampilkan (46 orang aktif, 9 kontrak berakhir dalam 60 hari).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setBukaTambah(true)}
          className="tombol tombol-utama"
        >
          Tambah karyawan
        </button>
      </div>

      {pesan && (
        <div role="status" className="rounded-daftar border border-baik/25 bg-[#E8F5EC] px-4 py-2.5 text-label text-baik">
          {pesan}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari nama atau NIK"
          className="h-11 w-full max-w-xs rounded-tombol border border-garis bg-kartu px-3.5 text-isi focus:border-aksen focus:outline-none"
        />
        <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
          {(
            [
              ["semua", "Semua"],
              ["kontrak", "Kontrak"],
              ["segera", "Segera habis"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`min-h-[34px] rounded-[7px] px-3 text-label font-medium ${
                filter === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="kartu overflow-x-auto lg:col-span-8">
          <table className="w-full text-left text-label">
            <thead className="border-b border-garis text-samar">
              <tr>
                <th className="px-4 py-3 font-medium">Nama</th>
                <th className="px-4 py-3 font-medium">Jabatan</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Kontrak sampai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-garis">
              {tampil.map((k) => (
                <tr
                  key={k.id}
                  onClick={() => setTerpilihId(k.id)}
                  className={`cursor-pointer ${
                    k.id === terpilih.id ? "bg-aksen/6" : "hover:bg-latar/60"
                  }`}
                >
                  <td className="px-4 py-3.5">
                    <p className="text-isi font-semibold text-teks">{k.nama}</p>
                    <p className="text-[12px] text-samar">{k.nik}</p>
                  </td>
                  <td className="px-4 py-3.5 text-teks-2">{k.jabatan}</td>
                  <td className="px-4 py-3.5 text-teks">{k.statusKontrak}</td>
                  <td
                    className={`px-4 py-3.5 font-medium ${
                      k.kontrakSegeraHabis ? "text-peringatan" : "text-teks-2"
                    }`}
                  >
                    {k.kontrakSampai}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Detail BPJS & komponen gaji */}
        <aside className="kartu h-fit space-y-5 p-5 lg:col-span-4">
          <h2 className="text-[20px] font-semibold text-teks">{terpilih.nama}</h2>

          <dl className="space-y-2.5 text-label">
            <div className="flex justify-between gap-2">
              <dt className="text-samar">BPJS Ketenagakerjaan</dt>
              <dd className="text-teks">{terpilih.bpjsTk}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-samar">BPJS Kesehatan</dt>
              <dd className="text-teks">{terpilih.bpjsKes}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-samar">NPWP</dt>
              <dd className="text-teks">{terpilih.npwp}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-samar">Rekening</dt>
              <dd className="text-teks">{terpilih.rekening}</dd>
            </div>
          </dl>

          <div className="space-y-2.5 border-t border-garis pt-4 text-label">
            <h3 className="font-semibold text-teks">Komponen gaji</h3>
            <div className="flex justify-between">
              <span className="text-samar">Gaji pokok</span>
              <span className="text-teks">{formatRupiah(terpilih.gajiPokok)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-samar">Tunjangan jabatan</span>
              <span className="text-teks">
                {terpilih.tunjanganJabatan > 0 ? formatRupiah(terpilih.tunjanganJabatan) : "Tidak ada"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-samar">Tunjangan lapangan, 20 hari</span>
              <span className="text-teks">{formatRupiah(terpilih.tunjanganLapangan)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-samar">Potongan BPJS karyawan</span>
              <span className="text-teks">-{formatRupiah(terpilih.potonganBpjs)}</span>
            </div>
            <div className="flex justify-between border-t border-garis pt-2.5 text-isi font-semibold text-teks">
              <span>Perkiraan bulan ini</span>
              <span>{formatRupiah(perkiraanGaji)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPesan(`Pengajuan perpanjangan kontrak ${terpilih.nama} dibuat.`)}
            className="tombol tombol-kedua w-full text-label text-aksen"
          >
            Ajukan perpanjangan kontrak
          </button>
        </aside>
      </div>

      {/* Modal Tambah karyawan */}
      {bukaTambah && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setBukaTambah(false)}
        >
          <form
            onSubmit={tambahKaryawan}
            onClick={(e) => e.stopPropagation()}
            className="kartu w-full max-w-md space-y-4 p-6"
          >
            <h2 className="text-isi-lg font-semibold text-teks">Tambah karyawan baru</h2>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-label text-samar">Nama lengkap</label>
                <input
                  type="text"
                  required
                  value={baruNama}
                  onChange={(e) => setBaruNama(e.target.value)}
                  className="h-11 w-full rounded-tombol border border-garis px-3.5 text-isi"
                />
              </div>
              <div>
                <label className="mb-1 block text-label text-samar">NIK</label>
                <input
                  type="text"
                  required
                  value={baruNik}
                  onChange={(e) => setBaruNik(e.target.value)}
                  placeholder="mis. MEP-0162"
                  className="h-11 w-full rounded-tombol border border-garis px-3.5 text-isi"
                />
              </div>
              <div>
                <label className="mb-1 block text-label text-samar">Jabatan</label>
                <input
                  type="text"
                  required
                  value={baruJabatan}
                  onChange={(e) => setBaruJabatan(e.target.value)}
                  className="h-11 w-full rounded-tombol border border-garis px-3.5 text-isi"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBukaTambah(false)}
                className="tombol tombol-kedua"
              >
                Batal
              </button>
              <button type="submit" className="tombol tombol-utama">
                Simpan karyawan
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
