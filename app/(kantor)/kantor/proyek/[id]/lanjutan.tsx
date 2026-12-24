import { BATAS_HAMPIR } from "@/lib/anggaran";
import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Angka, Bagian, Kosong, Lencana, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { UnggahBerkas } from "@/components/kantor/unggah-berkas";
import { TombolUnduh } from "@/components/kantor/unduh";
import { formatPersen, formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { KATEGORI_BIAYA, LABEL_KATEGORI, kurvaS, muatBiayaProyek, realisasiJadwal, rencanaPada, type Tugas } from "@/lib/server/biaya-proyek";
import type { konteksKantor } from "@/lib/server/kantor";

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;
type R = Record<string, unknown>;

const hariIniWib = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
const pct = (v: number) => formatPersen(v, v < 10 ? 1 : 0);

// ===================================================================== JADWAL

export async function Jadwal({ ctx, id, siteIds, kelola, isiLapangan }: { ctx: Ctx; id: string; siteIds: string[]; kelola: boolean; isiLapangan: boolean }) {
  const [{ data: t }, { data: lap }] = await Promise.all([
    ctx.sb.from("project_tasks").select("id, nama, mulai, selesai, bobot, progres, urutan").eq("project_id", id).order("urutan").order("mulai"),
    ctx.sb.from("daily_reports").select("tanggal, site_id, progres_persen").in("site_id", siteIds).eq("status", "diterima"),
  ]);
  const tugas = ((t ?? []) as R[]).map((x) => ({ id: x.id, nama: x.nama, mulai: x.mulai, selesai: x.selesai, bobot: Number(x.bobot), progres: Number(x.progres), urutan: Number(x.urutan) })) as Tugas[];
  const hari = hariIniWib();
  const rencana = rencanaPada(tugas, hari);
  const real = realisasiJadwal(tugas);
  const deviasi = real - rencana;
  const titik = kurvaS(tugas, ((lap ?? []) as R[]).map((l) => ({ tanggal: l.tanggal as string, site_id: l.site_id as string, progres: Number(l.progres_persen) })), hari);
  const terlambat = tugas.filter((x) => x.selesai < hari && x.progres < 100);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Angka label="Rencana s.d. hari ini" nilai={pct(rencana)} ikon="proyek" />
        <Angka label="Realisasi (bobot pekerjaan)" nilai={pct(real)} nada={deviasi < -5 ? "bahaya" : deviasi < 0 ? "peringatan" : "baik"} ikon="proyek" />
        <Angka label="Deviasi" nilai={formatPersen(deviasi, 1, true)} ket={deviasi < 0 ? "Di belakang rencana" : "Sesuai atau di depan rencana"} nada={deviasi < -5 ? "bahaya" : deviasi < 0 ? "peringatan" : "baik"} />
        <Angka label="Pekerjaan lewat jadwal" nilai={terlambat.length} nada={terlambat.length ? "bahaya" : "baik"} />
      </div>

      <Bagian judul="Kurva S" keterangan="Garis biru: rencana kumulatif dari bobot dan durasi pekerjaan. Garis hijau: realisasi dari laporan harian yang diterima (rata-rata progres terakhir tiap site).">
        {titik.length ? <GrafikKurvaS titik={titik} hariIni={hari} /> : <Kosong>Isi jadwal pekerjaan di bawah untuk menampilkan kurva S.</Kosong>}
      </Bagian>

      <Bagian
        judul="Jadwal pekerjaan (Gantt)"
        keterangan="Bobot dipakai untuk kurva S dan realisasi tertimbang. Progres per pekerjaan diperbarui PM atau site lead."
        aksi={tugas.length ? <TombolUnduh href={`/api/kantor/ekspor/jadwal?proyek=${id}`} label="Excel" /> : null}
      >
        {tugas.length ? <Gantt tugas={tugas} hariIni={hari} /> : <Kosong>Belum ada pekerjaan terjadwal.</Kosong>}
        {tugas.length > 0 && (
          <div className="mt-4">
            <Tabel kepala={["Pekerjaan", "Jadwal", "Bobot", "Progres", ""]} kanan={[2, 3]}>
              {tugas.map((x) => (
                <tr key={x.id}>
                  <Sel>
                    {x.nama}
                    {x.selesai < hari && x.progres < 100 && <Sub>Lewat target {formatTanggalPendek(x.selesai)}</Sub>}
                  </Sel>
                  <Sel>
                    {formatTanggalPendek(x.mulai)} – {formatTanggalPendek(x.selesai)}
                  </Sel>
                  <Sel kanan>{x.bobot}</Sel>
                  <Sel kanan>
                    <Lencana nada={x.progres >= 100 ? "baik" : x.selesai < hari ? "bahaya" : "aksen"}>{x.progres}%</Lencana>
                  </Sel>
                  <Sel>
                    <div className="flex flex-wrap justify-end gap-2">
                      {isiLapangan && (
                        <FormAksi
                          aksi="jadwal_progres"
                          tetap={{ id: x.id }}
                          bisaTutup="Progres"
                          tombol="Simpan"
                          berhasil="Progres tersimpan"
                          isian={[{ nama: "progres", label: "Progres (%)", tipe: "angka", wajib: true, bawaan: String(x.progres) }]}
                        />
                      )}
                      {kelola && (
                        <FormAksi
                          aksi="jadwal_simpan"
                          tetap={{ id: x.id, projectId: id }}
                          bisaTutup="Ubah"
                          tombol="Simpan"
                          berhasil="Pekerjaan diperbarui"
                          isian={isianTugas(x)}
                        />
                      )}
                      {kelola && <TombolAksi aksi="jadwal_hapus" payload={{ id: x.id }} label="Hapus" varian="bahaya" tahan />}
                    </div>
                  </Sel>
                </tr>
              ))}
            </Tabel>
          </div>
        )}
        {kelola && (
          <div className="mt-4">
            <FormAksi aksi="jadwal_simpan" tetap={{ projectId: id }} bisaTutup="Tambah pekerjaan" tombol="Tambah" berhasil="Pekerjaan ditambahkan" isian={isianTugas()} />
          </div>
        )}
      </Bagian>
    </div>
  );
}

function isianTugas(x?: Tugas) {
  return [
    { nama: "nama", label: "Nama pekerjaan", wajib: true, bawaan: x?.nama ?? "", lebar: "penuh" as const },
    { nama: "mulai", label: "Mulai", tipe: "tanggal" as const, wajib: true, bawaan: x?.mulai ?? "" },
    { nama: "selesai", label: "Selesai", tipe: "tanggal" as const, wajib: true, bawaan: x?.selesai ?? "" },
    { nama: "bobot", label: "Bobot (1–100)", tipe: "angka" as const, wajib: true, bawaan: String(x?.bobot ?? 10), petunjuk: "Porsi pekerjaan terhadap total proyek." },
    { nama: "urutan", label: "Urutan tampil", tipe: "angka" as const, bawaan: String(x?.urutan ?? 0) },
  ];
}

const tMs = (s: string) => Date.parse(`${s}T00:00:00Z`);

function Gantt({ tugas, hariIni }: { tugas: Tugas[]; hariIni: string }) {
  const awal = tugas.reduce((m, x) => (x.mulai < m ? x.mulai : m), tugas[0].mulai);
  const akhir = tugas.reduce((m, x) => (x.selesai > m ? x.selesai : m), tugas[0].selesai);
  const a = tMs(awal);
  const span = Math.max(1, tMs(akhir) + 86_400_000 - a);
  const kiri = 190;
  const lebar = 760;
  const baris = 26;
  const tinggi = 28 + tugas.length * baris;
  const x = (s: string, tambah = 0) => kiri + ((tMs(s) + tambah - a) / span) * (lebar - kiri - 10);
  // tanda bulan
  const bulan: { x: number; label: string }[] = [];
  const d = new Date(a);
  d.setUTCDate(1);
  while (d.getTime() <= a + span) {
    const s = d.toISOString().slice(0, 10);
    if (tMs(s) >= a) bulan.push({ x: x(s), label: d.toLocaleDateString("id-ID", { month: "short", year: "2-digit", timeZone: "UTC" }) });
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  const xHari = hariIni >= awal && hariIni <= akhir ? x(hariIni) : null;
  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <svg viewBox={`0 0 ${lebar} ${tinggi}`} className="min-w-[640px] w-full" role="img" aria-label="Diagram Gantt jadwal pekerjaan">
        {bulan.map((b) => (
          <g key={b.x}>
            <line x1={b.x} x2={b.x} y1={18} y2={tinggi} stroke="var(--color-garis)" />
            <text x={b.x + 3} y={12} fontSize={10} fill="var(--color-samar)">
              {b.label}
            </text>
          </g>
        ))}
        {tugas.map((t, i) => {
          const y = 24 + i * baris;
          const x1 = x(t.mulai);
          const x2 = x(t.selesai, 86_400_000);
          const w = Math.max(3, x2 - x1);
          const telat = t.selesai < hariIni && t.progres < 100;
          return (
            <g key={t.id}>
              <text x={0} y={y + 13} fontSize={11} fill="var(--color-teks)">
                {t.nama.length > 30 ? `${t.nama.slice(0, 29)}…` : t.nama}
              </text>
              <rect x={x1} y={y + 3} width={w} height={14} rx={4} fill={telat ? "var(--color-lembut-bahaya)" : "var(--color-lembut)"} />
              <rect x={x1} y={y + 3} width={(w * t.progres) / 100} height={14} rx={4} fill={t.progres >= 100 ? "var(--color-grafik-nyata)" : telat ? "var(--color-bahaya)" : "var(--color-grafik-rencana)"} />
              <text x={x2 + 4} y={y + 14} fontSize={10} fill="var(--color-samar)">
                {t.progres}%
              </text>
            </g>
          );
        })}
        {xHari != null && (
          <g>
            <line x1={xHari} x2={xHari} y1={16} y2={tinggi} stroke="var(--color-grafik-kini)" strokeDasharray="3 3" />
            <text x={xHari + 3} y={tinggi - 2} fontSize={9} fill="var(--color-peringatan)">
              Hari ini
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

function GrafikKurvaS({ titik, hariIni }: { titik: { tanggal: string; rencana: number; realisasi: number | null }[]; hariIni: string }) {
  const W = 760;
  const H = 240;
  const pad = { l: 36, r: 12, t: 10, b: 26 };
  const n = titik.length;
  const x = (i: number) => pad.l + (n === 1 ? 0 : (i / (n - 1)) * (W - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - v / 100) * (H - pad.t - pad.b);
  const garis = (vals: (number | null)[]) =>
    vals
      .map((v, i) => (v == null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`))
      .filter(Boolean)
      .join(" ");
  const iHari = titik.findIndex((p) => p.tanggal >= hariIni);
  const langkahLabel = Math.max(1, Math.ceil(n / 8));
  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[560px] w-full" role="img" aria-label="Kurva S rencana dan realisasi">
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--color-garis)" />
            <text x={pad.l - 6} y={y(v) + 3} fontSize={10} textAnchor="end" fill="var(--color-samar)">
              {v}%
            </text>
          </g>
        ))}
        {titik.map((p, i) =>
          i % langkahLabel === 0 ? (
            <text key={p.tanggal} x={x(i)} y={H - 8} fontSize={10} textAnchor="middle" fill="var(--color-samar)">
              {formatTanggalPendek(p.tanggal)}
            </text>
          ) : null,
        )}
        {iHari > 0 && <line x1={x(iHari)} x2={x(iHari)} y1={pad.t} y2={H - pad.b} stroke="var(--color-grafik-kini)" strokeDasharray="3 3" />}
        <polyline points={garis(titik.map((p) => p.rencana))} fill="none" stroke="var(--color-grafik-rencana)" strokeWidth={2} />
        <polyline points={garis(titik.map((p) => p.realisasi))} fill="none" stroke="var(--color-grafik-nyata)" strokeWidth={2.5} />
      </svg>
      <div className="mt-2 flex gap-4 text-[12px] text-samar">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-grafik-rencana" /> Rencana
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-grafik-nyata" /> Realisasi
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 border-t border-dashed border-grafik-kini" /> Hari ini
        </span>
      </div>
    </div>
  );
}

// ===================================================================== BIAYA

export async function Biaya({ ctx, id, kelola }: { ctx: Ctx; id: string; kelola: boolean }) {
  const b = await muatBiayaProyek(ctx.admin, id); // akses proyek sudah dicek di halaman
  const serap = b.totalRab ? (b.totalReal / b.totalRab) * 100 : 0;
  const marginBerjalan = b.tertagih ? (b.labaBerjalan / b.tertagih) * 100 : 0;
  const marginRencana = b.nilaiKontrak ? (b.labaRencana / b.nilaiKontrak) * 100 : 0;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Angka label="RAB" nilai={formatRupiahRingkas(b.totalRab)} ket={!b.totalRab ? "Belum diisi" : b.nilaiKontrak ? `Rencana margin ${formatPersen(marginRencana)}` : undefined} ikon="uang" />
        <Angka label="Realisasi biaya" nilai={formatRupiahRingkas(b.totalReal)} ket={b.totalRab ? `${formatPersen(serap)} dari RAB` : "RAB belum diisi"} nada={serap > 100 ? "bahaya" : serap >= BATAS_HAMPIR ? "peringatan" : "netral"} ikon="uang" />
        <Angka label="Sudah ditagih" nilai={formatRupiahRingkas(b.tertagih)} ket={`Diterima ${formatRupiahRingkas(b.diterima)}`} ikon="uang" />
        <Angka label="Laba kotor berjalan" nilai={formatRupiahRingkas(b.labaBerjalan)} ket={b.tertagih ? `Margin ${formatPersen(marginBerjalan)} dari tagihan` : "Belum ada tagihan"} nada={b.labaBerjalan < 0 ? "bahaya" : "baik"} />
      </div>

      <Bagian
        judul="RAB vs realisasi"
        keterangan="Realisasi terkumpul otomatis dari PO disetujui, opname subkon, biaya site di payroll, dana operasional, reimburse, dan BBM kendaraan proyek."
        aksi={<TombolUnduh href={`/api/kantor/ekspor/biaya_proyek?proyek=${id}`} label="Excel" />}
      >
        <Tabel kepala={["Kategori", "RAB", "Realisasi", "Sisa", "Serapan"]} kanan={[1, 2, 3, 4]} ringkas={4}>
          {KATEGORI_BIAYA.filter((k) => b.rabPer[k] || b.realPer[k]).map((k) => {
            const s = b.rabPer[k] ? (b.realPer[k] / b.rabPer[k]) * 100 : null;
            return (
              <tr key={k}>
                <Sel>{LABEL_KATEGORI[k]}</Sel>
                <Sel kanan>{formatRupiah(b.rabPer[k])}</Sel>
                <Sel kanan>{formatRupiah(b.realPer[k])}</Sel>
                <Sel kanan>
                  <span className={b.rabPer[k] - b.realPer[k] < 0 ? "text-bahaya" : ""}>{formatRupiah(b.rabPer[k] - b.realPer[k])}</span>
                </Sel>
                <Sel kanan>{s == null ? <Lencana nada="peringatan">Tanpa RAB</Lencana> : <Lencana nada={s > 100 ? "bahaya" : s >= BATAS_HAMPIR ? "peringatan" : "baik"}>{s.toFixed(0)}%</Lencana>}</Sel>
              </tr>
            );
          })}
          <tr className="font-semibold">
            <Sel>Total</Sel>
            <Sel kanan>{formatRupiah(b.totalRab)}</Sel>
            <Sel kanan>{formatRupiah(b.totalReal)}</Sel>
            <Sel kanan>{formatRupiah(b.totalRab - b.totalReal)}</Sel>
            <Sel kanan>{b.totalRab ? `${serap.toFixed(0)}%` : "–"}</Sel>
          </tr>
        </Tabel>
      </Bagian>

      <Bagian judul="Laba rugi proyek" keterangan="Ringkasan sederhana: pendapatan = tagihan terbit (bukan draf); biaya = realisasi di atas.">
        <dl className="grid gap-x-8 gap-y-2 text-isi sm:grid-cols-2">
          {[
            ["Nilai kontrak", b.nilaiKontrak],
            ["Pendapatan ditagih", b.tertagih],
            ["Kas diterima", b.diterima],
            ["Biaya realisasi", -b.totalReal],
            ["Laba kotor berjalan", b.labaBerjalan],
            ["Proyeksi laba (kontrak − RAB)", b.labaRencana],
          ].map(([l, v]) => (
            <div key={l as string} className="flex justify-between border-b border-garis py-1.5">
              <dt className="text-teks-2">{l}</dt>
              <dd className={`tabular-nums ${Number(v) < 0 ? "text-bahaya" : "text-teks"}`}>{formatRupiah(Number(v))}</dd>
            </div>
          ))}
        </dl>
      </Bagian>

      <Bagian judul="Butir RAB" keterangan="Anggaran biaya per kategori. PM, finance, dan direktur dapat mengubah.">
        {b.rab.length ? (
          <Tabel kepala={["Kategori", "Uraian", "Nilai", ""]} kanan={[2]} ringkas={2}>
            {b.rab.map((r) => (
              <tr key={r.id}>
                <Sel>{LABEL_KATEGORI[r.kategori]}</Sel>
                <Sel>{r.uraian}</Sel>
                <Sel kanan>{formatRupiah(r.nilai)}</Sel>
                <Sel>
                  {kelola && (
                    <div className="flex justify-end gap-2">
                      <FormAksi aksi="rab_simpan" tetap={{ id: r.id, projectId: id }} bisaTutup="Ubah" tombol="Simpan" berhasil="RAB diperbarui" isian={isianRab(r)} />
                      <TombolAksi aksi="rab_hapus" payload={{ id: r.id }} label="Hapus" varian="bahaya" tahan />
                    </div>
                  )}
                </Sel>
              </tr>
            ))}
          </Tabel>
        ) : (
          <Kosong>RAB belum diisi.</Kosong>
        )}
        {kelola && (
          <div className="mt-4">
            <FormAksi aksi="rab_simpan" tetap={{ projectId: id }} bisaTutup="Tambah butir RAB" tombol="Tambah" berhasil="Butir RAB ditambahkan" isian={isianRab()} />
          </div>
        )}
      </Bagian>

      <Bagian judul="Rincian realisasi" keterangan={`${b.rincian.length} transaksi`}>
        {b.rincian.length ? (
          <Tabel kepala={["Tanggal", "Sumber", "Uraian", "Kategori", "Nilai"]} kanan={[4]} ringkas={4}>
            {b.rincian.slice(0, 60).map((r, i) => (
              <tr key={i}>
                <Sel>{formatTanggalPendek(r.tanggal)}</Sel>
                <Sel>{r.sumber}</Sel>
                <Sel>{r.uraian}</Sel>
                <Sel>{LABEL_KATEGORI[r.kategori]}</Sel>
                <Sel kanan>{formatRupiah(r.nilai)}</Sel>
              </tr>
            ))}
          </Tabel>
        ) : (
          <Kosong>Belum ada biaya tercatat untuk proyek ini.</Kosong>
        )}
        {b.rincian.length > 60 && <p className="mt-3 text-label text-samar">Menampilkan 60 terbaru. Unduh Excel untuk rincian lengkap.</p>}
      </Bagian>
    </div>
  );
}

function isianRab(r?: { kategori: string; uraian: string; nilai: number }) {
  return [
    { nama: "kategori", label: "Kategori", tipe: "pilih" as const, wajib: true, bawaan: r?.kategori ?? "material", opsi: KATEGORI_BIAYA.map((k) => ({ nilai: k, label: LABEL_KATEGORI[k] })) },
    { nama: "nilai", label: "Nilai (Rp)", tipe: "rupiah" as const, wajib: true, bawaan: r ? String(r.nilai) : "" },
    { nama: "uraian", label: "Uraian", wajib: true, bawaan: r?.uraian ?? "", lebar: "penuh" as const },
  ];
}

// ===================================================================== RAPAT, RISIKO, DOKUMEN

const LABEL_DOK: Record<string, string> = { as_built: "As-built", gambar: "Gambar kerja", manual: "Manual", sertifikat: "Sertifikat", lainnya: "Lainnya" };
const NADA_RISIKO = { terbuka: "bahaya", dimitigasi: "peringatan", ditutup: "baik" } as const;

export async function Rapat({ ctx, id, kelola, bolehDok }: { ctx: Ctx; id: string; kelola: boolean; bolehDok: boolean }) {
  const [{ data: not }, { data: ris }, { data: dok }] = await Promise.all([
    ctx.sb.from("meeting_minutes").select("id, tanggal, judul, peserta, isi, keputusan, dibuat_oleh").eq("project_id", id).order("tanggal", { ascending: false }),
    ctx.sb.from("project_risks").select("id, risiko, kemungkinan, dampak, mitigasi, pemilik, status").eq("project_id", id).order("created_at", { ascending: false }),
    ctx.sb.from("project_documents").select("id, jenis, judul, file_url, tampil_klien, created_at").eq("project_id", id).order("created_at", { ascending: false }),
  ]);
  const risiko = ((ris ?? []) as R[]).map((r): R & { skor: number } => ({ ...r, skor: Number(r.kemungkinan) * Number(r.dampak) })).sort((a, b) => (a.status === "ditutup" ? 1 : 0) - (b.status === "ditutup" ? 1 : 0) || b.skor - a.skor);

  return (
    <div className="space-y-5">
      <Bagian judul="Daftar risiko" keterangan="Skor = kemungkinan × dampak (1–25). Skor 15 ke atas tinggi, 8–14 sedang.">
        {risiko.length ? (
          <Tabel kepala={["Risiko", "Skor", "Mitigasi", "Status", ""]} kanan={[1]}>
            {risiko.map((r) => (
              <tr key={r.id as string}>
                <Sel>
                  {r.risiko as string}
                  {r.pemilik ? <Sub>Pemilik: {r.pemilik as string}</Sub> : null}
                </Sel>
                <Sel kanan>
                  <Lencana nada={r.skor >= 15 ? "bahaya" : r.skor >= 8 ? "peringatan" : "baik"}>
                    {r.skor} ({r.kemungkinan as number}×{r.dampak as number})
                  </Lencana>
                </Sel>
                <Sel>{(r.mitigasi as string) || <span className="text-samar">–</span>}</Sel>
                <Sel>
                  <Lencana nada={NADA_RISIKO[r.status as keyof typeof NADA_RISIKO] ?? "netral"}>{String(r.status)}</Lencana>
                </Sel>
                <Sel>
                  {kelola && (
                    <div className="flex justify-end gap-2">
                      {r.status === "terbuka" && <TombolAksi aksi="risiko_status" payload={{ id: r.id as string, status: "dimitigasi" }} label="Dimitigasi" />}
                      {r.status !== "ditutup" && <TombolAksi aksi="risiko_status" payload={{ id: r.id as string, status: "ditutup" }} label="Tutup" />}
                      {r.status === "ditutup" && <TombolAksi aksi="risiko_status" payload={{ id: r.id as string, status: "terbuka" }} label="Buka lagi" varian="kedua" />}
                      <Kelola jenis="risiko" id={r.id as string} />
                    </div>
                  )}
                </Sel>
              </tr>
            ))}
          </Tabel>
        ) : (
          <Kosong>Belum ada risiko tercatat.</Kosong>
        )}
        {kelola && (
          <div className="mt-4">
            <FormAksi
              aksi="risiko_buat"
              tetap={{ projectId: id }}
              bisaTutup="Tambah risiko"
              tombol="Simpan"
              berhasil="Risiko dicatat"
              isian={[
                { nama: "risiko", label: "Risiko", wajib: true, lebar: "penuh" },
                { nama: "kemungkinan", label: "Kemungkinan (1–5)", tipe: "pilih", wajib: true, bawaan: "3", opsi: SKOR },
                { nama: "dampak", label: "Dampak (1–5)", tipe: "pilih", wajib: true, bawaan: "3", opsi: SKOR },
                { nama: "mitigasi", label: "Rencana mitigasi", tipe: "panjang", kosongNull: true },
                { nama: "pemilik", label: "Penanggung jawab", kosongNull: true },
              ]}
            />
          </div>
        )}
      </Bagian>

      <Bagian judul="Notulen rapat" keterangan="Rapat koordinasi, kick-off, dan rapat mingguan dengan klien atau subkon.">
        {(not ?? []).length ? (
          <ul className="space-y-3">
            {((not ?? []) as R[]).map((m) => (
              <li key={m.id as string} className="rounded-lg border border-garis p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-teks">{m.judul as string}</p>
                    <p className="text-[12px] text-samar">
                      {formatTanggalPendek(m.tanggal as string)}
                      {m.peserta ? ` · ${m.peserta as string}` : ""}
                    </p>
                  </div>
                  {bolehKelola(ctx, "notulen", id) && <Kelola jenis="notulen" id={m.id as string} />}
                </div>
                <p className="mt-2 text-label whitespace-pre-line text-teks-2">{m.isi as string}</p>
                {m.keputusan ? (
                  <div className="mt-2 rounded-md bg-latar p-3 text-label">
                    <span className="font-medium text-teks">Keputusan / tindak lanjut: </span>
                    <span className="whitespace-pre-line text-teks-2">{m.keputusan as string}</span>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <Kosong>Belum ada notulen.</Kosong>
        )}
        {kelola && (
          <div className="mt-4">
            <FormAksi
              aksi="notulen_buat"
              tetap={{ projectId: id }}
              bisaTutup="Tulis notulen"
              tombol="Simpan notulen"
              berhasil="Notulen tersimpan"
              isian={[
                { nama: "judul", label: "Judul rapat", wajib: true },
                { nama: "tanggal", label: "Tanggal", tipe: "tanggal", wajib: true, bawaan: hariIniWib() },
                { nama: "peserta", label: "Peserta", lebar: "penuh", kosongNull: true },
                { nama: "isi", label: "Pembahasan", tipe: "panjang", wajib: true },
                { nama: "keputusan", label: "Keputusan dan tindak lanjut", tipe: "panjang", kosongNull: true },
              ]}
            />
          </div>
        )}
      </Bagian>

      <Bagian judul="Dokumen proyek" keterangan="As-built drawing, gambar kerja, manual, dan sertifikat. Yang ditandai tampil dapat diunduh klien di Portal.">
        {(dok ?? []).length ? (
          <Tabel kepala={["Dokumen", "Jenis", "Portal klien", ""]}>
            {((dok ?? []) as R[]).map((d) => (
              <tr key={d.id as string}>
                <Sel>
                  <a className="text-aksen hover:underline" href={`/api/kantor/berkas?path=${encodeURIComponent(d.file_url as string)}`} target="_blank" rel="noreferrer">
                    {d.judul as string}
                  </a>
                  <Sub>Diunggah {formatTanggalPendek(String(d.created_at).slice(0, 10))}</Sub>
                </Sel>
                <Sel>{LABEL_DOK[d.jenis as string] ?? String(d.jenis)}</Sel>
                <Sel>{d.tampil_klien ? <Lencana nada="baik">Tampil</Lencana> : <Lencana>Internal</Lencana>}</Sel>
                <Sel>
                  {bolehDok && (
                    <div className="flex justify-end gap-2">
                      <TombolAksi aksi="dokproyek_tampil" payload={{ id: d.id as string, tampil: !d.tampil_klien }} label={d.tampil_klien ? "Sembunyikan" : "Tampilkan ke klien"} varian="kedua" />
                      <TombolAksi aksi="dokproyek_hapus" payload={{ id: d.id as string }} label="Hapus" varian="bahaya" tahan />
                    </div>
                  )}
                </Sel>
              </tr>
            ))}
          </Tabel>
        ) : (
          <Kosong>Belum ada dokumen proyek.</Kosong>
        )}
        {bolehDok && (
          <div className="mt-4">
            <UnggahBerkas
              label="Unggah dokumen"
              tetap={{ tujuan: "dokproyek", projectId: id }}
              isian={[
                { nama: "judul", label: "Judul dokumen", wajib: true },
                { nama: "jenis", label: "Jenis", tipe: "pilih", opsi: Object.entries(LABEL_DOK).map(([nilai, label]) => ({ nilai, label })) },
                { nama: "tampilKlien", label: "Tampilkan di Portal Klien", tipe: "centang" },
              ]}
            />
          </div>
        )}
      </Bagian>
    </div>
  );
}

const SKOR = [1, 2, 3, 4, 5].map((n) => ({ nilai: String(n), label: `${n} – ${["sangat rendah", "rendah", "sedang", "tinggi", "sangat tinggi"][n - 1]}` }));
