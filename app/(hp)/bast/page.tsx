"use client";

import { useState } from "react";
import Link from "next/link";
import { KanvasTtd } from "@/components/kanvas-ttd";
import { LayarSukses } from "@/components/layar-sukses";
import { ubahState23 } from "@/lib/fase23/store";
import { kirimMutasiDb } from "@/lib/db-mutasi";

/**
 * Layar M-BAST (Tanda tangan BAST di lokasi) mengikuti kanvas hal-05:
 * Tanda tangan klien langsung membuat draf invoice termin di W-Tagihan & PostgreSQL!
 */
export default function HalamanBast() {
  const [ttd, setTtd] = useState<string | null>(null);
  const [nomorInv, setNomorInv] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);

  async function kirimBast() {
    if (!ttd || mengirim) return;
    setMengirim(true);
    const res = await kirimMutasiDb<{ bastNomor?: string; invoiceNomor?: string }>("bast_ttd", {
      judul: "Pengujian trafo 60 MVA selesai — BAST tahap 2",
      terminPersen: 45,
      nilaiTermin: 2122875000,
      penandatangan: "Ir. Bayu Setiawan",
    });
    const nomor = res.data?.invoiceNomor ?? `INV/MEP/2612/${Math.floor(100 + Math.random() * 899)}`;
    ubahState23((s) => ({
      ...s,
      bastDitandatangani: true,
      invoices: [
        {
          id: `inv-${Date.now()}`,
          nomor,
          proyekTermin: "GI 150 kV Sukarame — Termin BAST tahap 2 (45%)",
          jatuhTempo: "Jatuh tempo 30 hari · baru dibuat dari BAST HP",
          statusTempo: "draf_bast",
          nominal: 2122875000,
          dariBast: true,
        },
        ...s.invoices.filter((i) => i.id !== "inv-0"),
      ],
    }));
    setMengirim(false);
    setNomorInv(nomor);
  }

  if (nomorInv) {
    return (
      <LayarSukses
        judul="BAST ditandatangani"
        subjudul={`Draf invoice termin ${nomorInv} (Rp2.122.875.000) otomatis dibuat untuk tim Finance.`}
        rincian={{
          judul: "Pengujian trafo 60 MVA selesai",
          barisKedua: "Ditandatangani Ir. Bayu Setiawan di GI 150 kV Sukarame",
          statusTeks: "Draf invoice siap diperiksa di Web Kantor › Keuangan",
          statusJenis: "baik",
        }}
        tombolUtama={{ label: "Lihat draf invoice (W-Tagihan)", href: "/kantor/keuangan" }}
        tautanKedua={{ label: "Kembali ke beranda", href: "/beranda" }}
      />
    );
  }

  return (
    <main className="min-h-dvh bg-latar pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center gap-1 border-b border-garis bg-kartu px-2">
        <Link href="/menu" className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar">
          ‹
        </Link>
        <h1 className="text-isi font-medium text-teks">BAST tahap 2</h1>
      </header>

      <div className="space-y-4 px-4 pt-4">
        <section className="kartu space-y-2.5 p-4">
          <h2 className="text-isi-lg font-semibold text-teks">Pengujian trafo 60 MVA selesai</h2>
          <div className="space-y-1 text-label">
            <div className="flex justify-between">
              <span className="text-samar">Lampiran</span>
              <span className="font-medium text-teks">6 laporan uji, 42 foto</span>
            </div>
            <div className="flex justify-between">
              <span className="text-samar">Penanda tangan klien</span>
              <span className="font-medium text-teks">Ir. Bayu Setiawan</span>
            </div>
            <div className="flex justify-between">
              <span className="text-samar">Nilai termin 45%</span>
              <span className="font-semibold text-teks">Rp2.122.875.000</span>
            </div>
          </div>
          <Link href="/verifikasi/UJI-2026-081" className="inline-block text-label font-medium text-aksen">
            Baca lampiran laporan uji
          </Link>
        </section>

        <section className="kartu p-4">
          <KanvasTtd onUbah={setTtd} />
        </section>

        <div className="rounded-daftar bg-aksen/8 p-3.5 text-label text-aksen">
          Setelah ditandatangani, draf invoice termin BAST tahap 2 dibuat otomatis untuk finance.
        </div>

        <button
          type="button"
          disabled={!ttd || mengirim}
          onClick={() => void kirimBast()}
          className="tombol tombol-utama w-full"
        >
          {mengirim ? "Menyimpan BAST & draf invoice..." : "Tanda tangani dan kirim"}
        </button>
      </div>
    </main>
  );
}
