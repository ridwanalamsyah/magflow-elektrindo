"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { kabari } from "@/components/kantor/kabar";
import { TombolTahan } from "@/components/web/tombol-tahan";
import { kirimMutasiDb } from "@/lib/db-mutasi";
import type { DataKelola, IsianKelola, JenisKelola } from "@/lib/kelola";

type Nilai = Record<string, unknown>;
const KELAS_ISIAN = "h-11 w-full rounded-lg border border-garis bg-kartu px-3 text-isi focus:border-aksen focus:outline-none sm:h-10";

/** Nomor surat dan tagihan tidak punya tombol hapus di sini: nomornya harus urut, tagihan punya tombolnya sendiri. */
const TANPA_HAPUS: JenisKelola[] = ["nomor_surat", "tagihan"];

/**
 * Tombol untuk mencatat (`id` kosong), mengubah, atau menghapus satu data.
 * Form disusun server sesuai jenis data; di ponsel tampil sebagai lembar dari bawah.
 */
export function Kelola({ jenis, id, label, utama = false, tetap, kembali, terkunci = false }: { jenis: JenisKelola; id?: string; label?: string; utama?: boolean; terkunci?: boolean; tetap?: Record<string, string>; kembali?: string }) {
  const [buka, setBuka] = useState<"" | "isi" | "hapus">("");
  const adaHapus = Boolean(id) && (!label || label.startsWith("Ubah")) && !TANPA_HAPUS.includes(jenis);
  return (
    <span className="inline-flex items-center gap-1.5">
      {!terkunci && (
        <button type="button" onClick={() => setBuka("isi")} className={`tombol ${utama ? "tombol-utama" : "tombol-kedua"} !min-h-9 !px-3.5 text-label whitespace-nowrap`}>
          {label ?? "Ubah"}
        </button>
      )}
      {terkunci && (
        <button type="button" onClick={() => setBuka("isi")} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label whitespace-nowrap">
          Koreksi
        </button>
      )}
      {adaHapus && (
        <button type="button" onClick={() => setBuka("hapus")} aria-label="Hapus" title="Hapus" className={`tombol tombol-kedua !min-h-9 !px-2.5 ${terkunci ? "text-samar" : "text-bahaya"}`}>
          <svg viewBox="0 0 16 16" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2.5 4.2h11M6.2 4.2V2.7h3.6v1.5M4 4.2l.6 9.1h6.8l.6-9.1M6.6 6.8v4M9.4 6.8v4" />
          </svg>
        </button>
      )}
      {buka && createPortal(<Lembar jenis={jenis} id={id} tetap={tetap} kembali={kembali} hapus={buka === "hapus"} tutup={() => setBuka("")} />, document.body)}
    </span>
  );
}

function Lembar({ jenis, id, tetap, kembali, hapus, tutup }: { jenis: JenisKelola; id?: string; tetap?: Record<string, string>; kembali?: string; hapus: boolean; tutup: () => void }) {
  const router = useRouter();
  const [data, setData] = useState<DataKelola | null>(null);
  const [nilai, setNilai] = useState<Nilai>({});
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    let batal = false;
    void kirimMutasiDb<DataKelola>("kelola_baca", { jenis, id }).then((h) => {
      if (batal) return;
      if (!h.ok || !h.data) return setGalat(h.galat ?? "Data gagal dimuat.");
      setData(h.data);
      setNilai({ ...h.data.nilai, ...tetap });
    });
    return () => {
      batal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jenis, id]);

  useEffect(() => {
    const awal = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && tutup();
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = awal;
      window.removeEventListener("keydown", esc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function jalankan(aksi: string, payload: Nilai, pesan: string) {
    setSibuk(true);
    setGalat(null);
    const h = await kirimMutasiDb<{ nomor?: string | null }>(aksi, payload);
    setSibuk(false);
    if (!h.ok) return setGalat(h.galat ?? "Gagal. Coba lagi.");
    kabari(h.data?.nomor ? `${pesan} (${h.data.nomor})` : pesan);
    tutup();
    // Halaman rinciannya ikut hilang setelah dihapus.
    if (aksi === "kelola_hapus" && kembali) router.replace(kembali);
    router.refresh();
  }

  const sebutan = data?.sebutan ?? "";
  const bisaIsi = !hapus && data && !data.kunciUbah && data.isian.length > 0;
  const terkunciTanpaJalan = !hapus && data && data.kunciUbah && !data.mundur;
  return (
    <div role="dialog" aria-modal="true" aria-label={id ? `Kelola ${sebutan}` : sebutan} className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 sm:items-center sm:p-4" onClick={tutup}>
      <form
        className="animasi-masuk flex max-h-[92dvh] w-full max-w-xl flex-col rounded-t-2xl bg-kartu text-left sm:rounded-kartu"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!bisaIsi || sibuk) return;
          void jalankan(id ? "kelola_ubah" : "kelola_buat", { jenis, id, nilai }, id ? "Perubahan tersimpan" : `${sebutan} tercatat`);
        }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-garis px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-isi-lg font-semibold text-teks">{!data ? "Memuat…" : hapus ? `Hapus ${sebutan.toLowerCase()}` : id ? sebutan : `Catat ${sebutan.toLowerCase()}`}</h2>
            {data?.judul && <p className="truncate text-label text-teks-2">{data.judul}</p>}
          </div>
          <button type="button" onClick={tutup} aria-label="Tutup" className="-mr-2 grid size-10 shrink-0 place-items-center rounded-lg text-teks-2 hover:bg-latar">
            <svg viewBox="0 0 16 16" aria-hidden className="size-4">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4">
          {!data && !galat && <div className="kerangka h-40 rounded-lg" />}
          {!hapus && data?.kunciUbah && data.isian.length > 0 && <p className="rounded-lg bg-latar px-4 py-3 text-label text-teks-2">{data.kunciUbah}</p>}
          {bisaIsi && (
            <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
              {data.isian.filter((i) => i.tipe !== "sembunyi").map((i) => (
                <Isian key={i.nama} i={i} v={nilai[i.nama]} ubah={(v) => setNilai((n) => ({ ...n, [i.nama]: v }))} />
              ))}
            </div>
          )}
          {id && data?.mundur && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-latar px-4 py-3">
              <p className="min-w-0 flex-1 basis-48 text-label text-teks-2">Salah tekan? Statusnya bisa mundur satu tahap.</p>
              <button type="button" disabled={sibuk} onClick={() => void jalankan("kelola_mundur", { jenis, id }, "Status dikembalikan")} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                {data.mundur}
              </button>
            </div>
          )}
          {terkunciTanpaJalan && <p className="text-label text-teks-2">Peran Anda tidak bisa mengembalikan status data ini. Minta direktur atau penanggung jawabnya.</p>}
          {hapus && data && !data.bisaHapus && <p className="text-label text-teks-2">Peran Anda tidak bisa menghapus data ini. Minta direktur atau penanggung jawabnya.</p>}
          {id && data?.bisaHapus && (
            <div className={bisaIsi ? "border-t border-garis pt-4" : ""}>
              {data.kunciHapus ? (
                (hapus || data.kunciHapus !== data.kunciUbah) && <p className="text-label text-samar">Tidak bisa dihapus: {data.kunciHapus}</p>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-label text-teks-2">{hapus ? "Data ini hilang dari daftar. Tekan dan tahan untuk menghapus." : "Salah catat? Tekan dan tahan untuk menghapus."}</p>
                  <TombolTahan kecil varian="bahaya" sibuk={sibuk} onKonfirmasi={() => void jalankan("kelola_hapus", { jenis, id }, `${sebutan} dihapus`)}>
                    Hapus
                  </TombolTahan>
                </div>
              )}
            </div>
          )}
        </div>
        {(galat || bisaIsi) && (
          <div className="space-y-3 border-t border-garis px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            {galat && (
              <p role="alert" className="text-label text-bahaya">
                {galat}
              </p>
            )}
            {bisaIsi && (
              <button type="submit" disabled={sibuk} className="tombol tombol-utama !min-h-11 w-full text-isi">
                {sibuk ? "Menyimpan…" : "Simpan"}
              </button>
            )}
          </div>
        )}
      </form>
    </div>
  );
}

const TIPE_INPUT: Record<string, string> = { tanggal: "date", waktu: "datetime-local", email: "email", hp: "tel" };

function Isian({ i, v, ubah, rapat = false }: { i: IsianKelola; v: unknown; ubah: (v: unknown) => void; rapat?: boolean }) {
  const teks = typeof v === "string" ? v : "";
  const penuh = i.lebar === "penuh" || i.tipe === "panjang" || i.tipe === "baris" || i.tipe === "banyak";
  const judul = (
    <span className="text-label text-teks-2">
      {i.label}
      {!i.wajib && i.tipe !== "centang" && <span className="text-samar"> (opsional)</span>}
    </span>
  );
  if (i.tipe === "baris") return <IsianBaris i={i} v={Array.isArray(v) ? (v as Nilai[]) : []} ubah={ubah} judul={judul} />;
  if (i.tipe === "banyak") return <IsianBanyak i={i} v={Array.isArray(v) ? (v as string[]) : []} ubah={ubah} judul={judul} />;
  return (
    <label className={`block space-y-1 ${penuh && !rapat ? "sm:col-span-2" : ""}`}>
      {judul}
      {i.tipe === "pilih" ? (
        <select value={teks} required={i.wajib} onChange={(e) => ubah(e.target.value)} className={KELAS_ISIAN}>
          {(!i.wajib || !teks) && <option value="">{i.wajib ? "Pilih…" : "Tidak ada"}</option>}
          {i.opsi?.map((o) => (
            <option key={o.nilai} value={o.nilai}>
              {o.label}
            </option>
          ))}
        </select>
      ) : i.tipe === "panjang" ? (
        <textarea rows={3} required={i.wajib} maxLength={i.maks ?? 1000} value={teks} onChange={(e) => ubah(e.target.value)} className="w-full rounded-lg border border-garis px-3 py-2 text-isi focus:border-aksen focus:outline-none" />
      ) : i.tipe === "centang" ? (
        <span className="flex h-11 items-center gap-2.5 sm:h-10">
          <input type="checkbox" checked={teks === "ya"} onChange={(e) => ubah(e.target.checked ? "ya" : "")} className="size-5 accent-aksen" />
          <span className="text-isi text-teks">{i.petunjuk ?? "Ya"}</span>
        </span>
      ) : (
        <input
          type={TIPE_INPUT[i.tipe ?? ""] ?? "text"}
          required={i.wajib}
          inputMode={i.tipe === "angka" || i.tipe === "rupiah" ? "numeric" : i.tipe === "desimal" ? "decimal" : undefined}
          value={i.tipe === "rupiah" && teks ? Number(teks.replace(/\D/g, "") || 0).toLocaleString("id-ID") : teks}
          onChange={(e) => ubah(i.tipe === "rupiah" || i.tipe === "angka" ? (i.min ?? 0) < 0 && e.target.value.startsWith("-") ? `-${e.target.value.replace(/\D/g, "")}` : e.target.value.replace(/\D/g, "") : e.target.value)}
          className={`${KELAS_ISIAN} tabular-nums`}
        />
      )}
      {i.petunjuk && i.tipe !== "centang" && <span className="block text-[12px] text-samar">{i.petunjuk}</span>}
    </label>
  );
}

/** Daftar baris yang bisa ditambah dan dikurangi (barang, butir inspeksi, pengukuran). */
function IsianBaris({ i, v, ubah, judul }: { i: IsianKelola; v: Nilai[]; ubah: (v: Nilai[]) => void; judul: React.ReactNode }) {
  const kosong = () => Object.fromEntries((i.kolom ?? []).map((k) => [k.nama, k.bawaan ?? ""]));
  const baris = v.length ? v : [kosong()];
  useEffect(() => {
    if (!v.length) ubah([kosong()]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.length]);
  return (
    <fieldset className="space-y-2 sm:col-span-2">
      <legend className="mb-1">{judul}</legend>
      {baris.map((b, n) => (
        <div key={n} className="flex items-start gap-2 rounded-lg bg-latar p-3">
          <div className="grid min-w-0 flex-1 grid-cols-2 gap-3 [&>*:first-child]:col-span-2">
            {(i.kolom ?? []).map((k) => (
              <Isian key={k.nama} rapat i={k} v={b[k.nama]} ubah={(x) => ubah(baris.map((y, m) => (m === n ? { ...y, [k.nama]: x } : y)))} />
            ))}
          </div>
          {baris.length > 1 && (
            <button type="button" onClick={() => ubah(baris.filter((_, m) => m !== n))} aria-label={`Hapus baris ${n + 1}`} className="grid size-10 shrink-0 place-items-center rounded-lg text-samar hover:bg-kartu hover:text-bahaya">
              <svg viewBox="0 0 16 16" aria-hidden className="size-4">
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      ))}
      <button type="button" onClick={() => ubah([...baris, kosong()])} className="min-h-10 text-label font-medium text-aksen hover:underline">
        + {i.tambah ?? "Tambah baris"}
      </button>
    </fieldset>
  );
}

function IsianBanyak({ i, v, ubah, judul }: { i: IsianKelola; v: string[]; ubah: (v: string[]) => void; judul: React.ReactNode }) {
  const [cari, setCari] = useState("");
  const ada = new Set(v);
  const tampil = (i.opsi ?? []).filter((o) => o.label.toLowerCase().includes(cari.toLowerCase()));
  return (
    <fieldset className="space-y-2 sm:col-span-2">
      <legend className="mb-1">
        {judul} <span className="text-label text-samar">{v.length} dipilih</span>
      </legend>
      <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama" aria-label={`Cari ${i.label.toLowerCase()}`} className={KELAS_ISIAN} />
      <div className="max-h-48 overflow-y-auto rounded-lg bg-latar p-1.5">
        {tampil.map((o) => (
          <label key={o.nilai} className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2 text-label hover:bg-kartu">
            <input type="checkbox" checked={ada.has(o.nilai)} onChange={(e) => ubah(e.target.checked ? [...v, o.nilai] : v.filter((x) => x !== o.nilai))} className="size-5 accent-aksen" />
            {o.label}
          </label>
        ))}
        {!tampil.length && <p className="px-2 py-3 text-label text-samar">Tidak ada yang cocok.</p>}
      </div>
    </fieldset>
  );
}
