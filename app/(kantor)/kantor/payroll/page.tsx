"use client";

import { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import {
  bacaStateFase1,
  ubahStateFase1,
  type BarisPayroll,
  type StateFase1,
} from "@/lib/fase1/store";
import { formatRupiah } from "@/lib/format";
import { kirimMutasiDb } from "@/lib/db-mutasi";

/**
 * Layar W-Payroll (Rekap payroll bulanan & ekspor Excel) mengikuti kanvas hal-27:
 * - Ekspor rekap ke Excel (.xlsx) menggunakan SheetJS.
 * - Periode yang dikunci tidak bisa diubah (PRD 1.7).
 */
export default function HalamanPayrollKantor() {
  const [state, setState] = useState<StateFase1 | null>(null);
  const [terpilih, setTerpilih] = useState<BarisPayroll | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaStateFase1());
    muat();
    window.addEventListener("magflow-sync-fase1", muat);
    return () => window.removeEventListener("magflow-sync-fase1", muat);
  }, []);

  if (!state) return null;

  const p = state.payroll;
  const sisaChecklist = [
    !p.checklist.lemburDisetujui,
    !p.checklist.absenLuarDiputuskan,
    !p.checklist.kasbonDiingatkan,
  ].filter(Boolean).length;

  function selesaikanChecklist(kunci: keyof StateFase1["payroll"]["checklist"], catatan: string) {
    if (p.dikunci) return;
    const baru = ubahStateFase1((s) => ({
      ...s,
      payroll: {
        ...s.payroll,
        checklist: { ...s.payroll.checklist, [kunci]: true },
      },
      riwayatAudit: [
        { id: `au-${Date.now()}`, judul: `Payroll ${s.payroll.bulanLabel}: ${catatan}`, waktu: "Baru saja" },
        ...s.riwayatAudit,
      ],
    }));
    setState(baru);
    setPesan(catatan);
  }

  function kunciPeriode() {
    if (p.dikunci) return;
    const baru = ubahStateFase1((s) => ({
      ...s,
      payroll: { ...s.payroll, dikunci: true },
      riwayatAudit: [
        {
          id: `au-${Date.now()}`,
          judul: `Rina mengunci periode payroll ${s.payroll.bulanLabel}`,
          waktu: "Baru saja",
        },
        ...s.riwayatAudit,
      ],
    }));
    setState(baru);
    void kirimMutasiDb("payroll_kunci", { bulan: "2026-11-01" });
    setPesan(`Periode ${p.bulanLabel} dikunci. Data rekap tidak dapat diubah lagi.`);
  }

  function unduhExcel() {
    const rows = p.baris.map((b) => ({
      Karyawan: b.nama,
      Jabatan: b.jabatan,
      "Hari masuk": b.hariMasuk,
      "Lembur (jam)": b.lemburJam,
      "Hari di site": b.diSite,
      SPPD: b.sppd,
      "Potong kasbon (Rp)": b.potongKasbon,
      "Perkiraan gaji (Rp)": b.gajiPerkiraan,
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Rekap Payroll");
    XLSX.writeFile(wb, `Rekap-Payroll-${p.bulanLabel.replace(/\s+/g, "-")}.xlsx`);
    setPesan(`Berkas Rekap-Payroll-${p.bulanLabel.replace(/\s+/g, "-")}.xlsx berhasil diunduh.`);
  }

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-judul font-semibold text-teks">Rekap payroll {p.bulanLabel}</h1>
            {p.dikunci && (
              <span className="rounded-md bg-[#E8F5EC] px-2.5 py-1 text-[12px] font-medium text-baik">
                Periode dikunci
              </span>
            )}
          </div>
          <p className="text-label text-samar">{p.rentangLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!p.dikunci && (
            <button type="button" onClick={kunciPeriode} className="tombol tombol-kedua">
              Kunci periode
            </button>
          )}
          <button type="button" onClick={unduhExcel} className="tombol tombol-utama">
            Unduh Excel untuk payroll
          </button>
        </div>
      </div>

      {pesan && (
        <div role="status" className="rounded-daftar border border-baik/25 bg-[#E8F5EC] px-4 py-2.5 text-label text-baik">
          {pesan}
        </div>
      )}

      {/* Checklist sebelum diunduh (hal-27) */}
      <section className="kartu space-y-3 p-5">
        <p className="text-label font-semibold text-teks">
          {p.dikunci
            ? "Periode sudah dikunci — data tidak dapat diubah."
            : sisaChecklist > 0
              ? `Sebelum diunduh, selesaikan ${sisaChecklist} hal:`
              : "Semua pemeriksaan sebelum payroll sudah selesai."}
        </p>

        <div className="divide-y divide-garis text-isi">
          <div className="flex items-center justify-between gap-3 py-2.5">
            <span className={p.checklist.lemburDisetujui ? "text-samar line-through" : "text-teks"}>
              2 lembur belum disetujui PM
            </span>
            <button
              type="button"
              disabled={p.dikunci || p.checklist.lemburDisetujui}
              onClick={() => selesaikanChecklist("lemburDisetujui", "2 lembur disetujui semua.")}
              className="text-label font-medium text-aksen disabled:text-samar"
            >
              {p.checklist.lemburDisetujui ? "Selesai" : "Setujui semua"}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 py-2.5">
            <span className={p.checklist.absenLuarDiputuskan ? "text-samar line-through" : "text-teks"}>
              1 absen luar area belum diputuskan
            </span>
            <button
              type="button"
              disabled={p.dikunci || p.checklist.absenLuarDiputuskan}
              onClick={() =>
                selesaikanChecklist("absenLuarDiputuskan", "1 absen luar area disetujui.")
              }
              className="text-label font-medium text-aksen disabled:text-samar"
            >
              {p.checklist.absenLuarDiputuskan ? "Selesai" : "Setujui"}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 py-2.5">
            <span className={p.checklist.kasbonDiingatkan ? "text-samar line-through" : "text-teks"}>
              4 kasbon belum dipertanggungjawabkan
            </span>
            <button
              type="button"
              disabled={p.dikunci || p.checklist.kasbonDiingatkan}
              onClick={() =>
                selesaikanChecklist(
                  "kasbonDiingatkan",
                  "Pengingat kasbon dikirim lewat WhatsApp ke 4 karyawan.",
                )
              }
              className="text-label font-medium text-aksen disabled:text-samar"
            >
              {p.checklist.kasbonDiingatkan ? "Diingatkan" : "Kirim pengingat"}
            </button>
          </div>
        </div>
      </section>

      {/* Tabel rekap payroll */}
      <section className="kartu overflow-x-auto">
        <table className="w-full text-left text-label">
          <thead className="border-b border-garis text-samar">
            <tr>
              <th className="px-4 py-3 font-medium">Karyawan</th>
              <th className="px-4 py-3 text-right font-medium">Hari masuk</th>
              <th className="px-4 py-3 text-right font-medium">Lembur</th>
              <th className="px-4 py-3 text-right font-medium">Di site</th>
              <th className="px-4 py-3 text-right font-medium">SPPD</th>
              <th className="px-4 py-3 text-right font-medium">Potong kasbon</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-garis">
            {p.baris.map((b) => (
              <tr
                key={b.id}
                onClick={() => setTerpilih(b)}
                className="cursor-pointer hover:bg-latar/60"
              >
                <td className="px-4 py-3.5">
                  <p className="text-isi font-semibold text-teks">{b.nama}</p>
                  <p className="text-[12px] text-samar">{b.jabatan}</p>
                </td>
                <td className="px-4 py-3.5 text-right text-isi tabular-nums">{b.hariMasuk}</td>
                <td className="px-4 py-3.5 text-right text-isi tabular-nums">{b.lemburJam} jam</td>
                <td className="px-4 py-3.5 text-right text-isi tabular-nums">{b.diSite}</td>
                <td className="px-4 py-3.5 text-right text-isi tabular-nums">{b.sppd}</td>
                <td className="px-4 py-3.5 text-right text-isi tabular-nums">
                  {formatRupiah(b.potongKasbon)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-garis px-4 py-3 text-[12px] text-samar">
          Menampilkan {p.baris.length} karyawan aktif. Klik baris untuk melihat ringkasan kehadiran.
        </p>
      </section>

      {terpilih && (
        <div className="kartu flex flex-wrap items-center justify-between gap-4 p-4">
          <div>
            <p className="text-label text-samar">Rincian kehadiran {p.bulanLabel}</p>
            <p className="text-isi font-semibold text-teks">
              {terpilih.nama} ({terpilih.jabatan})
            </p>
            <p className="text-label text-teks-2">
              {terpilih.hariMasuk} hari masuk ({terpilih.diSite} hari di site), {terpilih.lemburJam}{" "}
              jam lembur server, potongan kasbon {formatRupiah(terpilih.potongKasbon)}, perkiraan
              terima bersih {formatRupiah(terpilih.gajiPerkiraan)}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTerpilih(null)}
            className="text-label font-medium text-aksen"
          >
            Tutup
          </button>
        </div>
      )}
    </main>
  );
}
