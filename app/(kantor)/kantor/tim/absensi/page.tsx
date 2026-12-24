import Link from "next/link";
import { Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { RekapBulanan } from "./rekap";
import { formatJam, type ZonaWaktu } from "@/lib/format";
import { konteksKantor, punya } from "@/lib/server/kantor";

export const dynamic = "force-dynamic";

const TZ: Record<string, string> = { "Asia/Jakarta": "WIB", "Asia/Makassar": "WITA", "Asia/Jayapura": "WIT" };
const STATUS = { menunggu: ["Perlu diperiksa", "peringatan"], disetujui: ["Sah", "baik"], ditolak: ["Ditolak", "bahaya"], dibatalkan: ["Dibatalkan", "netral"] } as const;

const LABEL_JANGGAL: Record<string, string> = { aplikasi_mock: "Memakai aplikasi lokasi palsu", akurasi_buruk: "Sinyal GPS lemah", loncatan_lokasi: "Lokasi berpindah terlalu jauh dalam waktu singkat" };

export default async function Absensi({ searchParams }: { searchParams: Promise<{ tanggal?: string; tab?: string; bulan?: string; site?: string }> }) {
  const ctx = await konteksKantor();
  if (!punya(ctx, ["pm", "hr", "direktur"])) return <TanpaAkses />;
  const { tanggal: t, tab, bulan: bl, site: st } = await searchParams;
  const navTab = (aktif: string) => (
    <Tab
      aktif={aktif}
      item={[
        { id: "harian", label: "Harian", href: "/kantor/tim/absensi" },
        { id: "bulanan", label: "Rekap bulanan", href: "/kantor/tim/absensi?tab=bulanan" },
      ]}
    />
  );
  if (tab === "bulanan") {
    const bulan = bl && /^\d{4}-\d{2}$/.test(bl) ? bl : new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()).slice(0, 7);
    return (
      <>
        <Kepala judul="Absensi" keterangan="Rekap kehadiran per karyawan per site, mengikuti periode payroll." />
        {navTab("bulanan")}
        <RekapBulanan ctx={ctx} bulan={bulan} siteId={st && /^[0-9a-f-]{36}$/i.test(st) ? st : undefined} />
      </>
    );
  }
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const tanggal = t && /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : hariIni;
  const geser = (n: number) => new Date(Date.parse(`${tanggal}T12:00:00+07:00`) + n * 86_400_000).toISOString().slice(0, 10);

  const [{ data: absen }, { data: tugas }, { data: emp }, { data: sites }, { data: tim }, { data: janggal }] = await Promise.all([
    ctx.sb
      .from("attendance")
      .select("id, employee_id, site_id, jenis, waktu_server, jarak_m, dalam_area, wajah_cocok, skor_wajah, apd_ok, offline, status, foto_url")
      .gte("waktu_server", `${tanggal}T00:00:00+07:00`)
      .lt("waktu_server", `${geser(1)}T00:00:00+07:00`)
      .order("waktu_server"),
    ctx.sb.from("assignments").select("employee_id, site_id").lte("tanggal_mulai", tanggal).or(`tanggal_selesai.is.null,tanggal_selesai.gte.${tanggal}`),
    ctx.admin.from("employees").select("id, nama, jabatan"),
    ctx.sb.from("sites").select("id, nama, zona_waktu"),
    ctx.sb.from("team_attendance_batches").select("id, site_id, site_lead_id, jenis, peserta_ids, waktu_server").gte("waktu_server", `${tanggal}T00:00:00+07:00`).lt("waktu_server", `${geser(1)}T00:00:00+07:00`).order("waktu_server"),
    ctx.sb.from("location_anomalies").select("id, employee_id, site_id, alasan, akurasi, detail, waktu_server").gte("waktu_server", `${tanggal}T00:00:00+07:00`).lt("waktu_server", `${geser(1)}T00:00:00+07:00`).order("waktu_server"),
  ]);
  const siteAda = new Set((sites ?? []).map((x) => x.id as string));
  const timTampil = (tim ?? []).filter((b) => siteAda.has(b.site_id as string));
  const nama = new Map((emp ?? []).map((e) => [e.id as string, e]));
  const site = new Map((sites ?? []).map((s) => [s.id as string, s]));
  type Baris = { employee_id: string; site_id: string; masuk?: Record<string, unknown>; pulang?: Record<string, unknown> };
  const baris = new Map<string, Baris>();
  for (const a of absen ?? []) {
    const k = `${a.employee_id}|${a.site_id}`;
    const b = baris.get(k) ?? { employee_id: a.employee_id as string, site_id: a.site_id as string };
    if (a.jenis === "masuk" && !b.masuk) b.masuk = a;
    if (a.jenis === "pulang") b.pulang = a;
    baris.set(k, b);
  }
  const belum = (tugas ?? []).filter((x) => ![...baris.values()].some((b) => b.employee_id === x.employee_id && b.masuk));
  const tglLabel = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(`${tanggal}T12:00:00+07:00`));

  const sel = (a: Record<string, unknown> | undefined) => {
    if (!a) return <span className="text-samar">–</span>;
    const zona = ((site.get(a.site_id as string)?.zona_waktu as string) ?? "Asia/Jakarta") as ZonaWaktu;
    const catatan = [
      a.dalam_area === false ? `${Math.round(Number(a.jarak_m ?? 0))} m di luar area` : null,
      a.wajah_cocok === false ? "wajah tidak cocok" : null,
      a.apd_ok === false ? "APD belum lengkap" : null,
      a.offline ? "dikirim saat sinyal kembali" : null,
    ].filter(Boolean);
    const [lb, nd] = STATUS[a.status as keyof typeof STATUS] ?? ["", "netral"];
    return (
      <>
        <span className="tabular-nums">
          {formatJam(a.waktu_server as string, zona)} {TZ[zona]}
        </span>
        {a.foto_url ? (
          <a href={`/api/kantor/berkas?path=${encodeURIComponent(a.foto_url as string)}`} target="_blank" rel="noreferrer" className="ml-2 text-[12px] text-aksen hover:underline">
            foto
          </a>
        ) : null}
        {catatan.length > 0 && <Sub>{catatan.join(" · ")}</Sub>}
        {a.status !== "disetujui" && (
          <span className="mt-1 block">
            <Lencana nada={nd}>{lb}</Lencana>
          </span>
        )}
      </>
    );
  };

  return (
    <>
      <Kepala
        judul="Absensi"
        keterangan={tglLabel}
        aksi={
          <div className="flex items-center gap-2">
            <Link prefetch={false} href={`/kantor/tim/absensi?tanggal=${geser(-1)}`} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
              Hari sebelumnya
            </Link>
            {tanggal !== hariIni && (
              <Link prefetch={false} href={`/kantor/tim/absensi?tanggal=${geser(1)}`} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                Hari berikutnya
              </Link>
            )}
          </div>
        }
      />
      {navTab("harian")}
      <div className="space-y-5">
        <Bagian judul="Tercatat" keterangan="Waktu dari server, ditampilkan sesuai zona waktu site." rapat>
          {baris.size === 0 ? (
            <div className="px-5 pb-5">
              <Kosong>Belum ada absen pada tanggal ini.</Kosong>
            </div>
          ) : (
            <div className="px-5">
              <Tabel kepala={["Karyawan", "Site", "Masuk", "Pulang"]} ringkas={2}>
                {[...baris.values()].map((b) => (
                  <tr key={`${b.employee_id}${b.site_id}`}>
                    <Sel>
                      {(nama.get(b.employee_id)?.nama as string) ?? "Karyawan"}
                      <Sub>{(nama.get(b.employee_id)?.jabatan as string) ?? ""}</Sub>
                    </Sel>
                    <Sel>{(site.get(b.site_id)?.nama as string) ?? "–"}</Sel>
                    <Sel>{sel(b.masuk)}</Sel>
                    <Sel>{sel(b.pulang)}</Sel>
                  </tr>
                ))}
              </Tabel>
            </div>
          )}
        </Bagian>
        {timTampil.length > 0 && (
          <Bagian judul="Absen tim" keterangan="Dicatat site lead untuk beberapa orang sekaligus.">
            <ul className="divide-y divide-garis">
              {timTampil.map((b) => (
                <li key={b.id as string} className="py-2.5 text-label first:pt-0 last:pb-0">
                  <span className="font-medium text-teks">
                    {site.get(b.site_id as string)?.nama as string} · {b.jenis === "mobilisasi" ? "Mobilisasi" : "Masuk"} · {(b.peserta_ids as string[]).length} orang
                  </span>
                  <span className="block text-samar">
                    {(b.peserta_ids as string[]).map((x) => (nama.get(x)?.nama as string) ?? "Karyawan").join(", ")}. Oleh {(nama.get(b.site_lead_id as string)?.nama as string) ?? "site lead"}, {formatJam(b.waktu_server as string, "Asia/Jakarta")} WIB.
                  </span>
                </li>
              ))}
            </ul>
          </Bagian>
        )}
        {(janggal ?? []).length > 0 && (
          <Bagian judul="Lokasi perlu dicek" keterangan="Aplikasi mendeteksi lokasi yang tidak wajar saat absen. Tanyakan dulu ke karyawannya sebelum mengambil tindakan.">
            <ul className="divide-y divide-garis">
              {(janggal ?? []).map((j) => (
                <li key={j.id as string} className="flex justify-between gap-3 py-2.5 text-label first:pt-0 last:pb-0">
                  <span className="text-teks">
                    {(nama.get(j.employee_id as string)?.nama as string) ?? "Karyawan"}
                    <span className="block text-samar">{LABEL_JANGGAL[j.alasan as string] ?? (j.alasan as string)}</span>
                  </span>
                  <span className="shrink-0 text-samar tabular-nums">{formatJam(j.waktu_server as string, "Asia/Jakarta")} WIB</span>
                </li>
              ))}
            </ul>
          </Bagian>
        )}
        <Bagian judul="Belum absen masuk" keterangan="Karyawan yang bertugas di site pada tanggal ini.">
          {belum.length === 0 ? (
            <Kosong>Semua yang bertugas sudah absen.</Kosong>
          ) : (
            <ul className="divide-y divide-garis">
              {belum.map((x) => (
                <li key={`${x.employee_id}${x.site_id}`} className="flex justify-between gap-3 py-2.5 text-label first:pt-0 last:pb-0">
                  <span className="text-teks">{(nama.get(x.employee_id as string)?.nama as string) ?? "Karyawan"}</span>
                  <span className="text-samar">{(site.get(x.site_id as string)?.nama as string) ?? ""}</span>
                </li>
              ))}
            </ul>
          )}
        </Bagian>
      </div>
    </>
  );
}
