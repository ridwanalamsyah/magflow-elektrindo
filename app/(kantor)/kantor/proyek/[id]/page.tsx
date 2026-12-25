import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { ProgresMiring } from "@/components/ui-moments";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek, statusTagihan, rapikanTanggal } from "@/lib/format";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import { persenSerapan, tingkatAnggaran } from "@/lib/anggaran";
import { muatAnggaran } from "@/lib/server/anggaran";
import { konteksKantor, proyekSaya, punya, punyaGlobal } from "@/lib/server/kantor";
import { punyaPeran } from "@/lib/server/konteks";
import { LABEL_STATUS_PROYEK, progresProyek } from "@/lib/server/proyek";
import { FotoProyek } from "@/components/kantor/foto-proyek";
import { saranKlien, saranVendor } from "@/lib/server/klien-tersimpan";
import { AksiTagihan } from "../../keuangan/aksi-tagihan";
import { TombolUnduh } from "@/components/kantor/unduh";
import { Biaya, Jadwal, Rapat } from "./lanjutan";

export const dynamic = "force-dynamic";

const TAB = ["ringkasan", "jadwal", "tim", "laporan", "mutu", "rapat", "biaya", "keuangan"] as const;
type TabId = (typeof TAB)[number];

const LABEL_LAPORAN = { dikirim: ["Menunggu diperiksa", "peringatan"], diterima: ["Diterima", "baik"], dikembalikan: ["Dikembalikan", "bahaya"] } as const;
const LABEL_ITP = { belum: ["Belum", "netral"], menunggu_saksi: ["Menunggu saksi", "peringatan"], lulus: ["Lulus", "baik"], gagal: ["Gagal", "bahaya"] } as const;
const LABEL_TEMUAN: Record<string, string> = { ncr: "NCR", pengajuan: "Pengajuan", rfi: "RFI", punch_list: "Punch list", hambatan: "Hambatan" };
const LABEL_INV = { draf: ["Draf", "netral"], terkirim: ["Terkirim", "aksen"], lunas: ["Lunas", "baik"], lewat_tempo: ["Lewat tempo", "bahaya"] } as const;
const LABEL_PO = { menunggu: ["Menunggu finance", "peringatan"], menunggu_direktur: ["Menunggu direktur", "peringatan"], disetujui: ["Disetujui", "baik"], ditolak: ["Ditolak", "bahaya"] } as const;

type R = Record<string, unknown>;
const L = <T extends Record<string, readonly [string, string]>>(m: T, k: unknown) =>
  (m[k as keyof T] ?? [String(k), "netral"]) as readonly [string, "netral" | "baik" | "peringatan" | "bahaya" | "aksen"];

export default async function DetailProyek({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const [{ id }, { tab: tabQ }] = await Promise.all([params, searchParams]);
  const ctx = await konteksKantor();
  if (!punya(ctx, ["hse", "pm", "finance", "direktur"])) return <TanpaAkses />;
  const ids = proyekSaya(ctx);
  if (ids && !ids.includes(id)) return <TanpaAkses />;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { data: p } = await ctx.sb.from("projects").select("id, kode, nama, klien, nilai_kontrak, mulai, selesai, status, foto").eq("id", id).maybeSingle();
  if (!p) notFound();
  const tab: TabId = (TAB as readonly string[]).includes(tabQ ?? "") ? (tabQ as TabId) : "ringkasan";
  const kelola = punyaPeran(ctx, ["pm", "direktur"], id);
  const bolehBast = punyaPeran(ctx, ["pm", "site_lead", "direktur"], id);
  const lihatUang = punya(ctx, ["pm", "finance", "direktur"]);

  const { data: sitesData } = await ctx.sb.from("sites").select("id, nama, lat, lng, radius_m, zona_waktu, jam_masuk, jam_pulang, project_id").eq("project_id", id).order("nama");
  const sites = (sitesData ?? []) as R[];
  const siteIds = sites.map((s) => s.id as string);
  const namaSite = new Map(sites.map((s) => [s.id as string, s.nama as string]));
  const { proyek: prog, site: progSite } = await progresProyek(ctx.sb, sites as { id: string; project_id: string }[]);
  const { data: emp } = await ctx.admin.from("employees").select("id, nama, jabatan, jenis, aktif").order("nama");
  const namaEmp = new Map((emp ?? []).map((e) => [e.id as string, e.nama as string]));
  const tanpaSite = siteIds.length ? siteIds : ["00000000-0000-0000-0000-000000000000"];

  const [ncr, bast] = await Promise.all([
    ctx.sb.from("quality_findings").select("id", { count: "exact", head: true }).eq("project_id", id).eq("status", "terbuka"),
    ctx.sb.from("bast_handovers").select("id, nomor, judul, termin_persen, nilai_termin, status, penandatangan, ditandatangani_at, diajukan_at, revisi_catatan, revisi_at").eq("project_id", id).order("diajukan_at", { ascending: false }),
  ]);
  const rab = lihatUang ? (await muatAnggaran(ctx.admin.db)).find((a) => a.id === id) : undefined;
  const terminTerpakai = (bast.data ?? []).reduce((n, b) => n + Number(b.termin_persen), 0);

  const tabItem = [
    { id: "ringkasan", label: "Ringkasan", href: `/kantor/proyek/${id}` },
    { id: "jadwal", label: "Jadwal", href: `/kantor/proyek/${id}?tab=jadwal` },
    { id: "tim", label: "Tim dan site", href: `/kantor/proyek/${id}?tab=tim` },
    { id: "laporan", label: "Laporan harian", href: `/kantor/proyek/${id}?tab=laporan` },
    { id: "mutu", label: "Mutu dan uji", href: `/kantor/proyek/${id}?tab=mutu`, jumlah: ncr.count ?? 0 },
    { id: "rapat", label: "Rapat, risiko, dokumen", href: `/kantor/proyek/${id}?tab=rapat` },
    ...(lihatUang ? [{ id: "biaya", label: "RAB dan laba rugi", href: `/kantor/proyek/${id}?tab=biaya` }] : []),
    ...(lihatUang || bolehBast ? [{ id: "keuangan", label: "BAST dan biaya", href: `/kantor/proyek/${id}?tab=keuangan` }] : []),
  ];

  return (
    <>
      <Kepala
        atas={
          <>
            <Link prefetch={false} href="/kantor/proyek">Proyek</Link>
            <span> / {p.kode as string}</span>
          </>
        }
        judul={p.nama as string}
        keterangan={[
          p.klien,
          LABEL_STATUS_PROYEK[p.status as string],
          lihatUang && p.nilai_kontrak ? `Kontrak ${formatRupiah(Number(p.nilai_kontrak))}` : null,
          p.mulai ? `Mulai ${formatTanggalPendek(p.mulai as string)}` : null,
          p.selesai ? `Target ${formatTanggalPendek(p.selesai as string)}` : null,
        ]
          .filter(Boolean)
          .join(" · ")}
        aksi={
          <>
            <TombolUnduh href={`/api/dokumen/proyek/${id}`} jenis="pdf" label="Laporan proyek" />
            {tab === "laporan" ? <TombolUnduh href={`/api/kantor/ekspor/laporan_harian?proyek=${id}`} label="Laporan harian" /> : null}
            {tab === "mutu" ? <TombolUnduh href={`/api/kantor/ekspor/mutu?proyek=${id}`} label="Mutu (Excel)" /> : null}
          {kelola ? (
            <>
              {p.status !== "berjalan" && p.status !== "selesai" && <TombolAksi aksi="proyek_status" payload={{ id, status: "berjalan" }} label="Mulai berjalan" />}
              {p.status === "berjalan" && <TombolAksi aksi="proyek_status" payload={{ id, status: "ditunda" }} label="Tunda" />}
              {p.status === "berjalan" && <TombolAksi aksi="proyek_status" payload={{ id, status: "selesai" }} label="Tandai selesai" tahan />}
              {p.status === "selesai" && <TombolAksi aksi="proyek_status" payload={{ id, status: "berjalan" }} label="Buka kembali" tahan />}
            </>
          ) : null}
          </>
        }
      />
      <Tab item={tabItem} aktif={tab} />
      {rab && tingkatAnggaran(rab) !== "aman" && (
        <p role="alert" className={`mb-5 rounded-xl px-4 py-3 text-label text-teks ${tingkatAnggaran(rab) === "lewat" ? "bg-lembut-bahaya" : "bg-lembut-waspada"}`}>
          {tingkatAnggaran(rab) === "lewat" ? "Biaya sudah melewati RAB" : "Biaya mendekati batas RAB"}: {persenSerapan(rab)}% terpakai, {formatRupiah(rab.biaya)} dari {formatRupiah(rab.rab)}.
          {tab !== "biaya" && <> <Link prefetch={false} href={`/kantor/proyek/${id}?tab=biaya`} className="font-medium text-aksen hover:underline">Periksa biaya</Link></>}
        </p>
      )}

      {tab === "ringkasan" && <Ringkasan ctx={ctx} id={id} sites={sites} prog={prog.get(id)} progSite={progSite} siteIds={tanpaSite} namaSite={namaSite} namaEmp={namaEmp} />}
      {tab === "ringkasan" && (kelola || bolehBast || ((p.foto as string[] | null) ?? []).length > 0) && (
        <div className="mt-5">
          <Bagian judul="Foto proyek" keterangan="Dilihat tim kantor. Foto untuk pengunjung situs diatur di Situs web, Proyek portofolio.">
            <FotoProyek id={id} foto={(p.foto as string[] | null) ?? []} kelola={kelola || bolehBast} />
          </Bagian>
        </div>
      )}
      {tab === "ringkasan" && kelola && (
        <div className="mt-5">
          <Bagian judul="Data proyek" keterangan="Kode, nama, klien, nilai kontrak, dan jadwal. Nilai kontrak hanya dapat diubah direktur.">
            <FormAksi
              aksi="proyek_ubah"
              tetap={{ id }}
              bisaTutup="Ubah data proyek"
              tombol="Simpan perubahan"
              berhasil="Data proyek tersimpan"
              isian={[
                { nama: "kode", label: "Kode proyek", wajib: true, bawaan: p.kode as string },
                { nama: "klien", label: "Klien", wajib: true, saran: await saranKlien(ctx), bawaan: p.klien as string },
                { nama: "nama", label: "Nama proyek", wajib: true, bawaan: p.nama as string, lebar: "penuh" },
                { nama: "nilaiKontrak", label: "Nilai kontrak (Rp)", tipe: "rupiah", wajib: true, bawaan: String(p.nilai_kontrak ?? 0) },
                { nama: "mulai", label: "Mulai", tipe: "tanggal", bawaan: (p.mulai as string) ?? "", kosongNull: true },
                { nama: "selesai", label: "Target selesai", tipe: "tanggal", bawaan: (p.selesai as string) ?? "", kosongNull: true },
              ]}
            />
            {bolehKelola(ctx, "proyek") && (
              <div className="mt-4 border-t border-garis pt-4">
                <Kelola jenis="proyek" id={id} label="Hapus proyek" kembali="/kantor/proyek" />
              </div>
            )}
          </Bagian>
        </div>
      )}
      {tab === "jadwal" && <Jadwal ctx={ctx} id={id} siteIds={tanpaSite} kelola={kelola} isiLapangan={bolehBast} />}
      {tab === "rapat" && <Rapat ctx={ctx} id={id} kelola={kelola} bolehDok={bolehBast} />}
      {tab === "biaya" && (lihatUang ? <Biaya ctx={ctx} id={id} kelola={punyaPeran(ctx, ["pm", "finance", "direktur"], id)} /> : <TanpaAkses />)}
      {tab === "tim" && <Tim ctx={ctx} id={id} sites={sites} siteIds={tanpaSite} emp={(emp ?? []) as R[]} kelola={kelola} />}
      {tab === "laporan" && <Laporan ctx={ctx} siteIds={tanpaSite} namaSite={namaSite} namaEmp={namaEmp} />}
      {tab === "mutu" && <Mutu ctx={ctx} id={id} kelola={bolehBast} namaEmp={namaEmp} />}
      {tab === "keuangan" && (
        <Keuangan ctx={ctx} id={id} bast={(bast.data ?? []) as R[]} terminTerpakai={terminTerpakai} bolehBast={bolehBast} lihatUang={lihatUang} nilaiKontrak={Number(p.nilai_kontrak ?? 0)} />
      )}
    </>
  );
}

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;

async function Ringkasan({
  ctx,
  id,
  sites,
  prog,
  progSite,
  siteIds,
  namaSite,
  namaEmp,
}: {
  ctx: Ctx;
  id: string;
  sites: R[];
  prog: number | undefined;
  progSite: Map<string, number>;
  siteIds: string[];
  namaSite: Map<string, string>;
  namaEmp: Map<string, string>;
}) {
  const [{ data: laporan }, { data: temuan }, { data: itp }] = await Promise.all([
    ctx.sb.from("daily_reports").select("id, employee_id, site_id, tanggal, progres_persen, uraian, status").in("site_id", siteIds).order("tanggal", { ascending: false }).limit(5),
    ctx.sb.from("quality_findings").select("id, nomor, judul, kategori, batas_waktu").eq("project_id", id).eq("status", "terbuka").order("batas_waktu").limit(5),
    ctx.sb.from("itp_items").select("id, butir, titik, status, saksi_jadwal").eq("project_id", id).in("status", ["menunggu_saksi", "belum"]).order("saksi_jadwal").limit(5),
  ]);
  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="space-y-5 lg:col-span-3">
        <Bagian judul="Progres" keterangan="Dari laporan harian yang sudah diterima.">
          <div className="flex items-center gap-4">
            <ProgresMiring persen={prog ?? 0} className="flex-1" />
            <span className="text-[26px] leading-none font-semibold text-teks tabular-nums">{prog === undefined ? "–" : `${prog}%`}</span>
          </div>
          {sites.length > 0 && (
            <ul className="mt-4 divide-y divide-garis">
              {sites.map((s) => (
                <li key={s.id as string} className="flex items-center justify-between py-2 text-label">
                  <span className="text-teks-2">{s.nama as string}</span>
                  <span className="font-medium text-teks tabular-nums">{progSite.has(s.id as string) ? `${progSite.get(s.id as string)}%` : "Belum ada laporan"}</span>
                </li>
              ))}
            </ul>
          )}
        </Bagian>
        <Bagian judul="Laporan terbaru" aksi={<Link prefetch={false} href={`/kantor/proyek/${id}?tab=laporan`} className="text-label font-medium text-aksen hover:underline">Semua laporan</Link>}>
          {(laporan ?? []).length === 0 ? (
            <Kosong>Belum ada laporan harian dari lapangan.</Kosong>
          ) : (
            <ul className="divide-y divide-garis">
              {(laporan ?? []).map((l) => {
                const [t, n] = L(LABEL_LAPORAN, l.status);
                return (
                  <li key={l.id as string} className="space-y-1 py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-label text-teks">{l.uraian as string}</p>
                      <Lencana nada={n}>{t}</Lencana>
                    </div>
                    <p className="text-[12px] text-samar">
                      {formatTanggalPendek(l.tanggal as string, false)} · {namaSite.get(l.site_id as string)} · {namaEmp.get(l.employee_id as string)} · {l.progres_persen as number}%
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Bagian>
      </div>
      <div className="space-y-5 lg:col-span-2">
        <Bagian judul="Temuan terbuka">
          {(temuan ?? []).length === 0 ? (
            <Kosong>Tidak ada temuan terbuka.</Kosong>
          ) : (
            <ul className="divide-y divide-garis">
              {(temuan ?? []).map((t) => (
                <li key={t.id as string} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-label text-teks">{t.judul as string}</p>
                  <p className="text-[12px] text-samar">
                    {t.nomor as string} · {LABEL_TEMUAN[t.kategori as string]}
                    {t.batas_waktu ? ` · batas ${formatTanggalPendek(t.batas_waktu as string, false)}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Bagian>
        <Bagian judul="Titik uji berikutnya">
          {(itp ?? []).length === 0 ? (
            <Kosong>Semua butir ITP sudah diuji.</Kosong>
          ) : (
            <ul className="divide-y divide-garis">
              {(itp ?? []).map((t) => (
                <li key={t.id as string} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-label text-teks">{t.butir as string}</p>
                  <p className="text-[12px] text-samar">
                    {t.titik === "H" ? "Hold point" : "Witness point"} · {L(LABEL_ITP, t.status)[0]}
                    {t.saksi_jadwal ? ` · ${formatTanggalPendek(t.saksi_jadwal as string, false)}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Bagian>
      </div>
    </div>
  );
}

async function Tim({ ctx, id, sites, siteIds, emp, kelola }: { ctx: Ctx; id: string; sites: R[]; siteIds: string[]; emp: R[]; kelola: boolean }) {
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const [{ data: tugas }, { data: hadir }] = await Promise.all([
    ctx.sb.from("assignments").select("id, employee_id, site_id, tanggal_mulai, shift").in("site_id", siteIds).is("tanggal_selesai", null).order("tanggal_mulai"),
    ctx.sb.from("attendance").select("employee_id, site_id, jenis, waktu_server").in("site_id", siteIds).gte("waktu_server", `${hariIni}T00:00:00+07:00`),
  ]);
  const empMap = new Map(emp.map((e) => [e.id as string, e]));
  const hadirSet = new Set((hadir ?? []).filter((h) => h.jenis === "masuk").map((h) => `${h.employee_id}|${h.site_id}`));
  const internal = emp.filter((e) => e.jenis === "internal" && e.aktif);
  return (
    <div className="space-y-5">
      {sites.length === 0 && <Kosong>Proyek ini belum punya site. Tambahkan site agar tim bisa absen dari aplikasi.</Kosong>}
      {sites.map((s) => {
        const tim = (tugas ?? []).filter((t) => t.site_id === s.id);
        return (
          <Bagian
            key={s.id as string}
            judul={s.nama as string}
            keterangan={`Radius absen ${s.radius_m} m · jam kerja ${String(s.jam_masuk).slice(0, 5)}–${String(s.jam_pulang).slice(0, 5)} · ${(s.zona_waktu as string).replace("Asia/", "")} · ${Number(s.lat).toFixed(5)}, ${Number(s.lng).toFixed(5)}`}
            rapat
          >
            {tim.length === 0 ? (
              <div className="px-5 pb-5">
                <Kosong>Belum ada yang ditugaskan di site ini.</Kosong>
              </div>
            ) : (
              <ul className="divide-y divide-garis border-t border-garis">
                {tim.map((t) => {
                  const e = empMap.get(t.employee_id as string);
                  const h = hadirSet.has(`${t.employee_id}|${t.site_id}`);
                  return (
                    <li key={t.id as string} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                      <div>
                        <p className="text-label font-medium text-teks">{(e?.nama as string) ?? "Karyawan"}</p>
                        <p className="text-[12px] text-samar">
                          {(e?.jabatan as string) ?? ""} · sejak {formatTanggalPendek(t.tanggal_mulai as string)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Lencana nada={h ? "baik" : "netral"}>{h ? "Hadir hari ini" : "Belum absen"}</Lencana>
                        {kelola && <TombolAksi aksi="penugasan_akhiri" payload={{ id: t.id }} label="Akhiri tugas" />}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {kelola && (
              <div className="border-t border-garis px-5 py-4">
                <FormAksi
                  aksi="site_ubah"
                  tetap={{ id: s.id }}
                  bisaTutup="Ubah site dan titik absen"
                  tombol="Simpan site"
                  berhasil="Site diperbarui"
                  isian={[
                    { nama: "nama", label: "Nama site", wajib: true, bawaan: s.nama as string, lebar: "penuh" },
                    { nama: "lat", label: "Lintang", wajib: true, bawaan: String(s.lat) },
                    { nama: "lng", label: "Bujur", wajib: true, bawaan: String(s.lng) },
                    { nama: "radius", label: "Radius absen (meter)", tipe: "angka", wajib: true, bawaan: String(s.radius_m) },
                    {
                      nama: "zona",
                      label: "Zona waktu",
                      tipe: "pilih",
                      wajib: true,
                      bawaan: s.zona_waktu as string,
                      opsi: [
                        { nilai: "Asia/Jakarta", label: "WIB" },
                        { nilai: "Asia/Makassar", label: "WITA" },
                        { nilai: "Asia/Jayapura", label: "WIT" },
                      ],
                    },
                    { nama: "jamMasuk", label: "Jam masuk", wajib: true, bawaan: String(s.jam_masuk).slice(0, 5), petunjuk: "Format 07:30" },
                    { nama: "jamPulang", label: "Jam pulang", wajib: true, bawaan: String(s.jam_pulang).slice(0, 5), petunjuk: "Format 16:30" },
                  ]}
                />
                <div className="mt-3">
                  <Kelola jenis="site" id={s.id as string} label="Hapus site" />
                </div>
              </div>
            )}
          </Bagian>
        );
      })}
      {kelola && sites.length > 0 && (
        <Bagian judul="Tugaskan karyawan">
          <FormAksi
            aksi="penugasan_tambah"
            tombol="Tugaskan"
            berhasil="Penugasan tersimpan, karyawan menerima kabar di aplikasi"
            isian={[
              { nama: "employeeId", label: "Karyawan", tipe: "pilih", wajib: true, opsi: internal.map((e) => ({ nilai: e.id as string, label: `${e.nama}${e.jabatan ? ` · ${e.jabatan}` : ""}` })) },
              { nama: "siteId", label: "Site", tipe: "pilih", wajib: true, opsi: sites.map((s) => ({ nilai: s.id as string, label: s.nama as string })) },
              { nama: "mulai", label: "Mulai", tipe: "tanggal", wajib: true, bawaan: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()) },
            ]}
          />
        </Bagian>
      )}
      {kelola && (
        <Bagian judul="Site baru" keterangan="Titik koordinat dan radius dipakai aplikasi untuk memeriksa lokasi absen.">
          <FormAksi
            aksi="site_buat"
            tetap={{ projectId: id }}
            bisaTutup="Tambah site"
            tombol="Simpan site"
            berhasil="Site tersimpan"
            isian={[
              { nama: "nama", label: "Nama site", wajib: true, lebar: "penuh" },
              { nama: "lat", label: "Lintang", wajib: true, petunjuk: "Contoh: -6.30512" },
              { nama: "lng", label: "Bujur", wajib: true, petunjuk: "Contoh: 107.15240" },
              { nama: "radius", label: "Radius absen (meter)", tipe: "angka", wajib: true, bawaan: "150" },
              {
                nama: "zona",
                label: "Zona waktu",
                tipe: "pilih",
                wajib: true,
                bawaan: "Asia/Jakarta",
                opsi: [
                  { nilai: "Asia/Jakarta", label: "WIB" },
                  { nilai: "Asia/Makassar", label: "WITA" },
                  { nilai: "Asia/Jayapura", label: "WIT" },
                ],
              },
              { nama: "jamMasuk", label: "Jam masuk", bawaan: "07:30", petunjuk: "Format 07:30" },
              { nama: "jamPulang", label: "Jam pulang", bawaan: "16:30", petunjuk: "Format 16:30" },
            ]}
          />
        </Bagian>
      )}
    </div>
  );
}

async function Laporan({ ctx, siteIds, namaSite, namaEmp }: { ctx: Ctx; siteIds: string[]; namaSite: Map<string, string>; namaEmp: Map<string, string> }) {
  const { data } = await terbukaDanTerbaru(() => ctx.sb
    .from("daily_reports")
    .select("id, employee_id, site_id, tanggal, progres_persen, uraian, status, alasan, foto_sebelum, foto_progres, foto_sesudah")
    .in("site_id", siteIds)
    .order("tanggal", { ascending: false })
    .order("created_at", { ascending: false }), (q) => q.eq("status", "dikirim"), 60);
  const daftar = data;
  const timesheet = <Timesheet ctx={ctx} siteIds={siteIds} namaSite={namaSite} namaEmp={namaEmp} />;
  if (!daftar.length)
    return (
      <div className="space-y-5">
        <Kosong>Belum ada laporan harian dari lapangan.</Kosong>
        {timesheet}
      </div>
    );
  return (
    <div className="space-y-5">
    <Bagian rapat>
      <ul className="divide-y divide-garis">
        {daftar.map((l) => {
          const [t, n] = L(LABEL_LAPORAN, l.status);
          const foto = [...((l.foto_sebelum as string[]) ?? []), ...((l.foto_progres as string[]) ?? []), ...((l.foto_sesudah as string[]) ?? [])];
          return (
            <li key={l.id as string} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0 space-y-1">
                <p className="text-isi text-teks">{l.uraian as string}</p>
                <p className="text-[12px] text-samar">
                  {formatTanggalPendek(l.tanggal as string)} · {namaSite.get(l.site_id as string)} · {namaEmp.get(l.employee_id as string)} · progres {l.progres_persen as number}%
                  {foto.length ? " · " : ""}
                  {foto.map((f, i) => (
                    <span key={f}>
                      {i > 0 ? ", " : ""}
                      <a href={`/api/kantor/berkas?path=${encodeURIComponent(f)}`} target="_blank" rel="noreferrer" className="text-aksen hover:underline">
                        foto {i + 1}
                      </a>
                    </span>
                  ))}
                </p>
                {l.status === "dikembalikan" && l.alasan ? <p className="text-[12px] text-bahaya">Perlu diperbaiki: {l.alasan as string}</p> : null}
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Lencana nada={n}>{t}</Lencana>
                {l.status === "dikirim" && (
                  <>
                    <TombolAksi aksi="laporan_periksa" payload={{ id: l.id, keputusan: "diterima" }} label="Terima" varian="utama" />
                    <TombolAksi aksi="laporan_periksa" payload={{ id: l.id, keputusan: "dikembalikan" }} label="Kembalikan" alasan={{ label: "Yang perlu diperbaiki", wajib: true }} />
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Bagian>
    {timesheet}
    </div>
  );
}

async function Mutu({ ctx, id, kelola, namaEmp }: { ctx: Ctx; id: string; kelola: boolean; namaEmp: Map<string, string> }) {
  const [{ data: itp }, { data: temuan }, { data: uji }] = await Promise.all([
    ctx.sb.from("itp_items").select("id, butir, standar, titik, kriteria, status, saksi_jadwal").eq("project_id", id).order("saksi_jadwal"),
    ctx.sb.from("quality_findings").select("id, nomor, kategori, judul, lokasi_bay, penanggung_jawab, batas_waktu, status").eq("project_id", id).order("status").order("batas_waktu"),
    ctx.sb.from("test_records").select("id, kode_verif, judul, alat_ukur, lulus, teknisi_id, saksi_klien, tanggal, ditinjau_at").eq("project_id", id).order("tanggal", { ascending: false }),
  ]);
  return (
    <div className="space-y-5">
      <Bagian judul="Rencana inspeksi dan uji (ITP)">
        {(itp ?? []).length === 0 ? (
          <Kosong>Belum ada butir ITP untuk proyek ini.</Kosong>
        ) : (
          <Tabel kepala={["Butir", "Titik", "Kriteria", "Status", ""]}>
            {(itp ?? []).map((t) => {
              const [lb, n] = L(LABEL_ITP, t.status);
              return (
                <tr key={t.id as string}>
                  <Sel>
                    {t.butir as string}
                    <Sub>{(t.standar as string) ?? ""}</Sub>
                  </Sel>
                  <Sel>
                    {t.titik === "H" ? "Hold" : "Witness"}
                    {t.saksi_jadwal ? <Sub>Saksi {formatTanggalPendek(t.saksi_jadwal as string, false)}</Sub> : null}
                  </Sel>
                  <Sel>{t.kriteria as string}</Sel>
                  <Sel>
                    <Lencana nada={n}>{lb}</Lencana>
                  </Sel>
                  <Sel kanan>
                    {kelola && (
                      <span className="inline-flex flex-wrap justify-end gap-2">
                        {t.status === "belum" && (
                          <TombolAksi
                            aksi="itp_status"
                            payload={{ id: t.id, status: "menunggu_saksi" }}
                            label="Jadwalkan saksi"
                            alasan={{ label: "Jadwal kehadiran saksi (WIB)", wajib: true, tipe: "waktu" }}
                            kunciAlasan="jadwal"
                          />
                        )}
                        <Kelola jenis="itp" id={t.id as string} terkunci={t.status === "lulus" || t.status === "gagal"} />
                        {(t.status === "menunggu_saksi" || t.status === "gagal") && <TombolAksi aksi="itp_status" payload={{ id: t.id, status: "lulus" }} label="Lulus" tahan />}
                        {t.status === "menunggu_saksi" && <TombolAksi aksi="itp_status" payload={{ id: t.id, status: "gagal" }} label="Gagal" varian="bahaya" />}
                      </span>
                    )}
                  </Sel>
                </tr>
              );
            })}
          </Tabel>
        )}
      </Bagian>
      {kelola && (
        <Bagian judul="Butir ITP baru" keterangan="Hold: pekerjaan berhenti sampai saksi hadir. Witness: saksi diundang, pekerjaan boleh lanjut.">
          <FormAksi
            aksi="itp_buat"
            tetap={{ projectId: id }}
            bisaTutup="Tambah butir ITP"
            tombol="Simpan butir"
            berhasil="Butir ITP tersimpan"
            isian={[
              { nama: "butir", label: "Butir pemeriksaan", wajib: true, lebar: "penuh", petunjuk: "Contoh: Uji tahanan isolasi trafo 60 MVA" },
              { nama: "standar", label: "Acuan standar", petunjuk: "Contoh: IEC 60076-1" },
              {
                nama: "titik",
                label: "Titik",
                tipe: "pilih",
                wajib: true,
                bawaan: "W",
                opsi: [
                  { nilai: "H", label: "Hold" },
                  { nilai: "W", label: "Witness" },
                ],
              },
              { nama: "kriteria", label: "Kriteria lulus", wajib: true, lebar: "penuh" },
            ]}
          />
        </Bagian>
      )}
      <Bagian judul="Temuan mutu" keterangan="NCR, punch list, RFI, dan hambatan di proyek ini." aksi={bolehKelola(ctx, "temuan", id) ? <Kelola jenis="temuan" tetap={{ project_id: id }} label="Catat temuan" utama /> : undefined}>
        {(temuan ?? []).length === 0 ? (
          <Kosong>Belum ada temuan untuk proyek ini.</Kosong>
        ) : (
          <Tabel kepala={["Temuan", "Lokasi", "Penanggung jawab", "Batas", ""]}>
            {(temuan ?? []).map((t) => (
              <tr key={t.id as string}>
                <Sel>
                  {t.judul as string}
                  <Sub>
                    {t.nomor as string} · {LABEL_TEMUAN[t.kategori as string]}
                  </Sub>
                </Sel>
                <Sel>{(t.lokasi_bay as string) ?? "–"}</Sel>
                <Sel>{(t.penanggung_jawab as string) ?? "–"}</Sel>
                <Sel>{t.batas_waktu ? formatTanggalPendek(t.batas_waktu as string) : "–"}</Sel>
                <Sel kanan>
                  {t.status === "selesai" ? <span className="inline-flex flex-wrap items-center justify-end gap-2"><Lencana nada="baik">Selesai</Lencana>{kelola && <Kelola jenis="temuan" id={t.id as string} terkunci />}</span> : kelola ? <span className="inline-flex flex-wrap justify-end gap-2"><TombolAksi aksi="ncr_tutup" payload={{ id: t.id }} label="Tutup temuan" tahan /><Kelola jenis="temuan" id={t.id as string} /></span> : <Lencana nada="peringatan">Terbuka</Lencana>}
                </Sel>
              </tr>
            ))}
          </Tabel>
        )}
      </Bagian>
      <Bagian judul="Laporan uji" keterangan="Diisi teknisi dari aplikasi. Klien melihat laporan di portal setelah Anda bagikan.">
        {(uji ?? []).length === 0 ? (
          <Kosong>Belum ada laporan uji.</Kosong>
        ) : (
          <Tabel kepala={["Laporan", "Alat ukur", "Teknisi", "Hasil", ""]}>
            {(uji ?? []).map((u) => (
              <tr key={u.id as string}>
                <Sel>
                  {u.judul as string}
                  <Sub>
                    {u.kode_verif as string} · {formatTanggalPendek(u.tanggal as string)}
                  </Sub>
                </Sel>
                <Sel>{rapikanTanggal((u.alat_ukur as string) ?? "–")}</Sel>
                <Sel>
                  {namaEmp.get(u.teknisi_id as string) ?? "–"}
                  {u.saksi_klien ? <Sub>Saksi: {u.saksi_klien as string}</Sub> : null}
                </Sel>
                <Sel>
                  <Lencana nada={u.lulus ? "baik" : "bahaya"}>{u.lulus ? "Lulus" : "Tidak lulus"}</Lencana>
                  <Sub>{u.ditinjau_at ? "Sudah dibagikan ke klien" : "Belum terlihat klien"}</Sub>
                </Sel>
                <Sel kanan>
                  <span className="inline-flex flex-wrap items-center gap-2">
                    <Link prefetch={false} href={`/verifikasi/${encodeURIComponent(u.kode_verif as string)}`} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                      Buka
                    </Link>
                    {kelola && !u.ditinjau_at && <TombolAksi aksi="uji_tinjau" payload={{ id: u.id }} label="Bagikan ke klien" tahan />}
                  </span>
                </Sel>
              </tr>
            ))}
          </Tabel>
        )}
      </Bagian>
    </div>
  );
}

async function Keuangan({
  ctx,
  id,
  bast,
  terminTerpakai,
  bolehBast,
  lihatUang,
  nilaiKontrak,
}: {
  ctx: Ctx;
  id: string;
  bast: R[];
  terminTerpakai: number;
  bolehBast: boolean;
  lihatUang: boolean;
  nilaiKontrak: number;
}) {
  const [{ data: nilai }, { data: inv }, { data: po }] = await Promise.all([
    ctx.admin.from("klien_nilai").select("bast_id, skor, komentar").eq("project_id", id),
    lihatUang ? ctx.sb.from("invoices").select("id, nomor, keterangan, nominal, jatuh_tempo, status, batal_at, kontrak_id, kontrak_klien(langsung)").eq("project_id", id).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
    lihatUang ? ctx.sb.from("purchase_orders").select("id, nomor, vendor, uraian, nominal, status, created_at").eq("project_id", id).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
  ]);
  const uangPusat = punyaGlobal(ctx, ["finance", "direktur"]);
  const sisa = 100 - terminTerpakai;
  const nilaiKlien = new Map((nilai ?? []).map((x) => [x.bast_id as string, x as R]));
  return (
    <div className="space-y-5">
      <Bagian judul="Berita acara serah terima (BAST)" keterangan={`Termin terpakai ${terminTerpakai}% dari kontrak ${formatRupiahRingkas(nilaiKontrak)}. Tagihan terbit otomatis setelah klien menandatangani.`}>
        {bast.length === 0 ? (
          <Kosong>Belum ada BAST untuk proyek ini.</Kosong>
        ) : (
          <Tabel kepala={["BAST", "Termin", "Nilai", "Status", ""]} kanan={[1, 2]}>
            {bast.map((b) => (
              <tr key={b.id as string}>
                <Sel>
                  {b.judul as string}
                  <Sub>{b.nomor as string}</Sub>
                </Sel>
                <Sel kanan>{b.termin_persen as number}%</Sel>
                <Sel kanan>{formatRupiah(Number(b.nilai_termin))}</Sel>
                <Sel>
                  {b.status === "ditandatangani" ? (
                    <>
                      <Lencana nada="baik">Ditandatangani</Lencana>
                      <Sub>
                        {b.penandatangan as string}
                        {b.ditandatangani_at ? ` · ${formatTanggalPendek(b.ditandatangani_at as string)}` : ""}
                      </Sub>
                      {nilaiKlien.has(b.id as string) && (
                        <Sub>
                          Nilai dari klien {Number(nilaiKlien.get(b.id as string)!.skor)} dari 5{nilaiKlien.get(b.id as string)!.komentar ? `: ${nilaiKlien.get(b.id as string)!.komentar}` : ""}
                        </Sub>
                      )}
                    </>
                  ) : (
                    b.revisi_at ? (
                      <>
                        <Lencana nada="bahaya">Minta diperbaiki</Lencana>
                        <Sub>{b.revisi_catatan as string}</Sub>
                      </>
                    ) : (
                    <>
                      <Lencana nada="peringatan">Menunggu klien</Lencana>
                      <Sub>Diajukan {formatTanggalPendek(b.diajukan_at as string)}</Sub>
                    </>
                    )
                  )}
                </Sel>
                <Sel kanan>
                  <TombolUnduh href={`/api/dokumen/bast/${b.id}`} jenis="pdf" label="PDF" />
                  {b.status !== "ditandatangani" && bolehKelola(ctx, "bast", id) && <>{" "}<Kelola jenis="bast" id={b.id as string} label="Tarik" /></>}
                </Sel>
              </tr>
            ))}
          </Tabel>
        )}
        {bolehBast &&
          bast
            .filter((b) => b.revisi_at && b.status === "menunggu_ttd")
            .map((b) => (
              <div key={b.id as string} className="mt-5 border-t border-garis pt-5">
                <p className="text-isi font-medium text-teks">Perbaiki {b.nomor as string}</p>
                <p className="mt-0.5 mb-3 text-label text-teks-2">Catatan klien: {b.revisi_catatan as string}</p>
                <FormAksi
                  aksi="bast_perbaiki"
                  tetap={{ id: b.id }}
                  bisaTutup="Perbaiki dan kirim ulang"
                  tombol="Tahan untuk mengirim ulang"
                  tahan
                  berhasil="BAST dikirim ulang ke klien"
                  isian={[
                    { nama: "judul", label: "Judul BAST", wajib: true, lebar: "penuh", bawaan: b.judul as string },
                    { nama: "terminPersen", label: "Termin (%)", tipe: "angka", wajib: true, bawaan: String(b.termin_persen) },
                  ]}
                />
              </div>
            ))}
        {bolehBast && sisa > 0 && (
          <div className="mt-5 border-t border-garis pt-5">
            <FormAksi
              aksi="bast_ajukan"
              tetap={{ projectId: id }}
              bisaTutup="Ajukan BAST ke klien"
              tombol="Tahan untuk mengajukan"
              tahan
              berhasil="BAST diajukan. Klien menerima kabar di Portal Klien"
              isian={[
                { nama: "judul", label: "Judul BAST", wajib: true, lebar: "penuh", petunjuk: "Contoh: BAST Termin 2, pengujian sekunder bay trafo" },
                { nama: "terminPersen", label: "Termin (%)", tipe: "angka", wajib: true, petunjuk: `Sisa termin ${sisa}%` },
              ]}
            />
          </div>
        )}
      </Bagian>
      {lihatUang && (
        <>
          <Bagian judul="Tagihan proyek">
            {(inv ?? []).length === 0 ? (
              <Kosong>Belum ada tagihan.</Kosong>
            ) : (
              <Tabel kepala={["Tagihan", "Nominal", "Jatuh tempo", "Status", ""]} kanan={[1]}>
                {(inv ?? []).map((i) => {
                  const [t, n] = i.batal_at ? (["Dibatalkan", "netral"] as const) : L(LABEL_INV, statusTagihan(i.status as string, i.jatuh_tempo as string));
                  return (
                    <tr key={i.id as string}>
                      <Sel>
                        {i.kontrak_id && uangPusat ? <Link prefetch={false} href={`/kantor/keuangan/kontrak/${i.kontrak_id}`} className="font-medium hover:text-aksen">{i.nomor as string}</Link> : (i.nomor as string)}
                        <Sub>{i.keterangan as string}</Sub>
                      </Sel>
                      <Sel kanan>{formatRupiah(Number(i.nominal))}</Sel>
                      <Sel>{formatTanggalPendek(i.jatuh_tempo as string)}</Sel>
                      <Sel>
                        <Lencana nada={n}>{t}</Lencana>
                      </Sel>
                      <Sel kanan>
                        {uangPusat && (
                          <span className="inline-flex flex-wrap justify-end gap-2">
                            <AksiTagihan t={{ id: i.id as string, status: i.status as string, batal: Boolean(i.batal_at), kontrakId: i.kontrak_id as string | null, langsung: Boolean((i.kontrak_klien as unknown as { langsung?: boolean } | null)?.langsung) }} />
                          </span>
                        )}
                      </Sel>
                    </tr>
                  );
                })}
              </Tabel>
            )}
          </Bagian>
          <Bagian judul="Purchase order proyek">
            {(po ?? []).length > 0 && (
              <Tabel kepala={["PO", "Nominal", "Status", ""]} kanan={[1]}>
                {(po ?? []).map((o) => {
                  const [t, n] = L(LABEL_PO, o.status);
                  return (
                    <tr key={o.id as string}>
                      <Sel>
                        {o.nomor as string} · {o.vendor as string}
                        <Sub>{(o.uraian as string) ?? ""}</Sub>
                      </Sel>
                      <Sel kanan>{formatRupiah(Number(o.nominal))}</Sel>
                      <Sel>
                        <Lencana nada={n}>{t}</Lencana>
                      </Sel>
                      <Sel kanan>{bolehKelola(ctx, "po", id) && <Kelola jenis="po" id={o.id as string} terkunci={o.status !== "menunggu" && o.status !== "menunggu_direktur"} />}</Sel>
                    </tr>
                  );
                })}
              </Tabel>
            )}
            <div className={(po ?? []).length ? "mt-5 border-t border-garis pt-5" : ""}>
              <FormAksi
                aksi="po_buat"
                tetap={{ projectId: id }}
                bisaTutup="Buat purchase order"
                tombol="Kirim untuk persetujuan"
                berhasil="PO dibuat dan menunggu persetujuan"
                isian={[
                  { nama: "vendor", label: "Vendor", wajib: true, saran: await saranVendor(ctx) },
                  { nama: "nominal", label: "Nominal (Rp)", tipe: "rupiah", wajib: true, petunjuk: "Di atas Rp200 juta perlu persetujuan direktur." },
                  { nama: "uraian", label: "Uraian barang atau jasa", tipe: "panjang", wajib: true },
                ]}
              />
            </div>
          </Bagian>
        </>
      )}
    </div>
  );
}

/** Timesheet bertanda tangan pengawas klien, diisi site lead dari aplikasi. */
async function Timesheet({ ctx, siteIds, namaSite, namaEmp }: { ctx: Ctx; siteIds: string[]; namaSite: Map<string, string>; namaEmp: Map<string, string> }) {
  const { data } = await ctx.sb
    .from("timesheets")
    .select("id, site_id, tanggal, uraian, jam_mulai, jam_selesai, jumlah_personel, pengawas_nama, ttd_url, dibuat_oleh, created_at")
    .in("site_id", siteIds)
    .order("tanggal", { ascending: false })
    .limit(60); // batas-ok: riwayat timesheet terbaru
  const daftar = data ?? [];
  return (
    <Bagian judul="Timesheet" keterangan="Jam kerja tim yang ditandatangani pengawas klien di aplikasi." rapat={daftar.length > 0}>
      {daftar.length === 0 ? (
        <Kosong>Belum ada timesheet.</Kosong>
      ) : (
        <div className="px-5">
          <Tabel kepala={["Tanggal", "Pekerjaan", "Personel", "Pengawas", ""]} kanan={[2]}>
            {daftar.map((t) => (
              <tr key={t.id as string}>
                <Sel>
                  {formatTanggalPendek(t.tanggal as string)}
                  <Sub>
                    {String(t.jam_mulai).slice(0, 5)}–{String(t.jam_selesai).slice(0, 5)}
                  </Sub>
                </Sel>
                <Sel>
                  {t.uraian as string}
                  <Sub>
                    {namaSite.get(t.site_id as string)} · {namaEmp.get(t.dibuat_oleh as string)}
                  </Sub>
                </Sel>
                <Sel kanan>{t.jumlah_personel as number} orang</Sel>
                <Sel>
                  {t.pengawas_nama as string}
                  <Sub>
                    <a href={`/api/kantor/berkas?path=${encodeURIComponent(t.ttd_url as string)}`} target="_blank" rel="noreferrer" className="text-aksen hover:underline">
                      Lihat tanda tangan
                    </a>
                  </Sub>
                </Sel>
                <Sel kanan>{Date.now() - Date.parse(t.created_at as string) < 86_400_000 && bolehKelola(ctx, "timesheet") && <Kelola jenis="timesheet" id={t.id as string} label="Hapus" />}</Sel>
              </tr>
            ))}
          </Tabel>
        </div>
      )}
    </Bagian>
  );
}
