"use client";

import { useRef, useState } from "react";
import { bacaZip, PenulisZip, type IsiZip } from "@/lib/zip-sederhana";

const mb = (n: number) => `${(n / 1_048_576).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`;
const wib = (iso: string) => new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

async function galatDari(r: Response, cadangan: string) {
  const j = (await r.json().catch(() => null)) as { galat?: string } | null;
  return new Error(j?.galat ?? cadangan);
}

/** Jalankan tugas untuk tiap item, beberapa sekaligus. */
async function berbarengan<T>(daftar: T[], lebar: number, kerja: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(lebar, daftar.length) }, async () => {
      while (i < daftar.length) await kerja(daftar[i++]);
    }),
  );
}

function Maju({ kini, total, teks }: { kini: number; total: number; teks: string }) {
  return (
    <div role="status" className="space-y-1.5">
      <p className="text-label text-teks-2">{teks}</p>
      <div className="h-1.5 max-w-sm overflow-hidden rounded-[3px] bg-latar">
        <div className="h-full bg-aksen transition-[width] duration-200" style={{ width: `${total ? (kini / total) * 100 : 0}%` }} />
      </div>
    </div>
  );
}

/** Unduh database beserta semua foto dan dokumen sebagai satu ZIP. */
export function UnduhLengkap() {
  const [maju, setMaju] = useState<{ kini: number; total: number } | null>(null);
  const [pesan, setPesan] = useState<{ ok: boolean; teks: string } | null>(null);

  async function unduh() {
    setPesan(null);
    setMaju({ kini: 0, total: 1 });
    try {
      const [rd, rm] = await Promise.all([fetch("/api/kantor/backup"), fetch("/api/kantor/backup/media")]);
      if (!rd.ok) throw await galatDari(rd, "Database gagal diunduh.");
      if (!rm.ok) throw await galatDari(rm, "Daftar foto gagal dimuat.");
      const { berkas } = (await rm.json()) as { berkas: { key: string }[] };
      const zip = new PenulisZip();
      zip.tambah("database.json.gz", new Uint8Array(await rd.arrayBuffer()));
      let kini = 0;
      let hilang = 0;
      setMaju({ kini, total: berkas.length });
      await berbarengan(berkas, 4, async ({ key }) => {
        const r = await fetch(`/api/kantor/backup/media?berkas=${encodeURIComponent(key)}`);
        if (r.ok) zip.tambah(`media/${key}`, new Uint8Array(await r.arrayBuffer()));
        else if (r.status === 404) hilang++;
        else throw await galatDari(r, "Unduhan terputus. Coba lagi.");
        setMaju({ kini: ++kini, total: berkas.length });
      });
      const b = zip.selesai();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `magflow-cadangan-lengkap-${hariIni()}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
      setPesan({ ok: true, teks: `Selesai, ${mb(b.size)} berisi database dan ${berkas.length - hilang} foto atau dokumen. Simpan di tempat selain komputer ini.` });
    } catch (e) {
      setPesan({ ok: false, teks: e instanceof Error && e.message ? e.message : "Unduhan gagal." });
    }
    setMaju(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="tombol tombol-utama" onClick={unduh} disabled={Boolean(maju)}>
          {maju ? "Menyiapkan…" : "Unduh cadangan lengkap"}
        </button>
        <a href="/api/kantor/backup" download className="tombol tombol-kedua">
          Database saja
        </a>
      </div>
      {maju && <Maju {...maju} teks={`Foto dan dokumen ${maju.kini} dari ${maju.total}. Biarkan halaman ini terbuka.`} />}
      {pesan && (
        <p role={pesan.ok ? "status" : "alert"} className={`text-label ${pesan.ok ? "text-baik" : "text-bahaya"}`}>
          {pesan.teks}
        </p>
      )}
    </div>
  );
}

interface Siap {
  nama: string;
  database: File;
  dibuat: string;
  tabel: number;
  baris: number;
  media: IsiZip[];
}

async function periksa(f: File): Promise<Siap> {
  let database = f;
  let media: IsiZip[] = [];
  const awal = new Uint8Array(await f.slice(0, 2).arrayBuffer());
  if (awal[0] === 0x50 && awal[1] === 0x4b) {
    const isi = await bacaZip(f);
    const d = isi.find((x) => x.nama === "database.json.gz");
    if (!d) throw new Error("ZIP ini tidak berisi database Panel Kantor.");
    database = new File([await d.baca()], "database.json.gz", { type: "application/gzip" });
    media = isi.filter((x) => x.nama.startsWith("media/"));
  }
  const gz = new Uint8Array(await database.slice(0, 2).arrayBuffer());
  const teks = gz[0] === 0x1f && gz[1] === 0x8b ? await new Response(database.stream().pipeThrough(new DecompressionStream("gzip"))).text() : await database.text();
  const p = JSON.parse(teks) as { versi?: number; dibuatPada?: string; jumlahTabel?: number; jumlahBaris?: number };
  if (p.versi !== 1 || !p.dibuatPada) throw new Error("Berkas ini bukan cadangan Panel Kantor.");
  return { nama: f.name, database, dibuat: p.dibuatPada, tabel: p.jumlahTabel ?? 0, baris: p.jumlahBaris ?? 0, media };
}

/** Mengembalikan data dari berkas cadangan. Tiga pengaman: ringkasan isi, kode dua langkah, dan kata konfirmasi. */
export function Pulihkan() {
  const pilih = useRef<HTMLInputElement>(null);
  const [siap, setSiap] = useState<Siap | null>(null);
  const [kode, setKode] = useState("");
  const [kata, setKata] = useState("");
  const [maju, setMaju] = useState<{ kini: number; total: number; teks: string } | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [selesai, setSelesai] = useState<string | null>(null);

  async function buka(f: File | undefined) {
    if (!f) return;
    setGalat(null);
    setSiap(null);
    try {
      setSiap(await periksa(f));
    } catch (e) {
      setGalat(e instanceof SyntaxError ? "Berkas ini bukan cadangan Panel Kantor atau isinya rusak." : e instanceof Error ? e.message : "Berkas tidak terbaca.");
    }
  }

  async function jalankan() {
    if (!siap) return;
    setGalat(null);
    try {
      setMaju({ kini: 0, total: 1, teks: "Memulihkan database…" });
      const fd = new FormData();
      fd.set("berkas", siap.database);
      fd.set("kode", kode);
      fd.set("konfirmasi", kata);
      const r = await fetch("/api/kantor/backup/pulihkan", { method: "POST", body: fd });
      if (!r.ok) throw await galatDari(r, "Pemulihan gagal.");
      const j = (await r.json()) as { baris: number };
      let kini = 0;
      const gagal: IsiZip[] = [];
      await berbarengan(siap.media, 3, async (m) => {
        const x = await fetch(`/api/kantor/backup/media?berkas=${encodeURIComponent(m.nama.slice(6))}`, { method: "PUT", body: await m.baca() }).catch(() => null);
        if (!x?.ok) gagal.push(m);
        kini++;
        setMaju({ kini, total: siap.media.length, teks: `Mengembalikan foto ${kini} dari ${siap.media.length}` });
      });
      setSelesai(`Data per ${wib(siap.dibuat)} sudah kembali (${j.baris.toLocaleString("id-ID")} baris). Keadaan sebelum pemulihan ikut tersimpan sebagai cadangan.${gagal.length ? ` ${gagal.length} foto belum kembali; ulangi pemulihan dengan berkas yang sama untuk melanjutkannya.` : ""}`);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Pemulihan gagal.");
    }
    setMaju(null);
  }

  if (selesai)
    return (
      <div className="space-y-3">
        <p role="status" className="text-isi text-baik">
          {selesai}
        </p>
        <button type="button" className="tombol tombol-utama" onClick={() => window.location.assign("/kantor")}>
          Buka panel
        </button>
      </div>
    );

  const kelas = "mt-1 block h-11 w-full max-w-60 rounded-tombol border border-garis bg-kartu px-3 text-isi text-teks focus:border-aksen focus:outline-none";
  return (
    <div className="space-y-4">
      <input
        ref={pilih}
        type="file"
        accept=".zip,.gz,.json"
        className="sr-only"
        tabIndex={-1}
        aria-label="Berkas cadangan"
        onChange={(e) => {
          void buka(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <button type="button" className="tombol tombol-kedua" onClick={() => pilih.current?.click()} disabled={Boolean(maju)}>
        {siap ? "Pilih berkas lain" : "Pilih berkas cadangan"}
      </button>
      {siap && (
        <div className="space-y-4 rounded-daftar bg-latar p-5">
          <p className="text-isi text-teks">
            Cadangan {wib(siap.dibuat)} WIB
            <span className="block text-label text-teks-2">
              {siap.baris.toLocaleString("id-ID")} baris dalam {siap.tabel} tabel
              {siap.media.length ? `, ${siap.media.length} foto atau dokumen` : ", tanpa foto"}
            </span>
          </p>
          <p className="max-w-xl text-label text-bahaya">Semua data yang masuk setelah waktu itu akan hilang dari panel, portal, dan aplikasi HP.</p>
          <div className="flex flex-wrap gap-4">
            <label className="text-label text-teks-2">
              Kode 6 angka terbaru dari HP
              <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={kode} onChange={(e) => setKode(e.target.value.replace(/\D/g, ""))} className={kelas} />
            </label>
            <label className="text-label text-teks-2">
              Ketik PULIHKAN
              <input value={kata} onChange={(e) => setKata(e.target.value.toUpperCase())} autoComplete="off" className={kelas} />
            </label>
          </div>
          <button type="button" className="tombol border border-bahaya/30 bg-kartu text-bahaya" disabled={Boolean(maju) || kode.length !== 6 || kata !== "PULIHKAN"} onClick={jalankan}>
            {maju ? "Memulihkan…" : "Pulihkan data"}
          </button>
        </div>
      )}
      {maju && <Maju {...maju} />}
      {galat && (
        <p role="alert" className="text-label text-bahaya">
          {galat}
        </p>
      )}
    </div>
  );
}
