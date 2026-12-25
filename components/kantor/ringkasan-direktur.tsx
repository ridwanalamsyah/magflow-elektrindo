import Link from "next/link";
import { Suspense } from "react";
import { IkonPanel, type NamaIkon } from "@/components/kantor/ui";
import type { KlienCloudflare } from "@/lib/cloudflare/client";
import { formatRupiahRingkas } from "@/lib/format";
import { muatPerkiraanKas } from "@/lib/server/kas";

export interface ButirRingkas {
  id: string;
  ikon: NamaIkon;
  label: string;
  nilai: string;
  /** Satu kalimat: apa arti angkanya. */
  ket: string;
  href: string;
  nada: "netral" | "peringatan" | "bahaya";
  tambahan?: React.ReactNode;
}

const NILAI = { netral: "text-teks", peringatan: "text-teks", bahaya: "text-bahaya" } as const;
const KET = { netral: "text-teks-2", peringatan: "text-peringatan", bahaya: "text-bahaya" } as const;
const IKON = { netral: "bg-lembut text-aksen", peringatan: "bg-lembut-waspada text-peringatan", bahaya: "bg-lembut-bahaya text-bahaya" } as const;

const namaBulan = (b: string) => new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "UTC" }).format(new Date(`${b}-01T00:00:00Z`));

async function KataKas({ db }: { db: KlienCloudflare }) {
  // Tanpa saldo awal, hitungannya mulai dari nol dan tidak bisa dipercaya.
  const { data: awal } = await db.from("jurnal_manual").select("id").eq("jenis", "saldo_awal").limit(1);
  if (!awal?.length) return null;
  const k = await muatPerkiraanKas(db, null).catch(() => null);
  if (!k || k.sumberSaldo === "kosong") return null;
  const kurang = k.bulan.find((b) => b.akhir < 0);
  return (
    <span data-kas-ringkas className={`mt-0.5 block ${kurang ? "font-medium text-bahaya" : "text-teks-2"}`}>
      {kurang ? `Kas diperkirakan kurang ${formatRupiahRingkas(-kurang.akhir)} di ${namaBulan(kurang.bulan)}` : `Bila tagihan dibayar, kas cukup sampai ${namaBulan(k.bulan[k.bulan.length - 1].bulan)}`}
    </span>
  );
}
/** Menyusul sendiri, supaya halaman tidak menunggu hitungan kas. */
export const PerkiraanSingkat = ({ db }: { db: KlienCloudflare }) => (
  <Suspense fallback={null}>
    <KataKas db={db} />
  </Suspense>
);

/** Keadaan perusahaan dalam empat angka. Tiap angka membuka halaman rinciannya. */
export function RingkasanDirektur({ isi }: { isi: ButirRingkas[] }) {
  return (
    <section aria-label="Ringkasan perusahaan" id="ringkasan" className="mb-9">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-teks">Ringkasan</h2>
        <Link prefetch={false} href="/kantor/mingguan" className="py-2 text-label text-aksen hover:underline">Ringkasan mingguan</Link>
      </div>
      <ul className="mt-1 grid divide-y divide-garis border-b border-garis sm:grid-cols-2 sm:gap-x-8 sm:gap-y-7 sm:divide-y-0 sm:pt-3 sm:pb-8 xl:grid-cols-4">
        {isi.map((b) => (
          <li key={b.id} data-ringkas={b.id} className="min-w-0">
            <Link prefetch={false} href={b.href} className="group flex items-start gap-3.5 py-4 sm:block sm:py-0">
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${IKON[b.nada]}`}>
                <IkonPanel nama={b.ikon} />
              </span>
              <span className="block min-w-0 flex-1 sm:mt-3">
                <span className="flex items-baseline justify-between gap-3 sm:block">
                  <span className="block text-label text-teks-2 group-hover:text-aksen">{b.label}</span>
                  <span className={`block text-[20px] leading-tight font-semibold tracking-tight whitespace-nowrap tabular-nums sm:mt-1 sm:text-[26px] ${NILAI[b.nada]}`}>{b.nilai}</span>
                </span>
                <span className="mt-1 block text-label text-pretty sm:mt-1.5">
                  <span className={KET[b.nada]}>{b.ket}</span>
                  {b.tambahan}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
