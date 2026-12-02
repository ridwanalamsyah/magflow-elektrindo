"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { simpanKeAntrean } from "@/lib/offline/sinkron";
import { ubahStateFase1 } from "@/lib/fase1/store";
import { LayarSukses } from "@/components/layar-sukses";

const TIM_SITE = [
  { id: "e1", nama: "Andi Saputra", jabatan: "Teknisi" },
  { id: "e2", nama: "Dedi Saputra", jabatan: "Teknisi" },
  { id: "e3", nama: "Fikri Ramadhan", jabatan: "Helper" },
  { id: "e4", nama: "Joko Susilo", jabatan: "Teknisi" },
  { id: "e5", nama: "Siti Rahma", jabatan: "HSE" },
];

/**
 * Layar M-AbsenTim (Absen tim dan mobilisasi saat sinyal sangat lemah) — hal-08.
 * Disimpan ke IndexedDB di HP dengan jam HP & GPS terakhir, otomatis terkirim
 * saat ada sinyal, dengan tanda "Absen oleh site lead" untuk HR.
 */
export default function HalamanAbsenTim() {
  const [tab, setTab] = useState<"masuk" | "mobilisasi">("masuk");
  const [hadir, setHadir] = useState<string[]>(["e1", "e2", "e3", "e5"]);
  const [online, setOnline] = useState(false);
  const [tersimpan, setTersimpan] = useState(false);

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  function toggle(id: string) {
    setHadir((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function simpan() {
    if (hadir.length === 0) return;
    await simpanKeAntrean(
      "attendance",
      {
        site_id: "00000000-0000-0000-0000-000000000201",
        jenis: "masuk",
        mode: tab,
        peserta_ids: hadir,
        waktu_hp: new Date().toISOString(),
        offline: true,
        dibuat_oleh_site_lead: true,
      },
      { cobaKirim: false },
    );
    ubahStateFase1((s) => ({
      ...s,
      riwayatAudit: [
        {
          id: `au-${Date.now()}`,
          judul: `Hendra (site lead) mencatat absen ${tab} offline untuk ${hadir.length} orang`,
          waktu: "Baru saja",
        },
        ...s.riwayatAudit,
      ],
    }));
    setTersimpan(true);
  }

  if (tersimpan) {
    return (
      <LayarSukses
        judul={`Absen ${tab} tersimpan di HP`}
        subjudul={`${hadir.length} orang tercatat oleh site lead dengan jam HP dan GPS terakhir. Akan terkirim otomatis saat ada sinyal.`}
        rincian={{
          judul: "GI 150 kV Sukarame · Tanda absen oleh site lead",
          barisKedua: "HR akan melihat penanda khusus untuk verifikasi rekap payroll.",
          statusTeks: "Tersimpan di HP (antrean offline)",
          statusJenis: "peringatan",
        }}
        tombolUtama={{ label: "Kembali ke beranda", href: "/beranda" }}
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
          <h1 className="text-isi font-medium text-teks">Absen tim</h1>
        </div>
        <span className="text-label text-samar">Sinyal lemah</span>
      </header>

      <div className="space-y-4 px-4 pt-4">
        <div>
          <h2 className="text-judul font-semibold text-teks">Absen tim</h2>
          <p className="text-label text-samar">
            Untuk site lead saat sinyal sangat lemah. Disimpan di HP, dikirim saat ada sinyal.
          </p>
        </div>

        <div className="grid grid-cols-2 rounded-daftar bg-[#E4E4E7]/80 p-1">
          {(
            [
              ["masuk", "Masuk"],
              ["mobilisasi", "Mobilisasi"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[40px] rounded-[9px] text-label font-medium ${
                tab === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <section className="kartu space-y-1.5 p-4">
          <p className="text-label text-samar">Sinyal di lokasi</p>
          <p className="text-[28px] leading-tight font-semibold text-teks">
            {online ? "Sinyal lemah / siap antre" : "Tidak ada"}
          </p>
          <p className="text-label text-teks-2">
            Absen disimpan dengan jam HP dan lokasi GPS terakhir. HR melihat tanda absen oleh site
            lead.
          </p>
        </section>

        <section className="space-y-1.5">
          <p className="px-1 text-label text-samar">Tim GI Sukarame, centang yang hadir</p>
          <div className="daftar">
            {TIM_SITE.map((o) => {
              const ok = hadir.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => toggle(o.id)}
                  className="flex min-h-[56px] w-full items-center justify-between px-4 py-3 text-left active:bg-latar"
                >
                  <div>
                    <p className="text-isi font-semibold text-teks">{o.nama}</p>
                    <p className="text-[12px] text-samar">{o.jabatan}</p>
                  </div>
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-md border ${
                      ok ? "border-aksen bg-aksen text-white" : "border-garis bg-kartu"
                    }`}
                  >
                    {ok ? "✓" : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <button
          type="button"
          disabled={hadir.length === 0}
          onClick={() => void simpan()}
          className="tombol tombol-utama w-full"
        >
          Simpan, {hadir.length} orang hadir
        </button>
      </div>
    </main>
  );
}
