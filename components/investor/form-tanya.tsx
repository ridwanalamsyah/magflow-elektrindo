"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { kabari } from "@/components/kantor/kabar";
import { kirimMutasiDb } from "@/lib/db-mutasi";

export function FormTanya({ proyek }: { proyek: { id: string; nama: string }[] }) {
  const router = useRouter();
  const [tanya, setTanya] = useState("");
  const [projectId, setProjectId] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const kelas = "w-full rounded-tombol border border-garis bg-white px-3.5 text-isi focus:border-aksen focus:outline-none";

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setSibuk(true);
    setGalat(null);
    const h = await kirimMutasiDb("investor_tanya", { tanya: tanya.trim(), ...(projectId ? { projectId } : {}) });
    setSibuk(false);
    if (!h.ok) {
      setGalat(h.galat ?? "Pertanyaan gagal dikirim. Coba lagi.");
      return;
    }
    setTanya("");
    kabari("Pertanyaan terkirim");
    router.refresh();
  }

  return (
    <form onSubmit={kirim} className="space-y-3">
      <label className="block space-y-1.5">
        <span className="text-label text-teks-2">Pertanyaan Anda</span>
        <textarea required minLength={5} maxLength={1500} rows={3} value={tanya} onChange={(e) => setTanya(e.target.value)} className={`${kelas} resize-none py-2.5`} />
      </label>
      <div className="flex flex-wrap items-end gap-3">
        {proyek.length > 0 && (
          <label className="block min-w-0 flex-1 basis-56 space-y-1.5">
            <span className="text-label text-teks-2">Tentang</span>
            <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className={`${kelas} h-11`}>
              <option value="">Umum</option>
              {proyek.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>
          </label>
        )}
        <button type="submit" disabled={sibuk || tanya.trim().length < 5} className="tombol tombol-utama">
          {sibuk ? "Mengirim…" : "Kirim pertanyaan"}
        </button>
      </div>
      {galat && (
        <p role="alert" className="text-label text-bahaya">
          {galat}
        </p>
      )}
    </form>
  );
}
