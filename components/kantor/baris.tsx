"use client";

import { angkaTulis, susunBaris, type IsiBaris, type KolomBaris } from "@/lib/baris-form";
import { totalHarga, totalModal, totalUbah, type BarisUbah } from "@/lib/barang";
import { formatRupiah } from "@/lib/format";

export type RingkasBaris = "penawaran" | "pesanan" | "ubah";
export const barisBaru = (kolom: KolomBaris[]): IsiBaris => Object.fromEntries(kolom.map((k) => [k.nama, k.bawaan ?? ""]));

const KELAS = "h-10 w-full min-w-0 rounded-lg border border-garis bg-kartu px-3 text-isi tabular-nums focus:border-aksen focus:outline-none";

/**
 * Daftar barang di dalam form. `tetap` = barisnya sudah ditentukan (sisa barang PO, barang yang ditawar vendor),
 * jadi pengguna hanya mengisi angkanya; judul dan keterangannya dari `_judul` dan `_ket`.
 */
export function EditorBaris({ kolom, baris, ubah, tambah = "Tambah barang", tetap = false, ringkas }: { kolom: KolomBaris[]; baris: IsiBaris[]; ubah: (b: IsiBaris[]) => void; tambah?: string; tetap?: boolean; ringkas?: RingkasBaris }) {
  const set = (n: number, k: string, v: string) => ubah(baris.map((b, m) => (m === n ? { ...b, [k]: v } : b)));
  const isi = (k: KolomBaris, b: IsiBaris, n: number) => {
    const v = b[k.nama] ?? "";
    const salah = k.tipe === "desimal" && v.trim() !== "" && !(angkaTulis(v) > 0);
    return k.tipe === "pilih" ? (
      <select value={v} onChange={(e) => set(n, k.nama, e.target.value)} className={KELAS} aria-label={k.label}>
        {!k.bawaan && <option value="">Pilih…</option>}
        {k.opsi?.map((o) => (
          <option key={o.nilai} value={o.nilai}>{o.label}</option>
        ))}
      </select>
    ) : (
      <input
        value={k.tipe === "rupiah" && v ? Number(v.replace(/\D/g, "") || 0).toLocaleString("id-ID") : v}
        inputMode={k.tipe === "rupiah" ? "numeric" : k.tipe === "desimal" ? "decimal" : undefined}
        aria-label={k.label}
        aria-invalid={salah || undefined}
        onChange={(e) => set(n, k.nama, k.tipe === "rupiah" ? e.target.value.replace(/\D/g, "") : e.target.value)}
        className={`${KELAS} ${salah ? "border-bahaya" : ""}`}
      />
    );
  };

  if (tetap)
    return (
      <ul className="divide-y divide-garis">
        {baris.map((b, n) => (
          <li key={n} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5 first:pt-0">
            <span className="min-w-0 flex-1 basis-44 text-isi text-teks">
              {b._judul}
              {b._ket && <span className="block text-[12px] text-samar">{b._ket}</span>}
            </span>
            {kolom.map((k) => (
              <span key={k.nama} className="w-36">{isi(k, b, n)}</span>
            ))}
          </li>
        ))}
      </ul>
    );

  const kecil = kolom.slice(1);
  return (
    <div className="@container space-y-2.5">
      {baris.map((b, n) => (
        <div key={n} className="rounded-lg bg-latar p-3">
          <div className="flex items-end gap-2">
            <label className="block min-w-0 flex-1 space-y-1">
              <span className="text-[12px] text-teks-2">{kolom[0].label}</span>
              {isi(kolom[0], b, n)}
            </label>
            {baris.length > 1 && (
              <button type="button" onClick={() => ubah(baris.filter((_, m) => m !== n))} aria-label={`Hapus baris ${n + 1}`} className="grid size-10 shrink-0 place-items-center rounded-lg text-samar hover:bg-kartu hover:text-bahaya">
                <svg viewBox="0 0 16 16" aria-hidden className="size-4">
                  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </div>
          <div className={`mt-2 grid grid-cols-2 gap-2 ${kecil.length > 4 ? "@md:grid-cols-3 @2xl:grid-cols-5" : kecil.length === 4 ? "@2xl:grid-cols-4" : kecil.length === 3 ? "@sm:grid-cols-3" : ""}`}>
            {kecil.map((k) => (
              <label key={k.nama} className="block min-w-0 space-y-1">
                <span className="block truncate text-[12px] text-teks-2">{k.label}</span>
                {isi(k, b, n)}
              </label>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <button type="button" onClick={() => ubah([...baris, barisBaru(kolom)])} className="min-h-10 text-label font-medium text-aksen hover:underline">
          + {tambah}
        </button>
        {ringkas && <Ringkas jenis={ringkas} kolom={kolom} baris={baris} />}
      </div>
    </div>
  );
}

function Ringkas({ jenis, kolom, baris }: { jenis: RingkasBaris; kolom: KolomBaris[]; baris: IsiBaris[] }) {
  const isi = susunBaris(kolom, baris) as { qty: number; harga: number; modal: number }[];
  const total = jenis === "ubah" ? totalUbah(isi as unknown as BarisUbah[]) : totalHarga(isi);
  const ppn = Math.round(total * 0.11);
  const margin = total > 0 ? ((total - totalModal(isi)) / total) * 100 : 0;
  const rows: [string, string, string?][] =
    jenis === "penawaran"
      ? [["Nilai sebelum PPN", formatRupiah(total)], ["Total dengan PPN 11%", formatRupiah(total + ppn)], ["Margin", total > 0 ? `${margin.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%` : "–", total > 0 && margin < 15 ? "text-peringatan" : ""]]
      : jenis === "ubah"
        ? [["Perubahan nilai kontrak", `${total < 0 ? "−" : "+"}${formatRupiah(Math.abs(total))}`]]
        : [["Total", formatRupiah(total)]];
  return (
    <dl className="ml-auto grid grid-cols-[auto_auto] gap-x-5 gap-y-1 pt-2 text-label">
      {rows.map(([l, v, k]) => (
        <div key={l} className="contents">
          <dt className="text-teks-2">{l}</dt>
          <dd className={`text-right font-semibold tabular-nums ${k || "text-teks"}`}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
