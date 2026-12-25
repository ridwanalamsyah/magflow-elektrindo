import Link from "next/link";
import { IkonPanel } from "@/components/kantor/ui";
import type { Pekerjaan } from "@/lib/server/pekerjaan";

function Baris({ p }: { p: Pekerjaan }) {
  return (
    <li data-kerja={p.id} className="flex items-center gap-3.5 py-3">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${p.mendesak ? "bg-lembut-waspada text-peringatan" : "bg-lembut text-aksen"}`}>
        <IkonPanel nama={p.ikon} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-isi font-semibold text-teks">{p.judul}</p>
        <p className="text-label break-words text-teks-2">{p.ket}</p>
      </div>
      <Link prefetch={false} href={p.href} aria-label={`${p.tombol}: ${p.judul}`} className="shrink-0 py-3 text-label font-medium text-aksen hover:underline">
        {p.tombol}
      </Link>
    </li>
  );
}

/** Pekerjaan rutin sesuai peran. Enam teratas (atau `tampil`) langsung tampil, sisanya dibuka bila perlu. */
export function DaftarPekerjaan({ isi, tampil = 6 }: { isi: Pekerjaan[]; tampil?: number }) {
  if (!isi.length) return null;
  const [atas, sisa] = [isi.slice(0, tampil), isi.slice(tampil)];
  return (
    <section id="pekerjaan" aria-label="Pekerjaan Anda">
      <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-teks">Pekerjaan Anda</h2>
      <ul className="mt-1 divide-y divide-garis">{atas.map((p) => <Baris key={p.id} p={p} />)}</ul>
      {sisa.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer border-t border-garis py-3 text-label font-medium text-aksen">{sisa.length} pekerjaan lain</summary>
          <ul className="divide-y divide-garis">{sisa.map((p) => <Baris key={p.id} p={p} />)}</ul>
        </details>
      )}
    </section>
  );
}
