"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { kabari } from "@/components/kantor/kabar";

const kelasInput = "w-full rounded-lg border border-garis bg-white px-3 py-2.5 text-isi text-teks focus:border-aksen focus:outline-none";

async function kirim(body: unknown): Promise<{ ok?: boolean; galat?: string; id?: string }> {
  const res = await fetch("/api/kantor/situs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  return ((await res?.json().catch(() => null)) as { ok?: boolean; galat?: string; id?: string } | null) ?? { galat: "Gagal terhubung." };
}

type Isian = { nama: string; label: string; panjang?: boolean; petunjuk?: string; baris?: number };

/** Form teks konten (hero, pernyataan, kontak) dengan dua kolom bahasa bila ada pasangan _id/_en. */
export function FormKonten({ kunci, isian, nilai, judulTombol = "Simpan perubahan" }: { kunci: "hero" | "pernyataan" | "kontak"; isian: Isian[]; nilai: Record<string, string>; judulTombol?: string }) {
  const router = useRouter();
  const [data, setData] = useState<Record<string, string>>(nilai);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const berubah = isian.some((i) => (data[i.nama] ?? "") !== (nilai[i.nama] ?? ""));

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setSibuk(true);
    setGalat(null);
    const r = await kirim({ aksi: "konten", data: { kunci, nilai: Object.fromEntries(isian.map((i) => [i.nama, data[i.nama] ?? ""])) } });
    setSibuk(false);
    if (!r.ok) return setGalat(r.galat ?? "Gagal menyimpan.");
    kabari("Tersimpan. Situs sudah memakai teks baru.");
    router.refresh();
    document.dispatchEvent(new Event("situs-berubah"));
  }

  return (
    <form onSubmit={simpan} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {isian.map((i) => (
          <label key={i.nama} className={`block space-y-1 ${i.panjang ? "sm:col-span-2" : ""}`}>
            <span className="text-label text-teks-2">{i.label}</span>
            {i.baris ? (
              <textarea rows={i.baris} className={kelasInput} value={data[i.nama] ?? ""} onChange={(e) => setData((d) => ({ ...d, [i.nama]: e.target.value }))} />
            ) : (
              <input className={kelasInput} value={data[i.nama] ?? ""} onChange={(e) => setData((d) => ({ ...d, [i.nama]: e.target.value }))} />
            )}
            {i.petunjuk && <span className="block text-[12px] text-samar">{i.petunjuk}</span>}
          </label>
        ))}
      </div>
      {galat && <p className="text-label text-bahaya">{galat}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={sibuk || !berubah} className="tombol tombol-utama !min-h-9 !px-3.5 text-label disabled:opacity-50">
          {sibuk ? "Menyimpan…" : judulTombol}
        </button>
        {berubah && (
          <button type="button" onClick={() => setData(nilai)} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
            Batalkan
          </button>
        )}
        {!berubah && <span className="text-[12px] text-samar">Belum ada perubahan</span>}
      </div>
    </form>
  );
}

/** Tombol unggah foto/video dengan pratinjau sebelum dikirim. */
export function UnggahMedia({ tujuan, id, label, video = false, saatIni }: { tujuan: "hero_video" | "hero_poster" | "proyek"; id?: string; label: string; video?: boolean; saatIni?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pratinjau, setPratinjau] = useState<string | null>(null);
  const [berkas, setBerkas] = useState<File | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function unggah() {
    if (!berkas) return;
    setSibuk(true);
    setGalat(null);
    const fd = new FormData();
    fd.set("tujuan", tujuan);
    if (id) fd.set("id", id);
    fd.set("berkas", berkas);
    const res = await fetch("/api/kantor/situs", { method: "POST", body: fd }).catch(() => null);
    const d = (await res?.json().catch(() => null)) as { ok?: boolean; galat?: string } | null;
    setSibuk(false);
    if (!d?.ok) return setGalat(d?.galat ?? "Unggah gagal.");
    kabari(video ? "Video latar diganti" : "Foto diganti");
    setBerkas(null);
    setPratinjau(null);
    router.refresh();
    document.dispatchEvent(new Event("situs-berubah"));
  }

  const tampil = pratinjau ?? saatIni;
  return (
    <div className="space-y-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-garis bg-latar">
        {tampil ? (
          video ? (
            <video src={tampil} muted loop autoPlay playsInline className="h-full w-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={tampil} alt="" className="h-full w-full object-cover" />
          )
        ) : (
          <span className="grid h-full place-items-center text-label text-samar">Belum ada {video ? "video" : "foto"}</span>
        )}
        {pratinjau && <span className="absolute top-2 left-2 rounded-[6px] bg-peringatan px-2 py-0.5 text-[11px] font-medium text-white">Pratinjau, belum disimpan</span>}
      </div>
      <input
        ref={input}
        type="file"
        accept={video ? "video/mp4" : "image/jpeg,image/png,image/webp"}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setBerkas(f);
          setPratinjau(URL.createObjectURL(f));
          setGalat(null);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => input.current?.click()} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
          {label}
        </button>
        {berkas && (
          <>
            <button type="button" disabled={sibuk} onClick={unggah} className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
              {sibuk ? "Mengunggah…" : "Simpan"}
            </button>
            <button
              type="button"
              onClick={() => {
                setBerkas(null);
                setPratinjau(null);
              }}
              className="tombol tombol-kedua !min-h-9 !px-3.5 text-label"
            >
              Batal
            </button>
          </>
        )}
      </div>
      <p className="text-[12px] text-samar">{video ? "MP4 maksimal 20 MB, sebaiknya 10–20 detik tanpa suara." : "JPG/PNG/WEBP maksimal 8 MB, ukuran lebar minimal 1600 px."}</p>
      {galat && <p className="text-label text-bahaya">{galat}</p>}
    </div>
  );
}

export interface ProyekForm {
  id?: string;
  kategori: string;
  judul_id: string;
  judul_en: string | null;
  desk_id: string;
  desk_en: string | null;
  klien: string;
  tahun: string;
  label: string;
  tags: string[];
  urutan: number;
  sorotan: boolean;
  tampil?: boolean;
}

const KATEGORI = [
  ["hv", "Gardu induk / tegangan tinggi"],
  ["solar", "PLTS / energi surya"],
  ["maint", "Pemeliharaan"],
  ["install", "Instalasi"],
  ["ongoing", "Sedang berjalan"],
];

/** Form tambah/ubah proyek portofolio. */
export function FormProyek({ awal, onSelesai }: { awal?: ProyekForm; onSelesai?: () => void }) {
  const router = useRouter();
  const [d, setD] = useState({
    kategori: awal?.kategori ?? "hv",
    judulId: awal?.judul_id ?? "",
    judulEn: awal?.judul_en ?? "",
    deskId: awal?.desk_id ?? "",
    deskEn: awal?.desk_en ?? "",
    klien: awal?.klien ?? "",
    tahun: awal?.tahun ?? String(new Date().getFullYear()),
    label: awal?.label ?? "",
    tagsTeks: (awal?.tags ?? []).join(", "),
    urutan: String(awal?.urutan ?? 0),
    sorotan: awal?.sorotan ?? false,
  });
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const ubah = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setD((x) => ({ ...x, [k]: e.target.value }));

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setSibuk(true);
    setGalat(null);
    const r = await kirim({ aksi: "proyek_simpan", data: { ...d, id: awal?.id ?? "", urutan: Number(d.urutan || 0) } });
    setSibuk(false);
    if (!r.ok) return setGalat(r.galat ?? "Gagal menyimpan.");
    kabari(awal?.id ? "Proyek diperbarui" : "Proyek ditambahkan. Sekarang unggah fotonya.");
    router.refresh();
    document.dispatchEvent(new Event("situs-berubah"));
    onSelesai?.();
  }

  return (
    <form onSubmit={simpan} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-label text-teks-2">Judul proyek</span>
          <input required className={kelasInput} value={d.judulId} onChange={ubah("judulId")} placeholder="Mis. GI 150 kV Tanjung Sauh, Batam" />
        </label>
        <label className="block space-y-1">
          <span className="text-label text-teks-2">Klien</span>
          <input className={kelasInput} value={d.klien} onChange={ubah("klien")} />
        </label>
        <label className="block space-y-1">
          <span className="text-label text-teks-2">Tahun</span>
          <input className={kelasInput} value={d.tahun} onChange={ubah("tahun")} />
        </label>
        <label className="block space-y-1">
          <span className="text-label text-teks-2">Kategori</span>
          <select className={kelasInput} value={d.kategori} onChange={ubah("kategori")}>
            {KATEGORI.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-label text-teks-2">Kata kunci (pisahkan koma)</span>
          <input className={kelasInput} value={d.tagsTeks} onChange={ubah("tagsTeks")} placeholder="150 kV, GIS, Batam" />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-label text-teks-2">Deskripsi singkat</span>
          <textarea rows={3} className={kelasInput} value={d.deskId} onChange={ubah("deskId")} />
        </label>
        <details className="sm:col-span-2">
          <summary className="cursor-pointer text-label text-aksen">Versi bahasa Inggris (opsional)</summary>
          <div className="mt-3 grid gap-4">
            <input className={kelasInput} value={d.judulEn} onChange={ubah("judulEn")} placeholder="Project title (English)" />
            <textarea rows={3} className={kelasInput} value={d.deskEn} onChange={ubah("deskEn")} placeholder="Short description (English)" />
          </div>
        </details>
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-4 accent-aksen" checked={d.sorotan} onChange={(e) => setD((x) => ({ ...x, sorotan: e.target.checked }))} />
          <span className="text-label text-teks-2">Tampilkan di &ldquo;Pekerjaan terbaru&rdquo; beranda</span>
        </label>
        <label className="block space-y-1">
          <span className="text-label text-teks-2">Urutan (kecil tampil duluan)</span>
          <input inputMode="numeric" className={kelasInput} value={d.urutan} onChange={ubah("urutan")} />
        </label>
      </div>
      {galat && <p className="text-label text-bahaya">{galat}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={sibuk} className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
          {sibuk ? "Menyimpan…" : awal?.id ? "Simpan perubahan" : "Tambah proyek"}
        </button>
        {onSelesai && (
          <button type="button" onClick={onSelesai} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
            Tutup
          </button>
        )}
      </div>
    </form>
  );
}

/** Baris proyek dengan tombol ubah/sembunyikan/hapus. */
export function BarisProyek({ p, foto, children }: { p: ProyekForm & { id: string; tampil: boolean }; foto: string; children?: React.ReactNode }) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);

  async function aksi(body: unknown, pesan: string, konfirmasi?: string) {
    if (konfirmasi && !window.confirm(konfirmasi)) return;
    setSibuk(true);
    const r = await kirim(body);
    setSibuk(false);
    if (!r.ok) return kabari(r.galat ?? "Gagal.");
    kabari(pesan);
    router.refresh();
    document.dispatchEvent(new Event("situs-berubah"));
  }

  return (
    <li className="rounded-xl border border-garis p-3">
      <div className="flex flex-wrap items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {foto ? <img src={foto} alt="" className="h-16 w-24 shrink-0 rounded-lg object-cover" /> : <span className="grid h-16 w-24 shrink-0 place-items-center rounded-lg bg-latar text-[11px] text-samar">Tanpa foto</span>}
        <div className="min-w-0 flex-1">
          <p className="font-medium text-teks">{p.judul_id}</p>
          <p className="text-[12px] text-samar">
            {[p.klien, p.tahun].filter(Boolean).join(" · ")}
            {p.sorotan ? " · di beranda" : ""}
            {!p.tampil ? " · disembunyikan" : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setBuka((v) => !v)} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
            {buka ? "Tutup" : "Ubah"}
          </button>
          <button type="button" disabled={sibuk} onClick={() => aksi({ aksi: "proyek_tampil", data: { id: p.id, tampil: !p.tampil } }, p.tampil ? "Disembunyikan dari situs" : "Ditampilkan di situs")} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
            {p.tampil ? "Sembunyikan" : "Tampilkan"}
          </button>
          <button type="button" disabled={sibuk} onClick={() => aksi({ aksi: "proyek_hapus", data: { id: p.id } }, "Proyek dihapus", `Hapus proyek "${p.judul_id}" dari situs?`)} className="tombol !min-h-9 border border-bahaya/30 bg-kartu !px-3.5 text-label text-bahaya">
            Hapus
          </button>
        </div>
      </div>
      {buka && (
        <div className="mt-4 grid gap-5 border-t border-garis pt-4 lg:grid-cols-[1fr_300px]">
          <FormProyek awal={p} onSelesai={() => setBuka(false)} />
          {children}
        </div>
      )}
    </li>
  );
}

/** Pratinjau langsung situs di dalam panel; dimuat ulang tiap kali ada yang disimpan. */
export function PratinjauSitus({ jalur = "/" }: { jalur?: string }) {
  const [kunci, setKunci] = useState(0);
  const [hp, setHp] = useState(false);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-garis p-0.5 text-label">
          <button type="button" onClick={() => setHp(false)} className={`rounded-md px-3 py-1 ${!hp ? "bg-aksen text-white" : "text-teks-2"}`}>
            Desktop
          </button>
          <button type="button" onClick={() => setHp(true)} className={`rounded-md px-3 py-1 ${hp ? "bg-aksen text-white" : "text-teks-2"}`}>
            HP
          </button>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setKunci((k) => k + 1)} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
            Muat ulang
          </button>
          <a href={jalur} target="_blank" rel="noreferrer" className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
            Buka situs
          </a>
        </div>
      </div>
      <PendengarPerubahan onUbah={() => setKunci((k) => k + 1)} />
      <div className={`overflow-hidden rounded-xl border border-garis bg-black ${hp ? "mx-auto w-[390px] max-w-full" : "w-full"}`}>
        <div className={hp ? "h-[700px]" : "relative h-[520px] overflow-hidden"}>
          <iframe
            key={kunci}
            src={jalur}
            title="Pratinjau situs"
            className={hp ? "h-full w-full" : "absolute top-0 left-0 h-[1040px] w-[200%] origin-top-left scale-50"}
          />
        </div>
      </div>
    </div>
  );
}

function PendengarPerubahan({ onUbah }: { onUbah: () => void }) {
  const fn = useRef(onUbah);
  useEffect(() => {
    fn.current = onUbah;
  });
  useEffect(() => {
    const h = () => setTimeout(() => fn.current(), 400);
    document.addEventListener("situs-berubah", h);
    return () => document.removeEventListener("situs-berubah", h);
  }, []);
  return null;
}

/** Ganti berkas company profile (PDF) yang diunduh dari navigasi & footer situs. */
export function UnggahCompro({ saatIni, bawaan }: { saatIni: string; bawaan: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [berkas, setBerkas] = useState<File | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function kirimBerkas() {
    if (!berkas) return;
    setSibuk(true);
    setGalat(null);
    const fd = new FormData();
    fd.set("tujuan", "compro");
    fd.set("berkas", berkas);
    const res = await fetch("/api/kantor/situs", { method: "POST", body: fd }).catch(() => null);
    const d = (await res?.json().catch(() => null)) as { ok?: boolean; galat?: string } | null;
    setSibuk(false);
    if (!d?.ok) return setGalat(d?.galat ?? "Unggah gagal.");
    kabari("Company profile diganti");
    setBerkas(null);
    router.refresh();
  }

  async function kembalikan() {
    setSibuk(true);
    const r = await kirim({ aksi: "konten_reset", data: { kunci: "dokumen" } });
    setSibuk(false);
    if (!r.ok) return setGalat(r.galat ?? "Gagal.");
    kabari("Kembali ke berkas bawaan");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-garis bg-latar px-4 py-3">
        <div className="min-w-0">
          <p className="text-isi font-medium">{berkas ? berkas.name : bawaan ? "Berkas bawaan" : "Berkas unggahan panel"}</p>
          <p className="text-[12px] text-samar">{berkas ? `${(berkas.size / 1024 / 1024).toFixed(1)} MB · belum disimpan` : "Dipakai tombol Company profile di navigasi dan footer."}</p>
        </div>
        <a href={saatIni} target="_blank" rel="noreferrer" className="text-label font-medium text-aksen hover:underline">
          Lihat berkas
        </a>
      </div>
      <input
        ref={input}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          setBerkas(e.target.files?.[0] ?? null);
          setGalat(null);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => input.current?.click()} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
          Pilih PDF baru
        </button>
        {berkas && (
          <button type="button" disabled={sibuk} onClick={kirimBerkas} className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
            {sibuk ? "Mengunggah…" : "Simpan"}
          </button>
        )}
        {!bawaan && !berkas && (
          <button type="button" disabled={sibuk} onClick={kembalikan} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
            Pakai berkas bawaan
          </button>
        )}
      </div>
      <p className="text-[12px] text-samar">PDF maksimal 20 MB.</p>
      {galat && <p className="text-label text-bahaya">{galat}</p>}
    </div>
  );
}
