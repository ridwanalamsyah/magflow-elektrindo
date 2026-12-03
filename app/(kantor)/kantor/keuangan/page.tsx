"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import * as XLSX from "xlsx";
import { bacaState23, ubahState23, type StateFase23 } from "@/lib/fase23/store";
import { parseMutasiCsv, rekonsiliasiBatch, type ReferensiCocok } from "@/lib/rekonsiliasi";
import { formatRupiah } from "@/lib/format";

/**
 * Modul Keuangan Web Kantor:
 * - Tagihan & piutang (W-Tagihan hal-29 — termasuk draf otomatis dari BAST HP)
 * - Hutang vendor & arsip pajak (W-Hutang hal-30)
 * - Bank garansi & asuransi (W-Jaminan hal-31)
 * - Akuntansi: rekonsiliasi, alokasi biaya kantor, ekspor jurnal (W-Akuntansi hal-32)
 */
function IsiKeuangan() {
  const params = useSearchParams();
  const tab = params.get("tab") ?? "tagihan";

  const [state, setState] = useState<StateFase23 | null>(null);
  const [subJaminan, setSubJaminan] = useState<"bg" | "asuransi">("bg");
  const [subAkun, setSubAkun] = useState<"rekon" | "alokasi" | "ekspor">("rekon");
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaState23());
    muat();
    window.addEventListener("magflow-sync-fase23", muat);
    return () => window.removeEventListener("magflow-sync-fase23", muat);
  }, []);

  if (!state) return null;

  const drafBast = state.invoices.find((i) => i.statusTempo === "draf_bast");
  const piutang = state.invoices.filter((i) => i.statusTempo !== "draf_bast");
  const dipilihHutang = state.hutangVendor.filter((h) => h.dipilih && !h.dijadwalkan);
  const totalPilih = dipilihHutang.reduce((acc, h) => acc + h.nominal, 0);

  function toggleHutang(id: string) {
    setState(
      ubahState23((s) => ({
        ...s,
        hutangVendor: s.hutangVendor.map((h) => (h.id === id ? { ...h, dipilih: !h.dipilih } : h)),
      })),
    );
  }

  function jadwalkanBayar() {
    if (dipilihHutang.length === 0) return;
    setState(
      ubahState23((s) => ({
        ...s,
        hutangVendor: s.hutangVendor.map((h) =>
          h.dipilih ? { ...h, dijadwalkan: true, dipilih: false } : h,
        ),
      })),
    );
    setPesan(
      `${dipilihHutang.length} tagihan (${formatRupiah(totalPilih)}) dijadwalkan bayar Kamis. File transfer massal KlikBCA Bisnis siap.`,
    );
  }

  function jalankanRekonCsv(teksCsv: string) {
    const parsed = parseMutasiCsv(teksCsv);
    if (parsed.length === 0) {
      setPesan("Berkas CSV tidak memuat baris mutasi yang valid.");
      return;
    }
    const ref: ReferensiCocok[] = [
      ...state!.invoices.map((i) => ({
        nomor: i.nomor,
        pihak: i.proyekTermin,
        nominal: i.nominal,
        arah: "masuk" as const,
      })),
      ...state!.hutangVendor.map((h) => ({
        nomor: h.nomor,
        pihak: h.vendor,
        nominal: h.nominal,
        arah: "keluar" as const,
      })),
    ];
    const hasil = rekonsiliasiBatch(parsed, ref);
    const cocokCount = hasil.filter((h) => h.status === "Cocok").length;
    setState(
      ubahState23((s) => ({
        ...s,
        mutasiBank: [...hasil, ...s.mutasiBank],
      })),
    );
    setPesan(`Rekonsiliasi otomatis selesai: ${cocokCount} dari ${hasil.length} mutasi langsung cocok.`);
  }

  function cocokkanManual(id: string) {
    setState(
      ubahState23((s) => ({
        ...s,
        mutasiBank: s.mutasiBank.map((m) =>
          m.id === id ? { ...m, status: "Cocok", referensi: "Dicocokkan manual oleh Finance" } : m,
        ),
      })),
    );
    setPesan("Mutasi bank dicocokkan manual.");
  }

  function eksporJurnal() {
    const rows = [
      { Tanggal: "2026-11-28", Akun: "1101 Bank BCA", Keterangan: "Transfer masuk PLN UIT", Debit: 1270000000, Kredit: 0 },
      { Tanggal: "2026-11-27", Akun: "5102 Biaya Subkon", Keterangan: "Transfer ke CV Mitra Teknik", Debit: 25200000, Kredit: 0 },
      { Tanggal: "2026-11-30", Akun: "6109 Biaya Admin Bank", Keterangan: "Biaya admin bank BCA", Debit: 185000, Kredit: 0 },
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Jurnal November 2026");
    XLSX.writeFile(wb, "Ekspor-Jurnal-Akuntansi-Magflow-Nov2026.xlsx");
    setPesan("Jurnal akuntansi berhasil diekspor tanpa error (.xlsx).");
  }

  return (
    <main className="space-y-5">
      {pesan && (
        <div role="status" className="rounded-daftar border border-baik/25 bg-[#E8F5EC] px-4 py-2.5 text-label text-baik">
          {pesan}
        </div>
      )}

      {/* 1. W-Tagihan */}
      {tab === "tagihan" && (
        <div className="space-y-5">
          <h1 className="text-judul font-semibold text-teks">Tagihan</h1>

          {drafBast && (
            <section className="kartu flex flex-wrap items-center justify-between gap-4 border-aksen/40 p-5">
              <div>
                <p className="text-[12px] text-samar">
                  Dibuat otomatis dari BAST yang ditandatangani di lokasi
                </p>
                <p className="mt-0.5 text-isi-lg font-semibold text-teks">
                  {drafBast.nomor}, {drafBast.proyekTermin}
                </p>
                <p className="text-label text-teks-2">
                  {drafBast.jatuhTempo}. BAST, 6 laporan uji, dan rekap timesheet sudah dilampirkan.
                </p>
                <p className="mt-2 text-[26px] font-semibold text-teks tabular-nums">
                  {formatRupiah(drafBast.nominal)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setState(
                    ubahState23((s) => ({
                      ...s,
                      invoices: s.invoices.map((i) =>
                        i.id === drafBast.id ? { ...i, statusTempo: "normal", jatuhTempo: "30 hari (terkirim)" } : i,
                      ),
                    })),
                  );
                  setPesan(`Invoice ${drafBast.nomor} diterbitkan dan dikirim ke klien.`);
                }}
                className="tombol tombol-utama"
              >
                Periksa dan kirim
              </button>
            </section>
          )}

          <section className="kartu overflow-x-auto">
            <div className="flex items-center justify-between border-b border-garis px-4 py-3.5">
              <p className="text-isi font-semibold text-teks">
                Piutang <span className="font-normal text-samar">Rp5,38 M belum dibayar</span>
              </p>
              <span className="text-[12px] text-samar">Pengingat otomatis H-7 dan H-1</span>
            </div>
            <table className="w-full text-left text-label">
              <thead className="border-b border-garis text-samar">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Invoice</th>
                  <th className="px-4 py-2.5 font-medium">Proyek dan termin</th>
                  <th className="px-4 py-2.5 font-medium">Jatuh tempo</th>
                  <th className="px-4 py-2.5 text-right font-medium">Sisa tagihan</th>
                  <th className="px-4 py-2.5 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {piutang.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-4 py-3.5 font-semibold text-teks">{inv.nomor}</td>
                    <td className="px-4 py-3.5 text-teks-2">{inv.proyekTermin}</td>
                    <td
                      className={`px-4 py-3.5 font-medium ${
                        inv.statusTempo === "lewat"
                          ? "text-bahaya"
                          : inv.statusTempo === "segera"
                            ? "text-peringatan"
                            : "text-teks-2"
                      }`}
                    >
                      {inv.jatuhTempo}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-teks tabular-nums">
                      {formatRupiah(inv.nominal)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setPesan(`Pengingat tagihan ${inv.nomor} dikirim ke klien.`)}
                        className="rounded-tombol border border-garis px-3 py-1.5 text-[12px] font-medium text-aksen hover:bg-latar"
                      >
                        {inv.statusTempo === "retensi" ? "Siapkan berkas" : "Kirim pengingat"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* 2. W-Hutang (Hutang vendor & arsip pajak) */}
      {tab === "hutang" && (
        <div className="space-y-5">
          <div>
            <h1 className="text-judul font-semibold text-teks">Hutang vendor</h1>
            <p className="text-label text-samar">
              {state.hutangVendor.length} tagihan terbuka. Pilih yang dibayar minggu ini.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <section className="kartu overflow-x-auto lg:col-span-8">
              <table className="w-full text-left text-label">
                <thead className="border-b border-garis text-samar">
                  <tr>
                    <th className="w-10 px-4 py-3" />
                    <th className="px-3 py-3 font-medium">Vendor</th>
                    <th className="px-3 py-3 font-medium">Proyek</th>
                    <th className="px-3 py-3 font-medium">Jatuh tempo</th>
                    <th className="px-4 py-3 text-right font-medium">Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {state.hutangVendor.map((h) => (
                    <tr key={h.id}>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          disabled={h.dijadwalkan}
                          checked={Boolean(h.dipilih)}
                          onChange={() => toggleHutang(h.id)}
                          className="h-4 w-4 accent-[#15499A]"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-teks">{h.vendor}</p>
                        <p className="text-[11px] text-samar">{h.nomor}</p>
                      </td>
                      <td className="px-3 py-3 text-teks-2">{h.proyek}</td>
                      <td className={`px-3 py-3 font-medium ${h.lewat ? "text-bahaya" : h.dijadwalkan ? "text-baik" : "text-peringatan"}`}>
                        {h.dijadwalkan ? "Dijadwalkan" : h.jatuhTempo}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-teks tabular-nums">
                        {formatRupiah(h.nominal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <aside className="kartu h-fit space-y-4 p-5 lg:col-span-4">
              <div>
                <p className="text-label text-samar">Dipilih untuk dibayar</p>
                <p className="mt-1 text-[28px] font-semibold text-teks tabular-nums">
                  {formatRupiah(totalPilih)}
                </p>
                <p className="text-[12px] text-samar">{dipilihHutang.length} tagihan</p>
              </div>
              <div className="space-y-1.5 border-t border-garis pt-3 text-label">
                <div className="flex justify-between"><span className="text-samar">Saldo BCA operasional</span><span>Rp1,92 M</span></div>
                <div className="flex justify-between"><span className="text-samar">Sisa setelah bayar</span><span className="font-medium">{formatRupiah(1920000000 - totalPilih)}</span></div>
              </div>
              <button
                type="button"
                disabled={dipilihHutang.length === 0}
                onClick={jadwalkanBayar}
                className="tombol tombol-utama w-full"
              >
                Jadwalkan bayar Kamis
              </button>
              <p className="text-[11px] text-samar">
                Di atas Rp200 jt per vendor perlu persetujuan direktur. File transfer massal dibuat
                untuk KlikBCA Bisnis.
              </p>
            </aside>
          </div>

          {/* Arsip pajak */}
          <section className="kartu divide-y divide-garis text-label">
            <div className="flex justify-between px-4 py-3">
              <span className="text-isi font-semibold text-teks">Arsip pajak (e-Faktur & PPh 23)</span>
              <span className="text-samar">Masa November 2026</span>
            </div>
            <div className="flex justify-between px-4 py-3">
              <div><p className="font-medium text-teks">Faktur pajak masukan</p><p className="text-[12px] text-samar">12 faktur, PPN Rp96,4 jt, sudah dikreditkan</p></div>
              <span className="font-medium text-baik">Lengkap</span>
            </div>
            <div className="flex justify-between px-4 py-3">
              <div><p className="font-medium text-teks">Bukti potong PPh 23</p><p className="text-[12px] text-samar">4 vendor jasa, Rp7,8 jt</p></div>
              <span className="font-medium text-peringatan">1 belum dibuat ›</span>
            </div>
            <div className="flex justify-between px-4 py-3">
              <div><p className="font-medium text-teks">Faktur pajak keluaran</p><p className="text-[12px] text-samar">PLN UIT, termin 2</p></div>
              <span className="text-samar">Terbit 28 Nov</span>
            </div>
          </section>
        </div>
      )}

      {/* 3. W-Jaminan (Bank garansi & Asuransi) */}
      {tab === "jaminan" && (
        <div className="space-y-4">
          <h1 className="text-judul font-semibold text-teks">Jaminan dan asuransi</h1>
          <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
            {(
              [
                ["bg", "Bank garansi"],
                ["asuransi", "Asuransi"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubJaminan(id)}
                className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
                  subJaminan === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <section className="kartu divide-y divide-garis text-label">
            {(subJaminan === "bg"
              ? [
                  { n: "Jaminan pelaksanaan 5%", p: "GI Sukarame", b: "20 Jan", st: "Aktif" },
                  { n: "Jaminan uang muka 20%", p: "GI Sukarame", b: "20 Des", st: "Hampir habis" },
                  { n: "Jaminan pemeliharaan 5%", p: "PLTS Indofood", b: "Mar 2027", st: "Aktif" },
                  { n: "Jaminan penawaran", p: "GITET Lampung", b: "15 Des", st: "Aktif" },
                ]
              : [
                  { n: "Asuransi CAR (Contractor's All Risks)", p: "GI 150 kV Sukarame", b: "31 Des 2026", st: "Aktif" },
                  { n: "Asuransi kecelakaan kerja tambahan (JKK)", p: "Seluruh tim lapangan", b: "Jun 2027", st: "Aktif" },
                ]
            ).map((j) => (
              <div key={j.n} className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div>
                  <p className="text-isi font-semibold text-teks">{j.n}</p>
                  <p className="text-samar">{j.p} · Berakhir {j.b}</p>
                </div>
                <span className={j.st === "Aktif" ? "font-medium text-baik" : "font-medium text-peringatan"}>
                  {j.st}
                </span>
              </div>
            ))}
          </section>
        </div>
      )}

          {/* 4. W-Akuntansi (Rekonsiliasi otomatis CSV, Biaya kantor, Ekspor jurnal) */}
      {tab === "akuntansi" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-judul font-semibold text-teks">Akuntansi</h1>
              <p className="text-label text-samar">
                Rekonsiliasi mutasi bank otomatis, alokasi biaya kantor, dan ekspor jurnal.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="tombol tombol-kedua cursor-pointer text-label">
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void f.text().then(jalankanRekonCsv);
                  }}
                />
                Impor mutasi CSV
              </label>
              <button
                type="button"
                onClick={() =>
                  jalankanRekonCsv(
                    "tanggal,keterangan,arah,nominal\n2026-12-01,Transfer masuk Gardu distribusi Serpong,masuk,864000000\n2026-12-01,Transfer keluar PT Omicron Indonesia,keluar,48600000\n2026-12-01,Biaya admin bank bulanan,keluar,65000",
                  )
                }
                className="tombol tombol-kedua text-label"
              >
                Jalankan rekon otomatis (contoh)
              </button>
              <button type="button" onClick={eksporJurnal} className="tombol tombol-utama">
                Ekspor jurnal ke Excel
              </button>
            </div>
          </div>

          <div className="kartu grid grid-cols-3 divide-x divide-garis">
            <div className="p-4">
              <p className="text-[12px] text-samar">Total mutasi</p>
              <p className="mt-1 text-[26px] font-semibold text-teks">{state.mutasiBank.length}</p>
            </div>
            <div className="p-4">
              <p className="text-[12px] text-samar">Cocok otomatis</p>
              <p className="mt-1 text-[26px] font-semibold text-baik">
                {state.mutasiBank.filter((m) => m.status === "Cocok").length}
              </p>
            </div>
            <div className="p-4">
              <p className="text-[12px] text-samar">Perlu dicek</p>
              <p className="mt-1 text-[26px] font-semibold text-peringatan">
                {state.mutasiBank.filter((m) => m.status === "Perlu dicek").length}
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
            {(
              [
                ["rekon", "Rekonsiliasi"],
                ["alokasi", "Biaya kantor"],
                ["ekspor", "Ekspor"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubAkun(id)}
                className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
                  subAkun === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {subAkun === "rekon" ? (
            <section className="kartu divide-y divide-garis text-label">
              {state.mutasiBank.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                  <div>
                    <p className="text-isi font-semibold text-teks">{m.keterangan}</p>
                    <p className="text-samar">
                      {m.tanggal} · {m.arah === "masuk" ? "Kredit (masuk)" : "Debit (keluar)"}
                      {m.referensi ? ` · ${m.referensi}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="font-semibold text-teks tabular-nums">{formatRupiah(m.nominal)}</p>
                      <p className={m.status === "Cocok" ? "text-baik" : "text-peringatan"}>{m.status}</p>
                    </div>
                    {m.status === "Perlu dicek" && (
                      <button
                        type="button"
                        onClick={() => cocokkanManual(m.id)}
                        className="rounded-tombol bg-aksen px-3 py-1.5 text-[12px] font-medium text-white"
                      >
                        Cocokkan
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </section>
          ) : (
            <section className="kartu divide-y divide-garis text-label">
              {(subAkun === "alokasi"
                ? [
                    { m: "Alokasi overhead kantor Tangerang (proporsi nilai kontrak)", t: "Nov 2026", v: "Rp68 jt", s: "Dibagi ke 4 proyek" },
                  ]
                : [
                    { m: "Format Accurate / Jurnal.id (.xlsx)", t: "Siap ekspor", v: `${state.mutasiBank.length} baris`, s: "Tanpa error" },
                  ]
              ).map((r) => (
                <div key={r.m} className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <div>
                    <p className="text-isi font-semibold text-teks">{r.m}</p>
                    <p className="text-samar">{r.t}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-teks">{r.v}</p>
                    <p className="text-baik">{r.s}</p>
                  </div>
                </div>
              ))}
            </section>
          )}
        </div>
      )}
    </main>
  );
}

export default function HalamanKeuanganKantor() {
  return (
    <Suspense fallback={<div className="garis-memuat h-1 w-32 rounded-full" />}>
      <IsiKeuangan />
    </Suspense>
  );
}
