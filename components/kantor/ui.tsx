import Link from "next/link";
import { TabGeser } from "@/components/kantor/gerak";
import { Children, cloneElement, Fragment, isValidElement } from "react";

/** Primitif tata letak Panel Kantor (server-safe). */

export function Kepala({ judul, keterangan, aksi }: { judul: string; keterangan?: React.ReactNode; aksi?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[20px] leading-tight font-semibold tracking-[-0.015em] text-teks sm:text-judul">{judul}</h1>
        {keterangan && <p className="mt-1 max-w-2xl text-[13px] leading-normal text-samar">{keterangan}</p>}
      </div>
      {aksi && <div className="flex flex-wrap items-center gap-2">{aksi}</div>}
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
    <section id={id} className={`kartu ${rapat ? "" : "p-4 sm:p-5"} min-w-0`}>
      {(judul || aksi) && (
        <div className={`flex flex-wrap items-start justify-between gap-3 ${rapat ? "border-b border-garis px-4 py-3 sm:px-5" : "mb-3.5"}`}>
          <div className="min-w-0">
            {judul && <h2 className="text-[14px] leading-snug font-semibold text-teks">{judul}</h2>}
            {keterangan && <p className="mt-0.5 text-[12.5px] text-samar">{keterangan}</p>}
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
    <div className="rounded-daftar border border-dashed border-garis bg-[#FAFBFD] px-4 py-7 text-center">
      <p className="mx-auto max-w-sm text-[13px] text-samar">{children}</p>
    </div>
  );
}

export type Nada = "netral" | "baik" | "peringatan" | "bahaya" | "aksen";
const KELAS_NADA: Record<Nada, string> = {
  netral: "border-[#DCE1EA] bg-[#F8FAFC] text-[#475569]",
  baik: "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]",
  peringatan: "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]",
  bahaya: "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]",
  aksen: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]",
};

export function Lencana({ nada = "netral", children }: { nada?: Nada; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-[3px] border px-1.5 py-0.5 text-[11.5px] leading-tight font-medium whitespace-nowrap ${KELAS_NADA[nada]}`}>
      {children}
    </span>
  );
}

function beriLabel(children: React.ReactNode, kepala: string[]): React.ReactNode {
  return Children.map(children, (baris) => {
    if (!isValidElement<{ children?: React.ReactNode }>(baris)) return baris;
    if (baris.type === Fragment) return cloneElement(baris, {}, beriLabel(baris.props.children, kepala));
    if (baris.type !== "tr") return baris;
    let i = 0;
    const sel = Children.map(baris.props.children, (c) => {
      if (!isValidElement(c)) return c;
      const label = kepala[i++] ?? "";
      return cloneElement(c as React.ReactElement<{ "data-label"?: string }>, { "data-label": label });
    });
    return cloneElement(baris, {}, sel);
  });
}

export function Tabel({ kepala, children, kanan = [] }: { kepala: string[]; children: React.ReactNode; kanan?: number[] }) {
  return (
    <div className="tabel-tumpuk -mx-4 overflow-x-auto sm:-mx-5">
      <table className="w-full border-collapse text-[13.5px] sm:min-w-[640px]">
        <thead>
          <tr className="border-b border-garis bg-[#FAFBFD] text-left text-[12px] text-samar">
            {kepala.map((k, i) => (
              <th key={k + i} scope="col" className={`px-4 py-2.5 font-medium sm:px-5 ${kanan.includes(i) ? "text-right" : ""}`}>
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-garis [&>tr]:transition-colors [&>tr]:duration-100 [&>tr:hover]:bg-[#FAFBFD]">{beriLabel(children, kepala)}</tbody>
      </table>
    </div>
  );
}

export function Sel({
  children,
  kanan = false,
  lebar,
  "data-label": label,
}: {
  children: React.ReactNode;
  kanan?: boolean;
  lebar?: string;
  "data-label"?: string;
}) {
  return (
    <td data-label={label} className={`px-4 py-2.5 align-top text-teks sm:px-5 ${kanan ? "text-right tabular-nums" : ""} ${lebar ?? ""}`}>
      <div className="isi-sel min-w-0">{children}</div>
    </td>
  );
}

export function Sub({ children }: { children: React.ReactNode }) {
  return <span className="mt-0.5 block text-[12px] text-samar">{children}</span>;
}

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

export function IkonPanel({ nama, className = "size-4" }: { nama: NamaIkon; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d={IKON_PANEL[nama]} />
    </svg>
  );
}

/** Sel metrik tipografis murni tanpa kotak ikon pastel atau animasi odometer. */
export function Angka({
  label,
  nilai,
  ket,
  nada,
  href,
}: {
  label: string;
  nilai: React.ReactNode;
  ket?: React.ReactNode;
  nada?: Nada;
  ikon?: NamaIkon;
  href?: string;
}) {
  const warna =
    nada === "bahaya"
      ? "text-bahaya"
      : nada === "peringatan"
        ? "text-peringatan"
        : "text-teks";

  const isi = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[12.5px] font-medium text-samar">{label}</p>
        {href && (
          <span aria-hidden="true" className="text-[12px] text-samar transition-colors group-hover:text-aksen">
            →
          </span>
        )}
      </div>
      <p className={`mt-1.5 text-[22px] leading-tight font-semibold tracking-[-0.02em] tabular-nums ${warna}`}>
        {nilai}
      </p>
      {ket && <p className="mt-1 truncate text-[12px] text-samar">{ket}</p>}
    </>
  );
  return href ? (
    <Link prefetch={false} href={href} className="kartu group block px-4 py-3.5 hover:border-[#CBD5E1] hover:bg-[#FAFBFD]">
      {isi}
    </Link>
  ) : (
    <div className="kartu px-4 py-3.5">{isi}</div>
  );
}

export function Tab({ item, aktif }: { item: { id: string; label: string; href: string; jumlah?: number }[]; aktif: string }) {
  return <TabGeser item={item} aktif={aktif} />;
}

export function TanpaAkses() {
  return (
    <div className="kartu mx-auto max-w-md space-y-2 p-6 text-center">
      <h1 className="text-isi-lg font-semibold text-teks">Halaman ini bukan untuk peran Anda</h1>
      <p className="text-label text-teks-2">Minta HR atau direktur menambahkan peran bila Anda perlu membuka halaman ini.</p>
      <Link prefetch={false} href="/kantor" className="inline-block pt-2 text-label font-medium text-aksen hover:underline">
        Kembali ke Hari ini
      </Link>
    </div>
  );
}
