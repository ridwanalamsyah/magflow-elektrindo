import Link from "next/link";
import { TautanSiap } from "@/components/kantor/tautan-siap";
import { LipatTabel } from "@/components/kantor/lipat-tabel";
import { Hitung, TabGeser } from "@/components/kantor/gerak";
import { PilihBagian } from "@/components/kantor/pilih-bagian";
import { Children, cloneElement, Fragment, isValidElement } from "react";

/** Primitif tata letak Panel Kantor (server-safe). */

/**
 * Kepala halaman berfoto. Foto menerus sampai ke balik bilah atas, lalu isi halaman naik sebagai lembar putih.
 * `angka` diisi deret <Angka>, `atas` untuk jejak halaman induk.
 */
export function Kepala({
  judul,
  keterangan,
  aksi,
  angka,
  atas,
}: {
  judul: string;
  keterangan?: React.ReactNode;
  aksi?: React.ReactNode;
  angka?: React.ReactNode;
  atas?: React.ReactNode;
}) {
  return (
    <div className="kepala-foto">
      <div className="grid gap-x-8 gap-y-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          {atas && <p className="kepala-atas mb-1.5 text-label">{atas}</p>}
          <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[32px]">{judul}</h1>
          {keterangan && <p className="mt-1.5 max-w-2xl text-label text-pretty kepala-ket">{keterangan}</p>}
        </div>
        {aksi && <div className="kepala-aksi flex flex-wrap items-start gap-2 sm:justify-end">{aksi}</div>}
      </div>
      {angka && <div className="kepala-angka">{angka}</div>}
    </div>
  );
}

export function Bagian({
  judul,
  keterangan,
  aksi,
  children,
  rapat = false,
  id,
}: {
  judul?: string;
  keterangan?: React.ReactNode;
  aksi?: React.ReactNode;
  children: React.ReactNode;
  rapat?: boolean;
  id?: string;
}) {
  return (
    <section id={id} data-polos={rapat && !judul && !aksi ? "" : undefined} className={`kartu ${rapat ? "" : "p-5"} min-w-0`}>
      {(judul || aksi) && (
        <div className={`flex flex-wrap items-start justify-between gap-3 ${rapat ? "px-5 pt-5" : ""} mb-4`}>
          <div className="min-w-0">
            {judul && <h2 className="text-isi-lg font-semibold text-teks">{judul}</h2>}
            {keterangan && <p className="mt-0.5 text-label text-samar">{keterangan}</p>}
          </div>
          {aksi}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kosong({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2.5 px-4 py-6 text-center">
      <span className="grid size-11 place-items-center rounded-xl bg-latar text-samar">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-5">
          <path d="M3 13h5l1.5 2.5h5L16 13h5M5.5 5h13l2.5 8v5a1 1 0 01-1 1H4a1 1 0 01-1-1v-5l2.5-8z" />
        </svg>
      </span>
      <p className="max-w-sm text-label text-teks-2">{children}</p>
    </div>
  );
}

export type Nada = "netral" | "baik" | "peringatan" | "bahaya" | "aksen";
const KELAS_NADA: Record<Nada, string> = {
  netral: "bg-latar text-teks-2",
  baik: "bg-lembut-baik text-baik",
  peringatan: "bg-lembut-waspada text-peringatan",
  bahaya: "bg-lembut-bahaya text-bahaya",
  aksen: "bg-lembut text-aksen",
};

export function Lencana({ nada = "netral", children }: { nada?: Nada; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[12px] font-medium whitespace-nowrap ${KELAS_NADA[nada]}`}>
      {children}
    </span>
  );
}

/** Sisipkan label kolom ke tiap sel agar di ponsel baris tampil sebagai kartu berlabel. */
function beriLabel(children: React.ReactNode, kepala: string[], ringkas?: number): React.ReactNode {
  return Children.map(children, (baris) => {
    if (!isValidElement<{ children?: React.ReactNode }>(baris)) return baris;
    if (baris.type === Fragment) return cloneElement(baris, {}, beriLabel(baris.props.children, kepala, ringkas));
    if (baris.type !== "tr") return baris;
    let i = 0;
    const isi = (c: React.ReactNode): React.ReactNode =>
      Children.map(c, (x) => {
        if (!isValidElement<{ children?: React.ReactNode }>(x)) return x;
        // Sel bersyarat sering dibungkus fragmen; labelnya tetap harus urut.
        if (x.type === Fragment) return isi(x.props.children);
        const ke = i++;
        return cloneElement(x as React.ReactElement<{ "data-label"?: string; "data-nilai"?: string }>, { "data-label": kepala[ke] ?? "", ...(ke === ringkas ? { "data-nilai": "" } : {}) });
      });
    return cloneElement(baris, {}, isi(baris.props.children));
  });
}

/** Banyaknya baris, termasuk yang dibungkus fragmen. */
const hitungBaris = (children: React.ReactNode): number =>
  Children.toArray(children).reduce<number>((n, c) => n + (isValidElement<{ children?: React.ReactNode }>(c) ? (c.type === Fragment ? hitungBaris(c.props.children) : 1) : 0), 0);

/** `ringkas` = kolom yang tampil di kanan nama pada ponsel; kolom lain menjadi satu baris kecil di bawahnya. */
export function Tabel({ kepala, children, kanan = [], ringkas }: { kepala: string[]; children: React.ReactNode; kanan?: number[]; ringkas?: number }) {
  const tabel = (
    <table className="w-full border-collapse text-label sm:min-w-[640px]">
      <thead>
        <tr className="border-b border-garis bg-latar/60 text-left text-[11px] font-semibold tracking-wide text-samar uppercase">
          {kepala.map((k, i) => (
            <th key={k + i} scope="col" className={`px-5 py-2.5 font-medium whitespace-nowrap ${kanan.includes(i) ? "text-right" : ""}`}>
              {k}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-garis [&>tr]:transition-colors [&>tr:hover]:bg-lembar">{beriLabel(children, kepala, ringkas)}</tbody>
    </table>
  );
  if (ringkas === undefined) return <div className="tabel-tumpuk -mx-5 overflow-x-auto">{tabel}</div>;
  return (
    <LipatTabel jumlah={hitungBaris(children)} batas={8}>
      {tabel}
    </LipatTabel>
  );
}

export function Sel({
  children,
  kanan = false,
  lebar,
  "data-label": label,
  "data-nilai": nilai,
}: {
  children: React.ReactNode;
  kanan?: boolean;
  lebar?: string;
  "data-label"?: string;
  "data-nilai"?: string;
}) {
  return (
    <td data-label={label} data-nilai={nilai} className={`px-5 py-3 align-middle text-teks ${kanan ? "text-right tabular-nums" : ""} ${lebar ?? ""}`}>
      <div className="isi-sel min-w-0">{children}</div>
    </td>
  );
}

export function Sub({ children }: { children: React.ReactNode }) {
  return <span className="mt-0.5 block text-[12px] text-samar">{children}</span>;
}

/** Ikon garis 24 px untuk kartu angka dan judul bagian. */
export const IKON_PANEL = {
  antrean: "M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  hadir: "M16 19v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 10a3 3 0 100-6 3 3 0 000 6zM17 11l2 2 4-4",
  proyek: "M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z",
  uang: "M3 7h18v10H3zM3 10h18M7 14h3",
  kalender: "M8 3v3M16 3v3M4 8h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z",
  pengajuan: "M7 3h7l5 5v12a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM14 3v5h5M9 13h6M9 17h4",
  absen: "M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  reimburse: "M4 4h16v16l-3-2-3 2-2-2-2 2-3-2-3 2V4zM8 9h8M8 13h5",
  perangkat: "M8 3h8a1 1 0 011 1v16a1 1 0 01-1 1H8a1 1 0 01-1-1V4a1 1 0 011-1zM11 18h2",
  laporan: "M9 4h6v3H9zM7 5H6a1 1 0 00-1 1v14a1 1 0 001 1h12a1 1 0 001-1V6a1 1 0 00-1-1h-1M9 13l2 2 4-4",
  po: "M3 4h2l2.4 11.2a1 1 0 001 .8h9.2a1 1 0 001-.8L20 8H6M9 20a1 1 0 100-2 1 1 0 000 2zM17 20a1 1 0 100-2 1 1 0 000 2z",
  opname: "M4 20h16M6 16V9M10 16V5M14 16v-6M18 16v-9",
  penawaran: "M4 6l8 5 8-5M4 6v12h16V6M4 6h16",
  sos: "M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z",
  insiden: "M12 3l8 3v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3zM12 9v4M12 16h.01",
} as const;
export type NamaIkon = keyof typeof IKON_PANEL;

export function IkonPanel({ nama, className = "size-5" }: { nama: NamaIkon; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d={IKON_PANEL[nama]} />
    </svg>
  );
}

const CIP_NADA: Record<Nada, string> = {
  netral: "bg-latar text-teks-2",
  baik: "bg-lembut-baik text-baik",
  peringatan: "bg-lembut-waspada text-peringatan",
  bahaya: "bg-lembut-bahaya text-bahaya",
  aksen: "bg-lembut text-aksen",
};

/** Ikon bawaan kartu angka ditebak dari labelnya agar semua halaman konsisten. */
function tebakIkon(label: string): NamaIkon {
  const l = label.toLowerCase();
  if (/sos|insiden|cedera/.test(l)) return "insiden";
  if (/menunggu|draf/.test(l)) return "antrean";
  if (/berakhir|jadwal|lewat|hari/.test(l) && !/tagih|tempo|piutang/.test(l)) return "kalender";
  if (/hadir|karyawan/.test(l)) return "hadir";
  if (/proyek|kontrak/.test(l)) return "proyek";
  if (/penawaran|prospek|menang/.test(l)) return "opname";
  if (/rp|nilai|piutang|tagih|bayar|cair|kasbon|bruto|potongan|transfer|lunas|tempo|biaya|laba|dana|rab|premi|po\b/.test(l)) return "uang";
  if (/selesai/.test(l)) return "laporan";
  return "opname";
}

export function Angka({
  label,
  nilai,
  ket,
  nada,
  ikon,
  href,
}: {
  label: string;
  nilai: React.ReactNode;
  ket?: React.ReactNode;
  nada?: Nada;
  ikon?: NamaIkon;
  href?: string;
}) {
  const warna = nada === "bahaya" ? "text-bahaya" : nada === "peringatan" ? "text-peringatan" : nada === "baik" ? "text-baik" : "text-teks";
  ikon ??= tebakIkon(label);
  const isi = (
    <>
      <div className="angka-label flex min-h-9 items-center gap-2.5">
        <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${CIP_NADA[nada ?? "aksen"]}`}>
          <IkonPanel nama={ikon} className="size-[17px]" />
        </span>
        <p className="min-w-0 text-label leading-tight text-teks-2">{label}</p>
      </div>
      <p data-nada={nada} className={`angka-nilai mt-3 text-[22px] leading-none whitespace-nowrap sm:text-[26px] font-semibold tracking-tight tabular-nums ${warna}`}>
        {typeof nilai === "string" || typeof nilai === "number" ? <Hitung teks={String(nilai)} /> : nilai}
      </p>
      {ket && <p className="angka-ket mt-2 text-[12px] text-samar">{ket}</p>}
    </>
  );
  return href ? (
    <TautanSiap  href={href} className="angka kartu kartu-angkat group block p-4 sm:p-5">
      {isi}
    </TautanSiap>
  ) : (
    <div className="angka kartu p-4 sm:p-5">{isi}</div>
  );
}

export function Tab({ item, aktif }: { item: { id: string; label: string; href: string; jumlah?: number }[]; aktif: string }) {
  return <TabGeser item={item} aktif={aktif} />;
}

/** Saringan data di halaman yang sama (jenis, tahun, status). Satu bentuk untuk semua halaman; pindah halaman memakai `Tab`. */
export function Saring({ item, aktif, label = "Saring" }: { item: { id: string; label: React.ReactNode; href: string }[]; aktif: string; label?: string }) {
  const banyak = item.length > 4;
  return (
    <>
    {banyak && <PilihBagian item={item} aktif={aktif} judul={label} className="mb-4 md:hidden" />}
    <nav aria-label={label} className={`mb-4 flex-wrap gap-2 ${banyak ? "hidden md:flex" : "flex"}`}>
      {item.map((s) => (
        <Link
          key={s.id}
          prefetch={false}
          href={s.href}
          scroll={false}
          aria-current={s.id === aktif ? "true" : undefined}
          className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-label whitespace-nowrap transition-colors ${
            s.id === aktif ? "border-transparent bg-lembut font-medium text-aksen" : "border-transparent bg-latar text-teks-2 hover:text-teks"
          }`}
        >
          {s.label}
        </Link>
      ))}
    </nav>
    </>
  );
}

export function TanpaAkses() {
  return (
    <div className="kartu mx-auto max-w-md space-y-2 p-6 text-center">
      <h1 className="text-isi-lg font-semibold text-teks">Halaman ini bukan untuk peran Anda</h1>
      <p className="text-label text-teks-2">Minta HR atau direktur menambahkan peran bila Anda perlu membuka halaman ini.</p>
      <TautanSiap  href="/kantor" className="inline-block pt-2 text-label font-medium text-aksen hover:underline">
        Kembali ke Hari ini
      </TautanSiap>
    </div>
  );
}
