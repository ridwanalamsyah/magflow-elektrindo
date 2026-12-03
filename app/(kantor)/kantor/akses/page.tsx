"use client";

import { useEffect, useState } from "react";
import {
  bacaStateFase1,
  DAFTAR_HAK_AKSES,
  PERAN_MATRIKS,
  ubahStateFase1,
  type StateFase1,
} from "@/lib/fase1/store";
import type { Peran } from "@/lib/peran";

/**
 * Layar W-Akses (Peran, hak akses, dan riwayat perubahan) mengikuti kanvas hal-40:
 * - Hak akses Direktur tidak pernah bisa dicabut.
 * - Setiap perubahan langsung tercatat di Riwayat perubahan (audit_log).
 */
export default function HalamanAksesKantor() {
  const [state, setState] = useState<StateFase1 | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaStateFase1());
    muat();
    window.addEventListener("magflow-sync-fase1", muat);
    return () => window.removeEventListener("magflow-sync-fase1", muat);
  }, []);

  if (!state) return null;

  function toggleHak(hakId: string, hakJudul: string, peran: Exclude<Peran, "klien">, labelPeran: string) {
    if (peran === "direktur") return; // Hak direktur tidak bisa dicabut
    const nilaiLama = Boolean(state?.matriksAkses[hakId]?.[peran]);
    const nilaiBaru = !nilaiLama;

    const baru = ubahStateFase1((s) => ({
      ...s,
      matriksAkses: {
        ...s.matriksAkses,
        [hakId]: {
          ...s.matriksAkses[hakId],
          [peran]: nilaiBaru,
        },
      },
      riwayatAudit: [
        {
          id: `au-${Date.now()}`,
          judul: `Rina mengubah: ${labelPeran} ${nilaiBaru ? "boleh" : "tidak lagi boleh"} ${hakJudul.toLowerCase()}`,
          waktu: "Baru saja",
        },
        ...s.riwayatAudit,
      ],
    }));
    setState(baru);
  }

  function unduhLogCsv() {
    const baris = [
      "Waktu,Perubahan",
      ...state!.riwayatAudit.map((r) => `"${r.waktu}","${r.judul.replace(/"/g, '""')}"`),
    ];
    const blob = new Blob([baris.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "audit-log-90-hari-magflow.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="space-y-5">
      <div>
        <h1 className="text-judul font-semibold text-teks">Peran dan hak akses</h1>
        <p className="text-label text-samar">
          Siapa boleh melihat dan menyetujui apa. Setiap perubahan tercatat.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Matriks hak akses */}
        <section className="kartu overflow-x-auto lg:col-span-8">
          <table className="w-full text-left text-label">
            <thead className="border-b border-garis text-samar">
              <tr>
                <th className="px-4 py-3 font-medium">Hak</th>
                {PERAN_MATRIKS.map((p) => (
                  <th key={p.id} className="px-2 py-3 text-center font-medium">
                    {p.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-garis">
              {DAFTAR_HAK_AKSES.map((h) => (
                <tr key={h.id}>
                  <td className="px-4 py-3.5">
                    <p className="text-isi font-medium text-teks">{h.judul}</p>
                    <p className="text-[12px] text-samar">{h.deskripsi}</p>
                  </td>
                  {PERAN_MATRIKS.map((p) => {
                    const aktif = Boolean(state.matriksAkses[h.id]?.[p.id]);
                    const terkunci = p.id === "direktur";
                    return (
                      <td key={p.id} className="px-2 py-3.5 text-center">
                        <button
                          type="button"
                          disabled={terkunci}
                          onClick={() => toggleHak(h.id, h.judul, p.id, p.label)}
                          aria-label={`${p.label} ${h.judul}`}
                          aria-pressed={aktif}
                          className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full border transition-colors ${
                            terkunci
                              ? "cursor-not-allowed border-aksen/40 bg-aksen/45 text-white"
                              : aktif
                                ? "border-aksen bg-aksen text-white"
                                : "border-garis bg-kartu hover:border-aksen/50"
                          }`}
                        >
                          {aktif && (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <path d="M20 6 9 17l-5-5" />
                            </svg>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-garis px-4 py-3 text-[12px] text-samar">
            Persetujuan di atas Rp200 jt selalu naik ke direktur, apa pun perannya. Hak direktur
            tidak dapat dicabut.
          </p>
        </section>

        {/* Panel kanan: Riwayat perubahan (audit_log) */}
        <aside className="kartu h-fit space-y-4 p-5 lg:col-span-4">
          <h2 className="text-isi-lg font-semibold text-teks">Riwayat perubahan</h2>
          <div className="divide-y divide-garis text-label">
            {state.riwayatAudit.slice(0, 8).map((r) => (
              <div key={r.id} className="py-3 first:pt-0">
                <p className="font-medium text-teks">{r.judul}</p>
                <p className="mt-0.5 text-[12px] text-samar">{r.waktu}</p>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={unduhLogCsv}
            className="text-label font-medium text-aksen hover:underline"
          >
            Unduh log 90 hari
          </button>
        </aside>
      </div>
    </main>
  );
}
