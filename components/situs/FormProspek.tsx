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
  data: DataProspek & { nama: string; noHp: string; perusahaan?: string; email?: string },
): Promise<string | null> {
  try {
    const res = await fetch("/api/publik/prospek", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean; galat?: string };
    if (res.ok && body.ok) return null;
    return body.galat ?? "Permintaan belum terkirim. Coba lagi beberapa saat lagi.";
  } catch {
    return "Koneksi terputus. Periksa internet Anda lalu kirim ulang.";
  }
}

const kelasIsian =
  "h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none transition focus:border-[#15499A]";

/**
 * Isian kontak singkat setelah pengunjung menghitung estimasi.
 * Hasil hitungan ikut terkirim sehingga tim penjualan tidak perlu bertanya ulang.
 */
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
      <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
        {isEn
          ? "Thank you. Our engineer will contact you on WhatsApp within one working day."
          : "Terima kasih. Engineer kami akan menghubungi Anda lewat WhatsApp dalam satu hari kerja."}
      </p>
    );
  }

  if (!buka) {
    return (
      <button
        type="button"
        onClick={() => setBuka(true)}
        className="inline-flex h-11 items-center justify-center rounded-xl bg-[#15499A] px-5 text-sm font-medium text-white transition hover:bg-[#0F3A7D]"
      >
        {labelTombol}
      </button>
    );
  }

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    if (mengirim) return;
    setMengirim(true);
    setGalat(null);
    const g = await kirimProspek({
      ...data,
      nama: nama.trim(),
      noHp: noHp.trim(),
      perusahaan: perusahaan.trim() || undefined,
      email: email.trim() || undefined,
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
    <form onSubmit={kirim} className="w-full space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 sm:p-5">
      <p className="text-sm font-semibold text-zinc-950">
        {isEn ? "Where should we send the proposal?" : "Ke mana penawaran kami kirim?"}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium text-zinc-700">
          {isEn ? "Full name *" : "Nama lengkap *"}
          <input required minLength={2} value={nama} onChange={(e) => setNama(e.target.value)} className={`mt-1 ${kelasIsian}`} autoComplete="name" />
        </label>
        <label className="block text-xs font-medium text-zinc-700">
          {isEn ? "WhatsApp number *" : "Nomor WhatsApp *"}
          <input
            required
            type="tel"
            inputMode="tel"
            value={noHp}
            onChange={(e) => setNoHp(e.target.value)}
            placeholder="0812 xxxx xxxx"
            className={`mt-1 ${kelasIsian}`}
            autoComplete="tel"
          />
        </label>
        <label className="block text-xs font-medium text-zinc-700">
          {isEn ? "Company" : "Perusahaan"}
          <input value={perusahaan} onChange={(e) => setPerusahaan(e.target.value)} className={`mt-1 ${kelasIsian}`} autoComplete="organization" />
        </label>
        <label className="block text-xs font-medium text-zinc-700">
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`mt-1 ${kelasIsian}`} autoComplete="email" />
        </label>
      </div>
      {galat && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {galat}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={mengirim}
          className="inline-flex h-10 items-center justify-center rounded-xl bg-[#15499A] px-5 text-sm font-medium text-white transition hover:bg-[#0F3A7D] disabled:opacity-60"
        >
          {mengirim ? (isEn ? "Sending…" : "Mengirim…") : isEn ? "Send request" : "Kirim permintaan"}
        </button>
        <button type="button" onClick={() => setBuka(false)} className="text-xs font-medium text-zinc-500 hover:text-zinc-900">
          {isEn ? "Cancel" : "Batal"}
        </button>
      </div>
    </form>
  );
}
