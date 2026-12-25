"use client";

import { useId, useRef, useState } from "react";
import { kabari } from "@/components/kantor/kabar";
import { useRouter } from "next/navigation";
import { barisBaru, EditorBaris, type RingkasBaris } from "@/components/kantor/baris";
import { angkaTulis, barisKosong, barisLengkap, susunBaris, type IsiBaris, type KolomBaris } from "@/lib/baris-form";
import { TombolTahan } from "@/components/web/tombol-tahan";
import { unggahFotoProyek } from "@/components/kantor/foto-proyek";
import { kirimMutasiDb } from "@/lib/db-mutasi";

type Payload = Record<string, unknown>;

function usePengirim() {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  async function kirim(aksi: string, payload: Payload): Promise<Payload | null> {
    setSibuk(true);
    setGalat(null);
    const h = await kirimMutasiDb<Payload>(aksi, payload);
    setSibuk(false);
    if (!h.ok) {
      setGalat(h.galat ?? "Tindakan gagal. Coba lagi.");
      return null;
    }
    router.refresh();
    return h.data ?? {};
  }
  return { kirim, sibuk, galat, setGalat };
}

/** Kalimat notifikasi dari label tombol: "Setujui" → "Disetujui". */
const KABAR_LABEL: Record<string, string> = {
  Setujui: "Disetujui",
  Tolak: "Ditolak",
  Terima: "Laporan diterima",
  Kembalikan: "Dikembalikan untuk diperbaiki",
  "Setujui opname": "Opname disetujui",
  "Setujui dan kirim": "Disetujui dan dikirim",
  "Saya tangani": "Ditandai sedang Anda tangani",
  Selesai: "Ditandai selesai",
  "Mulai selidiki": "Penyelidikan dimulai",
  Tutup: "Ditutup",
  Hapus: "Dihapus",
  Keluarkan: "Perangkat dikeluarkan",
  "Keluarkan semua perangkat lain": "Perangkat lain dikeluarkan",
  "Hapus catatan": "Dihapus",
  "Ajukan ke klien": "Diajukan ke klien",
  "Klien sudah setuju": "Persetujuan klien tercatat",
  "Hapus draf": "Dihapus",
  Batalkan: "Dibatalkan",
  "Aktifkan lagi": "Aktif lagi sebagai draf",
  "Kembalikan ke draf": "Kembali menjadi draf",
  "Batalkan tanda lunas": "Kembali ke belum dibayar",
  "Tandai terkirim": "Ditandai terkirim",
  "Tandai lunas": "Ditandai lunas",
  Perpanjang: "Masa berlaku diperbarui",
  "Bagikan ke klien": "Laporan uji dibagikan ke klien",
  "Perbarui kalibrasi": "Kalibrasi diperbarui",
  "Jadwalkan saksi": "Saksi dijadwalkan",
  Lulus: "Ditandai lulus",
  Gagal: "Ditandai gagal",
};

const KELAS_VARIAN = {
  utama: "tombol tombol-utama",
  kedua: "tombol tombol-kedua",
  bahaya: "tombol border border-bahaya/30 bg-kartu text-bahaya hover:bg-lembut-bahaya",
} as const;

/**
 * Tombol satu tindakan ke server. `tahan` = tekan dan tahan untuk tindakan mengikat.
 * `alasan` membuka isian singkat sebelum mengirim (mis. alasan penolakan).
 */
export function TombolAksi({
  aksi,
  payload,
  label,
  varian = "kedua",
  tahan = false,
  alasan,
  kunciAlasan = "alasan",
}: {
  aksi: string;
  payload: Payload;
  label: string;
  varian?: keyof typeof KELAS_VARIAN;
  tahan?: boolean;
  /** `tipe: "tanggal"` / `"waktu"` meminta tanggal (dan jam WIB) alih-alih teks. */
  alasan?: { label: string; wajib?: boolean; tipe?: "teks" | "tanggal" | "waktu" };
  kunciAlasan?: string;
}) {
  const { kirim, sibuk, galat } = usePengirim();
  const [buka, setBuka] = useState(false);
  const [teks, setTeks] = useState("");
  const akar = useRef<HTMLElement>(null);

  const jalankan = (tambahan: Payload = {}) =>
    kirim(aksi, { ...payload, ...tambahan }).then((r) => {
      if (!r) return;
      // Baris antrean yang selesai diputuskan meluncur keluar sambil data dimuat ulang.
      akar.current?.closest("[data-baris]")?.classList.add("baris-keluar");
      kabari(KABAR_LABEL[label] ?? "Tersimpan");
      setBuka(false);
    });

  if (alasan && buka) {
    return (
      <form
        ref={akar as React.RefObject<HTMLFormElement>}
        className="w-full min-w-[220px] space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (alasan.wajib && !teks.trim()) return;
          void jalankan(teks.trim() ? { [kunciAlasan]: teks.trim() } : {});
        }}
      >
        {alasan.tipe === "waktu" || alasan.tipe === "tanggal" ? (
          <label className="block space-y-1">
            <span className="text-[12px] text-teks-2">{alasan.label}</span>
            <input
              autoFocus
              type={alasan.tipe === "waktu" ? "datetime-local" : "date"}
              value={teks}
              onChange={(e) => setTeks(e.target.value)}
              className="h-10 w-full rounded-lg border border-garis px-3 text-label tabular-nums focus:border-aksen focus:outline-none"
            />
          </label>
        ) : (
        <textarea
          autoFocus
          rows={2}
          maxLength={300}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          placeholder={alasan.label}
          aria-label={alasan.label}
          className="w-full resize-none rounded-lg border border-garis px-3 py-2 text-label focus:border-aksen focus:outline-none"
        />
        )}
        {galat && <p className="text-[12px] text-bahaya">{galat}</p>}
        <div className="flex gap-2">
          <button type="submit" disabled={sibuk || (alasan.wajib && !teks.trim())} className={`${KELAS_VARIAN[varian]} !min-h-9 !px-3.5 text-label whitespace-nowrap`}>
            {sibuk ? "Mengirim…" : label}
          </button>
          <button type="button" onClick={() => setBuka(false)} className="px-2 text-label text-teks-2 hover:text-teks">
            Batal
          </button>
        </div>
      </form>
    );
  }

  return (
    <span ref={akar as React.RefObject<HTMLSpanElement>} className="inline-flex flex-col items-start gap-1">
      {tahan && !alasan ? (
        <TombolTahan kecil sibuk={sibuk} onKonfirmasi={() => void jalankan()} varian={varian === "bahaya" ? "bahaya" : "utama"}>
          {label}
        </TombolTahan>
      ) : (
        <button
          type="button"
          disabled={sibuk}
          onClick={() => (alasan ? setBuka(true) : void jalankan())}
          className={`${KELAS_VARIAN[varian]} !min-h-9 !px-3.5 text-label whitespace-nowrap`}
        >
          {sibuk ? "Mengirim…" : label}
        </button>
      )}
      {galat && !buka && <span className="max-w-[260px] text-[12px] text-bahaya">{galat}</span>}
    </span>
  );
}

export interface IsianForm {
  nama: string;
  label: string;
  tipe?: "teks" | "angka" | "rupiah" | "tanggal" | "waktu" | "bulan" | "pilih" | "panjang" | "email" | "hp" | "centang" | "berkas" | "foto" | "baris" | "desimal";
  opsi?: { nilai: string; label: string }[];
  wajib?: boolean;
  bawaan?: string;
  petunjuk?: string;
  /** Nilai kosong dikirim sebagai null (untuk pilihan opsional). */
  kosongNull?: boolean;
  lebar?: "penuh" | "setengah";
  /** Isian yang pernah dipakai, muncul saat mengetik. */
  saran?: string[];
  /** Untuk tipe "baris": daftar barang yang bisa ditambah. */
  kolom?: KolomBaris[];
  awalBaris?: IsiBaris[];
  /** Barisnya sudah ditentukan; pengguna hanya mengisi angkanya. */
  barisTetap?: boolean;
  /** Kirim satu kolom saja sebagai daftar nilai. */
  datar?: string;
  ringkas?: RingkasBaris;
  tambah?: string;
}

/** Form generik: nama isian = kunci payload. Angka/rupiah dikirim sebagai number. */
export type PropsForm = {
  aksi: string;
  isian: IsianForm[];
  tombol: string;
  tetap?: Payload;
  berhasil?: string;
  tahan?: boolean;
  bisaTutup?: string;
  /** Membagi isian panjang menjadi langkah. Semua nama isian harus tercakup. */
  langkah?: LangkahForm[];
  /** Dipanggil setelah tersimpan, mis. untuk menutup lembar. */
  onSelesai?: () => void;
};
export interface LangkahForm {
  judul: string;
  isian: string[];
}

/** Diberi key per aksi+isian+nilai awal: dua form beda di posisi pohon yang sama (mis. saat ganti tab)
 *  tidak boleh berbagi state, dan form ubah memuat nilai terbaru setelah tersimpan. */
export function FormAksi(props: PropsForm) {
  return <IsiFormAksi key={`${props.aksi}:${props.isian.map((i) => `${i.nama}=${i.bawaan ?? ""}${i.awalBaris ? JSON.stringify(i.awalBaris) : ""}`).join("|")}`} {...props} />;
}

function IsiFormAksi({
  aksi,
  isian,
  tombol,
  tetap = {},
  berhasil,
  tahan = false,
  bisaTutup,
  langkah,
  onSelesai,
}: PropsForm) {
  const router = useRouter();
  const { kirim, sibuk, galat } = usePengirim();
  const awal = () => Object.fromEntries(isian.map((i) => [i.nama, i.bawaan ?? (i.tipe === "centang" ? "" : "")]));
  const [nilai, setNilai] = useState<Record<string, string>>(awal);
  const [sukses, setSukses] = useState<string | null>(null);
  const [buka, setBuka] = useState(!bisaTutup);
  const [foto, setFoto] = useState<File[]>([]);
  const idSaran = useId();

  const awalBaris = () => Object.fromEntries(isian.filter((i) => i.tipe === "baris").map((i) => [i.nama, i.awalBaris?.length ? i.awalBaris : [barisBaru(i.kolom!)]]));
  const [baris, setBaris] = useState<Record<string, IsiBaris[]>>(awalBaris);
  const barisSiap = (i: IsianForm) => {
    const isi = baris[i.nama].filter((b) => !barisKosong(i.kolom!, b, Boolean(i.barisTetap)));
    return (!i.wajib || isi.length > 0) && isi.every((b) => barisLengkap(i.kolom!, b));
  };
  const terisi = (i: IsianForm) => (i.tipe === "baris" ? barisSiap(i) : i.tipe === "desimal" && (nilai[i.nama] ?? "").trim() ? Number.isFinite(angkaTulis(nilai[i.nama])) : !i.wajib || (nilai[i.nama] ?? "").trim() !== "");
  const lengkap = isian.every(terisi);

  const [ke, setKe] = useState(0);
  const kepalaRef = useRef<HTMLDivElement>(null);
  const isiLangkah = (n: number) => isian.filter((i) => langkah![n].isian.includes(i.nama));
  const tampil = langkah ? isiLangkah(ke) : isian;
  const terakhir = !langkah || ke === langkah.length - 1;
  // Mengubah data yang sudah ada boleh disimpan dari langkah mana pun.
  const mengubah = isian.some((i) => i.wajib && i.tipe !== "pilih" && i.bawaan && i.bawaan !== "0");
  const pindah = (n: number) => {
    setKe(n);
    requestAnimationFrame(() => kepalaRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  };

  async function kirimForm() {
    if (!lengkap || sibuk) return;
    const payload: Payload = { ...tetap };
    for (const i of isian) {
      if (i.tipe === "foto") continue;
      if (i.tipe === "baris") {
        const isi = susunBaris(i.kolom!, baris[i.nama], i.barisTetap);
        if (isi.length) payload[i.nama] = i.datar ? isi.map((b) => b[i.datar!]) : isi;
        continue;
      }
      const v = (nilai[i.nama] ?? "").trim();
      if (i.tipe === "centang") payload[i.nama] = v === "ya";
      else if (v === "") {
        if (i.kosongNull) payload[i.nama] = null;
      } else if (i.tipe === "angka" || i.tipe === "rupiah") payload[i.nama] = Number(v.replace(/\D/g, ""));
      else if (i.tipe === "desimal") payload[i.nama] = angkaTulis(v);
      else if (i.tipe === "bulan") payload[i.nama] = `${v}-01`;
      else payload[i.nama] = v;
    }
    const r = await kirim(aksi, payload);
    if (r) {
      if (foto.length) {
        const gagal = await unggahFotoProyek(String(r.id), foto);
        if (gagal) kabari(`Data tersimpan, tetapi foto belum: ${gagal}`);
        setFoto([]);
        router.refresh();
      }
      setNilai(awal());
      setBaris(awalBaris());
      setKe(0);
      const nomor = (r.nomor ?? r.bastNomor) as string | undefined;
      const pesan = berhasil ? `${berhasil}${nomor ? ` (${nomor})` : ""}` : "Tersimpan.";
      setSukses(pesan);
      kabari(pesan.replace(/\.$/, ""));
      if (bisaTutup) setBuka(false);
      onSelesai?.();
    }
  }

  if (!buka) {
    return (
      <div className="space-y-2">
        {sukses && (
          <p role="status" className="text-label text-baik">
            {sukses}
          </p>
        )}
        <button type="button" onClick={() => { setBuka(true); setSukses(null); }} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
          {bisaTutup}
        </button>
      </div>
    );
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!terakhir && !mengubah) {
          if (tampil.every(terisi)) pindah(ke + 1);
        } else if (!tahan) void kirimForm();
      }}
    >
      {langkah && (
        <div ref={kepalaRef} className="scroll-mt-24 border-b border-garis">
          <p className="text-[12px] text-samar">Langkah {ke + 1} dari {langkah.length}</p>
          <ol className="flex flex-wrap gap-x-5">
            {langkah.map((l, n) => (
              <li key={l.judul}>
                <button
                  type="button"
                  aria-current={n === ke ? "step" : undefined}
                  disabled={n > ke && !langkah.slice(0, n).every((_, m) => isiLangkah(m).every(terisi))}
                  onClick={() => pindah(n)}
                  className={`-mb-px min-h-11 border-b-2 text-label transition-colors disabled:opacity-50 ${n === ke ? "border-aksen font-semibold text-aksen" : "border-transparent text-teks-2 hover:text-teks"}`}
                >
                  {l.judul}
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {tampil.map((i) => i.tipe === "baris" ? (
          <fieldset key={i.nama} className="space-y-2 sm:col-span-2">
            <legend className="mb-1 text-label text-teks-2">
              {i.label}
              {!i.wajib && <span className="text-samar"> (opsional)</span>}
            </legend>
            <EditorBaris kolom={i.kolom!} baris={baris[i.nama]} ubah={(b) => setBaris((x) => ({ ...x, [i.nama]: b }))} tetap={i.barisTetap} ringkas={i.ringkas} tambah={i.tambah} />
            {i.petunjuk && <p className="text-[12px] text-samar">{i.petunjuk}</p>}
          </fieldset>
        ) : (
          <label key={i.nama} className={`block space-y-1 ${i.lebar === "setengah" ? "" : i.tipe === "panjang" || i.lebar === "penuh" ? "sm:col-span-2" : ""}`}>
            <span className="text-label text-teks-2">
              {i.label}
              {!i.wajib && i.tipe !== "centang" && <span className="text-samar"> (opsional)</span>}
            </span>
            {i.tipe === "pilih" ? (
              <select
                value={nilai[i.nama]}
                onChange={(e) => setNilai((n) => ({ ...n, [i.nama]: e.target.value }))}
                className="h-10 w-full rounded-lg border border-garis bg-kartu px-3 text-isi focus:border-aksen focus:outline-none"
              >
                {!i.bawaan && <option value="">Pilih…</option>}
                {i.opsi?.map((o) => (
                  <option key={o.nilai} value={o.nilai}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : i.tipe === "panjang" ? (
              <textarea
                rows={3}
                value={nilai[i.nama]}
                onChange={(e) => setNilai((n) => ({ ...n, [i.nama]: e.target.value }))}
                className="w-full resize-none rounded-lg border border-garis px-3 py-2 text-isi focus:border-aksen focus:outline-none"
              />
            ) : i.tipe === "foto" ? (
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => setFoto([...(e.target.files ?? [])])}
                className="block w-full text-label text-teks-2 file:mr-3 file:rounded-lg file:border file:border-garis file:bg-kartu file:px-3 file:py-2 file:text-label file:text-teks"
              />
            ) : i.tipe === "berkas" ? (
              <input
                type="file"
                accept=".csv,text/csv,text/plain"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  const teks = f ? await f.text() : "";
                  setNilai((n) => ({ ...n, [i.nama]: teks }));
                }}
                className="block w-full text-label text-teks-2 file:mr-3 file:rounded-lg file:border file:border-garis file:bg-kartu file:px-3 file:py-2 file:text-label file:text-teks"
              />
            ) : i.tipe === "centang" ? (
              <span className="flex h-10 items-center gap-2">
                <input
                  type="checkbox"
                  checked={nilai[i.nama] === "ya"}
                  onChange={(e) => setNilai((n) => ({ ...n, [i.nama]: e.target.checked ? "ya" : "" }))}
                  className="size-4 accent-aksen"
                />
                <span className="text-label text-teks">{i.petunjuk ?? "Ya"}</span>
              </span>
            ) : (
              <input
                type={i.tipe === "tanggal" ? "date" : i.tipe === "waktu" ? "datetime-local" : i.tipe === "bulan" ? "month" : i.tipe === "email" ? "email" : i.tipe === "hp" ? "tel" : "text"}
                list={i.saran?.length ? `${idSaran}-${i.nama}` : undefined}
                inputMode={i.tipe === "angka" || i.tipe === "rupiah" ? "numeric" : i.tipe === "desimal" ? "decimal" : undefined}
                value={i.tipe === "rupiah" && nilai[i.nama] ? Number(nilai[i.nama].replace(/\D/g, "") || 0).toLocaleString("id-ID") : nilai[i.nama]}
                onChange={(e) => setNilai((n) => ({ ...n, [i.nama]: i.tipe === "rupiah" ? e.target.value.replace(/\D/g, "") : e.target.value }))}
                className="h-10 w-full rounded-lg border border-garis px-3 text-isi tabular-nums focus:border-aksen focus:outline-none"
              />
            )}
            {i.saran?.length ? (
              <datalist id={`${idSaran}-${i.nama}`}>
                {i.saran.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            ) : null}
            {i.petunjuk && i.tipe !== "centang" && <span className="block text-[12px] text-samar">{i.petunjuk}</span>}
          </label>
        ))}
      </div>
      {galat && (
        <p role="alert" className="text-label text-bahaya">
          {galat}
        </p>
      )}
      {sukses && (
        <p role="status" className="text-label text-baik">
          {sukses}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {langkah && ke > 0 && (
          <button type="button" onClick={() => pindah(ke - 1)} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
            Kembali
          </button>
        )}
        {!terakhir && (
          <button type={mengubah ? "button" : "submit"} onClick={mengubah ? () => pindah(ke + 1) : undefined} disabled={!tampil.every(terisi)} className={`tombol ${mengubah ? "tombol-kedua" : "tombol-utama"} !min-h-9 !px-3.5 text-label`}>
            Lanjut
          </button>
        )}
        {!terakhir && !mengubah ? null : tahan ? (
          <div className="w-full sm:w-64">
            <TombolTahan onKonfirmasi={() => void kirimForm()} disabled={!lengkap} sibuk={sibuk}>
              {tombol}
            </TombolTahan>
          </div>
        ) : (
          <button type="submit" disabled={!lengkap || sibuk} className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
            {sibuk ? "Menyimpan…" : tombol}
          </button>
        )}
        {bisaTutup && (
          <button type="button" onClick={() => setBuka(false)} className="text-label text-teks-2 hover:text-teks">
            Batal
          </button>
        )}
      </div>
    </form>
  );
}
