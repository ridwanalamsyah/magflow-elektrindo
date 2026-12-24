import Link from "next/link";
import {
  BarisIsi,
  BarisProyek,
  FormIsi,
  FormKonten,
  FormProyek,
  PratinjauSitus,
  UnggahCompro,
  UnggahMedia,
  type BarisIsiData,
  type ProyekForm,
} from "@/components/kantor/editor-situs";
import {
  Bagian,
  Kepala,
  Kosong,
  Lencana,
  Tab,
  TanpaAkses,
} from "@/components/kantor/ui";
import { TombolAksi } from "@/components/kantor/aksi";
import { Kelola } from "@/components/kantor/kelola";
import { RincianProspek } from "@/components/kantor/rincian-prospek";
import { bolehKelola } from "@/lib/server/kelola-data";
import { formatTanggalPendek } from "@/lib/format";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import { konteksKantor, punya, punyaGlobal } from "@/lib/server/kantor";
import {
  KONTEN_BAWAAN,
  muatKontenSitus,
  urlMediaSitus,
} from "@/lib/server/situs-konten";

export const dynamic = "force-dynamic";

const SUMBER: Record<string, string> = {
  kontak: "Formulir kontak",
  kalkulator_plts: "Kalkulator PLTS",
  estimator_tc: "Estimator T&C",
};
const STATUS = {
  baru: ["Baru", "peringatan"],
  dihubungi: ["Sudah dihubungi", "aksen"],
  penawaran: ["Jadi penawaran", "baik"],
  batal: ["Batal", "netral"],
} as const;

/** Situs web: edit tampilan depan, foto/video, proyek portofolio, dan lihat pesan masuk dari formulir situs. */
export default async function SitusWeb({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const ctx = await konteksKantor();
  const bolehEdit = punyaGlobal(ctx, ["direktur", "hr"]);
  const bolehPesan =
    bolehEdit ||
    punyaGlobal(ctx, ["finance", "pm"]) ||
    ctx.peran.some((p) => p.role === "pm");
  if (!bolehEdit && !bolehPesan) return <TanpaAkses />;
  const { tab: t } = await searchParams;
  const tab = !bolehEdit
    ? "pesan"
    : t === "proyek" || t === "cerita" || t === "pesan" || t === "kontak"
      ? t
      : "beranda";

  const [{ count: pesanBaru }, { count: lamaranBaru }] = await Promise.all([
    ctx.admin.from("prospects").select("id", { count: "exact", head: true }).eq("status", "baru"),
    bolehEdit ? ctx.admin.from("daily_worker_applications").select("id", { count: "exact", head: true }).eq("status", "baru") : Promise.resolve({ count: 0 }),
  ]);
  const baru = (pesanBaru ?? 0) + (lamaranBaru ?? 0);
  const item = [
    ...(bolehEdit
      ? [
          { id: "beranda", label: "Tampilan beranda", href: "/kantor/situs" },
          {
            id: "proyek",
            label: "Proyek portofolio",
            href: "/kantor/situs?tab=proyek",
          },
          {
            id: "cerita",
            label: "Kabar, tim & kutipan",
            href: "/kantor/situs?tab=cerita",
          },
          {
            id: "kontak",
            label: "Kontak & company profile",
            href: "/kantor/situs?tab=kontak",
          },
        ]
      : []),
    {
      id: "pesan",
      label: "Formulir masuk",
      href: "/kantor/situs?tab=pesan",
      jumlah: baru,
    },
  ];

  return (
    <>
      <Kepala
        judul="Situs web"
        keterangan="Ubah teks, foto, dan video situs tanpa programmer. Setiap perubahan langsung tampil di situs."
      />
      <Tab item={item} aktif={tab} />
      {tab === "beranda" && <Beranda ctx={ctx} />}
      {tab === "proyek" && <Proyek ctx={ctx} />}
      {tab === "cerita" && <Cerita ctx={ctx} />}
      {tab === "kontak" && <Kontak ctx={ctx} />}
      {tab === "pesan" && <Pesan ctx={ctx} bolehLamaran={bolehEdit} />}
    </>
  );
}

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;

async function Beranda({ ctx }: { ctx: Ctx }) {
  const k = await muatKontenSitus(ctx.admin);
  const h = k.hero as unknown as Record<string, string>;
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-5">
        <Bagian
          judul="1. Layar pembuka"
          keterangan="Bagian paling atas yang pertama dilihat pengunjung. Tekan Enter di judul untuk pindah baris."
        >
          <FormKonten
            kunci="hero"
            nilai={h}
            isian={[
              {
                nama: "judul_id",
                label: "Judul besar",
                baris: 2,
                petunjuk: "Singkat, 3–8 kata.",
              },
              { nama: "judul_en", label: "Judul besar (English)", baris: 2 },
              { nama: "sub_id", label: "Kalimat pendukung", baris: 3 },
              {
                nama: "sub_en",
                label: "Kalimat pendukung (English)",
                baris: 3,
              },
              { nama: "kartu_judul_id", label: "Kartu biru: judul" },
              { nama: "kartu_judul_en", label: "Kartu biru: judul (English)" },
              { nama: "kartu_isi_id", label: "Kartu biru: isi", baris: 2 },
              {
                nama: "kartu_isi_en",
                label: "Kartu biru: isi (English)",
                baris: 2,
              },
              {
                nama: "kartu_tautan",
                label: "Kartu biru: tautan",
                petunjuk: "Mis. /tc, /kalkulator, /kontak",
              },
            ]}
          />
        </Bagian>
        <Bagian
          judul="2. Video & foto latar"
          keterangan="Video berputar otomatis tanpa suara. Foto dipakai saat video belum termuat atau di HP hemat data."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <UnggahMedia
              tujuan="hero_video"
              video
              label="Ganti video"
              saatIni={k.hero.video}
            />
            <UnggahMedia
              tujuan="hero_poster"
              label="Ganti foto"
              saatIni={k.hero.poster}
            />
          </div>
        </Bagian>
        <Bagian
          judul="3. Panel pernyataan biru"
          keterangan="Kalimat besar yang naik menutupi layar pembuka saat digulir."
        >
          <FormKonten
            kunci="pernyataan"
            nilai={k.pernyataan as unknown as Record<string, string>}
            isian={[
              { nama: "id", label: "Pernyataan", baris: 4, panjang: true },
              {
                nama: "en",
                label: "Pernyataan (English)",
                baris: 4,
                panjang: true,
              },
            ]}
          />
        </Bagian>
      </div>
      <div className="xl:sticky xl:top-20 xl:self-start">
        <Bagian
          judul="Pratinjau langsung"
          keterangan="Diperbarui otomatis setiap kali Anda menyimpan."
        >
          <PratinjauSitus />
        </Bagian>
      </div>
    </div>
  );
}

async function Proyek({ ctx }: { ctx: Ctx }) {
  const { data } = await ctx.admin
    .from("site_projects")
    .select("*")
    .order("urutan")
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as unknown as (ProyekForm & {
    id: string;
    tampil: boolean;
    foto_url: string | null;
    foto_sebelum: string | null;
  })[];
  return (
    <div className="space-y-5">
      <Bagian
        judul="Tambah proyek ke portofolio"
        keterangan="Proyek baru tampil paling depan di halaman Proyek. Centang “Tampilkan di beranda” agar muncul di bagian Pekerjaan terbaru."
      >
        <FormProyek />
      </Bagian>
      <Bagian
        judul={`Proyek dari panel (${rows.length})`}
        keterangan="Proyek bawaan situs tetap tampil di belakang daftar ini."
      >
        {rows.length === 0 ? (
          <Kosong>Belum ada proyek yang ditambahkan dari panel.</Kosong>
        ) : (
          <ul className="space-y-3">
            {rows.map((p) => (
              <BarisProyek key={p.id} p={p} foto={urlMediaSitus(p.foto_url)}>
                <div className="space-y-5">
                  <UnggahMedia
                    tujuan="proyek"
                    id={p.id}
                    label={p.foto_url ? "Ganti foto" : "Unggah foto"}
                    saatIni={urlMediaSitus(p.foto_url)}
                  />
                  <div className="space-y-2">
                    <p className="text-label text-teks-2">
                      Foto sebelum dikerjakan (opsional). Bila diisi, pengunjung
                      bisa menggeser sebelum dan sesudah.
                    </p>
                    <UnggahMedia
                      tujuan="proyek_sebelum"
                      id={p.id}
                      label={p.foto_sebelum ? "Ganti foto" : "Pilih foto sebelum"}
                      saatIni={urlMediaSitus(p.foto_sebelum)}
                    />
                  </div>
                </div>
              </BarisProyek>
            ))}
          </ul>
        )}
        <p className="mt-4 text-label">
          <Link
            prefetch={false}
            href="/proyek"
            target="_blank"
            className="text-aksen hover:underline"
          >
            Lihat halaman Proyek di situs →
          </Link>
        </p>
      </Bagian>
    </div>
  );
}

const CERITA = [
  {
    jenis: "kabar",
    judul: "Kabar lapangan",
    ket: "Foto dan dua kalimat dari lokasi kerja. Tiga kabar terbaru tampil di beranda.",
    kosong: "Belum ada kabar, jadi bagian ini belum tampil di situs.",
  },
  {
    jenis: "tim",
    judul: "Orang di balik pekerjaan",
    ket: "Tampil di halaman Tentang kami. Minta izin orangnya sebelum memasang foto.",
    kosong: "Belum ada orang, jadi bagian ini belum tampil di situs.",
  },
  {
    jenis: "kutipan",
    judul: "Kutipan klien",
    ket: "Tampil di halaman Tentang kami bersama surat apresiasi. Pasang hanya yang sudah diizinkan klien.",
    kosong: "Belum ada kutipan tambahan.",
  },
] as const;

async function Cerita({ ctx }: { ctx: Ctx }) {
  const { data } = await ctx.admin
    .from("site_isi")
    .select("*")
    .order("urutan")
    .order("tanggal", { ascending: false });
  const rows = (data ?? []) as unknown as (BarisIsiData & {
    foto_url: string | null;
  })[];
  return (
    <div className="space-y-5">
      {CERITA.map((c) => {
        const isi = rows.filter((r) => r.jenis === c.jenis);
        return (
          <Bagian key={c.jenis} judul={c.judul} keterangan={c.ket}>
            <FormIsi jenis={c.jenis} />
            {isi.length === 0 ? (
              <p className="mt-5 text-label text-samar">{c.kosong}</p>
            ) : (
              <ul className="mt-5 divide-y divide-garis border-t border-garis">
                {isi.map((r) => (
                  <BarisIsi key={r.id} r={r} foto={urlMediaSitus(r.foto_url)} />
                ))}
              </ul>
            )}
          </Bagian>
        );
      })}
    </div>
  );
}

async function Kontak({ ctx }: { ctx: Ctx }) {
  const k = await muatKontenSitus(ctx.admin);
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Bagian
        judul="Kontak perusahaan"
        keterangan="Dipakai di footer semua halaman dan tombol WhatsApp situs."
      >
        <FormKonten
          kunci="kontak"
          nilai={k.kontak as unknown as Record<string, string>}
          isian={[
            {
              nama: "wa",
              label: "Nomor WhatsApp",
              petunjuk: "Angka saja dengan kode negara, mis. 6281210616143",
            },
            { nama: "telepon", label: "Telepon (tampilan)" },
            { nama: "email", label: "Email" },
            { nama: "alamat", label: "Alamat", baris: 2, panjang: true },
          ]}
        />
      </Bagian>
      <Bagian
        judul="Company profile"
        keterangan="PDF yang diunduh pengunjung dari tombol Company profile di navigasi dan footer situs."
      >
        <UnggahCompro
          saatIni={k.dokumen.compro}
          bawaan={k.dokumen.compro === KONTEN_BAWAAN.dokumen.compro}
        />
      </Bagian>
    </div>
  );
}

const LAMARAN = { baru: ["Baru", "peringatan"], seleksi: ["Seleksi", "aksen"], diterima: ["Diterima", "baik"], ditolak: ["Ditolak", "netral"] } as const;
const waLink = (n: unknown) => `https://wa.me/${String(n ?? "").replace(/\D/g, "").replace(/^0/, "62")}`;

/** Semua isian formulir situs: kontak, kalkulator PLTS, estimator, dan lamaran kerja. */
async function Pesan({ ctx, bolehLamaran }: { ctx: Ctx; bolehLamaran: boolean }) {
  const jual = punya(ctx, ["pm", "finance", "direktur"]);
  const [{ data }, { data: lamaran }, { data: lowongan }] = await Promise.all([
    terbukaDanTerbaru(
      () => ctx.admin.from("prospects").select("id, sumber, nama, perusahaan, no_hp, email, layanan, ringkasan, status, created_at, detail").order("created_at", { ascending: false }),
      (q) => q.eq("status", "baru"),
      100,
    ),
    bolehLamaran
      ? terbukaDanTerbaru(
          () => ctx.admin.from("daily_worker_applications").select("id, opening_id, nama, no_hp, domisili, pengalaman, punya_ak3, status, created_at").order("created_at", { ascending: false }),
          (q) => q.eq("status", "baru"),
          100,
        )
      : Promise.resolve({ data: [] }),
    bolehLamaran ? ctx.admin.from("job_openings").select("id, judul") : Promise.resolve({ data: [] }),
  ]);
  const pesan = (data ?? []).filter((x) => (x.detail as { input?: string } | null)?.input !== "manual");
  const posisi = new Map((lowongan ?? []).map((l) => [l.id as string, l.judul as string]));
  return (
    <div className="space-y-5">
      <Bagian
        judul={`Kontak dan kalkulator (${pesan.length})`}
        keterangan="Isian formulir kontak, kalkulator PLTS, dan estimator T&C."
        aksi={
          jual ? (
            <Link prefetch={false} href="/kantor/penjualan" className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
              Buka Penjualan
            </Link>
          ) : undefined
        }
      >
        {pesan.length === 0 ? (
          <Kosong>Belum ada isian dari situs.</Kosong>
        ) : (
          <ul className="divide-y divide-garis">
            {pesan.map((x) => {
              const [l, n] = STATUS[x.status as keyof typeof STATUS] ?? [String(x.status), "netral"];
              return (
                <li key={x.id as string} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-isi font-medium text-teks">
                      {x.nama as string}
                      {x.perusahaan ? <span className="font-normal text-teks-2"> · {x.perusahaan as string}</span> : null}
                    </p>
                    <p className="text-label break-words whitespace-pre-line text-teks-2">{x.ringkasan as string}</p>
                    <p className="text-[12px] text-samar">
                      {[SUMBER[x.sumber as string] ?? x.sumber, x.layanan, formatTanggalPendek(x.created_at as string)].filter(Boolean).join(" · ")}
                      {x.no_hp && x.no_hp !== "-" ? (
                        <>
                          {" · "}
                          <a className="text-aksen underline underline-offset-2" href={waLink(x.no_hp)} target="_blank" rel="noreferrer">
                            {String(x.no_hp).replace(/^\+62/, "0")}
                          </a>
                        </>
                      ) : null}
                      {x.email ? (
                        <>
                          {" · "}
                          <a className="text-aksen underline underline-offset-2" href={`mailto:${x.email}`}>
                            {x.email as string}
                          </a>
                        </>
                      ) : null}
                    </p>
                    <RincianProspek detail={x.detail} />
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Lencana nada={n}>{l}</Lencana>
                    {jual && x.status === "baru" && <TombolAksi aksi="prospek_status" payload={{ id: x.id, status: "dihubungi" }} label="Sudah dihubungi" />}
                    {bolehKelola(ctx, "prospek") && <Kelola jenis="prospek" id={x.id as string} />}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Bagian>
      {bolehLamaran && (
        <Bagian
          judul={`Lamaran kerja (${(lamaran ?? []).length})`}
          keterangan="Isian dari halaman Karier."
          aksi={
            <Link prefetch={false} href="/kantor/rekrutmen" className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
              Buka Rekrutmen
            </Link>
          }
        >
          {(lamaran ?? []).length === 0 ? (
            <Kosong>Belum ada lamaran masuk.</Kosong>
          ) : (
            <ul className="divide-y divide-garis">
              {(lamaran ?? []).map((x) => {
                const [l, n] = LAMARAN[x.status as keyof typeof LAMARAN] ?? [String(x.status), "netral"];
                return (
                  <li key={x.id as string} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-isi font-medium text-teks">
                        {x.nama as string}
                        <span className="font-normal text-teks-2"> · {posisi.get(x.opening_id as string) ?? "Lamaran umum"}</span>
                      </p>
                      <p className="text-label break-words whitespace-pre-line text-teks-2">{((x.pengalaman as string | null) ?? "").replace(/^\[[^\]]*\]\s*/, "") || "Pengalaman tidak diisi"}</p>
                      <p className="text-[12px] text-samar">
                        {[x.domisili, x.punya_ak3 ? "Punya sertifikat AK3" : null, formatTanggalPendek(x.created_at as string)].filter(Boolean).join(" · ")}
                        {" · "}
                        <a className="text-aksen underline underline-offset-2" href={waLink(x.no_hp)} target="_blank" rel="noreferrer">
                          {String(x.no_hp).replace(/^\+?62/, "0")}
                        </a>
                      </p>
                    </div>
                    <div className="shrink-0">
                      <Lencana nada={n}>{l}</Lencana>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Bagian>
      )}
    </div>
  );
}
