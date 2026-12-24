import Link from "next/link";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Bagian, Kosong, Lencana, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import { bulanBayarThr, HARI_RAYA } from "@/lib/hak-kerja";
import { konteksKantor } from "@/lib/server/kantor";
import { muatHak, type HakTercatat } from "@/lib/server/hak-kerja";

const n = (v: unknown) => Number(v ?? 0);
const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const namaBulan = (b: string) => `${NAMA_BULAN[Number(b.slice(5, 7)) - 1]} ${b.slice(0, 4)}`;
const angka = (x: number) => x.toLocaleString("id-ID", { maximumFractionDigits: 1 });
const ISIAN = "h-10 rounded-lg border border-garis bg-kartu px-3 text-isi focus:border-aksen focus:outline-none";

export async function TabHak({ atur, raya, bayar }: { atur: boolean; raya?: string; bayar?: string }) {
  const ctx = await konteksKantor();
  const sah = raya && /^20\d{2}-\d{2}-\d{2}$/.test(raya) && !Number.isNaN(Date.parse(`${raya}T00:00:00Z`)) ? raya : null;
  const kini = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
  const hariRaya = sah ?? HARI_RAYA.find((h) => h.tanggal >= kini)?.tanggal ?? null;
  const [h, { data: awal }] = await Promise.all([muatHak(ctx.admin, hariRaya), ctx.sb.from("gaji_awal").select("*").order("tahun", { ascending: false })]);
  const bulanThr = bayar && /^20\d{2}-(0[1-9]|1[0-2])$/.test(bayar) ? bayar : hariRaya ? bulanBayarThr(hariRaya) : kini.slice(0, 7);
  const thrTerkunci = h.kunci.has(`${bulanThr}-01`);
  const siap = h.thr.filter((t) => !t.alasan && !t.tercatat);
  const nama = new Map(h.karyawan.map((e) => [e.id, String(e.nama)]));
  const opsi = h.karyawan.filter((e) => e.aktif).map((e) => ({ nilai: String(e.id), label: String(e.nama) }));
  const tahunIni = Number(kini.slice(0, 4));
  const bulan = NAMA_BULAN.slice(0, 11).map((l, i) => ({ nilai: String(i + 1), label: l }));

  const status = (t: HakTercatat) => (
    <span className="inline-flex flex-wrap items-center justify-end gap-2">
      <Lencana nada="baik">{`Payroll ${namaBulan(t.bulan)}`}</Lencana>
      {atur && !t.terkunci && <TombolAksi aksi="hak_batal" payload={{ id: t.id }} label="Batalkan" varian="bahaya" tahan />}
    </span>
  );
  const isiTanggal = (id: string) => (
    <Link prefetch={false} href={`/kantor/tim/${id}`} className="text-label font-medium text-aksen hover:underline">
      Isi tanggal
    </Link>
  );

  return (
    <div className="space-y-5">
      <Bagian judul="Kontrak dan uang kompensasi" keterangan="Karyawan kontrak dan harian berhak atas kompensasi saat kontraknya berakhir, juga saat diperpanjang: satu bulan upah untuk tiap 12 bulan kerja, dihitung sebanding." rapat={h.kontrak.length > 0}>
        {h.kontrak.length === 0 ? (
          <Kosong>Belum ada karyawan kontrak dengan tanggal berakhir. Tanggalnya diisi di halaman Karyawan.</Kosong>
        ) : (
          <div className="px-5">
            <Tabel kepala={["Karyawan", "Kontrak", "Masa kerja", "Kompensasi", ""]} kanan={[2, 3, 4]} ringkas={3}>
              {h.kontrak.map((k) => (
                <tr key={k.id}>
                  <Sel>
                    <Link prefetch={false} href={`/kantor/tim/${k.id}`} className="font-medium text-teks hover:text-aksen hover:underline">{k.nama}</Link>
                    <Sub>{k.status === "pkwt" ? "PKWT" : "Harian"}</Sub>
                  </Sel>
                  <Sel>
                    {k.mulai ? `${formatTanggalPendek(k.mulai)} sampai ` : "Sampai "}{formatTanggalPendek(k.sampai)}
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      {k.sisa < 0 ? <Lencana nada="bahaya">Sudah berakhir</Lencana> : k.sisa <= 30 ? <Lencana nada="peringatan">{k.sisa === 0 ? "Berakhir hari ini" : `${k.sisa} hari lagi`}</Lencana> : null}
                      {k.lebihLimaTahun && <Lencana nada="bahaya">Lebih dari 5 tahun</Lencana>}
                    </span>
                  </Sel>
                  <Sel kanan>{k.masa ? `${angka(k.masa)} bulan` : "–"}</Sel>
                  <Sel kanan>
                    {k.tercatat ? formatRupiah(k.tercatat.nominal) : k.nominal ? formatRupiah(k.nominal) : "–"}
                    {!k.tercatat && k.upah > 0 && <Sub>upah sebulan {formatRupiah(k.upah)}</Sub>}
                  </Sel>
                  <Sel kanan>
                    {k.tercatat
                      ? status(k.tercatat)
                      : !k.mulai
                        ? isiTanggal(k.id)
                        : k.nominal <= 0
                          ? <span className="text-label text-samar">{k.masa ? "Upah belum tercatat" : "Belum satu bulan"}</span>
                          : h.kunci.has(`${k.bulan}-01`)
                            ? <span className="text-label text-samar">Payroll {namaBulan(k.bulan)} sudah dikunci</span>
                            : atur && k.sisa <= 45 && <TombolAksi aksi="hak_kompensasi" payload={{ employeeId: k.id, bulan: k.bulan }} label={`Masukkan ke ${namaBulan(k.bulan)}`} tahan />}
                  </Sel>
                </tr>
              ))}
            </Tabel>
          </div>
        )}
      </Bagian>

      <Bagian judul="Tunjangan Hari Raya" keterangan="Dibayar paling lambat 7 hari sebelum hari raya. Masa kerja 12 bulan atau lebih mendapat satu bulan upah, di bawahnya sebanding. Upah pekerja harian memakai rata-rata bulanannya.">
        <form className="mb-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="tab" value="hak" />
          <label className="space-y-1 text-label text-teks-2">
            <span className="block">Tanggal hari raya</span>
            <input type="date" name="raya" required defaultValue={hariRaya ?? ""} className={ISIAN} />
          </label>
          <label className="space-y-1 text-label text-teks-2">
            <span className="block">Dibayar bersama gaji</span>
            <input type="month" name="bayar" defaultValue={bulanThr} className={ISIAN} />
          </label>
          <button className="tombol tombol-kedua !min-h-10 !px-3.5 text-label">Hitung</button>
        </form>
        {!hariRaya ? (
          <Kosong>Isi tanggal hari raya dari pengumuman pemerintah.</Kosong>
        ) : (
          <>
            {thrTerkunci && <p className="mb-3 text-label text-bahaya">Payroll {namaBulan(bulanThr)} sudah dikunci. Pilih bulan lain.</p>}
            <Tabel kepala={["Karyawan", "Mulai bekerja", "Upah sebulan", "THR", ""]} kanan={[2, 3, 4]} ringkas={3}>
              {h.thr.map((t) => (
                <tr key={t.id}>
                  <Sel><span className="font-medium">{t.nama}</span></Sel>
                  <Sel>
                    {t.mulai ? formatTanggalPendek(t.mulai) : "–"}
                    {t.mulai && t.masa > 0 && <Sub>{t.masa >= 12 ? "12 bulan atau lebih" : `${t.masa} bulan`}</Sub>}
                  </Sel>
                  <Sel kanan>{t.upah ? formatRupiah(t.upah) : "–"}</Sel>
                  <Sel kanan>{t.tercatat ? formatRupiah(t.tercatat.nominal) : t.alasan ? "–" : formatRupiah(t.nominal)}</Sel>
                  <Sel kanan>
                    {t.tercatat ? status(t.tercatat) : !t.mulai ? isiTanggal(t.id) : t.alasan ? <span className="text-label text-samar">{t.alasan}</span> : atur && !thrTerkunci && <TombolAksi aksi="hak_thr" payload={{ employeeId: t.id, hariRaya, bulan: bulanThr }} label="Masukkan" tahan />}
                  </Sel>
                </tr>
              ))}
            </Tabel>
            {atur && !thrTerkunci && siap.length > 1 && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <TombolAksi aksi="hak_thr" payload={{ hariRaya, bulan: bulanThr }} label={`Masukkan semua ke ${namaBulan(bulanThr)}`} varian="utama" tahan />
                <span className="text-label text-samar">{siap.length} orang, {formatRupiah(siap.reduce((s, t) => s + t.nominal, 0))}</span>
              </div>
            )}
          </>
        )}
      </Bagian>

      <Bagian judul="Gaji sebelum memakai panel" keterangan="Untuk karyawan yang sudah digaji di tahun ini sebelum payroll dicatat di sini. Tanpa ini, pajak bulan Desember tidak bisa dihitung setahun. Isi jumlah seluruh bulannya, bukan per bulan.">
        {(awal ?? []).length > 0 && (
          <div className="mb-5">
            <Tabel kepala={["Karyawan", "Bulan", "Penghasilan", "PPh 21 dipotong", ""]} kanan={[2, 3, 4]} ringkas={2}>
              {(awal ?? []).map((a) => (
                <tr key={`${a.employee_id}-${a.tahun}`}>
                  <Sel>{nama.get(a.employee_id) ?? "Karyawan"}</Sel>
                  <Sel>{NAMA_BULAN[n(a.mulai_bulan) - 1]} sampai {NAMA_BULAN[n(a.sampai_bulan) - 1]} {n(a.tahun)}</Sel>
                  <Sel kanan>{formatRupiah(n(a.gaji) + n(a.lain) + n(a.bonus) + n(a.asuransi))}</Sel>
                  <Sel kanan>{formatRupiah(n(a.pajak))}</Sel>
                  <Sel kanan>{atur && <TombolAksi aksi="gaji_awal_hapus" payload={{ employeeId: a.employee_id, tahun: n(a.tahun) }} label="Hapus" varian="bahaya" tahan />}</Sel>
                </tr>
              ))}
            </Tabel>
          </div>
        )}
        {atur ? (
          <FormAksi
            aksi="gaji_awal_simpan"
            tombol="Simpan"
            bisaTutup="Isi gaji sebelum panel"
            langkah={[
              { judul: "Karyawan dan bulan", isian: ["employeeId", "tahun", "mulaiBulan", "sampaiBulan"] },
              { judul: "Penghasilan", isian: ["gaji", "lain", "bonus", "asuransi"] },
              { judul: "Potongan", isian: ["iuran", "pajak"] },
            ]}
            berhasil="Tersimpan. Rekap ulang bulan terakhirnya agar pajaknya ikut berubah"
            isian={[
              { nama: "employeeId", label: "Karyawan", tipe: "pilih", wajib: true, opsi },
              { nama: "tahun", label: "Tahun", tipe: "pilih", wajib: true, bawaan: String(tahunIni), opsi: [tahunIni, tahunIni - 1].map((t) => ({ nilai: String(t), label: String(t) })) },
              { nama: "mulaiBulan", label: "Dari bulan", tipe: "pilih", wajib: true, bawaan: "1", opsi: bulan },
              { nama: "sampaiBulan", label: "Sampai bulan", tipe: "pilih", wajib: true, opsi: bulan },
              { nama: "gaji", label: "Gaji pokok", tipe: "rupiah", wajib: true },
              { nama: "lain", label: "Tunjangan, makan, transport, lembur", tipe: "rupiah" },
              { nama: "bonus", label: "Bonus dan THR", tipe: "rupiah" },
              { nama: "asuransi", label: "BPJS Kesehatan, JKK, JKM dibayar kantor", tipe: "rupiah" },
              { nama: "iuran", label: "Iuran JHT dan JP dari gaji", tipe: "rupiah" },
              { nama: "pajak", label: "PPh 21 yang sudah dipotong", tipe: "rupiah" },
            ]}
          />
        ) : (
          (awal ?? []).length === 0 && <Kosong>Belum ada catatan. Diisi oleh HR.</Kosong>
        )}
      </Bagian>
    </div>
  );
}
