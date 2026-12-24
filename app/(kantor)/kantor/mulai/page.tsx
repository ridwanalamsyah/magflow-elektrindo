import Link from "next/link";
import { Bagian, Kepala, Lencana, TanpaAkses } from "@/components/kantor/ui";
import { konteksKantor } from "@/lib/server/kantor";
import { bolehPanduan, muatPanduanAwal, ringkasPanduan, type LangkahAwal } from "@/lib/server/panduan-awal";

export const dynamic = "force-dynamic";

const URUT: LangkahAwal["kelompok"][] = ["Perusahaan", "Karyawan", "Gaji", "Pembukuan", "Proyek", "Keamanan"];

export default async function PanduanAwal() {
  const ctx = await konteksKantor();
  if (!bolehPanduan(ctx)) return <TanpaAkses />;
  const langkah = await muatPanduanAwal(ctx);
  const r = ringkasPanduan(langkah);
  return (
    <>
      <Kepala judul="Panduan awal" keterangan="Isian yang dibutuhkan supaya hitungan gaji, pajak, dan pembukuan benar. Tandanya berubah sendiri begitu datanya terisi." />
      <div className="mb-7 max-w-xl">
        <p className="text-isi text-teks">{r.berikut ? `${r.selesai} dari ${r.total} sudah selesai` : "Semua sudah terisi"}</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-[3px] bg-latar" role="progressbar" aria-valuenow={r.persen} aria-valuemin={0} aria-valuemax={100} aria-label="Isian yang sudah selesai">
          <div className="h-full rounded-[3px] bg-aksen" style={{ width: `${r.persen}%` }} />
        </div>
      </div>
      <div className="space-y-5">
        {URUT.map((k) => ({ k, isi: langkah.filter((l) => l.kelompok === k) }))
          .filter((g) => g.isi.length)
          .map((g) => (
            <Bagian key={g.k} judul={g.k}>
              <ul className="divide-y divide-garis">
                {g.isi.map((l) => (
                  <li key={l.id} data-langkah={l.id} data-selesai={l.selesai ? "ya" : "belum"} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                    <div className="min-w-0">
                      <p className={`text-isi font-medium ${l.selesai ? "text-teks-2" : "text-teks"}`}>{l.judul}</p>
                      <p className="text-label text-samar">{l.ket}</p>
                    </div>
                    {l.selesai ? (
                      <span className="shrink-0"><Lencana nada="baik">Sudah diisi</Lencana></span>
                    ) : (
                      <Link prefetch={false} href={l.href} className="tombol tombol-kedua !min-h-9 shrink-0 self-start !px-3.5 text-label sm:self-auto">{l.tombol}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </Bagian>
          ))}
      </div>
    </>
  );
}
