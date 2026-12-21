import Link from "next/link";
import { Bagian, Kepala, Lencana, Tab } from "@/components/kantor/ui";
import { TombolUnduh } from "@/components/kantor/unduh";
import type { konteksKantor } from "@/lib/server/kantor";
import { muatBuktiSmk3 } from "@/lib/server/smk3";

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;

/** Peta bukti audit SMK3 per elemen, dihitung otomatis dari aktivitas di aplikasi dan panel. */
export async function BuktiSmk3({ ctx, tahun }: { ctx: Ctx; tahun: number }) {
  const elemen = await muatBuktiSmk3(ctx.admin, tahun);
  const wajib = elemen.flatMap((e) => e.butir.filter((b) => b.wajib));
  const terpenuhi = wajib.filter((b) => b.jumlah > 0).length;
  const persen = Math.round((terpenuhi / Math.max(1, wajib.length)) * 100);
  const kini = new Date().getFullYear();

  return (
    <>
      <Kepala
        judul="K3"
        keterangan="Bukti SMK3 (PP 50/2012) terkumpul otomatis dari izin kerja, safety talk, inspeksi, insiden, pelatihan, dan dokumen. Unduh Excel sebagai lampiran audit."
        aksi={<TombolUnduh href={`/api/kantor/ekspor/smk3?tahun=${tahun}`} />}
      />
      <Tab
        aktif="smk3"
        item={[
          { id: "insiden", label: "Insiden dan SOS", href: "/kantor/k3" },
          { id: "izin", label: "Izin kerja dan padam", href: "/kantor/k3?tab=izin" },
          { id: "harian", label: "Toolbox dan kesiapan", href: "/kantor/k3?tab=harian" },
          { id: "smk3", label: "Bukti SMK3", href: "/kantor/k3?tab=smk3" },
        ]}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2 text-label">
        {[kini, kini - 1, kini - 2].map((t) => (
          <Link key={t} prefetch={false} href={`/kantor/k3?tab=smk3&tahun=${t}`} className={`rounded-[6px] border px-3 py-1 ${t === tahun ? "border-aksen bg-aksen/10 text-aksen" : "border-garis text-teks-2"}`}>
            {t}
          </Link>
        ))}
      </div>
      <Bagian judul={`Kesiapan bukti ${tahun}: ${persen}%`} keterangan={`${terpenuhi} dari ${wajib.length} bukti pokok sudah punya rekaman. Butir bertanda merah belum ada bukti sama sekali di tahun ini.`}>
        <div className="h-2 overflow-hidden rounded-[2px] bg-latar">
          <div className={`h-full rounded-[2px] ${persen >= 80 ? "bg-baik" : persen >= 50 ? "bg-peringatan" : "bg-bahaya"}`} style={{ width: `${persen}%` }} />
        </div>
      </Bagian>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {elemen.map((e) => (
          <Bagian key={e.no} judul={`${e.no}. ${e.judul}`}>
            <ul className="divide-y divide-garis">
              {e.butir.map((b) => (
                <li key={b.label} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <Link href={b.href} className="min-w-0 text-isi text-teks hover:text-aksen hover:underline">
                    {b.label}
                  </Link>
                  {b.wajib && b.jumlah === 0 ? <Lencana nada="bahaya">Belum ada</Lencana> : <span className="shrink-0 font-medium tabular-nums text-teks">{b.jumlah.toLocaleString("id-ID")}</span>}
                </li>
              ))}
            </ul>
          </Bagian>
        ))}
      </div>
    </>
  );
}
