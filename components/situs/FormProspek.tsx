"use client";

import { useState } from "react";

export type SumberProspek = "kontak" | "kalkulator_plts" | "estimator_tc";

export interface DataProspek {
  sumber: SumberProspek;
  ringkasan: string;
  layanan?: string;
  estimasiNilai?: number;
  detail?: Record<string, string | number | boolean>;
}

/** Kirim permintaan ke Penjualan. Mengembalikan pesan galat, atau null bila berhasil. */
export async function kirimProspek(
  data: DataProspek & {
    nama: string;
    noHp: string;
    perusahaan?: string;
    email?: string;
    _hp_trap?: string;
  },
): Promise<string | null> {
  try {
    const res = await fetch("/api/publik/prospek", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean; galat?: string };
    if (res.ok && body.ok) return null;
    return body.galat ?? "Permintaan belum terkirim. Periksa jaringan Anda lalu kirim ulang.";
  } catch {
    return "Koneksi terputus. Periksa jaringan internet Anda lalu kirim ulang.";
  }
}

const kelasIsian =
  "h-11 w-full border border-[#15499A]/25 bg-white px-3 text-base text-[#0B192F] transition-colors focus:border-[#15499A] sm:text-sm";

export function FormProspek({
  data,
  isEn,
  labelTombol,
  onSelesai,
}: {
  data: DataProspek;
  isEn: boolean;
  labelTombol: string;
  onSelesai?: () => void;
}) {
  const [buka, setBuka] = useState(false);
  const [nama, setNama] = useState("");
  const [perusahaan, setPerusahaan] = useState("");
  const [noHp, setNoHp] = useState("");
  const [email, setEmail] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [selesai, setSelesai] = useState(false);

  if (selesai) {
    return (
      <p
        role="status"
        className="border border-[#15499A]/25 bg-[#EBF3FC] px-4 py-3.5 text-[14px] font-medium text-[#0B192F] rounded-[14px] overflow-hidden"
      >
        {isEn
          ? "Proposal request saved. Our engineer will reach out on WhatsApp within one working day."
          : "Permintaan penawaran tercatat. Engineer kami akan menghubungi lewat WhatsApp dalam satu hari kerja."}
      </p>
    );
  }

  if (!buka) {
    return (
      <button
        type="button"
        onClick={() => setBuka(true)}
        className="ant-button ant-button--black-solid"
      >
        <span className="ant-button-text">{labelTombol}</span>
        <span className="ant-button-icon" aria-hidden="true">
          <svg width="12" height="10" viewBox="0 0 12 10" fill="none">
            <path
              d="M0.75 5H10.5M10.5 5L6.5 1M10.5 5L6.5 9"
              stroke="currentColor"
              strokeWidth="1.35"
            />
          </svg>
        </span>
      </button>
    );
  }

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (mengirim) return;
    const trap = String(new FormData(e.currentTarget).get("_hp_trap") ?? "");
    setMengirim(true);
    setGalat(null);
    const g = await kirimProspek({
      ...data,
      nama: nama.trim(),
      noHp: noHp.trim(),
      perusahaan: perusahaan.trim() || undefined,
      email: email.trim() || undefined,
      _hp_trap: trap || undefined,
    });
    setMengirim(false);
    if (g) {
      setGalat(g);
      return;
    }
    setSelesai(true);
    onSelesai?.();
  }

  return (
    <form
      onSubmit={kirim}
      className="relative w-full space-y-4 border border-[#15499A]/20 bg-[#EBF3FC] p-5 sm:p-6 rounded-[14px] overflow-hidden"
    >
      <input
        type="text"
        name="_hp_trap"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
      />
      <p className="u-pilat-15 text-[#0B192F]">
        {isEn ? "Where should we send the proposal?" : "Ke mana penawaran resmi kami kirim?"}
      </p>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <label className="block text-[13px] font-medium text-[#0B192F]">
          {isEn ? "Full name *" : "Nama lengkap *"}
          <input
            required
            minLength={2}
            name="nama_prospek"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Budi Santoso…"
            className={`mt-1 ${kelasIsian}`}
            autoComplete="name"
          />
        </label>
        <label className="block text-[13px] font-medium text-[#0B192F]">
          {isEn ? "WhatsApp number *" : "Nomor WhatsApp *"}
          <input
            required
            type="tel"
            name="wa_prospek"
            inputMode="tel"
            value={noHp}
            onChange={(e) => setNoHp(e.target.value)}
            placeholder="081210616143…"
            className={`mt-1 tabular-nums ${kelasIsian}`}
            autoComplete="tel"
          />
        </label>
        <label className="block text-[13px] font-medium text-[#0B192F]">
          {isEn ? "Company" : "Perusahaan"}
          <input
            name="perusahaan_prospek"
            value={perusahaan}
            onChange={(e) => setPerusahaan(e.target.value)}
            placeholder="PT. Contoh Industri…"
            className={`mt-1 ${kelasIsian}`}
            autoComplete="organization"
          />
        </label>
        <label className="block text-[13px] font-medium text-[#0B192F]">
          Email
          <input
            type="email"
            name="email_prospek"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@perusahaan.co.id…"
            className={`mt-1 ${kelasIsian}`}
            autoComplete="email"
          />
        </label>
      </div>
      <div aria-live="polite">
        {galat && (
          <p role="alert" className="text-[13px] font-medium text-red-700">
            {galat}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-4 pt-1">
        <button
          type="submit"
          disabled={mengirim}
          className="ant-button ant-button--black-solid disabled:opacity-60"
        >
          <span className="ant-button-text">
            {mengirim
              ? isEn
                ? "Sending…"
                : "Mengirim…"
              : isEn
                ? "Send Proposal Request"
                : "Kirim Permintaan Penawaran"}
          </span>
          <span className="ant-button-icon" aria-hidden="true">
            →
          </span>
        </button>
        <button
          type="button"
          onClick={() => setBuka(false)}
          className="min-h-[44px] px-3 text-[13.5px] font-medium text-[#243247] hover:text-[#0B192F]"
        >
          {isEn ? "Cancel" : "Batal"}
        </button>
      </div>
    </form>
  );
}
