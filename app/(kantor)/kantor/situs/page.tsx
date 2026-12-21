import Link from "next/link";
import {
  BarisProyek,
  FormKonten,
  FormProyek,
  PratinjauSitus,
  UnggahCompro,
  UnggahMedia,
  type ProyekForm,
} from "@/components/kantor/editor-situs";
import {
  Bagian,
  Kepala,
  Kosong,
  Lencana,
  Sel,
  Sub,
  Tab,
  Tabel,
  TanpaAkses,
} from "@/components/kantor/ui";
import { formatTanggalPendek } from "@/lib/format";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";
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
    : t === "proyek" || t === "pesan" || t === "kontak"
      ? t
      : "beranda";

  const { count: baru } = await ctx.admin
    .from("prospects")
    .select("id", { count: "exact", head: true })
    .eq("status", "baru");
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
            id: "kontak",
            label: "Kontak & company profile",
            href: "/kantor/situs?tab=kontak",
          },
        ]
      : []),
    {
      id: "pesan",
      label: "Pesan masuk",
      href: "/kantor/situs?tab=pesan",
      jumlah: baru ?? 0,
    },
  ];

  return (
    <>
      <Kepala
        judul="Situs web"
        keterangan="Ubah teks, foto, dan video di magflow.co.id tanpa programmer. Setiap perubahan langsung tampil di situs."
      />
      <Tab item={item} aktif={tab} />
      {tab === "beranda" && <Beranda ctx={ctx} />}
      {tab === "proyek" && <Proyek ctx={ctx} />}
      {tab === "kontak" && <Kontak ctx={ctx} />}
      {tab === "pesan" && <Pesan ctx={ctx} />}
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
                <UnggahMedia
                  tujuan="proyek"
                  id={p.id}
                  label={p.foto_url ? "Ganti foto" : "Unggah foto"}
                  saatIni={urlMediaSitus(p.foto_url)}
                />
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

async function Pesan({ ctx }: { ctx: Ctx }) {
  const { data } = await ctx.admin
    .from("prospects")
    .select(
      "id, sumber, nama, perusahaan, no_hp, email, layanan, ringkasan, status, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  return (
    <Bagian
      judul="Pesan masuk dari situs"
      keterangan="Isian formulir kontak, kalkulator PLTS, dan estimator T&C. Tindak lanjut (dihubungi, jadi penawaran) dilakukan di menu Penjualan."
      aksi={
        <Link
          prefetch={false}
          href="/kantor/penjualan"
          className="tombol tombol-kedua !min-h-9 !px-3.5 text-label"
        >
          Buka Penjualan
        </Link>
      }
    >
      {(data ?? []).length === 0 ? (
        <Kosong>Belum ada pesan dari situs.</Kosong>
      ) : (
        <Tabel kepala={["Pengirim", "Pesan", "Sumber", "Status"]}>
          {(data ?? []).map((x) => {
            const [l, n] = STATUS[x.status as keyof typeof STATUS] ?? [
              String(x.status),
              "netral",
            ];
            const wa = String(x.no_hp ?? "")
              .replace(/\D/g, "")
              .replace(/^0/, "62");
            return (
              <tr key={x.id as string}>
                <Sel>
                  {x.nama as string}
                  <Sub>
                    {[x.perusahaan, x.email].filter(Boolean).join(" · ")}
                    {wa && (
                      <>
                        {" · "}
                        <a
                          className="text-aksen hover:underline"
                          href={`https://wa.me/${wa}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {x.no_hp as string}
                        </a>
                      </>
                    )}
                  </Sub>
                </Sel>
                <Sel>
                  <span className="line-clamp-3">{x.ringkasan as string}</span>
                  {x.layanan ? <Sub>{x.layanan as string}</Sub> : null}
                </Sel>
                <Sel>
                  {SUMBER[x.sumber as string] ?? String(x.sumber)}
                  <Sub>
                    {formatTanggalPendek(x.created_at as string, false)}
                  </Sub>
                </Sel>
                <Sel>
                  <Lencana nada={n}>{l}</Lencana>
                </Sel>
              </tr>
            );
          })}
        </Tabel>
      )}
    </Bagian>
  );
}
