"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { kabari } from "@/components/kantor/kabar";
import { TombolTahan } from "@/components/web/tombol-tahan";
import { kirimMutasiDb } from "@/lib/db-mutasi";

/** Persetujuan investor atas usulan pindah modal: nama ditulis sendiri, lalu tombol ditahan. */
export function PutusanPindah({ id, terkunci = false }: { id: string; terkunci?: boolean }) {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [catatan, setCatatan] = useState("");
  const [tolak, setTolak] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const siap = nama.trim().length >= 3 && (!tolak || catatan.trim().length > 0);

  async function kirim() {
    if (!siap) {
      setGalat(nama.trim().length < 3 ? "Tulis nama lengkap Anda dulu." : "Tulis alasan Anda tidak setuju.");
      return;
    }
    setSibuk(true);
    setGalat(null);
    const h = await kirimMutasiDb("investor_pindah_jawab", { id, setuju: !tolak, nama: nama.trim(), ...(catatan.trim() ? { catatan: catatan.trim() } : {}) });
    setSibuk(false);
    if (!h.ok) {
      setGalat(h.galat ?? "Jawaban gagal dikirim. Coba lagi.");
      return;
    }
    kabari(tolak ? "Jawaban Anda tercatat" : "Persetujuan Anda tercatat");
    router.refresh();
  }

  if (terkunci) return <p className="text-label text-teks/75">Dijawab oleh investor dari akunnya sendiri.</p>;
  const kelas = "w-full rounded-tombol border border-garis bg-white px-3.5 text-isi focus:border-aksen focus:outline-none";
  return (
    <div className="space-y-3">
      <label className="block space-y-1.5">
        <span className="text-label text-teks-2">Nama lengkap Anda</span>
        <input value={nama} onChange={(e) => setNama(e.target.value)} maxLength={120} autoComplete="name" className={`${kelas} h-11`} />
      </label>
      <label className="block space-y-1.5">
        <span className="text-label text-teks-2">{tolak ? "Alasan tidak setuju" : "Catatan (opsional)"}</span>
        <textarea value={catatan} onChange={(e) => setCatatan(e.target.value)} maxLength={500} rows={2} className={`${kelas} resize-none py-2.5`} />
      </label>
      {galat && (
        <p role="alert" className="text-label text-bahaya">
          {galat}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <TombolTahan sibuk={sibuk} onKonfirmasi={() => void kirim()} varian={tolak ? "bahaya" : "utama"}>
          {tolak ? "Tahan untuk menolak" : "Tahan untuk menyetujui"}
        </TombolTahan>
        <button type="button" onClick={() => { setTolak(!tolak); setGalat(null); }} className="py-2 text-label font-medium text-teks-2 hover:text-teks">
          {tolak ? "Kembali" : "Saya tidak setuju"}
        </button>
      </div>
    </div>
  );
}
