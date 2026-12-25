"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { kirimMutasiDb } from "@/lib/db-mutasi";

const NILAI = ["Buruk", "Kurang", "Cukup", "Baik", "Sangat baik"];

/** Penilaian singkat klien setelah serah terima. */
export function NilaiKerja({ bastId, judul }: { bastId: string; judul: string }) {
  const router = useRouter();
  const [skor, setSkor] = useState(0);
  const [komentar, setKomentar] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function kirim() {
    setSibuk(true);
    setGalat(null);
    const h = await kirimMutasiDb("klien_nilai", { bastId, skor, komentar: komentar.trim() });
    setSibuk(false);
    if (!h.ok) return setGalat(h.galat ?? "Gagal dikirim. Coba lagi.");
    router.refresh();
  }

  return (
    <fieldset className="mt-3 rounded-daftar bg-latar p-4">
      <legend className="sr-only">Nilai pekerjaan {judul}</legend>
      <p className="text-label font-medium text-teks">Bagaimana hasil pekerjaan ini?</p>
      <div className="mt-2.5 grid grid-cols-5 gap-1.5">
        {NILAI.map((l, i) => (
          <button
            key={l}
            type="button"
            aria-pressed={skor === i + 1}
            onClick={() => setSkor(i + 1)}
            className={`min-h-14 rounded-lg border px-1 py-1.5 text-center text-[11.5px] leading-tight transition-colors ${skor === i + 1 ? "border-aksen bg-aksen text-white" : "border-garis bg-kartu text-teks-2 hover:border-aksen"}`}
          >
            <span className="block text-isi font-semibold">{i + 1}</span>
            {l}
          </button>
        ))}
      </div>
      {skor > 0 && (
        <div className="mt-3 space-y-2.5">
          <label className="block space-y-1.5">
            <span className="text-label text-teks-2">{skor <= 3 ? "Apa yang perlu kami perbaiki?" : "Catatan untuk tim (opsional)"}</span>
            <textarea value={komentar} onChange={(e) => setKomentar(e.target.value)} maxLength={500} rows={2} className="w-full resize-none rounded-tombol border border-garis bg-kartu px-3.5 py-2.5 text-isi focus:border-aksen focus:outline-none" />
          </label>
          {galat && <p role="alert" className="text-label text-bahaya">{galat}</p>}
          <button type="button" onClick={kirim} disabled={sibuk} className="tombol tombol-utama !min-h-10 text-label">{sibuk ? "Mengirim…" : "Kirim penilaian"}</button>
        </div>
      )}
    </fieldset>
  );
}
