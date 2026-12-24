import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import Link from "next/link";
import { TombolAksi } from "@/components/kantor/aksi";
import { UnggahDokumen } from "@/components/kantor/unggah-dokumen";
import { Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatTanggalPendek } from "@/lib/format";
import { bolehBukaKaryawan, konteksKantor, punya } from "@/lib/server/kantor";
import { TombolUnduh } from "@/components/kantor/unduh";
import { NomorSurat } from "../keuangan/lanjutan";

export const dynamic = "force-dynamic";

export default async function Dokumen({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const ctx = await konteksKantor();
  if (!punya(ctx, ["hse", "pm", "finance", "hr", "direktur"])) return <TanpaAkses />;
  const { tab: t } = await searchParams;
  const tab = t === "sertifikat" || t === "template" || t === "surat" ? t : "perusahaan";
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const duaBulan = new Date(Date.now() + 7 * 3_600_000 + 60 * 86_400_000).toISOString().slice(0, 10);
  const kelolaDok = punya(ctx, ["hse", "finance", "hr", "direktur"]);
  const status = (s: string | null) =>
    !s ? (["Tanpa masa berlaku", "netral"] as const) : s < hariIni ? (["Habis", "bahaya"] as const) : s <= duaBulan ? (["Segera habis", "peringatan"] as const) : (["Berlaku", "baik"] as const);

  return (
    <>
      <Kepala judul="Dokumen" keterangan="Legalitas perusahaan, sertifikat karyawan, dan template form uji yang dipakai aplikasi." aksi={<TombolUnduh href={tab === "surat" ? "/api/kantor/ekspor/surat" : "/api/kantor/ekspor/dokumen"} />} />
      <Tab
        aktif={tab}
        item={[
          { id: "perusahaan", label: "Dokumen perusahaan", href: "/kantor/dokumen" },
          { id: "sertifikat", label: "Sertifikat karyawan", href: "/kantor/dokumen?tab=sertifikat" },
          { id: "template", label: "Template form uji", href: "/kantor/dokumen?tab=template" },
          { id: "surat", label: "Nomor surat", href: "/kantor/dokumen?tab=surat" },
        ]}
      />
      {tab === "perusahaan" && <Perusahaan ctx={ctx} status={status} kelola={kelolaDok} />}
      {tab === "sertifikat" && <Sertifikat ctx={ctx} status={status} />}
      {tab === "surat" && <NomorSurat ctx={ctx} />}
      {tab === "template" && <Template ctx={ctx} kelola={punya(ctx, ["pm", "direktur"])} />}
    </>
  );
}

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;
type FnStatus = (s: string | null) => readonly [string, "netral" | "baik" | "peringatan" | "bahaya"];

async function Perusahaan({ ctx, status, kelola }: { ctx: Ctx; status: FnStatus; kelola: boolean }) {
  const { data } = await ctx.sb.from("company_documents").select("id, kategori, nama, nomor, berlaku_sampai, file_url").order("berlaku_sampai", { nullsFirst: false });
  return (
    <div className="space-y-5">
      <Bagian rapat>
        {(data ?? []).length === 0 ? (
          <div className="p-5">
            <Kosong>Belum ada dokumen perusahaan.</Kosong>
          </div>
        ) : (
          <div className="px-5">
            <Tabel kepala={["Dokumen", "Kategori", "Berlaku sampai", "Status", ""]} ringkas={3}>
              {(data ?? []).map((d) => {
                const [l, n] = status(d.berlaku_sampai as string | null);
                return (
                  <tr key={d.id as string}>
                    <Sel>
                      {d.nama as string}
                      <Sub>{d.nomor as string}</Sub>
                    </Sel>
                    <Sel>{d.kategori as string}</Sel>
                    <Sel>{d.berlaku_sampai ? formatTanggalPendek(d.berlaku_sampai as string) : "–"}</Sel>
                    <Sel>
                      <Lencana nada={n}>{l}</Lencana>
                    </Sel>
                    <Sel kanan>
                      <span className="inline-flex flex-wrap items-center justify-end gap-2">
                        {d.file_url ? (
                          <a href={`/api/kantor/berkas?path=${encodeURIComponent(d.file_url as string)}`} target="_blank" rel="noreferrer" className="text-label font-medium text-aksen hover:underline">
                            Buka berkas
                          </a>
                        ) : null}
                        {kelola && (
                          <>
                            <UnggahDokumen id={d.id as string} label={d.file_url ? "Ganti berkas" : "Lampirkan"} />
                            <TombolAksi
                              aksi="dokumen_perbarui"
                              payload={{ id: d.id }}
                              label="Perpanjang"
                              alasan={{ label: "Berlaku sampai", wajib: true, tipe: "tanggal" }}
                              kunciAlasan="berlakuSampai"
                            />
                            <TombolAksi aksi="dokumen_hapus" payload={{ id: d.id }} label="Hapus" varian="bahaya" tahan />
                          </>
                        )}
                      </span>
                    </Sel>
                  </tr>
                );
              })}
            </Tabel>
          </div>
        )}
      </Bagian>
      {kelola && (
        <Bagian judul="Dokumen baru">
          <UnggahDokumen />
        </Bagian>
      )}
    </div>
  );
}

async function Sertifikat({ ctx, status }: { ctx: Ctx; status: FnStatus }) {
  const [{ data }, { data: emp }] = await Promise.all([
    ctx.sb.from("certificates").select("id, employee_id, jenis, nomor, berlaku_sampai, file_url").order("berlaku_sampai"),
    ctx.admin.from("employees").select("id, nama"),
  ]);
  const nama = new Map((emp ?? []).map((e) => [e.id as string, e.nama as string]));
  return (
    <Bagian rapat keterangan="Tambah, perbarui, atau hapus sertifikat dari halaman karyawan (klik nama). Penugasan ke site diblokir bila AK3 habis.">
      {(data ?? []).length === 0 ? (
        <div className="p-5">
          <Kosong>Belum ada sertifikat.</Kosong>
        </div>
      ) : (
        <div className="px-5">
          <Tabel kepala={["Karyawan", "Sertifikat", "Berlaku sampai", "Status", ""]} ringkas={3}>
            {(data ?? []).map((c) => {
              const [l, n] = status(c.berlaku_sampai as string | null);
              return (
                <tr key={c.id as string}>
                  <Sel>
                    {bolehBukaKaryawan(ctx) ? (
                      <Link href={`/kantor/tim/${c.employee_id}`} className="font-medium text-teks hover:text-aksen hover:underline">
                        {nama.get(c.employee_id as string)}
                      </Link>
                    ) : (
                      <span className="font-medium text-teks">{nama.get(c.employee_id as string)}</span>
                    )}
                  </Sel>
                  <Sel>
                    {c.jenis as string}
                    <Sub>{(c.nomor as string) ?? ""}</Sub>
                  </Sel>
                  <Sel>{c.berlaku_sampai ? formatTanggalPendek(c.berlaku_sampai as string) : "–"}</Sel>
                  <Sel>
                    <Lencana nada={n}>{l}</Lencana>
                  </Sel>
                  <Sel kanan>
                    <span className="inline-flex flex-wrap items-center justify-end gap-2">
                    {punya(ctx, ["hr", "hse", "direktur"]) && (
                      <Link href={`/kantor/tim/${c.employee_id}`} className="text-label font-medium text-aksen hover:underline">
                        Kelola
                      </Link>
                    )}
                    {c.file_url ? (
                      <a href={`/api/kantor/berkas?path=${encodeURIComponent(c.file_url as string)}`} target="_blank" rel="noreferrer" className="text-label font-medium text-aksen hover:underline">
                        Buka berkas
                      </a>
                    ) : null}
                    </span>
                  </Sel>
                </tr>
              );
            })}
          </Tabel>
        </div>
      )}
    </Bagian>
  );
}

async function Template({ ctx, kelola }: { ctx: Ctx; kelola: boolean }) {
  const { data } = await ctx.sb.from("test_templates").select("id, nama, deskripsi, batas_galat, kolom, status, dipakai").order("status").order("nama");
  return (
    <div className="space-y-4">
      {bolehKelola(ctx, "template_uji") && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-xl text-label text-teks-2">Template baru tersimpan sebagai draf. Aktifkan agar muncul di aplikasi teknisi.</p>
          <Kelola jenis="template_uji" label="Buat template uji" utama />
        </div>
      )}
      {(data ?? []).length === 0 ? (
        <Kosong>Belum ada template.</Kosong>
      ) : (
        (data ?? []).map((t) => {
          const kolom = (t.kolom as { kode: string; label: string; satuan?: string; nominal?: number; galatMaksPersen?: number; batas?: number; jenis: string }[]) ?? [];
          return (
            <Bagian
              key={t.id as string}
              judul={t.nama as string}
              keterangan={`${(t.deskripsi as string) ?? ""}${t.deskripsi ? " · " : ""}dipakai ${t.dipakai ?? 0} kali`}
              aksi={
                <span className="flex items-center gap-2">
                  <Lencana nada={t.status === "aktif" ? "baik" : "netral"}>{t.status === "aktif" ? "Aktif di aplikasi" : "Draf"}</Lencana>
                  {kelola && <TombolAksi aksi="template_status" payload={{ id: t.id, status: t.status === "aktif" ? "draf" : "aktif" }} label={t.status === "aktif" ? "Jadikan draf" : "Aktifkan"} />}
                  {kelola && !Number(t.dipakai) && bolehKelola(ctx, "template_uji") && <Kelola jenis="template_uji" id={t.id as string} />}
                </span>
              }
            >
              <ul className="grid gap-2 sm:grid-cols-2">
                {kolom.map((k) => (
                  <li key={k.kode} className="rounded-lg bg-latar px-3 py-2 text-label">
                    <span className="text-teks">{k.label}</span>
                    <span className="block text-[12px] text-samar">
                      {acuanKolom(k, Number(t.batas_galat))}
                    </span>
                  </li>
                ))}
              </ul>
            </Bagian>
          );
        })
      )}
    </div>
  );
}

/** Kalimat batas penilaian satu butir uji. */
function acuanKolom(k: { jenis: string; satuan?: string; nominal?: number; galatMaksPersen?: number; batas?: number }, galatUmum: number) {
  const satuan = k.satuan ? ` ${k.satuan}` : "";
  const n = (x?: number) => Number(x ?? 0).toLocaleString("id-ID");
  switch (k.jenis) {
    case "rasio":
      return `Nominal ${n(k.nominal)}${satuan}, galat maks. ${n(k.galatMaksPersen ?? galatUmum)}%`;
    case "min":
      return `Minimal ${n(k.batas)}${satuan}`;
    case "maks":
      return `Maksimal ${n(k.batas)}${satuan}`;
    case "ip":
      return `Dihitung dari menit ke-1 dan ke-10, minimal ${n(k.batas)}`;
    case "isolasi_suhu":
      return `Dikoreksi ke 20 °C, minimal ${n(k.batas)} MΩ`;
    case "rasio_tap":
      return `Dihitung dari pelat nama, galat maks. ${n(k.batas)}%`;
    case "waktu_rele":
      return `Dihitung dari setelan relai, galat maks. ${n(k.batas)}%`;
    default:
      return "Sesuai atau tidak sesuai";
  }
}
