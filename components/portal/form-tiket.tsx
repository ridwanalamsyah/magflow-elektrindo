"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { kirimMutasiDb } from "@/lib/db-mutasi";
import { kabari } from "@/components/kantor/kabar";

export function FormTiket({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [judul, setJudul] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<{ ok: boolean; teks: string } | null>(null);

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    const isi = judul.trim();
    if (isi.length < 5) {
      setPesan({ ok: false, teks: "Jelaskan gangguannya sedikit lebih lengkap." });
      return;
    }
    setSibuk(true);
    setPesan(null);
    const h = await kirimMutasiDb<{ batasRespons?: string }>("tiket_buat", { projectId, judul: isi });
    setSibuk(false);
    if (!h.ok) {
      setPesan({ ok: false, teks: h.galat ?? "Tiket gagal dikirim." });
      return;
    }
    const batas = h.data?.batasRespons
      ? new Date(h.data.batasRespons).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })
      : null;
    setJudul("");
    setPesan({ ok: true, teks: batas ? `Tiket terkirim. Tim kami merespons paling lambat pukul ${batas} WIB.` : "Tiket terkirim." });
    kabari("Tiket terkirim");
    router.refresh();
  }

  return (
    <form onSubmit={kirim} className="space-y-2.5">
      <label htmlFor="tiket-judul" className="text-label text-teks-2">
        Laporkan gangguan
      </label>
      <textarea
        id="tiket-judul"
        value={judul}
        onChange={(e) => setJudul(e.target.value)}
        maxLength={300}
        rows={3}
        placeholder="Contoh: inverter 2 menampilkan alarm tegangan AC sejak pagi"
        className="w-full resize-none rounded-tombol border border-garis px-3.5 py-2.5 text-isi focus:border-aksen focus:outline-none"
      />
      {pesan && (
        <p role={pesan.ok ? "status" : "alert"} className={`text-label ${pesan.ok ? "text-baik" : "text-bahaya"}`}>
          {pesan.teks}
        </p>
      )}
      <button type="submit" disabled={sibuk || !judul.trim()} className="tombol tombol-kedua w-full">
        {sibuk ? "Mengirim…" : "Kirim tiket"}
      </button>
    </form>
  );
}
