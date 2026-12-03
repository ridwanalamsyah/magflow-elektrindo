"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { bacaState23, ubahState23, type StateFase23 } from "@/lib/fase23/store";
import { formatRupiah } from "@/lib/format";
import { kirimMutasiDb } from "@/lib/db-mutasi";

const GANTT = [
  { nama: "Mobilisasi dan izin kerja", orang: "Agus", mulai: 2, lebar: 12, status: "tepat" },
  { nama: "Pemeriksaan visual", orang: "Hendra", mulai: 12, lebar: 11, status: "tepat" },
  { nama: "Uji trafo 60 MVA", orang: "Andi, Dedi", mulai: 19, lebar: 27, status: "tepat" },
  { nama: "Uji CT, PT, dan PMT", orang: "Andi", mulai: 35, lebar: 26, status: "tepat" },
  { nama: "Uji proteksi bay 1 sampai 3", orang: "Dedi, Fikri", mulai: 57, lebar: 26, status: "telat" },
  { nama: "Uji SCADA dan interlock", orang: "Joko", mulai: 72, lebar: 22, status: "tepat" },
  { nama: "Energize dan uji beban", orang: "Semua, saksi PLN", mulai: 89, lebar: 11, status: "rencana" },
  { nama: "BAST dan as-built", orang: "Agus", mulai: 93, lebar: 7, status: "rencana" },
];

const RAB_ITEMS = [
  { pos: "Material & kabel kontrol", rab: 1450000000, realisasi: 1180000000 },
  { pos: "Tenaga lapangan (dari payroll)", rab: 980000000, realisasi: 745000000 },
  { pos: "Sewa alat uji & crane (dari PO)", rab: 520000000, realisasi: 365000000 },
  { pos: "Reimburse & operasional site", rab: 210000000, realisasi: 120000000 },
];

const ITP_LIST = [
  { butir: "Tahanan isolasi trafo 60 MVA", std: "IEC 60076-1", titik: "H", kriteria: "Minimal 1000 MΩ pada 5 kV", status: "Lulus", kode: "UJI-2026-081" },
  { butir: "Rasio belitan, tap 1 sampai 17", std: "IEC 60076-1", titik: "W", kriteria: "Galat paling besar 0,5%", status: "Lulus", kode: "UJI-2026-082" },
  { butir: "Tan delta belitan", std: "IEC 60076-1", titik: "W", kriteria: "Paling besar 0,5% pada 20°C", status: "Lulus" },
  { butir: "Rasio dan polaritas CT", std: "IEC 61869-2", titik: "W", kriteria: "Kelas 0,2 dan 5P20", status: "Lulus" },
  { butir: "Waktu buka tutup PMT", std: "IEC 62271-100", titik: "H", kriteria: "Buka paling lama 33 ms", status: "Lulus" },
  { butir: "Uji relai diferensial bay 3", std: "SPLN T5.002", titik: "H", kriteria: "Sesuai setting PLN 20 Nov", status: "Menunggu saksi" },
  { butir: "Interlock PMT dan PMS", std: "SPLN T5.002", titik: "H", kriteria: "Semua logika sesuai gambar", status: "Belum" },
  { butir: "Uji SCADA end to end", std: "SPLN S5.001", titik: "W", kriteria: "Semua titik status dan kontrol", status: "Belum" },
];

const GALERI = [
  { tgl: "1 Des", kerja: "Uji trafo 60 MVA", bay: "Bay trafo 2", ket: "Tahanan isolasi 2.400 MΩ · 16.12 WIB" },
  { tgl: "30 Nov", kerja: "Uji proteksi bay 2", bay: "Ruang kontrol", ket: "Wiring CT & panel P3 · 15.40 WIB" },
  { tgl: "28 Nov", kerja: "Pemeriksaan visual PMT", bay: "Switchyard", ket: "Torsi baut busbar & grounding · 11.20 WIB" },
];

function IsiProyek() {
  const params = useSearchParams();
  const tab = params.get("tab") ?? "proyek";

  const [state, setState] = useState<StateFase23 | null>(null);
  const [subJadwal, setSubJadwal] = useState<"jadwal" | "biaya">("jadwal");
  const [subProgres, setSubProgres] = useState<"kurva" | "galeri">("kurva");
  const [cariGaleri, setCariGaleri] = useState("");
  const [subRapat, setSubRapat] = useState<"notulen" | "risiko">("notulen");
  const [subMutu, setSubMutu] = useState<"ncr" | "pengajuan" | "rfi">("ncr");
  const [subSubkon, setSubSubkon] = useState<"subkon" | "banding" | "nilai">("subkon");
  const [filterPapan, setFilterPapan] = useState<"semua" | "tindakan">("semua");
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaState23());
    muat();
    window.addEventListener("magflow-sync-fase23", muat);
    return () => window.removeEventListener("magflow-sync-fase23", muat);
  }, []);

  if (!state) return null;

  // Opname disetujui PM langsung jadi tagihan subkon di W-Hutang & PostgreSQL (PRD Fase 3)
  async function setujuiOpname(id: string) {
    const target = state!.subkon.find((s) => s.id === id);
    if (!target || target.status !== "Menunggu opname") return;
    const res = await kirimMutasiDb<{ vendorBillNomor?: string }>("subkon_setujui", {
      id: target.id,
      nama: target.nama,
    });
    const nomorBill = res.data?.vendorBillNomor ?? `OPN/2612/${Math.floor(100 + Math.random() * 899)}`;
    const baru = ubahState23((s) => ({
      ...s,
      subkon: s.subkon.map((sk) => (sk.id === id ? { ...sk, status: "Disetujui" } : sk)),
      hutangVendor: [
        {
          id: `hv-opn-${Date.now()}`,
          vendor: target.nama,
          nomor: nomorBill,
          proyek: target.proyek,
          jatuhTempo: "16 Des (otomatis dari opname)",
          nominal: target.nominalTermin,
          dipilih: false,
        },
        ...s.hutangVendor,
      ],
    }));
    setState(baru);
    setPesan(
      `Opname ${target.nama} disetujui PM. Tagihan ${nomorBill} (${formatRupiah(target.nominalTermin)}) otomatis masuk ke Keuangan › Hutang vendor.`,
    );
  }

  function tutupNcr(id: string) {
    const target = state!.temuan.find((t) => t.id === id);
    setState(
      ubahState23((s) => ({
        ...s,
        temuan: s.temuan.map((t) => (t.id === id ? { ...t, status: "Ditutup" } : t)),
      })),
    );
    void kirimMutasiDb("ncr_tutup", { id, nomor: target?.nomor });
    setPesan("Catatan ketidaksesuaian ditutup.");
  }

  return (
    <main className="space-y-5">
      {pesan && (
        <div role="status" className="rounded-daftar border border-baik/25 bg-[#E8F5EC] px-4 py-2.5 text-label text-baik">
          {pesan}
        </div>
      )}

      {/* 1. W-Proyek (Proyek & Laba Rugi — hal-13) */}
      {tab === "proyek" && (
        <div className="space-y-5">
          <section className="rounded-kartu bg-pita p-6 text-white">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-block rounded-md bg-white/10 px-2.5 py-1 text-[12px]">
                  Proyek · GI 150 kV Sukarame
                </span>
                <h1 className="mt-2 text-judul font-semibold">GI 150 kV Sukarame</h1>
                <p className="text-label text-white/75">
                  Testing dan commissioning, SBU EL004, klien PLN, 12 Agu sampai 20 Des 2026
                </p>
              </div>
              <div className="text-right">
                <p className="text-[12px] text-white/70">Nilai kontrak</p>
                <p className="text-[28px] font-semibold">Rp4,25 M</p>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { atas: "Selesai", judul: "Penawaran", aktif: false },
              { atas: "Selesai", judul: "Kontrak", aktif: false },
              { atas: "Berjalan 72%", judul: "Pelaksanaan", aktif: true },
              { atas: "Berikutnya", judul: "BAST tahap 2", aktif: false },
              { atas: "Jun 2027", judul: "Retensi 5%", aktif: false },
            ].map((st) => (
              <div
                key={st.judul}
                className={`rounded-daftar p-3.5 ${
                  st.aktif ? "bg-aksen text-white" : "kartu text-teks"
                }`}
              >
                <p className={`text-[12px] ${st.aktif ? "text-white/80" : "text-samar"}`}>{st.atas}</p>
                <p className="mt-0.5 text-isi font-semibold">{st.judul}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <section className="kartu space-y-4 p-5 lg:col-span-8">
              <div className="flex items-center justify-between">
                <h2 className="text-isi-lg font-semibold text-teks">Berapa sisa margin proyek ini?</h2>
                <span className="text-[12px] text-samar">Dihitung ulang setiap kasbon, PO, dan absen</span>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-label text-samar">Proyeksi margin akhir</p>
                  <p className="text-[30px] font-semibold text-baik">21,4%</p>
                </div>
                <div>
                  <p className="text-label text-samar">Biaya sampai hari ini</p>
                  <p className="text-[30px] font-semibold text-teks">Rp2,41 M</p>
                </div>
                <div>
                  <p className="text-label text-samar">Proyeksi biaya akhir</p>
                  <p className="text-[30px] font-semibold text-teks">Rp3,34 M</p>
                </div>
              </div>
              <div className="flex h-3.5 overflow-hidden rounded-full bg-latar">
                <div className="w-[30%] bg-pita" title="Material & PO" />
                <div className="w-[24%] bg-aksen" title="Payroll & lapangan" />
                <div className="w-[8%] bg-[#93C5FD]" title="Reimburse & kasbon" />
                <div className="w-[4%] bg-[#F59E0B]" title="Subkon" />
              </div>
              <div className="flex flex-wrap gap-4 text-[12px] text-samar">
                <span>Material & PO Rp1,18 M</span>
                <span>Payroll lapangan Rp745 jt</span>
                <span>Reimburse Rp120 jt</span>
                <span>Subkon Rp365 jt</span>
              </div>
            </section>

            <aside className="space-y-4 lg:col-span-4">
              <div className="kartu space-y-3 p-5">
                <h2 className="text-isi font-semibold text-teks">Termin tagihan</h2>
                <div className="space-y-2 text-label">
                  <div className="flex justify-between"><span>DP 20%</span><span className="font-medium text-baik">Lunas</span></div>
                  <div className="flex justify-between"><span>Material on site 30%</span><span className="font-medium text-baik">Lunas</span></div>
                  <div className="flex justify-between"><span>BAST tahap 2, 45%</span><span className="text-teks-2">{state.bastDitandatangani ? "Draf dibuat" : "Menunggu BAST"}</span></div>
                  <div className="flex justify-between"><span>Retensi 5%</span><span className="text-samar">Jun 2027</span></div>
                </div>
                <div className="flex gap-4 pt-2 text-label font-medium text-aksen">
                  <Link href="/kantor/keuangan" className="underline">Buka tagihan</Link>
                  <Link href="/portal" className="underline">Lihat seperti klien</Link>
                </div>
              </div>

              <div className="rounded-kartu border border-peringatan/25 bg-[#FFFBEB] p-4 text-label">
                <p className="font-semibold text-peringatan">CCO-02 menunggu tanda tangan klien</p>
                <p className="mt-1 text-teks-2">Tambahan uji SFAT 2 bay, menambah nilai kontrak Rp180 jt.</p>
                <button
                  type="button"
                  onClick={() => setPesan("Pengingat tanda tangan CCO-02 dikirim ke klien.")}
                  className="mt-3 rounded-tombol bg-peringatan px-3.5 py-2 text-[12px] font-medium text-white"
                >
                  Ingatkan klien
                </button>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* 2. B-Admin (Papan site — hal-12) */}
      {tab === "papan" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-judul font-semibold text-teks">Papan site</h1>
              <p className="text-label text-samar">38 dari 44 orang sudah masuk. Jam server 07.58.</p>
            </div>
            <div className="flex gap-2">
              {(["semua", "tindakan"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilterPapan(f)}
                  className={`min-h-[38px] rounded-tombol px-3.5 text-label font-medium ${
                    filterPapan === f ? "bg-aksen text-white" : "border border-garis bg-kartu text-teks-2"
                  }`}
                >
                  {f === "semua" ? "Semua" : "Perlu tindakan"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { nama: "PLTS atap", hadir: "6/8", tag: "SOS 07.51", bahaya: true, ket: "Rudi Hartono menekan SOS di dekat inverter B.", cta: "Tandai aman" },
              { nama: "GI 150 kV Sukarame", hadir: "12/12", tag: "1 permintaan", bahaya: false, ket: "Dedi Saputra minta absen 312 m di luar area.", cta: "Setujui permintaan" },
              { nama: "GITET 275 kV", hadir: "11/14", tag: "TBM belum", bahaya: false, ket: "Foto toolbox meeting belum diunggah oleh Bambang.", cta: "Ingatkan lewat WhatsApp" },
              { nama: "Panel room", hadir: "9/10", tag: "Wajah 71%", bahaya: false, ket: "Wajah Fajar Ramadhan cocok 71%, absen ditahan.", cta: "Periksa foto" },
            ].map((s) => (
              <article
                key={s.nama}
                className={`kartu flex flex-col justify-between space-y-3 p-4 ${
                  s.bahaya ? "border-bahaya/60 ring-1 ring-bahaya/20" : ""
                }`}
              >
                <div className="space-y-2">
                  <span
                    className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      s.bahaya ? "bg-bahaya text-white" : "bg-pita text-white"
                    }`}
                  >
                    {s.tag}
                  </span>
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-isi font-semibold text-teks">{s.nama}</h2>
                    <span className="text-[20px] font-semibold text-teks">{s.hadir}</span>
                  </div>
                  <p className="text-label text-teks-2">{s.ket}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPesan(`Tindakan "${s.cta}" untuk ${s.nama} dijalankan.`)}
                  className={`tombol w-full text-label ${s.bahaya ? "bg-bahaya text-white" : "tombol-utama"}`}
                >
                  {s.cta}
                </button>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* 3. W-Jadwal (Jadwal Gantt & RAB vs Realisasi — hal-14) */}
      {tab === "jadwal" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-judul font-semibold text-teks">Jadwal dan biaya</h1>
              <p className="text-label text-samar">GI 150 kV Sukarame, 12 Agustus sampai 20 Desember 2026</p>
            </div>
            <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
              {(["jadwal", "biaya"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSubJadwal(s)}
                  className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
                    subJadwal === s ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                  }`}
                >
                  {s === "jadwal" ? "Jadwal" : "Biaya (RAB)"}
                </button>
              ))}
            </div>
          </div>

          {subJadwal === "jadwal" ? (
            <section className="kartu overflow-x-auto p-4">
              <div className="min-w-[680px]">
                <div className="grid grid-cols-12 border-b border-garis pb-2 text-[12px] text-samar">
                  <span className="col-span-4">Pekerjaan</span>
                  <div className="col-span-8 grid grid-cols-5">
                    <span>Agustus</span><span>September</span><span>Oktober</span><span>November</span><span>Desember</span>
                  </div>
                </div>
                <div className="relative divide-y divide-garis">
                  <div className="pointer-events-none absolute top-0 bottom-0 left-[73%] w-px bg-bahaya/60" />
                  {GANTT.map((g) => (
                    <div key={g.nama} className="grid grid-cols-12 items-center py-3">
                      <div className="col-span-4 pr-3">
                        <p className="text-label font-semibold text-teks">{g.nama}</p>
                        <p className="text-[11px] text-samar">{g.orang}</p>
                      </div>
                      <div className="relative col-span-8 h-5">
                        <div
                          style={{ left: `${g.mulai}%`, width: `${g.lebar}%` }}
                          className={`absolute top-0.5 h-3.5 rounded-full ${
                            g.status === "telat"
                              ? "bg-peringatan"
                              : g.status === "rencana"
                                ? "bg-aksen/25"
                                : "bg-aksen"
                          }`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 border-t border-garis pt-3 text-[12px] text-samar">
                  Uji proteksi bay 1 sampai 3: 62% selesai, terlambat 6 hari karena jadwal padam UP2B mundur.
                </p>
              </div>
            </section>
          ) : (
            <section className="kartu overflow-x-auto">
              <table className="w-full text-left text-label">
                <thead className="border-b border-garis text-samar">
                  <tr>
                    <th className="px-4 py-3 font-medium">Pos biaya (otomatis dari PO, payroll, reimburse)</th>
                    <th className="px-4 py-3 text-right font-medium">RAB</th>
                    <th className="px-4 py-3 text-right font-medium">Realisasi</th>
                    <th className="px-4 py-3 text-right font-medium">Sisa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {RAB_ITEMS.map((r) => (
                    <tr key={r.pos}>
                      <td className="px-4 py-3.5 text-isi font-medium text-teks">{r.pos}</td>
                      <td className="px-4 py-3.5 text-right tabular-nums">{formatRupiah(r.rab)}</td>
                      <td className="px-4 py-3.5 text-right tabular-nums">{formatRupiah(r.realisasi)}</td>
                      <td className="px-4 py-3.5 text-right font-medium text-baik tabular-nums">
                        {formatRupiah(r.rab - r.realisasi)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>
      )}

      {/* 4. W-Progres (Kurva S & Galeri foto — hal-15) */}
      {tab === "progres" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-judul font-semibold text-teks">Progres dan galeri</h1>
              <p className="text-label text-samar">GI 150 kV Sukarame. Diperbarui otomatis dari laporan harian.</p>
            </div>
            <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
              {(["kurva", "galeri"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSubProgres(s)}
                  className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
                    subProgres === s ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                  }`}
                >
                  {s === "kurva" ? "Kurva S" : "Galeri foto"}
                </button>
              ))}
            </div>
          </div>

          {subProgres === "kurva" ? (
            <>
              <div className="kartu grid grid-cols-2 divide-x divide-garis sm:grid-cols-4">
                {[
                  { l: "Realisasi", v: "72%" },
                  { l: "Rencana", v: "74%" },
                  { l: "Deviasi", v: "-2%" },
                  { l: "Target energize", v: "20 Des" },
                ].map((m) => (
                  <div key={m.l} className="p-4">
                    <p className="text-[12px] text-samar">{m.l}</p>
                    <p className="mt-1 text-[26px] font-semibold text-teks">{m.v}</p>
                  </div>
                ))}
              </div>
              <section className="kartu p-5">
                <div className="mb-2 flex items-center justify-between text-label">
                  <span className="font-semibold text-teks">Progres kumulatif (Kurva S)</span>
                  <span className="text-samar">Garis putus: Rencana · Biru: Realisasi</span>
                </div>
                <svg viewBox="0 0 600 180" className="h-44 w-full">
                  <path d="M20 165 C140 160 280 90 580 18" fill="none" stroke="#A1A1AA" strokeWidth="2" strokeDasharray="5 5" />
                  <path d="M20 165 C140 162 270 105 385 62" fill="none" stroke="#15499A" strokeWidth="3" />
                  <circle cx="385" cy="62" r="5" fill="#15499A" />
                </svg>
              </section>
            </>
          ) : (
            <div className="space-y-3">
              <input
                type="search"
                value={cariGaleri}
                onChange={(e) => setCariGaleri(e.target.value)}
                placeholder="Cari foto per tanggal atau pekerjaan (mis. trafo, 30 Nov)"
                className="h-11 w-full max-w-md rounded-tombol border border-garis bg-kartu px-3.5 text-isi"
              />
              <div className="grid gap-4 sm:grid-cols-3">
                {GALERI.filter(
                  (g) =>
                    !cariGaleri.trim() ||
                    `${g.tgl} ${g.kerja} ${g.bay}`.toLowerCase().includes(cariGaleri.toLowerCase()),
                ).map((g) => (
                  <article key={g.kerja} className="kartu overflow-hidden">
                    <div className="flex h-32 items-end bg-pita p-3 text-[12px] text-white/85">
                      {g.tgl} · {g.bay}
                    </div>
                    <div className="p-3.5">
                      <p className="text-isi font-semibold text-teks">{g.kerja}</p>
                      <p className="text-label text-samar">{g.ket}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. W-Rapat (Notulen & Risiko — hal-16) */}
      {tab === "rapat" && (
        <div className="space-y-4">
          <h1 className="text-judul font-semibold text-teks">Rapat dan risiko</h1>
          <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
            {(["notulen", "risiko"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSubRapat(s)}
                className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
                  subRapat === s ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                }`}
              >
                {s === "notulen" ? "Notulen" : "Risiko"}
              </button>
            ))}
          </div>

          <section className="kartu divide-y divide-garis text-label">
            {(subRapat === "notulen"
              ? [
                  { judul: "Rapat mingguan PLN UPT", tgl: "27 Nov", ket: "3 tindak lanjut · Uji bay 3 dipindah ke Sabtu malam.", st: "Menunggu tanda tangan" },
                  { judul: "Koordinasi jadwal padam UP2B", tgl: "24 Nov", ket: "2 tindak lanjut · Izin padam nomor 1187 diterbitkan.", st: "Disetujui" },
                  { judul: "Rapat awal proyek (KOM)", tgl: "14 Agu", ket: "7 tindak lanjut · Target energize 20 Desember.", st: "Disetujui" },
                ]
              : [
                  { judul: "Jadwal padam UP2B mundur karena beban puncak", tgl: "Dampak tinggi", ket: "Mitigasi: siapkan shift malam Sabtu untuk uji energize.", st: "Dipantau" },
                  { judul: "Hujan petir sore hari di switchyard", tgl: "Dampak sedang", ket: "Mitigasi: uji panel dalam ruang kontrol saat petir.", st: "Aktif" },
                ]
            ).map((r) => (
              <div key={r.judul} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-isi font-semibold text-teks">{r.judul}</p>
                  <p className="text-teks-2">{r.ket}</p>
                </div>
                <span className="font-medium text-aksen">{r.st}</span>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* 6. W-ITP (ITP, Saksi PLN & QR keaslian — hal-17) */}
      {tab === "itp" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="kartu overflow-x-auto lg:col-span-8">
            <div className="border-b border-garis p-4">
              <h1 className="text-isi-lg font-semibold text-teks">Rencana inspeksi dan uji (ITP)</h1>
              <p className="text-label text-samar">
                GI 150 kV Sukarame. H = uji berhenti sampai saksi PLN hadir, W = saksi diundang.
              </p>
            </div>
            <table className="w-full text-left text-label">
              <thead className="border-b border-garis text-samar">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Butir uji</th>
                  <th className="px-3 py-2.5 text-center font-medium">Titik</th>
                  <th className="px-4 py-2.5 font-medium">Kriteria</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {ITP_LIST.map((i) => (
                  <tr key={i.butir}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-teks">{i.butir}</p>
                      <p className="text-[11px] text-samar">{i.std}</p>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded text-[11px] font-semibold ${
                          i.titik === "H" ? "bg-teks text-white" : "border border-garis text-teks-2"
                        }`}
                      >
                        {i.titik}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-teks-2">{i.kriteria}</td>
                    <td className="px-4 py-3">
                      <span className={i.status === "Lulus" ? "font-medium text-baik" : "text-peringatan"}>
                        {i.status}
                      </span>
                      {i.kode && (
                        <Link href={`/verifikasi/${i.kode}`} className="ml-2 text-[11px] text-aksen underline">
                          QR PDF
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <aside className="space-y-4 lg:col-span-4">
            <div className="kartu space-y-3 p-5">
              <p className="text-label text-samar">Butir lulus</p>
              <p className="text-[28px] font-semibold text-teks">17 dari 24</p>
              <p className="text-label text-teks-2">
                Saksi PLN berikutnya: uji proteksi bay 3, Kamis 3 Des 09.00.
              </p>
              <button
                type="button"
                onClick={() => setPesan("Undangan saksi PLN UPT dikirim lewat WhatsApp & email.")}
                className="tombol tombol-kedua w-full text-label"
              >
                Kirim undangan saksi
              </button>
            </div>

            <div className="kartu space-y-2.5 p-5 text-label">
              <h2 className="text-isi font-semibold text-teks">Berkas as-built & laporan uji QR</h2>
              {state.rekamUji.map((r) => (
                <div key={r.kode} className="flex items-center justify-between gap-2 border-t border-garis pt-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-teks">{r.judul}</p>
                    <p className="text-[11px] text-samar">{r.kode} · {r.tanggal}</p>
                  </div>
                  <Link href={`/verifikasi/${r.kode}`} className="shrink-0 font-medium text-aksen underline">
                    Verifikasi QR
                  </Link>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* 7. W-Mutu (NCR, Pengajuan, RFI — hal-18) */}
      {tab === "mutu" && (
        <div className="space-y-4">
          <h1 className="text-judul font-semibold text-teks">Mutu lapangan</h1>
          <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
            {(
              [
                ["ncr", "NCR"],
                ["pengajuan", "Pengajuan"],
                ["rfi", "RFI"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubMutu(id)}
                className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
                  subMutu === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <section className="kartu overflow-x-auto">
            <table className="w-full text-left text-label">
              <thead className="border-b border-garis text-samar">
                <tr>
                  <th className="px-4 py-3 font-medium">Nomor</th>
                  <th className="px-4 py-3 font-medium">Temuan / topik</th>
                  <th className="px-4 py-3 font-medium">Penanggung jawab</th>
                  <th className="px-4 py-3 font-medium">Batas waktu</th>
                  <th className="px-4 py-3 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {state.temuan
                  .filter((t) => t.kategori === subMutu)
                  .map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3.5 font-semibold text-teks">{t.nomor}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-teks">{t.judul}</p>
                        {t.akarMasalah && <p className="text-[12px] text-samar">{t.akarMasalah}</p>}
                      </td>
                      <td className="px-4 py-3.5 text-teks-2">{t.penanggungJawab}</td>
                      <td className="px-4 py-3.5 text-teks-2">{t.batasWaktu}</td>
                      <td className="px-4 py-3.5 text-right">
                        {t.status === "Terbuka" ? (
                          <button
                            type="button"
                            onClick={() => tutupNcr(t.id)}
                            className="rounded-md bg-aksen px-2.5 py-1 text-[12px] font-medium text-white"
                          >
                            Tutup
                          </button>
                        ) : (
                          <span className="font-medium text-baik">Ditutup</span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* 8. W-Subkon (Subkon, Opname -> Tagihan otomatis, Perbandingan — hal-19) */}
      {tab === "subkon" && (
        <div className="space-y-4">
          <h1 className="text-judul font-semibold text-teks">Vendor dan subkon</h1>
          <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
            {(
              [
                ["subkon", "Subkon & opname"],
                ["banding", "Perbandingan harga"],
                ["nilai", "Penilaian"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubSubkon(id)}
                className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
                  subSubkon === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {subSubkon === "subkon" ? (
            <section className="kartu overflow-x-auto">
              <table className="w-full text-left text-label">
                <thead className="border-b border-garis text-samar">
                  <tr>
                    <th className="px-4 py-3 font-medium">Subkon</th>
                    <th className="px-4 py-3 font-medium">Pekerjaan</th>
                    <th className="px-4 py-3 font-medium">Opname</th>
                    <th className="px-4 py-3 text-right font-medium">Termin</th>
                    <th className="px-4 py-3 text-right font-medium">Aksi / Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {state.subkon.map((sk) => (
                    <tr key={sk.id}>
                      <td className="px-4 py-3.5 text-isi font-semibold text-teks">{sk.nama}</td>
                      <td className="px-4 py-3.5 text-teks-2">{sk.pekerjaan}</td>
                      <td className="px-4 py-3.5 text-teks">{sk.opnameTeks}</td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        {sk.nominalTermin > 0 ? formatRupiah(sk.nominalTermin) : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {sk.status === "Menunggu opname" ? (
                          <button
                            type="button"
                            onClick={() => void setujuiOpname(sk.id)}
                            className="rounded-tombol bg-aksen px-3.5 py-2 text-[12px] font-medium text-white"
                          >
                            Setujui opname → tagihan
                          </button>
                        ) : (
                          <span className="font-medium text-baik">{sk.status}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : (
            <section className="kartu p-5 text-label text-teks-2">
              {subSubkon === "banding"
                ? "Perbandingan harga kabel NYY 4x95: PT Kabel Nusantara Rp412.000/m (terpilih) vs PT Jembo Rp428.500/m vs PT Supreme Rp435.000/m."
                : "Penilaian vendor Q4 2026: CV Mitra Teknik 4,5/5 · CV Sinar Crane 4,8/5 · PT Omicron Indonesia 4,9/5."}
            </section>
          )}
        </div>
      )}
    </main>
  );
}

export default function HalamanProyekKantor() {
  return (
    <Suspense fallback={<div className="garis-memuat h-1 w-32 rounded-full" />}>
      <IsiProyek />
    </Suspense>
  );
}
