import Link from "next/link";
import { Children, cloneElement, Fragment, isValidElement } from "react";

/** Primitif tata letak Panel Kantor (server-safe). */

export function Kepala({ judul, keterangan, aksi }: { judul: string; keterangan?: React.ReactNode; aksi?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.01em] text-teks sm:text-judul">{judul}</h1>
        {keterangan && <p className="mt-1 max-w-2xl text-label text-teks-2">{keterangan}</p>}
      </div>
      {aksi && <div className="flex flex-wrap gap-2">{aksi}</div>}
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
    <section id={id} className={`kartu ${rapat ? "" : "p-5"} min-w-0`}>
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
  return <p className="rounded-daftar bg-latar px-4 py-3.5 text-label text-teks-2">{children}</p>;
}

export type Nada = "netral" | "baik" | "peringatan" | "bahaya" | "aksen";
const KELAS_NADA: Record<Nada, string> = {
  netral: "bg-latar text-teks-2",
  baik: "bg-[#E8F5EC] text-baik",
  peringatan: "bg-[#FDF3E1] text-peringatan",
  bahaya: "bg-[#FDECEC] text-bahaya",
  aksen: "bg-[#EAF0F9] text-aksen",
};

export function Lencana({ nada = "netral", children }: { nada?: Nada; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[12px] font-medium whitespace-nowrap ${KELAS_NADA[nada]}`}>
      {children}
    </span>
  );
}

/** Sisipkan label kolom ke tiap sel agar di ponsel baris tampil sebagai kartu berlabel. */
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
    <div className="tabel-tumpuk -mx-5 overflow-x-auto">
      <table className="w-full border-collapse text-label sm:min-w-[640px]">
        <thead>
          <tr className="border-b border-garis text-left text-[12px] text-samar">
            {kepala.map((k, i) => (
              <th key={k + i} scope="col" className={`px-5 py-2 font-medium ${kanan.includes(i) ? "text-right" : ""}`}>
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-garis">{beriLabel(children, kepala)}</tbody>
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
    <td data-label={label} className={`px-5 py-3 align-top text-teks ${kanan ? "text-right tabular-nums" : ""} ${lebar ?? ""}`}>
      <div className="isi-sel min-w-0">{children}</div>
    </td>
  );
}

export function Sub({ children }: { children: React.ReactNode }) {
  return <span className="mt-0.5 block text-[12px] text-samar">{children}</span>;
}

export function Angka({ label, nilai, ket, nada }: { label: string; nilai: React.ReactNode; ket?: React.ReactNode; nada?: Nada }) {
  const warna = nada === "bahaya" ? "text-bahaya" : nada === "peringatan" ? "text-peringatan" : nada === "baik" ? "text-baik" : "text-teks";
  return (
    <div className="kartu p-4">
      <p className="text-label text-teks-2">{label}</p>
      <p className={`mt-1 text-[26px] leading-none font-semibold tabular-nums ${warna}`}>{nilai}</p>
      {ket && <p className="mt-1.5 text-[12px] text-samar">{ket}</p>}
    </div>
  );
}

export function Tab({ item, aktif }: { item: { id: string; label: string; href: string; jumlah?: number }[]; aktif: string }) {
  return (
    <nav aria-label="Bagian halaman" className="geser-pudar -mx-1 mb-5 overflow-x-auto px-1">
      <div className="flex w-max gap-1 rounded-tombol bg-kartu p-1 ring-1 ring-kartu-garis">
        {item.map((t) => (
          <Link prefetch={false}
            key={t.id}
            href={t.href}
            scroll={false}
            aria-current={t.id === aktif ? "page" : undefined}
            className={`rounded-lg px-3.5 py-1.5 text-label whitespace-nowrap transition-colors ${
              t.id === aktif ? "bg-aksen text-white" : "text-teks-2 hover:bg-latar hover:text-teks"
            }`}
          >
            {t.label}
            {t.jumlah ? <span className={`ml-1.5 tabular-nums ${t.id === aktif ? "text-white/80" : "text-samar"}`}>{t.jumlah}</span> : null}
          </Link>
        ))}
      </div>
    </nav>
  );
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
