import Link from "next/link";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Angka, Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatRupiah, formatRupiahRingkas } from "@/lib/format";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";

export const dynamic = "force-dynamic";

const STATUS = { draf: ["Draf", "netral"], direkap: ["Sudah direkap", "aksen"], dikunci: ["Dikunci", "baik"] } as const;

export default async function Payroll({ searchParams }: { searchParams: Promise<{ bulan?: string; tab?: string }> }) {
  const ctx = await konteksKantor();
  if (!punyaGlobal(ctx, ["hr", "finance", "direktur"])) return <TanpaAkses />;
  const { bulan: b, tab: t } = await searchParams;
  const tab = t === "komponen" ? "komponen" : "periode";
  const kini = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()).slice(0, 7);
  const bulan = b && /^\d{4}-\d{2}$/.test(b) ? b : kini;
  const aturGaji = punyaGlobal(ctx, ["hr", "direktur"]);
  const label = (m: string) => new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(`${m}-15T12:00:00+07:00`));
  const geser = (n: number) => {
    const [y, m] = bulan.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + n, 15));
    return d.toISOString().slice(0, 7);
  };

  const [{ data: periode }, { data: semua }, { data: emp }, { data: komp }] = await Promise.all([
    ctx.sb.from("payroll_periods").select("id, bulan, status, dikunci_at, dikunci_oleh").eq("bulan", `${bulan}-01`).maybeSingle(),
    ctx.sb.from("payroll_periods").select("bulan, status").order("bulan", { ascending: false }).limit(12),
    ctx.sb.from("employees").select("id, nik, nama, jabatan").eq("jenis", "internal").eq("aktif", true).order("nama"),
    ctx.sb.from("salary_components").select("*"),
  ]);
  const { data: baris } = periode
    ? await ctx.sb
        .from("payroll_lines")
        .select("id, employee_id, hari_masuk, hari_di_site, lembur_jam, hari_sppd, gaji_pokok, tunjangan, lembur, sppd, potongan_bpjs, pph21, potongan_lain, bersih")
        .eq("period_id", periode.id)
    : { data: [] };
  const namaEmp = new Map((emp ?? []).map((e) => [e.id as string, e]));
  const kompMap = new Map((komp ?? []).map((k) => [k.employee_id as string, k]));
  const tanpaKomp = (emp ?? []).filter((e) => !kompMap.has(e.id as string) || !Number(kompMap.get(e.id as string)?.gaji_pokok));
  const total = (k: string) => (baris ?? []).reduce((n, r) => n + Number((r as Record<string, unknown>)[k] ?? 0), 0);
  const [stLabel, stNada] = periode ? STATUS[periode.status as keyof typeof STATUS] : (["Belum direkap", "netral"] as const);

  return (
    <>
      <Kepala
        judul="Payroll"
        keterangan="Dihitung dari absen yang sah, lembur dan perjalanan dinas yang disetujui, serta komponen gaji tiap karyawan."
      />
      <Tab
        aktif={tab}
        item={[
          { id: "periode", label: "Periode", href: `/kantor/payroll?bulan=${bulan}` },
          { id: "komponen", label: "Komponen gaji", href: `/kantor/payroll?tab=komponen&bulan=${bulan}`, jumlah: tanpaKomp.length },
        ]}
      />

      {tab === "periode" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Link href={`/kantor/payroll?bulan=${geser(-1)}`} className="tombol tombol-kedua !min-h-10 !px-3 text-label" aria-label="Bulan sebelumnya">
                ‹
              </Link>
              <p className="min-w-40 text-center text-isi-lg font-semibold text-teks">{label(bulan)}</p>
              <Link href={`/kantor/payroll?bulan=${geser(1)}`} className="tombol tombol-kedua !min-h-10 !px-3 text-label" aria-label="Bulan berikutnya">
                ›
              </Link>
              <Lencana nada={stNada}>{stLabel}</Lencana>
            </div>
            <div className="flex flex-wrap gap-2">
              {periode?.status !== "dikunci" && (
                <TombolAksi aksi="payroll_rekap" payload={{ bulan: `${bulan}-01` }} label={periode?.status === "direkap" ? "Rekap ulang" : "Rekap sekarang"} varian={periode?.status === "direkap" ? "kedua" : "utama"} />
              )}
              {periode?.status === "direkap" && <TombolAksi aksi="payroll_kunci" payload={{ bulan: `${bulan}-01` }} label="Kunci periode" tahan />}
              {periode && (baris ?? []).length > 0 && (
                <a href={`/api/kantor/payroll?bulan=${bulan}`} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                  Unduh CSV
                </a>
              )}
            </div>
          </div>

          {tanpaKomp.length > 0 && periode?.status !== "dikunci" && (
            <p className="rounded-daftar border border-peringatan/20 bg-[#FDF3E1] px-4 py-3 text-label text-peringatan">
              {tanpaKomp.length} karyawan belum punya gaji pokok, sehingga gajinya terhitung nol.{" "}
              <Link href={`/kantor/payroll?tab=komponen&bulan=${bulan}`} className="font-medium underline">
                Lengkapi komponen gaji
              </Link>
            </p>
          )}

          {(baris ?? []).length > 0 && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Angka label="Karyawan" nilai={(baris ?? []).length} />
              <Angka label="Total bruto" nilai={formatRupiahRingkas(total("gaji_pokok") + total("tunjangan") + total("lembur") + total("sppd"))} />
              <Angka label="Potongan" nilai={formatRupiahRingkas(total("potongan_bpjs") + total("pph21") + total("potongan_lain"))} />
              <Angka label="Total ditransfer" nilai={formatRupiahRingkas(total("bersih"))} />
            </div>
          )}

          <Bagian rapat>
            {(baris ?? []).length === 0 ? (
              <div className="p-5">
                <Kosong>{periode ? "Periode ini belum punya baris gaji. Jalankan rekap." : "Periode ini belum direkap."}</Kosong>
              </div>
            ) : (
              <div className="px-5 pt-2">
                <Tabel kepala={["Karyawan", "Kehadiran", "Gaji pokok", "Tunjangan", "Lembur & SPPD", "Potongan", "Bersih"]} kanan={[2, 3, 4, 5, 6]}>
                  {(baris ?? [])
                    .sort((a, b) => String(namaEmp.get(a.employee_id as string)?.nama).localeCompare(String(namaEmp.get(b.employee_id as string)?.nama)))
                    .map((r) => (
                      <tr key={r.id as string}>
                        <Sel>
                          {(namaEmp.get(r.employee_id as string)?.nama as string) ?? "Karyawan"}
                          <Sub>{(namaEmp.get(r.employee_id as string)?.jabatan as string) ?? ""}</Sub>
                        </Sel>
                        <Sel>
                          {r.hari_masuk as number} hari
                          <Sub>
                            {r.hari_di_site as number} di site · {Number(r.lembur_jam)} jam lembur · {r.hari_sppd as number} hari dinas
                          </Sub>
                        </Sel>
                        <Sel kanan>{formatRupiah(Number(r.gaji_pokok))}</Sel>
                        <Sel kanan>{formatRupiah(Number(r.tunjangan))}</Sel>
                        <Sel kanan>{formatRupiah(Number(r.lembur) + Number(r.sppd))}</Sel>
                        <Sel kanan>{formatRupiah(Number(r.potongan_bpjs) + Number(r.pph21) + Number(r.potongan_lain))}</Sel>
                        <Sel kanan>
                          <span className="font-medium">{formatRupiah(Number(r.bersih))}</span>
                        </Sel>
                      </tr>
                    ))}
                </Tabel>
              </div>
            )}
          </Bagian>

          {(semua ?? []).length > 0 && (
            <p className="text-label text-samar">
              Periode tercatat:{" "}
              {(semua ?? []).map((p, i) => (
                <span key={p.bulan as string}>
                  {i > 0 ? ", " : ""}
                  <Link href={`/kantor/payroll?bulan=${String(p.bulan).slice(0, 7)}`} className="text-aksen hover:underline">
                    {label(String(p.bulan).slice(0, 7))}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <Bagian rapat>
            <div className="px-5 pt-2">
              <Tabel kepala={["Karyawan", "Gaji pokok", "Tunjangan jabatan", "Tunjangan site / hari", "Lembur / jam", "SPPD / hari"]} kanan={[1, 2, 3, 4, 5]}>
                {(emp ?? []).map((e) => {
                  const k = kompMap.get(e.id as string);
                  return (
                    <tr key={e.id as string}>
                      <Sel>
                        {e.nama as string}
                        <Sub>{(e.jabatan as string) ?? ""}</Sub>
                      </Sel>
                      {k && Number(k.gaji_pokok) ? (
                        <>
                          <Sel kanan>{formatRupiah(Number(k.gaji_pokok))}</Sel>
                          <Sel kanan>{formatRupiah(Number(k.tunjangan_jabatan))}</Sel>
                          <Sel kanan>{formatRupiah(Number(k.tunjangan_site_harian))}</Sel>
                          <Sel kanan>{formatRupiah(Number(k.tarif_lembur_jam))}</Sel>
                          <Sel kanan>{formatRupiah(Number(k.uang_sppd_harian))}</Sel>
                        </>
                      ) : (
                        <td colSpan={5} className="px-5 py-3 text-right text-label text-peringatan">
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
            <Bagian judul="Atur komponen gaji" keterangan="Berlaku untuk rekap berikutnya. Periode yang sudah dikunci tidak berubah.">
              <FormAksi
                aksi="gaji_atur"
                tombol="Simpan komponen"
                berhasil="Komponen gaji tersimpan"
                isian={[
                  { nama: "employeeId", label: "Karyawan", tipe: "pilih", wajib: true, lebar: "penuh", opsi: (emp ?? []).map((e) => ({ nilai: e.id as string, label: `${e.nama}${e.jabatan ? ` · ${e.jabatan}` : ""}` })) },
                  { nama: "gajiPokok", label: "Gaji pokok per bulan", tipe: "rupiah", wajib: true },
                  { nama: "tunjanganJabatan", label: "Tunjangan jabatan per bulan", tipe: "rupiah" },
                  { nama: "tunjanganSiteHarian", label: "Tunjangan site per hari", tipe: "rupiah" },
                  { nama: "tarifLemburJam", label: "Upah lembur per jam", tipe: "rupiah" },
                  { nama: "uangSppdHarian", label: "Uang perjalanan dinas per hari", tipe: "rupiah" },
                ]}
              />
            </Bagian>
          )}
        </div>
      )}
    </>
  );
}
