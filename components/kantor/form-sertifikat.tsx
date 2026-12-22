"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { kabari } from "@/components/kantor/kabar";

const SARAN = ["AK3 Listrik", "AK3 Umum", "AK3 Ketinggian", "SKK Teknisi", "SKTTK", "Sertifikat Pelatihan K3"];

/** Tambah sertifikat (tanpa `awal`) atau ubah sertifikat yang ada, termasuk lampiran berkas. */
export function FormSertifikat({
  employeeId,
  awal,
  label,
}: {
  employeeId: string;
  awal?: { id: string; jenis: string; nomor: string | null; berlakuSampai: string | null; adaBerkas: boolean };
  label: string;
}) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sibuk) return;
    setSibuk(true);
    setGalat(null);
    const fd = new FormData(e.currentTarget);
    fd.set("employeeId", employeeId);
    if (awal) fd.set("id", awal.id);
    const res = await fetch("/api/kantor/sertifikat", { method: "POST", body: fd }).catch(() => null);
    const d = (await res?.json().catch(() => null)) as { ok?: boolean; galat?: string } | null;
    setSibuk(false);
    if (!res?.ok || !d?.ok) {
      setGalat(d?.galat ?? "Gagal menyimpan. Periksa koneksi lalu coba lagi.");
      return;
    }
    setBuka(false);
    kabari(awal ? "Sertifikat diperbarui" : "Sertifikat ditambahkan");
    router.refresh();
  }

  if (!buka) {
    return (
      <button type="button" onClick={() => setBuka(true)} className={`tombol ${awal ? "tombol-kedua !min-h-9 !px-3.5" : "tombol-kedua !min-h-9 !px-3.5"} text-label`}>
        {label}
      </button>
    );
  }
  const kelas = "h-10 w-full rounded-lg border border-garis bg-kartu px-3 text-isi focus:border-aksen focus:outline-none";
  const idDaftar = `saran-sertifikat-${awal?.id ?? "baru"}`;
  return (
    <form onSubmit={kirim} className="w-full space-y-3 text-left">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-label text-teks-2">Jenis sertifikat</span>
          <input name="jenis" required list={idDaftar} defaultValue={awal?.jenis} placeholder="Contoh: AK3 Listrik" className={kelas} />
          <datalist id={idDaftar}>
            {SARAN.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
        <label className="block space-y-1">
          <span className="text-label text-teks-2">Nomor sertifikat</span>
          <input name="nomor" defaultValue={awal?.nomor ?? ""} className={kelas} />
        </label>
        <label className="block space-y-1">
          <span className="text-label text-teks-2">Berlaku sampai</span>
          <input name="berlakuSampai" type="date" required defaultValue={awal?.berlakuSampai ?? ""} className={`${kelas} tabular-nums`} />
        </label>
        <label className="block space-y-1">
          <span className="text-label text-teks-2">Berkas (PDF, JPG, PNG; maks 10 MB){awal?.adaBerkas ? " — kosongkan bila tidak diganti" : ""}</span>
          <input
            name="berkas"
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            className="block w-full text-label text-teks-2 file:mr-3 file:rounded-lg file:border file:border-garis file:bg-kartu file:px-3 file:py-2 file:text-label file:text-teks"
          />
        </label>
      </div>
      <p className="text-[12px] text-samar">Sertifikat berawalan &ldquo;AK3&rdquo; yang sudah habis memblokir penugasan ke site.</p>
      {galat && (
        <p role="alert" className="text-label text-bahaya">
          {galat}
        </p>
      )}
      <div className="flex gap-2">
        <button disabled={sibuk} className="tombol tombol-utama !min-h-9 !px-3.5 text-label disabled:opacity-50">
          {sibuk ? "Menyimpan…" : "Simpan sertifikat"}
        </button>
        <button type="button" onClick={() => setBuka(false)} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
          Batal
        </button>
      </div>
    </form>
  );
}
