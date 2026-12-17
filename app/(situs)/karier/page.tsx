"use client";

import { useEffect, useState } from "react";
import { AntoraPageHeader, ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";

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
  const [galat, setGalat] = useState<string | null>(null);
  const [lowonganId, setLowonganId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/publik/lamaran", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { lowongan?: LowonganItem[] }) => {
        const list = d.lowongan ?? [];
        setLowongan(list);
        if (list[0]) {
          setPosisi(list[0].judul);
          setLowonganId(list[0].id);
        }
      })
      .catch(() => {})
      .finally(() => setMemuatDaftar(false));
  }, []);

  async function kirimLamaran(e: React.FormEvent) {
    e.preventDefault();
    if (mengirim || !nama.trim() || !noHp.trim() || !domisili.trim()) return;
    setMengirim(true);
    setGalat(null);
    try {
      const res = await fetch("/api/publik/lamaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          openingId: lowonganId ?? undefined,
          posisi: posisi || "Lamaran umum tim lapangan",
          nama: nama.trim(),
          noHp: noHp.trim(),
          domisili: domisili.trim(),
          pengalaman: pengalaman.trim() || undefined,
          punyaAk3,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; galat?: string };
      if (!res.ok || !body.ok) {
        setGalat(body.galat ?? "Lamaran belum terkirim. Coba lagi beberapa saat lagi.");
        return;
      }
      setTerkirim(true);
      setNama("");
      setNoHp("");
      setDomisili("");
      setPengalaman("");
    } catch {
      setGalat("Koneksi terputus. Periksa internet Anda lalu kirim ulang.");
    } finally {
      setMengirim(false);
    }
  }

  return (
    <ShellSitus>
      <AntoraPageHeader
        eyebrow={isEn ? "CAREERS · FIELD ENGINEERING" : "KARIER · REKRUTMEN TIM REKAYASA LAPANGAN"}
        title={isEn ? "JOIN OUR COMMISSIONING CREWS" : "BERGABUNG BERSAMA TIM LAPANGAN"}
        description={
          isEn
            ? "We recruit T&C protection engineers, HSE officers, and project-based field technicians for 70–500 kV substations and industrial solar PV."
            : "Kami membuka rekrutmen engineer proteksi T&C, HSE officer, dan teknisi proyek untuk gardu induk 70–500 kV serta PLTS industri."
        }
      />

      <section className="bg-white py-16 lg:py-24">
        <div className="ant-shell grid items-start gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <p className="ant-mono text-[#15499A]/80">
              {isEn ? "OPEN POSITIONS" : "POSISI TERBUKA"}
            </p>
            {memuatDaftar ? (
              <div className="border border-[#15499A]/16 bg-[#F4F2ED] p-6 text-xs text-[#243247]">
                Memuat daftar lowongan aktif...
              </div>
            ) : lowongan.length === 0 ? (
              <div className="border border-[#15499A]/16 bg-[#F4F2ED] p-6 text-xs text-[#243247]">
                Saat ini seluruh kuota proyek sedang penuh. Anda tetap dapat mengirim lamaran umum
                di formulir sebelah kanan.
              </div>
            ) : (
              lowongan.map((l) => {
                const aktif = posisi === l.judul;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      setPosisi(l.judul);
                      setLowonganId(l.id);
                      setTerkirim(false);
                    }}
                    className={`w-full cursor-pointer border p-6 text-left transition ${
                      aktif
                        ? "border-[#15499A] bg-[#EBF3FC]"
                        : "border-[#15499A]/16 bg-white hover:border-[#15499A]/55"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="ant-title text-[19px] text-[#0B192F]">{l.judul}</h2>
                      <span className="ant-mono shrink-0 bg-[#15499A] px-2.5 py-1 text-[10px] text-white">
                        {l.kuota}
                      </span>
                    </div>
                    <p className="ant-mono mt-1.5 text-[10.5px] text-[#15499A]/80">
                      {l.jenis} · {l.lokasi}
                    </p>
                    <p className="mt-3 text-[13.5px] leading-[1.55] text-[#243247]">{l.syarat}</p>
                  </button>
                );
              })
            )}
          </div>

          <aside className="lg:col-span-5">
            <form
              onSubmit={kirimLamaran}
              className="space-y-5 border border-[#15499A]/18 bg-[#F4F2ED] p-6 sm:p-8"
            >
              <div className="border-b border-[#15499A]/15 pb-4">
                <p className="ant-mono text-[#15499A]/80">APPLICATION FORM</p>
                <h2 className="ant-title mt-1.5 text-xl text-[#0B192F]">
                  {isEn ? "Apply for this role" : "Lamar posisi ini"}
                </h2>
                <p className="mt-1 text-xs font-medium text-[#243247]">
                  {posisi || "Lamaran umum tim lapangan"}
                </p>
              </div>

              {terkirim && (
                <div
                  role="status"
                  className="border border-[#15499A]/25 bg-[#EBF3FC] p-4 text-xs font-medium text-[#0B192F]"
                >
                  Lamaran Anda sudah kami terima. Tim HR akan menghubungi lewat WhatsApp bila profil
                  Anda sesuai.
                </div>
              )}

              <div className="space-y-4 text-xs">
                <div>
                  <label className="ant-mono mb-1.5 block text-[10px] text-[#243247]">
                    Nama lengkap *
                  </label>
                  <input
                    id="karier-nama"
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    className="h-11 w-full border border-[#15499A]/25 bg-white px-3.5 text-sm outline-none focus:border-[#15499A]"
                  />
                </div>
                <div>
                  <label className="ant-mono mb-1.5 block text-[10px] text-[#243247]">
                    Nomor WhatsApp *
                  </label>
                  <input
                    id="karier-wa"
                    type="tel"
                    required
                    value={noHp}
                    onChange={(e) => setNoHp(e.target.value)}
                    placeholder="0812 xxxx xxxx"
                    className="h-11 w-full border border-[#15499A]/25 bg-white px-3.5 text-sm outline-none focus:border-[#15499A]"
                  />
                </div>
                <div>
                  <label className="ant-mono mb-1.5 block text-[10px] text-[#243247]">
                    Domisili *
                  </label>
                  <input
                    id="karier-domisili"
                    type="text"
                    required
                    value={domisili}
                    onChange={(e) => setDomisili(e.target.value)}
                    placeholder="mis. Bandung / Lampung / Tangerang"
                    className="h-11 w-full border border-[#15499A]/25 bg-white px-3.5 text-sm outline-none focus:border-[#15499A]"
                  />
                </div>
                <div>
                  <label className="ant-mono mb-1.5 block text-[10px] text-[#243247]">
                    Ringkasan pengalaman
                  </label>
                  <textarea
                    id="karier-pengalaman"
                    rows={3}
                    value={pengalaman}
                    onChange={(e) => setPengalaman(e.target.value)}
                    placeholder="Proyek gardu induk, T&C, atau PLTS yang pernah ditangani"
                    className="w-full border border-[#15499A]/25 bg-white p-3.5 text-sm outline-none focus:border-[#15499A]"
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2.5 pt-1">
                  <input
                    type="checkbox"
                    checked={punyaAk3}
                    onChange={(e) => setPunyaAk3(e.target.checked)}
                    className="h-4 w-4 accent-[#15499A]"
                  />
                  <span className="text-[#0B192F]">Saya memiliki sertifikat AK3 / K3 aktif</span>
                </label>
              </div>

              {galat && (
                <p
                  role="alert"
                  className="border border-red-300 bg-red-50 p-3.5 text-xs font-medium text-red-800"
                >
                  {galat}
                </p>
              )}

              <button
                type="submit"
                disabled={mengirim}
                className="ant-btn ant-btn-solid-ink w-full justify-between disabled:opacity-50"
              >
                <span className="ant-btn-label">
                  {mengirim ? "Mengirim lamaran..." : "Kirim Lamaran ke HR"}
                </span>
                <span className="ant-btn-icon ant-btn-icon-right">→</span>
              </button>
            </form>
          </aside>
        </div>
      </section>
    </ShellSitus>
  );
}
