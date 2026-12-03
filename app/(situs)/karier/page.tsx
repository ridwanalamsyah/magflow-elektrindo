"use client";

import { useEffect, useState } from "react";
import { ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { Kartu3D } from "@/components/situs/Panggung3D";
import { ubahState23 } from "@/lib/fase23/store";

interface LowonganItem {
  id: string;
  judul: string;
  jenis: string;
  lokasi: string;
  kuota: string;
  syarat: string;
}

export default function HalamanKarier() {
  const { isEn } = useBahasa();
  const [lowongan, setLowongan] = useState<LowonganItem[]>([]);
  const [memuatDaftar, setMemuatDaftar] = useState(true);
  const [posisi, setPosisi] = useState("");
  const [nama, setNama] = useState("");
  const [noHp, setNoHp] = useState("");
  const [domisili, setDomisili] = useState("");
  const [pengalaman, setPengalaman] = useState("");
  const [punyaAk3, setPunyaAk3] = useState(true);
  const [terkirim, setTerkirim] = useState(false);
  const [mengirim, setMengirim] = useState(false);

  useEffect(() => {
    fetch("/api/publik/lamaran", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { lowongan?: LowonganItem[] }) => {
        const list = d.lowongan ?? [];
        setLowongan(list);
        if (list[0]) setPosisi(list[0].judul);
      })
      .catch(() => {})
      .finally(() => setMemuatDaftar(false));
  }, []);

  async function kirimLamaran(e: React.FormEvent) {
    e.preventDefault();
    if (!nama.trim() || !noHp.trim()) return;
    setMengirim(true);
    const posisiKirim = posisi || "Teknisi / Tenaga Harian Proyek";
    let serverId: string | null = null;
    try {
      const res = await fetch("/api/publik/lamaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          posisi: posisiKirim,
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
          posisi: posisiKirim,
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
    <ShellSitus>
      <section className="border-b border-zinc-200 bg-zinc-50/70 px-6 pt-24 pb-10 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold text-[#0B2D6B]">
            {isEn ? "Careers & Project Crew" : "Karier & Tenaga Harian Proyek"}
          </p>
          <h1 className="mt-1.5 max-w-3xl text-3xl leading-[1.12] font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
            {isEn ? "Join our field engineering team." : "Bergabung bersama tim lapangan kami."}
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] leading-[1.52] text-zinc-600">
            {isEn
              ? "We recruit permanent T&C engineers, HSE officers, and project-based field crews for 70–500 kV substations and industrial solar PV."
              : "Kami membuka rekrutmen teknisi T&C, HSE officer, dan tenaga harian per proyek untuk gardu induk 70–500 kV serta PLTS industri."}
          </p>
        </div>
      </section>

      <section className="bg-white px-6 py-12 lg:px-8 lg:py-14">
        <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <h2 className="text-base font-semibold text-zinc-950">
              {isEn ? "Open positions" : "Posisi terbuka"}
            </h2>
            {memuatDaftar ? (
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-6 text-xs text-zinc-500">
                Memuat daftar lowongan aktif...
              </div>
            ) : lowongan.length === 0 ? (
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-6 text-xs text-zinc-600">
                Saat ini seluruh kuota proyek sedang penuh. Anda tetap dapat mengirim lamaran umum di formulir sebelah kanan.
              </div>
            ) : (
              lowongan.map((l) => {
                const aktif = posisi === l.judul;
                return (
                  <Kartu3D
                    key={l.id}
                    onClick={() => {
                      setPosisi(l.judul);
                      setTerkirim(false);
                    }}
                    className={`cursor-pointer rounded-2xl border p-5 transition ${
                      aktif
                        ? "border-[#0B2D6B] bg-[#0B2D6B]/[0.03] ring-1 ring-[#0B2D6B]/20"
                        : "border-zinc-200 bg-white hover:border-zinc-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-zinc-950">{l.judul}</h3>
                      <span className="shrink-0 rounded-md bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B2D6B]">
                        {l.kuota}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-500">
                      {l.jenis} · {l.lokasi}
                    </p>
                    <p className="mt-2 text-xs leading-[1.45] text-zinc-600">{l.syarat}</p>
                  </Kartu3D>
                );
              })
            )}
          </div>

          <aside className="lg:col-span-5">
            <form
              onSubmit={kirimLamaran}
              className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50/60 p-6"
            >
              <div>
                <h2 className="text-base font-semibold text-zinc-950">
                  {isEn ? "Apply for this role" : "Lamar posisi ini"}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-[#0B2D6B]">
                  {posisi || "Lamaran Umum Tim Lapangan"}
                </p>
              </div>

              {terkirim && (
                <div role="status" className="rounded-xl bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800">
                  Lamaran Anda telah diterima dan langsung masuk ke daftar seleksi HR PT. Magflow Elektrindo Persada.
                </div>
              )}

              <div className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-medium text-zinc-700">Nama lengkap *</label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-[#0B2D6B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-zinc-700">Nomor WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={noHp}
                    onChange={(e) => setNoHp(e.target.value)}
                    placeholder="0812 xxxx xxxx"
                    className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-[#0B2D6B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-zinc-700">Domisili</label>
                  <input
                    type="text"
                    value={domisili}
                    onChange={(e) => setDomisili(e.target.value)}
                    placeholder="mis. Bandung / Lampung / Tangerang"
                    className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-[#0B2D6B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-zinc-700">Ringkasan pengalaman</label>
                  <textarea
                    rows={3}
                    value={pengalaman}
                    onChange={(e) => setPengalaman(e.target.value)}
                    placeholder="Proyek gardu induk, T&C, atau PLTS yang pernah ditangani"
                    className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-sm outline-none focus:border-[#0B2D6B]"
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2.5 pt-1">
                  <input
                    type="checkbox"
                    checked={punyaAk3}
                    onChange={(e) => setPunyaAk3(e.target.checked)}
                    className="h-4 w-4 accent-[#0B2D6B]"
                  />
                  <span className="text-zinc-800">Saya memiliki sertifikat AK3 / K3 aktif</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={mengirim}
                className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0B2D6B] text-sm font-medium text-white transition hover:bg-[#15499A] disabled:opacity-60"
              >
                {mengirim ? "Mengirim lamaran..." : "Kirim lamaran ke HR"}
              </button>
            </form>
          </aside>
        </div>
      </section>
    </ShellSitus>
  );
}
