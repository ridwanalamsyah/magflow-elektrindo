"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LayarSukses } from "@/components/layar-sukses";
import { bacaState23, ubahState23, type TemplateUji } from "@/lib/fase23/store";
import { kirimMutasiDb } from "@/lib/db-mutasi";

type Fasa = "R" | "S" | "T";
const INTI = ["1a-1n", "2a-2n", "3a-3n"] as const;

/**
 * Layar M-UjiVT (Form uji digital berbasis template) mengikuti kanvas hal-04:
 * - Membaca template aktif dari W-Template (template baru langsung muncul tanpa ubah kode).
 * - Galat dihitung otomatis saat mengetik; nilai di luar batas langsung merah.
 */
export default function HalamanUji() {
  const [templates, setTemplates] = useState<TemplateUji[]>([]);
  const [tplId, setTplId] = useState("tpl-vt");
  const [fasa, setFasa] = useState<Fasa>("R");
  const [nilai, setNilai] = useState<Record<string, string>>({
    "R:1a-1n": "1499.2",
    "R:2a-2n": "1497.9",
    "R:3a-3n": "",
  });
  const [kodeHasil, setKodeHasil] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);

  useEffect(() => {
    const muat = () => {
      const s = bacaState23();
      const aktif = s.templatesUji.filter((t) => t.status === "Aktif");
      setTemplates(aktif);
      if (aktif[0]) setTplId((prev) => prev || aktif[0].id);
    };
    muat();
    window.addEventListener("magflow-sync-fase23", muat);
    return () => window.removeEventListener("magflow-sync-fase23", muat);
  }, []);

  const tpl = templates.find((t) => t.id === tplId) ?? {
    id: "tpl-vt",
    nama: "Uji rasio VT",
    batasGalat: 0.5,
    rasioNominal: 1500,
    satuan: "150 kV : 100 V",
  };

  function hitung(valStr: string) {
    const num = Number(valStr.replace(",", "."));
    if (!valStr.trim() || Number.isNaN(num)) return { galat: null, lulus: null };
    const galat = Math.abs(((num - tpl.rasioNominal) / tpl.rasioNominal) * 100);
    return { galat, lulus: galat <= tpl.batasGalat };
  }

  const terisi = Object.values(nilai).filter((v) => v.trim().length > 0).length;
  const adaGagal = Object.values(nilai).some((v) => hitung(v).lulus === false);

  async function simpan() {
    if (menyimpan) return;
    setMenyimpan(true);
    const kodeDraft = `UJI-2026-${Math.floor(100 + Math.random() * 899)}`;
    const res = await kirimMutasiDb<{ kode?: string }>("uji_simpan", {
      kode: kodeDraft,
      judul: `${tpl.nama} — Bay trafo 2, GI 150 kV Sukarame`,
      alatUkur: "Omicron CPC 100 (MEP-AU-007)",
      hasil: nilai,
      lulus: !adaGagal,
      saksi: "Ir. Bayu Setiawan (PLN UPT)",
    });
    const kode = res.data?.kode ?? kodeDraft;
    ubahState23((s) => ({
      ...s,
      rekamUji: [
        {
          kode,
          judul: `${tpl.nama} — Bay trafo 2, GI 150 kV Sukarame`,
          site: "GI 150 kV Sukarame",
          tanggal: new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(new Date()),
          alatUkur: "Omicron CPC 100, MEP-AU-007",
          lulus: !adaGagal,
          saksi: "Ir. Bayu Setiawan (PLN UPT)",
        },
        ...s.rekamUji,
      ],
    }));
    setMenyimpan(false);
    setKodeHasil(kode);
  }

  if (kodeHasil) {
    return (
      <LayarSukses
        judul="Form uji tersimpan"
        subjudul={`Nomor laporan ${kodeHasil}. Kode QR keaslian siap dipakai untuk laporan PDF dan saksi PLN.`}
        rincian={{
          judul: `${tpl.nama} · ${adaGagal ? "Ada nilai di luar batas" : "Semua titik lulus"}`,
          barisKedua: "Alat ukur: Omicron CPC 100 (MEP-AU-007)",
          statusTeks: `Verifikasi QR publik: /verifikasi/${kodeHasil}`,
          statusJenis: adaGagal ? "peringatan" : "baik",
        }}
        tombolUtama={{ label: "Buka halaman verifikasi QR", href: `/verifikasi/${kodeHasil}` }}
        tautanKedua={{ label: "Kembali ke beranda", href: "/beranda" }}
      />
    );
  }

  return (
    <main className="min-h-dvh bg-latar pb-8">
      <header className="sticky top-0 z-10 flex h-13 items-center justify-between border-b border-garis bg-kartu px-2 pr-4">
        <div className="flex items-center gap-1">
          <Link href="/menu" className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar">
            ‹
          </Link>
          <h1 className="text-isi font-medium text-teks">{tpl.nama}</h1>
        </div>
        <span className="text-label text-samar">Tersimpan otomatis</span>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {templates.length > 1 && (
          <select
            value={tplId}
            onChange={(e) => setTplId(e.target.value)}
            aria-label="Pilih template form uji"
            className="h-11 w-full rounded-tombol border border-garis bg-kartu px-3 text-label font-medium text-teks"
          >
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                Template: {t.nama} (batas galat {t.batasGalat}%)
              </option>
            ))}
          </select>
        )}

        <div>
          <h2 className="text-[22px] font-semibold text-teks">VT bay trafo 2</h2>
          <p className="text-label text-samar">
            Nominal {tpl.satuan} ({tpl.rasioNominal}), batas galat {tpl.batasGalat}%
          </p>
        </div>

        <div className="space-y-1">
          <div className="flex justify-end text-[12px] text-samar">{terisi} dari 9 titik</div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-garis">
            <div className="h-full bg-aksen" style={{ width: `${(terisi / 9) * 100}%` }} />
          </div>
        </div>

        {/* Tab Fasa R / S / T */}
        <div className="grid grid-cols-3 gap-2">
          {(["R", "S", "T"] as const).map((f) => {
            const aktif = fasa === f;
            const terisiFasa = INTI.filter((i) => (nilai[`${f}:${i}`] ?? "").trim()).length;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFasa(f)}
                className={`rounded-tombol border px-3 py-2 text-center ${
                  aktif ? "border-aksen bg-aksen text-white" : "border-garis bg-kartu text-teks"
                }`}
              >
                <p className="text-label font-semibold">Fasa {f}</p>
                <p className={`text-[11px] ${aktif ? "text-white/80" : "text-samar"}`}>
                  {terisiFasa === 3 ? "Lengkap" : terisiFasa > 0 ? "Sebagian" : "Belum"}
                </p>
              </button>
            );
          })}
        </div>

        {/* Tabel input titik uji */}
        <section className="kartu overflow-hidden">
          <div className="grid grid-cols-12 border-b border-garis px-3.5 py-2.5 text-[12px] text-samar">
            <span className="col-span-3">Inti</span>
            <span className="col-span-4">Terukur</span>
            <span className="col-span-2">Galat</span>
            <span className="col-span-3 text-right">Hasil</span>
          </div>
          <div className="divide-y divide-garis">
            {INTI.map((inti) => {
              const key = `${fasa}:${inti}`;
              const val = nilai[key] ?? "";
              const h = hitung(val);
              const merah = h.lulus === false;
              return (
                <div
                  key={inti}
                  className={`grid grid-cols-12 items-center gap-2 px-3.5 py-3 ${
                    merah ? "bg-[#FEF2F2]" : ""
                  }`}
                >
                  <span className="col-span-3 text-isi font-semibold text-teks">{inti}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={val}
                    placeholder="Isi"
                    onChange={(e) => setNilai((prev) => ({ ...prev, [key]: e.target.value }))}
                    className={`col-span-4 h-10 rounded-md border px-2.5 text-isi tabular-nums focus:outline-none ${
                      merah
                        ? "border-bahaya bg-white font-semibold text-bahaya"
                        : "border-garis bg-kartu text-teks focus:border-aksen"
                    }`}
                  />
                  <span className={`col-span-2 text-label tabular-nums ${merah ? "font-semibold text-bahaya" : "text-teks-2"}`}>
                    {h.galat !== null ? `${h.galat.toFixed(2)}%` : "—"}
                  </span>
                  <span
                    className={`col-span-3 text-right text-label font-medium ${
                      h.lulus === null ? "text-samar" : h.lulus ? "text-baik" : "text-bahaya"
                    }`}
                  >
                    {h.lulus === null ? "Isi dulu" : h.lulus ? "Lulus" : "Di luar batas"}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <p className="px-1 text-[12px] text-samar">
          Galat dan hasil dihitung saat kamu mengetik. Nilai di luar batas langsung merah. Bisa diisi
          tanpa sinyal.
        </p>

        <div className="kartu flex items-center justify-between px-4 py-3 text-label">
          <span className="text-samar">Alat ukur</span>
          <span className="font-semibold text-teks">Omicron CPC 100, MEP-AU-007</span>
        </div>

        <button
          type="button"
          disabled={menyimpan}
          onClick={() => void simpan()}
          className="tombol tombol-utama w-full"
        >
          {menyimpan ? "Menyimpan hasil uji..." : "Simpan form uji"}
        </button>
      </div>
    </main>
  );
}
