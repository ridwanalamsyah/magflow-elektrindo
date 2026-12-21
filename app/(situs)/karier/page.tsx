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
  const [punyaAk3, setPunyaAk3] = useState(false);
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

  async function kirimLamaran(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (mengirim || !nama.trim() || !noHp.trim() || !domisili.trim()) return;
    const trap = String(new FormData(e.currentTarget).get("_hp_trap") ?? "");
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
          _hp_trap: trap || undefined,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; galat?: string };
      if (!res.ok || !body.ok) {
        setGalat(
          body.galat ?? "Lamaran belum terkirim. Periksa koneksi internet Anda lalu kirim ulang.",
        );
        return;
      }
      setTerkirim(true);
      setNama("");
      setNoHp("");
      setDomisili("");
      setPengalaman("");
    } catch {
      setGalat("Koneksi terputus. Periksa jaringan internet Anda lalu kirim ulang.");
    } finally {
      setMengirim(false);
    }
  }

  return (
    <ShellSitus>
      <AntoraPageHeader
        title={isEn ? "Join Our Commissioning Crews" : "Bergabung Bersama Tim Lapangan"}
        description={
          isEn
            ? "We recruit T&C protection engineers, HSE officers, and project-based field technicians for 70–500 kV substations and industrial solar PV."
            : "Kami membuka rekrutmen engineer proteksi T&C, petugas K3, dan teknisi proyek untuk gardu induk 70–500 kV serta PLTS industri."
        }
      />

      <section className="bg-white py-16 lg:py-24">
        <div className="ant-shell grid items-start gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="u-pilat-20 text-[#0B192F]">
              {isEn ? "Open Positions" : "Posisi Terbuka"}
            </h2>
            {memuatDaftar ? (
              <div className="border border-[#15499A]/16 bg-[#F6F5F0] p-6 text-[14px] text-[#243247] rounded-[14px] overflow-hidden">
                {isEn ? "Loading open positions…" : "Memuat daftar lowongan aktif…"}
              </div>
            ) : lowongan.length === 0 ? (
              <div className="border border-[#15499A]/16 bg-[#F6F5F0] p-6 text-[14.5px] leading-[1.55] text-[#243247] rounded-[14px] overflow-hidden">
                {isEn
                  ? "No specific project openings are listed today. Submit a general field engineering application using the form on the right."
                  : "Belum ada lowongan proyek spesifik hari ini. Kirimkan profil lamaran umum Anda melalui formulir di samping untuk jadwal mobilisasi berikutnya."}
              </div>
            ) : (
              lowongan.map((l) => {
                const aktif = posisi === l.judul;
                return (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={aktif}
                    onClick={() => {
                      setPosisi(l.judul);
                      setLowonganId(l.id);
                      setTerkirim(false);
                    }}
                    className={`w-full cursor-pointer border p-6 text-left transition-colors ${
                      aktif
                        ? "border-[#15499A] bg-[#EBF3FC]"
                        : "border-[#15499A]/16 bg-white hover:border-[#15499A]/55"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="u-pilat-20 text-[#0B192F]">{l.judul}</h3>
                      <span className="shrink-0 bg-[#15499A] px-2.5 py-1 text-[12px] font-medium text-white">
                        {l.kuota}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] font-medium text-[#15499A]">
                      {l.jenis} · {l.lokasi}
                    </p>
                    <p className="mt-3 text-[14.5px] leading-[1.55] text-[#243247]">{l.syarat}</p>
                  </button>
                );
              })
            )}
          </div>

          <aside className="lg:col-span-5">
            <form
              onSubmit={kirimLamaran}
              className="relative space-y-5 border border-[#15499A]/18 bg-[#F6F5F0] p-6 sm:p-8 rounded-[14px] overflow-hidden"
            >
              <input
                type="text"
                name="_hp_trap"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
              />
              <div className="border-b border-[#15499A]/15 pb-4">
                <h2 className="u-pilat-20 text-[#0B192F]">
                  {isEn ? "Submit Application" : "Kirim Lamaran Posisi"}
                </h2>
                <p className="mt-1 text-[13.5px] font-medium text-[#15499A]">
                  {posisi || (isEn ? "General field engineering crew" : "Lamaran umum tim lapangan")}
                </p>
              </div>

              <div aria-live="polite">
                {terkirim && (
                  <div
                    role="status"
                    className="border border-[#15499A]/25 bg-[#EBF3FC] p-4 text-[13.5px] font-medium text-[#0B192F] rounded-[14px] overflow-hidden"
                  >
                    {isEn
                      ? "Application saved. HR will reach out via WhatsApp when your profile matches an upcoming mobilization."
                      : "Lamaran Anda sudah tercatat. Tim HR akan menghubungi lewat WhatsApp apabila kualifikasi Anda sesuai jadwal proyek."}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="karier-nama"
                    className="mb-1.5 block text-[13px] font-medium text-[#0B192F]"
                  >
                    {isEn ? "Full name *" : "Nama lengkap *"}
                  </label>
                  <input
                    id="karier-nama"
                    name="nama_pelamar"
                    type="text"
                    autoComplete="name"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Andi Pratama…"
                    className="h-11 w-full border border-[#15499A]/25 bg-white px-3.5 text-base text-[#0B192F] focus:border-[#15499A] sm:text-sm rounded-[10px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="karier-wa"
                    className="mb-1.5 block text-[13px] font-medium text-[#0B192F]"
                  >
                    {isEn ? "WhatsApp number *" : "Nomor WhatsApp *"}
                  </label>
                  <input
                    id="karier-wa"
                    name="whatsapp_pelamar"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    value={noHp}
                    onChange={(e) => setNoHp(e.target.value)}
                    placeholder="081210616143…"
                    className="h-11 w-full border border-[#15499A]/25 bg-white px-3.5 text-base text-[#0B192F] tabular-nums focus:border-[#15499A] sm:text-sm rounded-[10px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="karier-domisili"
                    className="mb-1.5 block text-[13px] font-medium text-[#0B192F]"
                  >
                    {isEn ? "Current city *" : "Kota domisili *"}
                  </label>
                  <input
                    id="karier-domisili"
                    name="domisili"
                    type="text"
                    autoComplete="address-level2"
                    required
                    value={domisili}
                    onChange={(e) => setDomisili(e.target.value)}
                    placeholder="Bandung…"
                    className="h-11 w-full border border-[#15499A]/25 bg-white px-3.5 text-base text-[#0B192F] focus:border-[#15499A] sm:text-sm rounded-[10px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="karier-pengalaman"
                    className="mb-1.5 block text-[13px] font-medium text-[#0B192F]"
                  >
                    {isEn ? "Relevant field experience" : "Ringkasan pengalaman proyek"}
                  </label>
                  <textarea
                    id="karier-pengalaman"
                    name="pengalaman"
                    rows={3}
                    value={pengalaman}
                    onChange={(e) => setPengalaman(e.target.value)}
                    placeholder={
                      isEn
                        ? "e.g. 3 years 150 kV relay testing with Omicron CMC 356…"
                        : "mis. 3 tahun komisioning relay GI 150 kV memakai Omicron CMC 356…"
                    }
                    className="w-full border border-[#15499A]/25 bg-white p-3.5 text-base text-[#0B192F] focus:border-[#15499A] sm:text-sm rounded-[10px]"
                  />
                </div>
                <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[14px] text-[#0B192F]">
                  <input
                    type="checkbox"
                    checked={punyaAk3}
                    onChange={(e) => setPunyaAk3(e.target.checked)}
                    className="h-4 w-4 accent-[#15499A]"
                  />
                  <span>
                    {isEn
                      ? "I hold an active AK3 / Electrical HSE certificate"
                      : "Saya memiliki sertifikat AK3 / K3 Listrik aktif"}
                  </span>
                </label>
              </div>

              {galat && (
                <p
                  role="alert"
                  className="border border-red-300 bg-red-50 p-3.5 text-[13.5px] font-medium text-red-800"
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
                  {mengirim
                    ? isEn
                      ? "Submitting application…"
                      : "Mengirim lamaran…"
                    : isEn
                      ? "Send Application to HR"
                      : "Kirim Lamaran ke HR"}
                </span>
                <span className="ant-btn-icon" aria-hidden="true">
                  →
                </span>
              </button>
            </form>
          </aside>
        </div>
      </section>
    </ShellSitus>
  );
}
