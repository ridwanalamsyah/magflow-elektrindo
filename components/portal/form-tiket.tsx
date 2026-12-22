"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { kirimMutasiDb } from "@/lib/db-mutasi";
import { kabari } from "@/components/kantor/kabar";
import { kecilkanFoto } from "@/lib/kecilkan-foto";

const MAKS_FOTO = 4;

export function FormTiket({ projectId }: { projectId: string }) {
  const router = useRouter();
  const pilih = useRef<HTMLInputElement>(null);
  const [judul, setJudul] = useState("");
  const [foto, setFoto] = useState<{ berkas: File; url: string }[]>([]);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<{ ok: boolean; teks: string } | null>(null);
  const daftar = useRef(foto);
  daftar.current = foto;
  useEffect(() => () => daftar.current.forEach((f) => URL.revokeObjectURL(f.url)), []);

  function tambah(b: FileList | null) {
    const baru = [...(b ?? [])].slice(0, MAKS_FOTO - foto.length).map((berkas) => ({ berkas, url: URL.createObjectURL(berkas) }));
    setFoto([...foto, ...baru]);
  }

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    const isi = judul.trim();
    if (isi.length < 5) {
      setPesan({ ok: false, teks: "Jelaskan gangguannya sedikit lebih lengkap." });
      return;
    }
    setSibuk(true);
    setPesan(null);
    const h = await kirimMutasiDb<{ id?: string; batasRespons?: string }>("tiket_buat", { projectId, judul: isi });
    if (!h.ok) {
      setSibuk(false);
      setPesan({ ok: false, teks: h.galat ?? "Tiket gagal dikirim." });
      return;
    }
    let galatFoto: string | null = null;
    if (foto.length && h.data?.id) {
      const fd = new FormData();
      fd.set("tujuan", "tiket");
      fd.set("tiketId", h.data.id);
      for (const f of foto) fd.append("berkas", await kecilkanFoto(f.berkas));
      const r = await fetch("/api/portal/unggah", { method: "POST", body: fd }).catch(() => null);
      const j = (await r?.json().catch(() => null)) as { ok?: boolean; galat?: string } | null;
      if (!r?.ok || !j?.ok) galatFoto = j?.galat ?? "Koneksi terputus.";
    }
    setSibuk(false);
    const batas = h.data?.batasRespons
      ? new Date(h.data.batasRespons).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })
      : null;
    foto.forEach((f) => URL.revokeObjectURL(f.url));
    setFoto([]);
    setJudul("");
    const terkirim = batas ? `Tiket terkirim. Tim kami merespons paling lambat pukul ${batas} WIB.` : "Tiket terkirim.";
    setPesan(galatFoto ? { ok: false, teks: `${terkirim} Fotonya belum terunggah: ${galatFoto}` } : { ok: true, teks: terkirim });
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
      <input
        ref={pilih}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-label="Foto gangguan"
        onChange={(e) => {
          tambah(e.target.files);
          e.target.value = "";
        }}
      />
      <div className="flex flex-wrap items-center gap-2.5">
        {foto.map((f, i) => (
          <div key={f.url} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.url} alt={`Foto ${i + 1}`} className="size-16 rounded-lg bg-latar object-cover" />
            <button
              type="button"
              aria-label={`Hapus foto ${i + 1}`}
              onClick={() => {
                URL.revokeObjectURL(f.url);
                setFoto(foto.filter((x) => x !== f));
              }}
              className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-teks text-[13px] leading-none text-white"
            >
              ×
            </button>
          </div>
        ))}
        {foto.length < MAKS_FOTO && (
          <button type="button" onClick={() => pilih.current?.click()} className="tombol tombol-kedua !min-h-10 !px-3.5 text-label">
            {foto.length ? "Tambah foto" : "Lampirkan foto"}
          </button>
        )}
      </div>
      {pesan && (
        <p role={pesan.ok ? "status" : "alert"} className={`text-label ${pesan.ok ? "text-baik" : "text-bahaya"}`}>
          {pesan.teks}
        </p>
      )}
      <button type="submit" disabled={sibuk || !judul.trim()} className="tombol tombol-utama w-full">
        {sibuk ? "Mengirim…" : "Kirim tiket"}
      </button>
    </form>
  );
}
