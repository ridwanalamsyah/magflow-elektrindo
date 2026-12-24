import { TautanSiap } from "@/components/kantor/tautan-siap";
import { FormAksi } from "@/components/kantor/aksi";
import { Bagian, Kepala, Kosong, Lencana, TanpaAkses } from "@/components/kantor/ui";
import { ProgresMiring } from "@/components/ui-moments";
import { formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { PeringatanRab } from "@/components/kantor/peringatan-rab";
import { muatAnggaran } from "@/lib/server/anggaran";
import { konteksKantor, proyekSaya, punya, punyaGlobal } from "@/lib/server/kantor";
import { LABEL_STATUS_PROYEK, progresProyek } from "@/lib/server/proyek";
import { saranKlien } from "@/lib/server/klien-tersimpan";
import { TombolUnduh } from "@/components/kantor/unduh";

export const dynamic = "force-dynamic";

const NADA_STATUS = { rencana: "netral", berjalan: "aksen", ditunda: "peringatan", selesai: "baik" } as const;

export default async function DaftarProyek() {
  const ctx = await konteksKantor();
  if (!punya(ctx, ["hse", "pm", "finance", "direktur"])) return <TanpaAkses />;
  const ids = proyekSaya(ctx);
  let q = ctx.sb.from("projects").select("id, kode, nama, klien, nilai_kontrak, mulai, selesai, status, foto").order("status").order("kode");
  if (ids) q = q.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const { data: proyek } = await q;
  const daftar = proyek ?? [];
  const pid = daftar.map((p) => p.id as string);
  const [{ data: sites }, { data: ncr }, { data: bast }] = await Promise.all([
    ctx.sb.from("sites").select("id, project_id").in("project_id", pid.length ? pid : [""]),
    ctx.sb.from("quality_findings").select("project_id").eq("status", "terbuka").in("project_id", pid.length ? pid : [""]),
    ctx.sb.from("bast_handovers").select("project_id, termin_persen, status").in("project_id", pid.length ? pid : [""]),
  ]);
  const { proyek: progres } = await progresProyek(ctx.sb, (sites ?? []) as { id: string; project_id: string }[]);
  const lihatNilai = punya(ctx, ["pm", "finance", "direktur"]);
  const anggaran = new Map(lihatNilai ? (await muatAnggaran(ctx.admin.db)).map((a) => [a.id, a]) : []);
  const direktur = punyaGlobal(ctx, ["direktur"]);

  return (
    <>
      <Kepala judul="Proyek" keterangan={ids ? "Proyek yang Anda pegang." : "Semua proyek perusahaan."} aksi={<TombolUnduh href="/api/kantor/ekspor/proyek" />} />
      {daftar.length === 0 ? (
        <Kosong>Belum ada proyek yang ditautkan ke akun Anda.</Kosong>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {daftar.map((p) => {
            const pr = progres.get(p.id as string);
            const temuan = (ncr ?? []).filter((n) => n.project_id === p.id).length;
            const termin = (bast ?? []).filter((b) => b.project_id === p.id && b.status === "ditandatangani").reduce((n, b) => n + Number(b.termin_persen), 0);
            const tunggu = (bast ?? []).filter((b) => b.project_id === p.id && b.status === "menunggu_ttd").length;
            return (
              <TautanSiap  key={p.id as string} href={`/kantor/proyek/${p.id}`} className="kartu group block overflow-hidden p-5">
                {(p.foto as string[] | null)?.[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/kantor/berkas?path=${encodeURIComponent((p.foto as string[])[0])}`} alt="" loading="lazy" className="-mx-5 -mt-5 mb-4 block h-40 w-[calc(100%+2.5rem)] max-w-none object-cover" />
                )}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[12px] text-samar">
                      {p.kode as string} · {p.klien as string}
                    </p>
                    <h2 className="mt-0.5 text-isi-lg font-semibold text-teks group-hover:text-aksen">{p.nama as string}</h2>
                  </div>
                  <Lencana nada={NADA_STATUS[p.status as keyof typeof NADA_STATUS] ?? "netral"}>{LABEL_STATUS_PROYEK[p.status as string] ?? (p.status as string)}</Lencana>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <ProgresMiring persen={pr ?? 0} className="flex-1" />
                  <span className="w-12 text-right text-label font-medium text-teks tabular-nums">{pr === undefined ? "–" : `${pr}%`}</span>
                </div>
                <p className="mt-3 text-[12px] text-samar">
                  {[
                    lihatNilai && p.nilai_kontrak ? `Kontrak ${formatRupiahRingkas(Number(p.nilai_kontrak))}` : null,
                    `Termin ditagih ${termin}%`,
                    tunggu ? `${tunggu} BAST menunggu klien` : null,
                    temuan ? `${temuan} temuan terbuka` : null,
                    p.selesai ? `Target ${formatTanggalPendek(p.selesai as string)}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {anggaran.has(p.id as string) && <PeringatanRab a={anggaran.get(p.id as string)!} />}
              </TautanSiap>
            );
          })}
        </div>
      )}
      {direktur && (
        <div className="mt-6">
          <Bagian judul="Proyek baru" keterangan="Proyek baru berstatus Rencana. Tambahkan site dan tim dari halaman proyek.">
            <FormAksi
              aksi="proyek_buat"
              bisaTutup="Tambah proyek"
              tombol="Simpan proyek"
              berhasil="Proyek tersimpan"
              isian={[
                { nama: "kode", label: "Kode proyek", wajib: true, petunjuk: "Contoh: MEP-2027-001" },
                { nama: "klien", label: "Klien", wajib: true, saran: await saranKlien(ctx) },
                { nama: "nama", label: "Nama proyek", wajib: true, lebar: "penuh" },
                { nama: "nilaiKontrak", label: "Nilai kontrak (Rp)", tipe: "rupiah", wajib: true },
                { nama: "mulai", label: "Mulai", tipe: "tanggal" },
                { nama: "selesai", label: "Target selesai", tipe: "tanggal" },
                { nama: "foto", label: "Foto proyek", tipe: "foto", lebar: "penuh", petunjuk: "Boleh lebih dari satu, paling banyak 12. Yang pertama menjadi sampul." },
              ]}
            />
          </Bagian>
        </div>
      )}
    </>
  );
}
