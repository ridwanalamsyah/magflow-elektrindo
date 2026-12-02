"use client";

import { useState } from "react";
import Link from "next/link";
import { LogoNama } from "@/components/logo";
import { ubahState23 } from "@/lib/fase23/store";

const LOWONGAN = [
  { id: "l1", judul: "Helper Proyek GITET 275 kV Lampung", jenis: "Tenaga harian per proyek", lokasi: "Lampung", kuota: "4 orang", syarat: "Pengalaman penarikan kabel kontrol / gardu induk, diutamakan punya AK3." },
  { id: "l2", judul: "Teknisi Testing & Commissioning", jenis: "PKWT / Tetap", lokasi: "Jawa & Sumatera", kuota: "3 orang", syarat: "Terbiasa Omicron CPC 100 / CMC 356, sertifikat AK3 listrik aktif." },
  { id: "l3", judul: "Installer PLTS Atap Industri", jenis: "Tenaga harian per proyek", lokasi: "Cikarang & Cikupa", kuota: "6 orang", syarat: "Sertifikat bekerja di ketinggian, pengalaman mounting & string DC." },
  { id: "l4", judul: "HSE Officer Lapangan", jenis: "PKWT", lokasi: "Lampung & Banten", kuota: "2 orang", syarat: "Sertifikat Ahli K3 Umum / AK3 Listrik Kemnaker aktif." },
];

/**
 * Layar P-Karier (Halaman karier & rekrutmen tenaga harian per proyek — hal-44 & PRD Fase 4).
 * Lamaran langsung masuk ke Web Kantor › Tim › Pengembangan › Tenaga harian.
 */
export default function HalamanKarier() {
  const [posisi, setPosisi] = useState(LOWONGAN[0].judul);
  const [nama, setNama] = useState("");
  const [noHp, setNoHp] = useState("");
  const [domisili, setDomisili] = useState("");
  const [pengalaman, setPengalaman] = useState("");
  const [punyaAk3, setPunyaAk3] = useState(true);
  const [terkirim, setTerkirim] = useState(false);
  const [mengirim, setMengirim] = useState(false);

  async function kirimLamaran(e: React.FormEvent) {
    e.preventDefault();
    if (!nama.trim() || !noHp.trim()) return;
    setMengirim(true);
    let serverId: string | null = null;
    try {
      const res = await fetch("/api/publik/lamaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          posisi,
          nama: nama.trim(),
          noHp: noHp.trim(),
          domisili: domisili.trim() || "Indonesia",
          pengalaman: pengalaman.trim() || "Siap ditempatkan di proyek",
          punyaAk3,
        }),
      });
      if (res.ok) {
        const body = (await res.json()) as { id?: string };
        if (body.id) serverId = body.id;
      }
    } catch {
      // Tetap lanjut simpan lokal saat offline
    }

    ubahState23((s) => ({
      ...s,
      lamaranHarian: [
        {
          id: serverId ?? `lam-${Date.now()}`,
          posisi,
          nama: nama.trim(),
          noHp: noHp.trim(),
          domisili: domisili.trim() || "Indonesia",
          pengalaman: pengalaman.trim() || "Siap ditempatkan di proyek",
          punyaAk3,
          status: "Baru",
          tanggal: "Hari ini",
        },
        ...s.lamaranHarian,
      ],
    }));
    setTerkirim(true);
    setMengirim(false);
    setNama("");
    setNoHp("");
    setDomisili("");
    setPengalaman("");
  }

  return (
    <div className="min-h-dvh bg-latar text-teks">
      <header className="border-b border-garis bg-kartu">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <Link href="/">
            <LogoNama />
          </Link>
          <Link href="/" className="text-label font-medium text-aksen hover:underline">
            Kembali ke website
          </Link>
        </div>
      </header>

      <section className="bg-pita py-12 text-white">
        <div className="mx-auto max-w-5xl space-y-2 px-5">
          <p className="text-label text-white/70">Karier · PT. Magflow Elektrindo Persada</p>
          <h1 className="text-[32px] font-semibold">Bergabung bersama tim lapangan kami</h1>
          <p className="max-w-xl text-isi text-white/80">
            Kami membuka rekrutmen teknisi tetap dan tenaga harian per proyek untuk gardu induk
            70–500 kV serta PLTS industri.
          </p>
        </div>
      </section>

      <main className="mx-auto grid max-w-5xl gap-8 px-5 py-10 lg:grid-cols-12">
        <section className="space-y-3 lg:col-span-7">
          <h2 className="text-isi-lg font-semibold text-teks">Posisi terbuka</h2>
          {LOWONGAN.map((l) => {
            const aktif = posisi === l.judul;
            return (
              <article
                key={l.id}
                onClick={() => {
                  setPosisi(l.judul);
                  setTerkirim(false);
                }}
                className={`kartu cursor-pointer space-y-1.5 p-5 transition-colors ${
                  aktif ? "border-aksen ring-1 ring-aksen/25" : "hover:bg-kartu/80"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-isi font-semibold text-teks">{l.judul}</h3>
                  <span className="shrink-0 rounded-md bg-aksen/10 px-2.5 py-0.5 text-[12px] font-medium text-aksen">
                    {l.kuota}
                  </span>
                </div>
                <p className="text-label text-samar">
                  {l.jenis} · {l.lokasi}
                </p>
                <p className="text-label text-teks-2">{l.syarat}</p>
              </article>
            );
          })}
        </section>

        <aside className="lg:col-span-5">
          <form onSubmit={kirimLamaran} className="kartu space-y-4 p-6">
            <div>
              <h2 className="text-isi-lg font-semibold text-teks">Lamar posisi ini</h2>
              <p className="text-label text-aksen">{posisi}</p>
            </div>

            {terkirim && (
              <div role="status" className="rounded-daftar bg-[#E8F5EC] p-3.5 text-label text-baik">
                Lamaran diterima dan langsung masuk ke antrean HR (Web Kantor › Tim › Pengembangan ›
                Tenaga harian).
              </div>
            )}

            <div className="space-y-3 text-label">
              <div>
                <label className="mb-1 block text-samar">Nama lengkap</label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
                />
              </div>
              <div>
                <label className="mb-1 block text-samar">Nomor WhatsApp</label>
                <input
                  type="tel"
                  required
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                  placeholder="0812 xxxx xxxx"
                  className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
                />
              </div>
              <div>
                <label className="mb-1 block text-samar">Domisili</label>
                <input
                  type="text"
                  value={domisili}
                  onChange={(e) => setDomisili(e.target.value)}
                  placeholder="mis. Bandar Lampung / Tangerang"
                  className="h-11 w-full rounded-tombol border border-garis px-3 text-isi"
                />
              </div>
              <div>
                <label className="mb-1 block text-samar">Ringkasan pengalaman</label>
                <textarea
                  rows={3}
                  value={pengalaman}
                  onChange={(e) => setPengalaman(e.target.value)}
                  placeholder="Proyek listrik / PLTS yang pernah dikerjakan"
                  className="w-full rounded-daftar border border-garis p-3 text-isi"
                />
              </div>
              <label className="flex min-h-ketuk cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={punyaAk3}
                  onChange={(e) => setPunyaAk3(e.target.checked)}
                  className="h-4 w-4 accent-[#15499A]"
                />
                <span className="text-teks">Saya memiliki sertifikat AK3 / K3 aktif</span>
              </label>
            </div>

            <button type="submit" disabled={mengirim} className="tombol tombol-utama w-full disabled:opacity-60">
              {mengirim ? "Mengirim ke Supabase HR..." : "Kirim lamaran ke HR"}
            </button>
          </form>
        </aside>
      </main>
    </div>
  );
}
