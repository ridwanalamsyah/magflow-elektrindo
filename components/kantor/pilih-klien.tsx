"use client";

import Link from "next/link";
import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import type { KlienTersimpan, PesananLama } from "@/lib/klien";

const KELAS = "h-10 w-full rounded-lg border border-garis bg-kartu px-3 text-isi focus:border-aksen focus:outline-none";

/** Pilih klien yang pernah dicatat, lihat tagihan yang belum dibayar, dan salin isi pesanan sebelumnya. */
export function PilihKlien({ klien, aktif, onPilih, onUlang }: { klien: KlienTersimpan[]; aktif: number; onPilih: (n: number) => void; onUlang: (p: PesananLama) => void }) {
  if (!klien.length) return null;
  const k = klien[aktif];
  const total = k?.belumBayar.reduce((n, b) => n + b.nominal, 0) ?? 0;
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-label text-teks-2">Klien yang sudah pernah dicatat</span>
          <select className={KELAS} value={aktif} onChange={(e) => onPilih(Number(e.target.value))}>
            <option value={-1}>Klien baru, isi sendiri</option>
            {klien.map((x, n) => (
              <option key={`${x.nama}-${n}`} value={n}>
                {x.nama}
                {x.belumBayar.length ? ` (${x.belumBayar.length} belum dibayar)` : ""}
              </option>
            ))}
          </select>
        </label>
        {k && k.pesanan.length > 0 && (
          <label className="block space-y-1">
            <span className="text-label text-teks-2">Ulangi pesanan sebelumnya</span>
            <select
              className={KELAS}
              value=""
              onChange={(e) => {
                const p = k.pesanan.find((x) => x.id === e.target.value);
                if (p) onUlang(p);
              }}
            >
              <option value="">Pilih untuk menyalin isinya…</option>
              {k.pesanan.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {k && k.belumBayar.length > 0 && (
        <div className="rounded-lg bg-latar px-4 py-3 text-label">
          <p className="font-medium text-teks">
            Klien ini masih punya {k.belumBayar.length} invoice belum dibayar, total {formatRupiah(total)}
          </p>
          <ul className="mt-1.5 space-y-1 text-teks-2">
            {k.belumBayar.map((b) => (
              <li key={b.id} className="tabular-nums">
                {b.nomor} · {formatRupiah(b.nominal)} · <span className={b.lewat ? "text-bahaya" : ""}>{b.lewat ? "lewat tempo" : "jatuh tempo"} {formatTanggalPendek(b.jatuhTempo)}</span>
              </li>
            ))}
          </ul>
          <Link prefetch={false} href="/kantor/keuangan?saring=belum" className="mt-2 inline-block font-medium text-aksen hover:underline">
            Lihat dan ingatkan klien
          </Link>
        </div>
      )}
      {k && !k.kode && <p className="text-label text-teks-2">Klien ini baru tercatat namanya. Lengkapi alamat penagihannya sekali, berikutnya terisi sendiri.</p>}
    </div>
  );
}
