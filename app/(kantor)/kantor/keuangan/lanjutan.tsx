import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Angka, Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { UnggahBerkas } from "@/components/kantor/unggah-berkas";
import { TombolUnduh } from "@/components/kantor/unduh";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import type { konteksKantor } from "@/lib/server/kantor";
import type { JenisKas } from "@/lib/kas";
import { muatPerkiraanKas } from "@/lib/server/kas";
import { muatArusKas } from "@/lib/server/keuangan-lanjutan";

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;
type R = Record<string, unknown>;
const rel = (v: unknown) => ((Array.isArray(v) ? v[0] : v) ?? null) as R | null;

const LABEL_KAS: [Exclude<JenisKas, "tagihan">, string][] = [["hutang", "Tagihan vendor"], ["gaji", "Gaji dan BPJS"], ["hak", "THR dan kompensasi"], ["pajak", "Pajak"]];
const namaBulanKas = (b: string) => new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${b}-01T00:00:00Z`));

export async function ArusKasHalaman({ ctx, saldo }: { ctx: Ctx; saldo?: string }) {
  const ketik = saldo?.replace(/[^\d-]/g, "");
  const [a, k] = await Promise.all([muatArusKas(ctx.sb), muatPerkiraanKas(ctx.admin, ketik ? Number(ketik) : null)]);
  const maks = Math.max(1, ...a.realisasi.flatMap((r) => [r.masuk, r.keluar]));
  const kurang = k.bulan.find((b) => b.akhir < 0) ?? null;
  return (
    <>
      <Kepala
        judul="Arus kas"
        keterangan="Perkiraan tiga bulan ke depan dan uang yang benar-benar masuk dan keluar selama enam bulan terakhir."
        aksi={<TombolUnduh href={`/api/kantor/ekspor/arus_kas${ketik ? `?saldo=${ketik}` : ""}`} label="Arus kas" />}
        angka={
          <>
          <Angka label="Arus bersih 6 bulan" nilai={formatRupiahRingkas(a.saldoBersih6Bulan)} nada={a.saldoBersih6Bulan < 0 ? "bahaya" : "baik"} ikon="uang" />
          <Angka label="Piutang belum lunas" nilai={formatRupiahRingkas(a.piutangTerbuka)} ikon="uang" />
          <Angka label="Hutang vendor terbuka" nilai={formatRupiahRingkas(a.hutangTerbuka)} ikon="uang" />
          <Angka label="Rata-rata payroll" nilai={formatRupiahRingkas(a.payrollRata)} ket="Dari 3 periode terakhir" ikon="uang" />
          </>
        }
      />
      <div className="space-y-5">
        <Bagian judul="Perkiraan kas tiga bulan" keterangan="Dari tagihan klien, tagihan vendor, gaji, THR, dan pajak yang sudah diketahui. Tagihan yang lewat tempo dihitung masuk bulan ini. Pekerjaan yang belum ditagih belum ikut.">
          <form className="mb-5 flex flex-wrap items-end gap-3">
            <input type="hidden" name="tab" value="arus" />
            <label className="space-y-1 text-label text-teks-2">
              <span className="block">Uang di bank dan kas sekarang (Rp)</span>
              <input name="saldo" inputMode="numeric" defaultValue={k.sumberSaldo === "kosong" ? "" : k.saldo.toLocaleString("id-ID")} className="h-10 w-56 rounded-lg border border-garis bg-kartu px-3 text-isi tabular-nums focus:border-aksen focus:outline-none" />
            </label>
            <button className="tombol tombol-kedua !min-h-10 !px-3.5 text-label">Hitung</button>
            <p className="basis-full text-[12px] text-samar">
              {k.sumberSaldo === "buku" ? "Diambil dari pembukuan. Ganti bila berbeda dengan saldo bank Anda." : k.sumberSaldo === "ketik" ? "Memakai angka yang Anda ketik. Tidak disimpan." : "Pembukuan belum dimulai, jadi hitungan mulai dari nol. Ketik saldo bank Anda."}
            </p>
          </form>
          {kurang && (
            <p role="alert" className="mb-5 rounded-xl bg-lembut-bahaya px-4 py-3 text-label text-teks">
              Kas diperkirakan kurang {formatRupiah(-kurang.akhir)} di akhir {namaBulanKas(kurang.bulan)}. Percepat penagihan atau atur ulang jadwal bayar vendor.
            </p>
          )}
          <div className="grid gap-x-10 gap-y-8 lg:grid-cols-3">
            {k.bulan.map((b) => (
              <section key={b.bulan} aria-label={namaBulanKas(b.bulan)} data-kas={b.bulan}>
                <h3 className="text-isi-lg font-semibold text-teks">{namaBulanKas(b.bulan)}</h3>
                <dl className="mt-2 text-label">
                  {([["Saldo awal", b.awal], ["Tagihan klien masuk", b.per.tagihan], ...LABEL_KAS.map(([j, l]) => [l, -b.per[j]])] as [string, number][]).map(([l, v]) => (
                    <div key={l} className="flex justify-between gap-4 border-b border-garis py-2">
                      <dt className="text-teks-2">{l}</dt>
                      <dd className="text-teks tabular-nums">{v === 0 ? "–" : formatRupiah(v)}</dd>
                    </div>
                  ))}
                  <div className="flex justify-between gap-4 py-2 font-semibold">
                    <dt className="text-teks">Saldo akhir</dt>
                    <dd className={`tabular-nums ${b.akhir < 0 ? "text-bahaya" : "text-teks"}`}>{formatRupiah(b.akhir)}</dd>
                  </div>
                </dl>
                {b.butir.length > 0 && (
                  <details className="text-label">
                    <summary className="min-h-9 cursor-pointer py-1.5 font-medium text-aksen">Rincian ({b.butir.length})</summary>
                    <ul className="mt-1 space-y-2">
                      {b.butir.map((x, i) => (
                        <li key={i} className="flex justify-between gap-4">
                          <span className="min-w-0 text-teks-2">
                            {x.label}
                            <span className="block text-[12px] text-samar">{x.tanggal < k.hariIni ? "Lewat tempo, " : ""}{formatTanggalPendek(x.tanggal)}{x.perkiraan ? ", perkiraan" : ""}</span>
                          </span>
                          <span className={`shrink-0 tabular-nums ${x.jenis === "tagihan" ? "text-baik" : "text-teks"}`}>{formatRupiah(x.jenis === "tagihan" ? x.nilai : -x.nilai)}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </section>
            ))}
          </div>
          {k.draf.jumlah > 0 && <p className="mt-5 text-label text-samar">{k.draf.jumlah} invoice masih draf ({formatRupiah(k.draf.nilai)}) dan belum dihitung.</p>}
        </Bagian>

        {k.minggu.some((r) => r.butir.length) && <Bagian judul="Perkiraan per minggu" keterangan="Hanya minggu yang ada uang masuk atau keluar.">
          <Tabel kepala={["Minggu", "Masuk", "Keluar", "Saldo"]} kanan={[1, 2, 3]} ringkas={3}>
            {k.minggu.filter((r) => r.butir.length).map((r) => (
              <tr key={r.awal}>
                <Sel>{formatTanggalPendek(r.awal, false)} sampai {formatTanggalPendek(r.sampai, false)}</Sel>
                <Sel kanan>{formatRupiah(r.masuk)}</Sel>
                <Sel kanan>{formatRupiah(r.keluar)}</Sel>
                <Sel kanan><span className={r.akhir < 0 ? "font-medium text-bahaya" : ""}>{formatRupiah(r.akhir)}</span></Sel>
              </tr>
            ))}
          </Tabel>
        </Bagian>}

        <Bagian judul="Realisasi per bulan" keterangan="Dari mutasi bank yang sudah diunggah.">
          <Tabel kepala={["Bulan", "Masuk", "Keluar", "Bersih", ""]} kanan={[1, 2, 3]} ringkas={3}>
            {a.realisasi.map((r) => (
              <tr key={r.awal}>
                <Sel>{r.label}</Sel>
                <Sel kanan>{formatRupiah(r.masuk)}</Sel>
                <Sel kanan>{formatRupiah(r.keluar)}</Sel>
                <Sel kanan>
                  <span className={r.masuk - r.keluar < 0 ? "text-bahaya" : "text-baik"}>{formatRupiah(r.masuk - r.keluar)}</span>
                </Sel>
                <Sel lebar="sm:w-48">
                  <Batang masuk={r.masuk} keluar={r.keluar} maks={maks} />
                </Sel>
              </tr>
            ))}
          </Tabel>
        </Bagian>
      </div>
    </>
  );
}

function Batang({ masuk, keluar, maks }: { masuk: number; keluar: number; maks: number }) {
  return (
    <div className="space-y-1" aria-hidden>
      <div className="h-1.5 rounded-[2px] bg-baik/80" style={{ width: `${(masuk / maks) * 100}%` }} />
      <div className="h-1.5 rounded-[2px] bg-bahaya/70" style={{ width: `${(keluar / maks) * 100}%` }} />
    </div>
  );
}

// ===================================================================== JAMINAN

export const LABEL_JAMINAN: Record<string, string> = {
  jaminan_penawaran: "Jaminan penawaran",
  jaminan_pelaksanaan: "Jaminan pelaksanaan",
  jaminan_uang_muka: "Jaminan uang muka",
  jaminan_pemeliharaan: "Jaminan pemeliharaan",
  asuransi_car: "Asuransi CAR",
  asuransi_alat: "Asuransi alat",
  asuransi_kecelakaan: "Asuransi kecelakaan kerja",
  lainnya: "Lainnya",
};

export async function Jaminan({ ctx }: { ctx: Ctx }) {
  const hari = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const sebulan = new Date(Date.now() + 7 * 3_600_000 + 30 * 86_400_000).toISOString().slice(0, 10);
  const [{ data }, { data: proyek }] = await Promise.all([
    ctx.sb.from("guarantees").select("id, jenis, nomor, penerbit, project_id, nilai, premi, mulai, sampai, file_url, status, projects(kode)").order("sampai"),
    ctx.sb.from("projects").select("id, kode, nama").neq("status", "selesai").order("kode"),
  ]);
  const rows = (data ?? []) as R[];
  const aktif = rows.filter((r) => r.status === "aktif");
  return (
    <>
      <Kepala
        judul="Jaminan dan asuransi"
        keterangan="Bank garansi dan polis proyek. Finance diingatkan otomatis 30 hari sebelum berakhir."
        aksi={<TombolUnduh href="/api/kantor/ekspor/jaminan" />}
        angka={
          <>
          <Angka label="Jaminan aktif" nilai={aktif.length} ikon="pengajuan" />
          <Angka label="Nilai dijamin" nilai={formatRupiahRingkas(aktif.reduce((s, r) => s + Number(r.nilai), 0))} ikon="uang" />
          <Angka label="Berakhir ≤ 30 hari" nilai={aktif.filter((r) => String(r.sampai) <= sebulan).length} nada={aktif.some((r) => String(r.sampai) <= sebulan) ? "peringatan" : "baik"} />
          </>
        }
      />
      <div className="space-y-5">
        <Bagian rapat>
          <div className="px-5">
            {rows.length === 0 ? (
              <div className="py-5">
                <Kosong>Belum ada jaminan atau polis.</Kosong>
              </div>
            ) : (
              <Tabel kepala={["Jaminan", "Proyek", "Nilai", "Berlaku", "Status", ""]} kanan={[2]}>
                {rows.map((r) => {
                  const habis = String(r.sampai) < hari;
                  const segera = !habis && String(r.sampai) <= sebulan;
                  return (
                    <tr key={r.id as string}>
                      <Sel>
                        {LABEL_JAMINAN[r.jenis as string] ?? String(r.jenis)}
                        <Sub>
                          {r.nomor as string} · {r.penerbit as string}
                        </Sub>
                      </Sel>
                      <Sel>{(rel(r.projects)?.kode as string) ?? "–"}</Sel>
                      <Sel kanan>
                        {formatRupiah(Number(r.nilai))}
                        {Number(r.premi) ? <Sub>Premi {formatRupiah(Number(r.premi))}</Sub> : null}
                      </Sel>
                      <Sel>
                        {formatTanggalPendek(r.mulai as string)} – <span className={r.status === "aktif" && habis ? "text-bahaya" : r.status === "aktif" && segera ? "text-peringatan" : ""}>{formatTanggalPendek(r.sampai as string)}</span>
                      </Sel>
                      <Sel>
                        <Lencana nada={r.status === "aktif" ? (habis ? "bahaya" : "baik") : r.status === "diklaim" ? "peringatan" : "netral"}>
                          {r.status === "aktif" ? (habis ? "Habis" : "Aktif") : r.status === "diklaim" ? "Diklaim" : "Dikembalikan"}
                        </Lencana>
                      </Sel>
                      <Sel>
                        <div className="flex flex-wrap justify-end gap-2">
                          {r.file_url ? (
                            <a href={`/api/kantor/berkas?path=${encodeURIComponent(r.file_url as string)}`} target="_blank" rel="noreferrer" className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                              Lihat berkas
                            </a>
                          ) : (
                            <UnggahBerkas tetap={{ tujuan: "jaminan", id: r.id as string }} label="Unggah salinan" />
                          )}
                          {r.status === "aktif" && (
                            <>
                              <TombolAksi aksi="jaminan_status" payload={{ id: r.id as string, status: "dikembalikan" }} label="Dikembalikan" varian="kedua" />
                              <TombolAksi aksi="jaminan_status" payload={{ id: r.id as string, status: "diklaim" }} label="Diklaim" varian="bahaya" tahan />
                            </>
                          )}
                          {bolehKelola(ctx, "jaminan") && <Kelola jenis="jaminan" id={r.id as string} />}
                        </div>
                      </Sel>
                    </tr>
                  );
                })}
              </Tabel>
            )}
          </div>
          <div className="p-5">
            <FormAksi
              aksi="jaminan_buat"
              bisaTutup="Tambah jaminan / polis"
              tombol="Simpan"
              berhasil="Jaminan dicatat"
              isian={[
                { nama: "jenis", label: "Jenis", tipe: "pilih", wajib: true, bawaan: "jaminan_pelaksanaan", opsi: Object.entries(LABEL_JAMINAN).map(([nilai, label]) => ({ nilai, label })) },
                { nama: "projectId", label: "Proyek", tipe: "pilih", kosongNull: true, opsi: [{ nilai: "", label: "Tidak terkait proyek" }, ...(proyek ?? []).map((p) => ({ nilai: p.id as string, label: `${p.kode} · ${p.nama}` }))] },
                { nama: "nomor", label: "Nomor jaminan / polis", wajib: true },
                { nama: "penerbit", label: "Bank / asuransi penerbit", wajib: true },
                { nama: "nilai", label: "Nilai jaminan / pertanggungan (Rp)", tipe: "rupiah", wajib: true },
                { nama: "premi", label: "Premi / biaya (Rp)", tipe: "rupiah" },
                { nama: "mulai", label: "Berlaku mulai", tipe: "tanggal", wajib: true },
                { nama: "sampai", label: "Berlaku sampai", tipe: "tanggal", wajib: true },
              ]}
            />
          </div>
        </Bagian>
      </div>
    </>
  );
}

// ===================================================================== NOMOR SURAT

export const KODE_SURAT = [
  { nilai: "SK", label: "SK · Surat keputusan" },
  { nilai: "SP", label: "SP · Surat penawaran / pengantar" },
  { nilai: "SU", label: "SU · Surat undangan" },
  { nilai: "ST", label: "ST · Surat tugas" },
  { nilai: "SPK", label: "SPK · Surat perintah kerja" },
  { nilai: "SKET", label: "SKET · Surat keterangan" },
  { nilai: "UM", label: "UM · Surat umum" },
];

export async function NomorSurat({ ctx }: { ctx: Ctx }) {
  const tahun = Number(new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 4));
  const [{ data }, { data: proyek }] = await Promise.all([
    // batas-ok: riwayat nomor surat terbaru
    ctx.sb.from("letter_numbers").select("id, nomor, kode, tanggal, perihal, tujuan, project_id, dibuat_oleh, projects(kode)").order("created_at", { ascending: false }).limit(100),
    ctx.sb.from("projects").select("id, kode, nama").neq("status", "selesai").order("kode"),
  ]);
  const { data: emp } = await ctx.admin.from("employees").select("id, nama");
  const nama = new Map((emp ?? []).map((e) => [e.id as string, e.nama as string]));
  return (
    <Bagian judul="Penomoran surat keluar" keterangan={`Nomor urut otomatis per kode per tahun, format 001/MEP/KODE/bulan romawi/${tahun}. Nomor yang sudah diambil tidak bisa dipakai dua kali.`}>
      <FormAksi
        aksi="surat_nomor"
        bisaTutup="Ambil nomor surat"
        tombol="Ambil nomor"
        berhasil="Nomor surat dibuat"
        isian={[
          { nama: "kode", label: "Kode surat", tipe: "pilih", wajib: true, bawaan: "UM", opsi: KODE_SURAT },
          { nama: "tanggal", label: "Tanggal surat", tipe: "tanggal", kosongNull: true },
          { nama: "perihal", label: "Perihal", wajib: true, lebar: "penuh" },
          { nama: "tujuan", label: "Ditujukan kepada", wajib: true },
          { nama: "projectId", label: "Proyek", tipe: "pilih", kosongNull: true, opsi: [{ nilai: "", label: "Tidak terkait proyek" }, ...(proyek ?? []).map((p) => ({ nilai: p.id as string, label: `${p.kode} · ${p.nama}` }))] },
        ]}
      />
      <div className="mt-4">
        {(data ?? []).length === 0 ? (
          <Kosong>Belum ada nomor surat.</Kosong>
        ) : (
          <Tabel kepala={["Nomor", "Tanggal", "Perihal", "Tujuan", "Dibuat", ""]}>
            {((data ?? []) as R[]).map((s) => (
              <tr key={s.id as string}>
                <Sel>
                  <span className="font-mono text-[13px]">{s.nomor as string}</span>
                </Sel>
                <Sel>{formatTanggalPendek(s.tanggal as string)}</Sel>
                <Sel>
                  {s.perihal as string}
                  {rel(s.projects)?.kode ? <Sub>{rel(s.projects)!.kode as string}</Sub> : null}
                </Sel>
                <Sel>{s.tujuan as string}</Sel>
                <Sel>{nama.get(s.dibuat_oleh as string) ?? "–"}</Sel>
                <Sel kanan>{bolehKelola(ctx, "nomor_surat") && <Kelola jenis="nomor_surat" id={s.id as string} />}</Sel>
              </tr>
            ))}
          </Tabel>
        )}
      </div>
    </Bagian>
  );
}
