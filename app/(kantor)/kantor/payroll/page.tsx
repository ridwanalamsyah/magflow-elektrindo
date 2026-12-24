import Link from "next/link";
import { Kelola } from "@/components/kantor/kelola";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Angka, Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatRupiah, formatRupiahRingkas } from "@/lib/format";
import { STATUS_PTKP } from "@/lib/pajak";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import { TabBpjs } from "./tab-bpjs";
import { TabHak } from "./tab-hak";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";
import { TombolUnduh } from "@/components/kantor/unduh";

export const dynamic = "force-dynamic";

const STATUS = { draf: ["Draf", "netral"], direkap: ["Sudah direkap", "aksen"], dikunci: ["Dikunci", "baik"] } as const;
const STATUS_KASBON = {
  menunggu: ["Menunggu", "peringatan"],
  disetujui: ["Berjalan", "aksen"],
  ditolak: ["Ditolak", "bahaya"],
  dibatalkan: ["Dibatalkan", "netral"],
  lunas: ["Lunas", "baik"],
} as const;
const TAB = ["periode", "tarif", "komponen", "bpjs", "hak", "kasbon"] as const;
type R = Record<string, unknown>;
const LABEL_PTKP = (s: string) => `${s} · ${s[0] === "K" ? "menikah" : "belum menikah"}, ${s.slice(-1) === "0" ? "tanpa tanggungan" : `${s.slice(-1)} tanggungan`}`;
const n = (v: unknown) => Number(v ?? 0);

function tglPendek(iso: string) {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

export default async function Payroll({ searchParams }: { searchParams: Promise<{ bulan?: string; tab?: string; orang?: string; raya?: string; bayar?: string }> }) {
  const ctx = await konteksKantor();
  if (!punyaGlobal(ctx, ["hr", "finance", "direktur"])) return <TanpaAkses />;
  const { bulan: b, tab: t, orang, raya, bayar } = await searchParams;
  const tab = TAB.includes(t as (typeof TAB)[number]) ? (t as (typeof TAB)[number]) : "periode";
  const kini = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()).slice(0, 7);
  const bulan = b && /^\d{4}-\d{2}$/.test(b) ? b : kini;
  const aturGaji = punyaGlobal(ctx, ["hr", "direktur"]);
  const label = (m: string) => new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(`${m}-15T12:00:00+07:00`));
  const geser = (k: number) => {
    const [y, m] = bulan.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1 + k, 15)).toISOString().slice(0, 7);
  };

  const [{ data: periode }, { data: semua }, { data: empSemua }, { data: komp }, { data: sites }, { data: profil }, { data: kasbon }, { data: rentang }] = await Promise.all([
    ctx.sb.from("payroll_periods").select("id, bulan, status, mulai, sampai, dikunci_at").eq("bulan", `${bulan}-01`).maybeSingle(),
    ctx.sb.from("payroll_periods").select("bulan, status").order("bulan", { ascending: false }).limit(12),
    ctx.admin.from("employees").select("id, nik, nama, jabatan, status_kontrak, mulai_kerja, berhenti, kontrak_sampai, bpjs_tk, bpjs_kes, aktif").eq("jenis", "internal").order("nama"),
    ctx.sb.from("salary_components").select("*"),
    ctx.admin.from("sites").select("id, nama, projects(nama, status)").order("nama"),
    ctx.admin.from("profil_perusahaan").select("payroll_mulai_tanggal, bpjs_jkk_persen, bpjs_batas_jp, bpjs_batas_kes, bpjs_upah_min").maybeSingle(),
    terbukaDanTerbaru(() => ctx.sb.from("kasbon").select("id, employee_id, tanggal, nominal, tenor_bulan, cicilan, alasan, status, catatan_penyetuju, created_at").order("created_at", { ascending: false }), (q) => q.in("status", ["menunggu", "disetujui"]), 200),
    ctx.sb.rpc("periode_payroll", { p_bulan: `${bulan}-01` }).single(),
  ]);
  const { data: baris } = periode
    ? await ctx.sb
        .from("payroll_lines")
        .select("id, employee_id, hari_masuk, lembur_jam, hari_sppd, gaji_pokok, tunjangan, uang_makan, transport, lembur, sppd, bonus, thr, kompensasi, potongan_bpjs, bpjs_dasar, bpjs_jht, bpjs_jp, bpjs_kes, bpjs_jht_p, bpjs_jp_p, bpjs_kes_p, bpjs_jkk_p, bpjs_jkm_p, pph21, pph21_dasar, potongan_lain, potongan_kasbon, bersih, catatan")
        .eq("period_id", periode.id)
    : { data: [] as R[] };
  const { data: rinci } = (baris ?? []).length
    ? await ctx.sb
        .from("payroll_line_sites")
        .select("line_id, site_id, hari, upah, uang_makan, transport, tunjangan_site, lembur, bpjs")
        .in("line_id", (baris ?? []).map((x) => x.id as string))
    : { data: [] as R[] };

  const emp = (empSemua ?? []).filter((e) => e.aktif);
  const namaEmp = new Map((empSemua ?? []).map((e) => [e.id as string, e]));
  const namaSite = new Map((sites ?? []).map((s) => [s.id as string, s.nama as string]));
  const kompMap = new Map((komp ?? []).map((k) => [k.employee_id as string, k]));
  const tanpaKomp = (emp ?? []).filter((e) => !kompMap.has(e.id as string) && e.status_kontrak !== "eksternal");
  const total = (k: string) => (baris ?? []).reduce((x, r) => x + n((r as R)[k]), 0);
  const [stLabel, stNada] = periode ? STATUS[periode.status as keyof typeof STATUS] : (["Belum direkap", "netral"] as const);
  const rg = rentang as { mulai: string; sampai: string } | null;
  const mulai = (periode?.mulai as string) ?? rg?.mulai;
  const sampai = (periode?.sampai as string) ?? rg?.sampai;
  const akhir = sampai ? new Date(Date.parse(`${sampai}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10) : null;
  const terkunci = periode?.status === "dikunci";

  // Ringkasan biaya per site
  const ringkas = new Map<string, { hari: number; orang: Set<string>; biaya: number }>();
  const lineEmp = new Map((baris ?? []).map((x) => [x.id as string, x.employee_id as string]));
  for (const r of rinci ?? []) {
    const k = (r.site_id as string) ?? "-";
    const s = ringkas.get(k) ?? { hari: 0, orang: new Set<string>(), biaya: 0 };
    s.hari += n(r.hari);
    if (n(r.hari)) s.orang.add(lineEmp.get(r.line_id as string) ?? "");
    s.biaya += n(r.upah) + n(r.uang_makan) + n(r.transport) + n(r.tunjangan_site) + n(r.lembur) + n(r.bpjs);
    ringkas.set(k, s);
  }
  const siteBaris = (lineId: string) =>
    (rinci ?? [])
      .filter((r) => r.line_id === lineId && n(r.hari))
      .map((r) => `${r.site_id ? (namaSite.get(r.site_id as string) ?? "Site") : "Tanpa site"} ${r.hari} hr`)
      .join(" · ");

  const iuranKantor = total("bpjs_jht_p") + total("bpjs_jp_p") + total("bpjs_kes_p") + total("bpjs_jkk_p") + total("bpjs_jkm_p");

  // Pekerja bulanan yang sudah nonaktif tidak ikut rekap; bila masih punya hari kerja di periode ini, HR perlu tahu.
  const nonaktif = (empSemua ?? []).filter((e) => !e.aktif && kompMap.get(e.id as string)?.skema !== "harian").map((e) => e.id as string);
  let nonaktifHadir: string[] = [];
  if (tab === "periode" && !terkunci && nonaktif.length && mulai && sampai) {
    const [{ data: h1 }, { data: h2 }] = await Promise.all([
      ctx.admin.from("attendance").select("employee_id").in("employee_id", nonaktif).eq("jenis", "masuk").eq("status", "disetujui").gte("waktu_server", `${mulai}T00:00:00+07:00`).lt("waktu_server", `${sampai}T00:00:00+07:00`),
      ctx.admin.from("absen_manual").select("employee_id").in("employee_id", nonaktif).gte("tanggal", mulai).lt("tanggal", sampai),
    ]);
    nonaktifHadir = [...new Set([...(h1 ?? []), ...(h2 ?? [])].map((x) => x.employee_id as string))];
  }

  const kasbonMenunggu = (kasbon ?? []).filter((k) => k.status === "menunggu");
  const opsiEmp = (emp ?? []).map((e) => ({ nilai: e.id as string, label: `${e.nama}${e.jabatan ? ` · ${e.jabatan}` : ""}` }));
  const opsiSite = (sites ?? []).map((s) => ({ nilai: s.id as string, label: `${s.nama}` }));

  // Gaji pokok bulanan dihitung penuh, jadi HR perlu tahu siapa yang tidak bekerja sebulan penuh.
  const separuh = (empSemua ?? []).filter((e) => {
    const di = (v: unknown) => Boolean(v && mulai && sampai && String(v) > mulai && String(v) < sampai);
    return kompMap.get(e.id as string)?.skema !== "harian" && (baris ?? []).some((b) => b.employee_id === e.id && n(b.gaji_pokok) > 0) && (di(e.mulai_kerja) || di(e.berhenti));
  });

  return (
    <>
      <Kepala
        judul="Payroll"
        keterangan="Gaji dihitung dari absen yang sah dan absen manual, tarif tiap site, lembur dan dinas yang disetujui, lalu dipotong BPJS bagi yang ikut dan cicilan kasbon."
        aksi={tab === "kasbon" ? <TombolUnduh href="/api/kantor/ekspor/kasbon" label="Unduh daftar kasbon" /> : undefined}
      />
      <Tab
        aktif={tab}
        item={[
          { id: "periode", label: "Periode", href: `/kantor/payroll?bulan=${bulan}` },
          { id: "tarif", label: "Tarif per site", href: `/kantor/payroll?tab=tarif&bulan=${bulan}` },
          { id: "komponen", label: "Komponen gaji", href: `/kantor/payroll?tab=komponen&bulan=${bulan}`, jumlah: tanpaKomp.length },
          { id: "bpjs", label: "BPJS", href: `/kantor/payroll?tab=bpjs&bulan=${bulan}` },
          { id: "hak", label: "THR dan kontrak", href: `/kantor/payroll?tab=hak&bulan=${bulan}` },
          { id: "kasbon", label: "Kasbon", href: `/kantor/payroll?tab=kasbon&bulan=${bulan}`, jumlah: kasbonMenunggu.length },
        ]}
      />

      {tab === "periode" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Link prefetch={false} href={`/kantor/payroll?bulan=${geser(-1)}`} className="tombol tombol-kedua !min-h-9 !px-3 text-label" aria-label="Bulan sebelumnya">
                ‹
              </Link>
              <div className="min-w-44 text-center">
                <p className="text-isi-lg font-semibold text-teks">{label(bulan)}</p>
                {mulai && akhir && (
                  <p className="text-[12px] text-samar">
                    {tglPendek(mulai)} s/d {tglPendek(akhir)}
                  </p>
                )}
              </div>
              <Link prefetch={false} href={`/kantor/payroll?bulan=${geser(1)}`} className="tombol tombol-kedua !min-h-9 !px-3 text-label" aria-label="Bulan berikutnya">
                ›
              </Link>
              <Lencana nada={stNada}>{stLabel}</Lencana>
            </div>
            <div className="flex flex-wrap gap-2">
              {!terkunci && (
                <TombolAksi aksi="payroll_rekap" payload={{ bulan: `${bulan}-01` }} label={periode?.status === "direkap" ? "Rekap ulang" : "Rekap sekarang"} varian={periode?.status === "direkap" ? "kedua" : "utama"} />
              )}
              {periode?.status === "direkap" && <TombolAksi aksi="payroll_kunci" payload={{ bulan: `${bulan}-01` }} label="Kunci periode" tahan />}
              {periode && (baris ?? []).length > 0 && (
                <>
                  <TombolUnduh href={`/api/kantor/payroll/slip?bulan=${bulan}`} jenis="pdf" label="Slip gaji semua" buka />
                  <TombolUnduh href={`/api/kantor/ekspor/payroll?bulan=${bulan}`} label="Rekap Excel" />
                </>
              )}
            </div>
          </div>

          {tanpaKomp.length > 0 && !terkunci && (
            <p className="rounded-daftar border border-peringatan/20 bg-lembut-waspada px-4 py-3 text-label text-peringatan">
              {tanpaKomp.length} karyawan belum punya komponen gaji, sehingga dihitung sebagai gaji bulanan nol.{" "}
              <Link prefetch={false} href={`/kantor/payroll?tab=komponen&bulan=${bulan}`} className="font-medium underline">
                Lengkapi komponen gaji
              </Link>
            </p>
          )}

          {separuh.length > 0 && !terkunci && (
            <p className="rounded-daftar border border-peringatan/20 bg-lembut-waspada px-4 py-3 text-label text-peringatan">
              {separuh.map((e) => e.nama as string).join(", ")} mulai atau berhenti bekerja di tengah periode ini, sedangkan gaji pokoknya dihitung sebulan penuh. Sesuaikan lewat penyesuaian bila gajinya dibayar sebanding.
            </p>
          )}

          {nonaktifHadir.length > 0 && (
            <p className="rounded-daftar border border-peringatan/20 bg-lembut-waspada px-4 py-3 text-label text-peringatan">
              {nonaktifHadir.map((x) => namaEmp.get(x)?.nama as string).join(", ")} sudah nonaktif tetapi punya hari kerja di periode ini. Gaji bulanannya tidak ikut direkap. Aktifkan
              sementara di menu Tim bila gaji terakhirnya belum dibayar.
            </p>
          )}

          {(baris ?? []).length > 0 && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <Angka label="Karyawan" nilai={(baris ?? []).length} />
              <Angka label="Total bruto" nilai={formatRupiahRingkas(total("gaji_pokok") + total("tunjangan") + total("uang_makan") + total("transport") + total("lembur") + total("sppd") + total("bonus"))} />
              <Angka label="Potongan" nilai={formatRupiahRingkas(total("potongan_bpjs") + total("pph21") + total("potongan_lain") + total("potongan_kasbon"))} ket={total("potongan_kasbon") ? `kasbon ${formatRupiahRingkas(total("potongan_kasbon"))}` : undefined} />
              <Angka label="Total ditransfer" nilai={formatRupiahRingkas(total("bersih"))} />
              <Angka label="BPJS bagian perusahaan" nilai={formatRupiahRingkas(iuranKantor)} ket="di luar gaji" />
            </div>
          )}

          {ringkas.size > 0 && (
            <Bagian judul="Biaya tenaga kerja per site" keterangan="Upah harian, uang makan, transport, tunjangan site, lembur, dan iuran BPJS pekerja harian yang jatuh di tiap site.">
              <Tabel kepala={["Site", "Karyawan", "Hari kerja", "Biaya"]} kanan={[1, 2, 3]} ringkas={3}>
                {[...ringkas.entries()]
                  .sort((a, b2) => b2[1].biaya - a[1].biaya)
                  .map(([k, s]) => (
                    <tr key={k}>
                      <Sel>{k === "-" ? "Tanpa site (lembur di luar absen)" : (namaSite.get(k) ?? "Site")}</Sel>
                      <Sel kanan>{s.orang.size}</Sel>
                      <Sel kanan>{s.hari}</Sel>
                      <Sel kanan>{formatRupiah(s.biaya)}</Sel>
                    </tr>
                  ))}
              </Tabel>
            </Bagian>
          )}

          <Bagian rapat>
            {(baris ?? []).length === 0 ? (
              <div className="p-5">
                <Kosong>{periode ? "Periode ini belum punya baris gaji. Jalankan rekap." : "Periode ini belum direkap."}</Kosong>
              </div>
            ) : (
              <div className="px-5">
                <Tabel kepala={["Karyawan", "Kehadiran", "Gaji / upah", "Tunjangan & makan", "Lembur, dinas, bonus", "Potongan", "Bersih", ""]} kanan={[2, 3, 4, 5, 6]} ringkas={6}>
                  {(baris ?? [])
                    .sort((a, b2) => String(namaEmp.get(a.employee_id as string)?.nama).localeCompare(String(namaEmp.get(b2.employee_id as string)?.nama)))
                    .map((r) => {
                      const e = namaEmp.get(r.employee_id as string);
                      const skema = (kompMap.get(r.employee_id as string)?.skema as string) ?? "bulanan";
                      return (
                        <tr key={r.id as string}>
                          <Sel>
                            {(e?.nama as string) ?? "Karyawan"}
                            <Sub>
                              {(e?.jabatan as string) ?? ""} · {skema}
                            </Sub>
                          </Sel>
                          <Sel>
                            {n(r.hari_masuk)} hari
                            <Sub>
                              {siteBaris(r.id as string) || "Belum ada absen"}
                              {n(r.lembur_jam) ? ` · lembur ${n(r.lembur_jam)} jam` : ""}
                              {n(r.hari_sppd) ? ` · dinas ${n(r.hari_sppd)} hari` : ""}
                            </Sub>
                          </Sel>
                          <Sel kanan>{formatRupiah(n(r.gaji_pokok))}</Sel>
                          <Sel kanan>
                            {formatRupiah(n(r.tunjangan) + n(r.uang_makan) + n(r.transport))}
                            {(n(r.uang_makan) > 0 || n(r.transport) > 0) && <Sub>makan {formatRupiahRingkas(n(r.uang_makan))} · transport {formatRupiahRingkas(n(r.transport))}</Sub>}
                          </Sel>
                          <Sel kanan>
                            {formatRupiah(n(r.lembur) + n(r.sppd) + n(r.bonus))}
                            {n(r.thr) > 0 && <Sub>THR {formatRupiahRingkas(n(r.thr))}</Sub>}
                            {n(r.kompensasi) > 0 && <Sub>kompensasi kontrak {formatRupiahRingkas(n(r.kompensasi))}</Sub>}
                            {n(r.bonus) - n(r.thr) - n(r.kompensasi) > 0 && <Sub>bonus {formatRupiahRingkas(n(r.bonus) - n(r.thr) - n(r.kompensasi))}</Sub>}
                          </Sel>
                          <Sel kanan>
                            {formatRupiah(n(r.potongan_bpjs) + n(r.pph21) + n(r.potongan_lain) + n(r.potongan_kasbon))}
                            {n(r.potongan_bpjs) > 0 && <Sub>BPJS {formatRupiahRingkas(n(r.potongan_bpjs))}</Sub>}
                            {r.pph21_dasar ? <Sub>PPh 21 {formatRupiahRingkas(n(r.pph21))} · {r.pph21_dasar as string}</Sub> : null}
                            {n(r.potongan_kasbon) > 0 && <Sub>kasbon {formatRupiahRingkas(n(r.potongan_kasbon))}</Sub>}
                          </Sel>
                          <Sel kanan>
                            <span className="font-medium">{formatRupiah(n(r.bersih))}</span>
                            {r.catatan ? <Sub>{r.catatan as string}</Sub> : null}
                          </Sel>
                          <Sel>
                            <a href={`/api/kantor/payroll/slip?bulan=${bulan}&employee=${r.employee_id}`} target="_blank" rel="noreferrer" className="text-label text-aksen hover:underline">
                              Slip
                            </a>
                          </Sel>
                        </tr>
                      );
                    })}
                </Tabel>
              </div>
            )}
          </Bagian>

          {periode && (baris ?? []).length > 0 && !terkunci && (
            <Bagian judul="Penyesuaian per karyawan" keterangan="Bonus, PPh 21, dan potongan lain. PPh 21 yang diketik di sini menggantikan hitungan otomatis. Tetap tersimpan walau periode direkap ulang. Isian kosong tidak mengubah nilai lama.">
              <FormAksi
                aksi="payroll_baris_ubah"
                tetap={{ bulan: `${bulan}-01` }}
                tombol="Simpan penyesuaian"
                berhasil="Penyesuaian tersimpan"
                isian={[
                  { nama: "employeeId", label: "Karyawan", tipe: "pilih", wajib: true, lebar: "penuh", opsi: (baris ?? []).map((r) => ({ nilai: r.employee_id as string, label: (namaEmp.get(r.employee_id as string)?.nama as string) ?? "Karyawan" })) },
                  { nama: "bonus", label: "Bonus / tambahan", tipe: "rupiah", petunjuk: "Tidak termasuk THR dan kompensasi kontrak." },
                  { nama: "pph21", label: "PPh 21 (isi manual)", tipe: "rupiah" },
                  { nama: "pph21Mode", label: "Hitungan PPh 21", tipe: "pilih", opsi: [{ nilai: "otomatis", label: "Kembalikan ke otomatis" }] },
                  { nama: "potonganLain", label: "Potongan lain", tipe: "rupiah" },
                  { nama: "catatan", label: "Catatan di slip", tipe: "teks" },
                ]}
              />
            </Bagian>
          )}

          {aturGaji && !terkunci && (
            <Bagian judul="Tanggal tutup buku payroll" keterangan={`Sekarang: ${n(profil?.payroll_mulai_tanggal) <= 1 ? "bulan kalender (tanggal 1 sampai akhir bulan)" : `tanggal ${profil?.payroll_mulai_tanggal} bulan lalu sampai tanggal ${n(profil?.payroll_mulai_tanggal) - 1} bulan ini`}. Berlaku saat rekap berikutnya.`}>
              <FormAksi
                aksi="payroll_cutoff"
                tombol="Simpan"
                berhasil="Periode payroll tersimpan"
                isian={[
                  {
                    nama: "mulai",
                    label: "Periode dimulai tanggal",
                    tipe: "pilih",
                    wajib: true,
                    bawaan: String(profil?.payroll_mulai_tanggal ?? 1),
                    opsi: Array.from({ length: 28 }, (_, i) => ({ nilai: String(i + 1), label: i === 0 ? "1 (bulan kalender)" : `${i + 1} bulan lalu s/d ${i} bulan ini` })),
                  },
                ]}
              />
            </Bagian>
          )}

          {(semua ?? []).length > 0 && (
            <p className="text-label text-samar">
              Periode tercatat:{" "}
              {(semua ?? []).map((p, i) => (
                <span key={p.bulan as string}>
                  {i > 0 ? ", " : ""}
                  <Link prefetch={false} href={`/kantor/payroll?bulan=${String(p.bulan).slice(0, 7)}`} className="text-aksen hover:underline">
                    {label(String(p.bulan).slice(0, 7))}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </div>
      )}

      {tab === "tarif" && <TarifSite aturGaji={aturGaji} sites={sites ?? []} opsiSite={opsiSite} />}

      {tab === "komponen" && (
        <div className="space-y-5">
          <Bagian rapat>
            <div className="px-5">
              <Tabel kepala={["Karyawan", "Skema", "Gaji pokok / upah harian", "Tunjangan jabatan", "Tunjangan site / hari", "Lembur / jam", "Status pajak"]} kanan={[2, 3, 4, 5, 6]} ringkas={2}>
                {(emp ?? []).map((e) => {
                  const k = kompMap.get(e.id as string);
                  return (
                    <tr key={e.id as string}>
                      <Sel>
                        {e.nama as string}
                        <Sub>{(e.jabatan as string) ?? ""}</Sub>
                      </Sel>
                      {k ? (
                        <>
                          <Sel>
                            <Lencana nada={k.skema === "harian" ? "aksen" : "netral"}>{k.skema === "harian" ? "Harian" : "Bulanan"}</Lencana>
                          </Sel>
                          <Sel kanan>
                            {k.skema === "harian" ? (n(k.upah_harian) ? `${formatRupiah(n(k.upah_harian))} / hari` : "Ikut tarif site") : formatRupiah(n(k.gaji_pokok))}
                          </Sel>
                          <Sel kanan>{formatRupiah(n(k.tunjangan_jabatan))}</Sel>
                          <Sel kanan>{n(k.tunjangan_site_harian) ? formatRupiah(n(k.tunjangan_site_harian)) : "Ikut tarif site"}</Sel>
                          <Sel kanan>{n(k.tarif_lembur_jam) ? formatRupiah(n(k.tarif_lembur_jam)) : "Ikut tarif site"}</Sel>
                          <Sel kanan>{(k.status_ptkp as string) || "Belum diisi"}</Sel>
                        </>
                      ) : (
                        <td colSpan={6} className="px-5 py-3 text-right text-label text-peringatan">
                          Belum diisi
                        </td>
                      )}
                    </tr>
                  );
                })}
              </Tabel>
            </div>
          </Bagian>
          {aturGaji && (
            <Bagian
              judul="Atur komponen gaji"
              keterangan="Bulanan: gaji pokok tetap per bulan. Harian: dibayar per hari hadir; kosongkan upah harian untuk memakai tarif site. Tunjangan site dan lembur di sini dipakai bila tarif site kosong."
            >
              <FormAksi
                aksi="gaji_atur"
                tombol="Simpan komponen"
                berhasil="Komponen gaji tersimpan"
                langkah={[
                  { judul: "Karyawan dan gaji", isian: ["employeeId", "skema", "gajiPokok", "upahHarian"] },
                  { judul: "Tunjangan dan lembur", isian: ["tunjanganJabatan", "tunjanganSiteHarian", "tarifLemburJam", "uangSppdHarian"] },
                  { judul: "Pajak", isian: ["statusPtkp", "npwp"] },
                ]}
                isian={[
                  { nama: "employeeId", label: "Karyawan", tipe: "pilih", wajib: true, lebar: "penuh", opsi: opsiEmp },
                  { nama: "skema", label: "Skema gaji", tipe: "pilih", wajib: true, bawaan: "bulanan", opsi: [{ nilai: "bulanan", label: "Bulanan" }, { nilai: "harian", label: "Harian (per hari hadir)" }] },
                  { nama: "gajiPokok", label: "Gaji pokok per bulan", tipe: "rupiah", wajib: true, bawaan: "0", petunjuk: "Isi 0 untuk skema harian." },
                  { nama: "upahHarian", label: "Upah harian pribadi", tipe: "rupiah", petunjuk: "Kosongkan untuk ikut tarif site." },
                  { nama: "tunjanganJabatan", label: "Tunjangan jabatan per bulan", tipe: "rupiah" },
                  { nama: "tunjanganSiteHarian", label: "Tunjangan site per hari", tipe: "rupiah" },
                  { nama: "tarifLemburJam", label: "Upah lembur per jam", tipe: "rupiah" },
                  { nama: "uangSppdHarian", label: "Uang perjalanan dinas per hari", tipe: "rupiah" },
                  { nama: "statusPtkp", label: "Status pajak (PTKP)", tipe: "pilih", opsi: STATUS_PTKP.map((s) => ({ nilai: s, label: LABEL_PTKP(s) })), petunjuk: "Setelah diisi, PPh 21 dihitung otomatis tiap rekap." },
                  { nama: "npwp", label: "NIK KTP atau NPWP", petunjuk: "16 angka, dipakai di bukti potong PPh 21." },
                ]}
              />
            </Bagian>
          )}
        </div>
      )}

      {tab === "bpjs" && (
        <TabBpjs orang={orang} bulan={bulan} namaBulan={label(bulan)} sebelum={geser(-1)} sesudah={geser(1)} aturGaji={aturGaji} emp={empSemua ?? []} baris={(baris ?? []) as R[]} profil={profil} saya={ctx.pegawai.id} />
      )}

      {tab === "hak" && <TabHak atur={aturGaji} raya={raya} bayar={bayar} />}

      {tab === "kasbon" && <Kasbon kasbon={kasbon ?? []} namaEmp={namaEmp} opsiEmp={opsiEmp} saya={ctx.pegawai.id} />}
    </>
  );
}

async function TarifSite({ aturGaji, sites, opsiSite }: { aturGaji: boolean; sites: R[]; opsiSite: { nilai: string; label: string }[] }) {
  const ctx = await konteksKantor();
  const { data: tarif } = await ctx.sb.from("tarif_site").select("*");
  const aktif = sites.filter((s) => (s.projects as { status?: string } | null)?.status !== "selesai" || tarif?.some((t) => t.site_id === s.id));
  return (
    <div className="space-y-5">
      <p className="text-label text-samar">
        Tiap site bisa punya upah harian, uang makan, transport, tunjangan, dan upah lembur sendiri. Isi baris tanpa jabatan untuk berlaku ke semua orang di site itu; tambah baris
        dengan jabatan (misal &ldquo;Helper&rdquo; atau &ldquo;Teknisi T&amp;C&rdquo;) bila tarifnya berbeda. Jabatan dicocokkan dengan jabatan karyawan.
      </p>
      {aktif.map((s) => {
        const baris = (tarif ?? []).filter((t) => t.site_id === s.id).sort((a, b) => String(a.golongan ?? "").localeCompare(String(b.golongan ?? "")));
        return (
          <Bagian key={s.id as string} judul={s.nama as string} keterangan={(s.projects as { nama?: string } | null)?.nama}>
            {baris.length === 0 ? (
              <Kosong>Belum ada tarif. Hari kerja di site ini hanya dihitung dari komponen gaji pribadi.</Kosong>
            ) : (
              <Tabel kepala={["Berlaku untuk", "Upah / hari", "Uang makan / hari", "Transport / hari", "Tunjangan site / hari", "Lembur / jam", ""]} kanan={[1, 2, 3, 4, 5]}>
                {baris.map((t) => (
                  <tr key={t.id as string}>
                    <Sel>{(t.golongan as string) ?? "Semua jabatan"}</Sel>
                    <Sel kanan>{formatRupiah(n(t.upah_harian))}</Sel>
                    <Sel kanan>{formatRupiah(n(t.uang_makan))}</Sel>
                    <Sel kanan>{formatRupiah(n(t.transport))}</Sel>
                    <Sel kanan>{formatRupiah(n(t.tunjangan_site))}</Sel>
                    <Sel kanan>{formatRupiah(n(t.tarif_lembur_jam))}</Sel>
                    <Sel>{aturGaji && <TombolAksi aksi="tarif_site_hapus" payload={{ id: t.id as string }} label="Hapus" varian="bahaya" tahan />}</Sel>
                  </tr>
                ))}
              </Tabel>
            )}
          </Bagian>
        );
      })}
      {aturGaji && (
        <Bagian judul="Simpan tarif site" keterangan="Site dan jabatan yang sama akan diperbarui, bukan digandakan.">
          <FormAksi
            aksi="tarif_site_simpan"
            tombol="Simpan tarif"
            berhasil="Tarif tersimpan"
            isian={[
              { nama: "siteId", label: "Site", tipe: "pilih", wajib: true, opsi: opsiSite },
              { nama: "golongan", label: "Khusus jabatan", tipe: "teks", petunjuk: "Kosongkan untuk semua jabatan." },
              { nama: "upahHarian", label: "Upah harian (karyawan harian)", tipe: "rupiah", wajib: true, bawaan: "0" },
              { nama: "uangMakan", label: "Uang makan per hari", tipe: "rupiah" },
              { nama: "transport", label: "Transport per hari", tipe: "rupiah" },
              { nama: "tunjanganSite", label: "Tunjangan site per hari", tipe: "rupiah" },
              { nama: "tarifLemburJam", label: "Upah lembur per jam", tipe: "rupiah" },
            ]}
          />
        </Bagian>
      )}
    </div>
  );
}

async function Kasbon({ kasbon, namaEmp, opsiEmp, saya }: { kasbon: R[]; namaEmp: Map<string, R>; opsiEmp: { nilai: string; label: string }[]; saya: string }) {
  const ctx = await konteksKantor();
  const berjalan = kasbon.filter((k) => k.status === "disetujui");
  const sisa = new Map<string, number>();
  await Promise.all(
    berjalan.map(async (k) => {
      const { data } = await ctx.sb.rpc("kasbon_sisa", { k: k.id as string });
      sisa.set(k.id as string, n(data));
    }),
  );
  const menunggu = kasbon.filter((k) => k.status === "menunggu");
  const totalSisa = [...sisa.values()].reduce((a, b) => a + b, 0);
  const baris = (k: R, aksi: boolean) => {
    const [lb, nd] = STATUS_KASBON[k.status as keyof typeof STATUS_KASBON] ?? ["", "netral"];
    return (
      <tr key={k.id as string}>
        <Sel>
          {(namaEmp.get(k.employee_id as string)?.nama as string) ?? "Karyawan"}
          <Sub>{tglPendek(k.tanggal as string)}</Sub>
        </Sel>
        <Sel>
          {k.alasan as string}
          {k.catatan_penyetuju ? <Sub>{k.catatan_penyetuju as string}</Sub> : null}
        </Sel>
        <Sel kanan>{formatRupiah(n(k.nominal))}</Sel>
        <Sel kanan>
          {formatRupiah(n(k.cicilan))}
          <Sub>{n(k.tenor_bulan)} bulan</Sub>
        </Sel>
        <Sel kanan>{k.status === "disetujui" ? formatRupiah(sisa.get(k.id as string) ?? 0) : "–"}</Sel>
        <Sel>
          {aksi && k.employee_id !== saya ? (
            <div className="flex flex-wrap gap-2">
              <TombolAksi aksi="kasbon_putuskan" payload={{ id: k.id as string, setuju: true }} label="Setujui" varian="utama" />
              <Kelola jenis="kasbon" id={k.id as string} />
              <TombolAksi aksi="kasbon_putuskan" payload={{ id: k.id as string, setuju: false }} label="Tolak" varian="bahaya" alasan={{ label: "Alasan ditolak", wajib: true }} kunciAlasan="catatan" />
            </div>
          ) : (
            <span className="inline-flex flex-wrap items-center gap-2">
              <Lencana nada={nd}>{lb}</Lencana>
              {(k.status === "disetujui" || k.status === "ditolak") && <Kelola jenis="kasbon" id={k.id as string} terkunci />}
            </span>
          )}
        </Sel>
      </tr>
    );
  };
  const kepala = ["Karyawan", "Keperluan", "Nominal", "Cicilan / bulan", "Sisa", ""];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 [&>:last-child]:max-lg:col-span-2">
        <Angka label="Menunggu keputusan" nilai={menunggu.length} nada={menunggu.length ? "peringatan" : undefined} />
        <Angka label="Kasbon berjalan" nilai={berjalan.length} />
        <Angka label="Sisa piutang karyawan" nilai={formatRupiahRingkas(totalSisa)} />
      </div>
      {menunggu.length > 0 && (
        <Bagian judul="Menunggu keputusan" keterangan="Kasbon yang disetujui dipotong otomatis dari gaji, mulai periode yang mencakup tanggal kasbon.">
          <Tabel kepala={kepala} kanan={[2, 3, 4]}>
            {menunggu.map((k) => baris(k, true))}
          </Tabel>
        </Bagian>
      )}
      <Bagian judul="Semua kasbon">
        {kasbon.filter((k) => k.status !== "menunggu").length === 0 ? (
          <Kosong>Belum ada kasbon.</Kosong>
        ) : (
          <Tabel kepala={kepala} kanan={[2, 3, 4]}>
            {kasbon.filter((k) => k.status !== "menunggu").map((k) => baris(k, false))}
          </Tabel>
        )}
      </Bagian>
      <Bagian judul="Catat kasbon" keterangan="Untuk kasbon yang diminta langsung ke kantor. Karyawan lapangan juga bisa mengajukan dari aplikasi.">
        <FormAksi
          aksi="kasbon_buat"
          tombol="Catat kasbon"
          berhasil="Kasbon tercatat, menunggu persetujuan"
          isian={[
            { nama: "employeeId", label: "Karyawan", tipe: "pilih", wajib: true, lebar: "penuh", opsi: opsiEmp },
            { nama: "nominal", label: "Nominal", tipe: "rupiah", wajib: true },
            { nama: "tenor", label: "Dicicil berapa bulan", tipe: "pilih", wajib: true, bawaan: "1", opsi: Array.from({ length: 12 }, (_, i) => ({ nilai: String(i + 1), label: `${i + 1} bulan` })) },
            { nama: "tanggal", label: "Tanggal", tipe: "tanggal" },
            { nama: "alasan", label: "Keperluan", tipe: "panjang", wajib: true },
          ]}
        />
      </Bagian>
    </div>
  );
}
