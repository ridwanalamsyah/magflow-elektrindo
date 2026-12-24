import Link from "next/link";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Kelola } from "@/components/kantor/kelola";
import { Angka, Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel } from "@/components/kantor/ui";
import { TombolUnduh } from "@/components/kantor/unduh";
import { AKUN, akunSah, DAFTAR_AKUN, labelAkun, type Akun } from "@/lib/akun";
import { akhirBulan, akumulasi, bukuBesar, geserBulan, labaRugi, neraca, neracaSaldo, type BarisLaporan } from "@/lib/buku";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { hariIniWib, muatBuku, namaBulan, periksaBuku, type Buku } from "@/lib/server/buku";
import { punyaGlobal, type konteksKantor } from "@/lib/server/kantor";

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;
const LIHAT = { laporan: "Laba rugi dan neraca", besar: "Buku besar", saldo: "Neraca saldo", jurnal: "Jurnal", aset: "Aset tetap", tutup: "Tutup buku" } as const;
type Lihat = keyof typeof LIHAT;

export function PilihBulan({ dasar, bulan, status }: { dasar: string; bulan: string; status?: React.ReactNode }) {
  const kini = hariIniWib().slice(0, 7);
  const kelas = "tombol tombol-kedua !min-h-9 !px-3 text-label";
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link prefetch={false} scroll={false} href={`${dasar}&bulan=${geserBulan(bulan, -1)}`} className={kelas} aria-label="Bulan sebelumnya">‹</Link>
      <p className="min-w-36 text-center text-isi-lg font-semibold text-teks">{namaBulan(bulan)}</p>
      {bulan < kini ? <Link prefetch={false} scroll={false} href={`${dasar}&bulan=${geserBulan(bulan, 1)}`} className={kelas} aria-label="Bulan berikutnya">›</Link> : null}
      {status}
    </div>
  );
}
export const bacaBulan = (v: string | undefined, bawaan: string) => (v && /^20\d{2}-(0[1-9]|1[0-2])$/.test(v) && v <= hariIniWib().slice(0, 7) ? v : bawaan);

const rp = (x: number) => (x < 0 ? `(${formatRupiah(-x)})` : formatRupiah(x));

function BarisLap({ nama, nilai, nilai2, kuat = false, seksi = false }: { nama: React.ReactNode; nilai?: number; nilai2?: number; kuat?: boolean; seksi?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-1.5 text-label ${kuat ? "mt-1 border-t border-garis pt-2.5 font-semibold text-teks" : seksi ? "pt-4 font-semibold text-teks" : "text-teks-2"}`}>
      <span className="min-w-0">{nama}</span>
      {nilai !== undefined && (
        <span className="flex shrink-0 gap-4 tabular-nums">
          <span className="text-right sm:w-36">{rp(nilai)}</span>
          {nilai2 !== undefined && <span className="hidden w-36 text-right sm:inline">{rp(nilai2)}</span>}
        </span>
      )}
    </div>
  );
}

export async function Pembukuan({ ctx, lihat: l, bulan: bq, akun: aq }: { ctx: Ctx; lihat?: string; bulan?: string; akun?: string }) {
  const kini = hariIniWib().slice(0, 7);
  const lihat: Lihat = l && Object.hasOwn(LIHAT, l) ? (l as Lihat) : "laporan";
  const bulan = bacaBulan(bq, kini);
  const b = await muatBuku(ctx.admin, bulan);
  const { mulai } = b.atur;
  const aturForm = (
    <FormAksi
      key={mulai ?? "baru"}
      aksi="buku_atur"
      tombol="Simpan"
      berhasil="Bulan mulai tersimpan"
      isian={[{ nama: "mulai", label: "Pembukuan dimulai bulan", tipe: "bulan", wajib: true, bawaan: mulai?.slice(0, 7) ?? `${kini.slice(0, 4)}-01`, petunjuk: "Biasanya Januari. Transaksi sebelum bulan ini diwakili saldo awal." }]}
    />
  );
  if (!mulai)
    return (
      <>
        <Kepala judul="Pembukuan" keterangan="Buku besar, laba rugi, dan neraca disusun otomatis dari tagihan, hutang vendor, mutasi bank, payroll, dan biaya site yang sudah tercatat." />
        <div className="space-y-5">
          <Bagian judul="Mulai pembukuan" keterangan="Pilih bulan pertama. Sesudah itu isi saldo awal: uang di bank, piutang, hutang, dan modal per tanggal tersebut.">{aturForm}</Bagian>
        </div>
      </>
    );

  const a = `${bulan}-01`;
  const z = akhirBulan(bulan);
  const sebelumMulai = bulan < mulai.slice(0, 7);
  const awalTahun = mulai > `${bulan.slice(0, 4)}-01-01` ? mulai : `${bulan.slice(0, 4)}-01-01`;
  const lr = labaRugi(b.jurnal, a, z);
  const th = labaRugi(b.jurnal, awalTahun, z);
  const nr = neraca(b.jurnal, z);
  const saldoAwal = b.data.manual.find((m) => m.jenis === "saldo_awal");
  const tertutup = b.tertutup.includes(bulan);
  const dasar = `/kantor/keuangan?tab=buku&lihat=${lihat}`;
  const uangKas = nr.lancar.filter((x) => x.akun === "bank" || x.akun === "kasKecil").reduce((s, x) => s + x.nilai, 0);

  return (
    <>
      <Kepala
        judul="Pembukuan"
        keterangan={`Dimulai ${namaBulan(mulai.slice(0, 7))}. Disusun otomatis dari data panel dan jurnal manual. Belum diaudit.`}
        aksi={
          <>
            <TombolUnduh href={`/api/kantor/ekspor/buku?bulan=${bulan}`} label="Laporan lengkap" />
            <Kelola jenis="jurnal_manual" label="Catat jurnal" utama />
          </>
        }
        angka={
          <>
            <Angka label="Laba bersih bulan ini" nilai={formatRupiahRingkas(lr.bersih)} nada={lr.bersih < 0 ? "bahaya" : "baik"} ikon="uang" />
            <Angka label="Laba sejak awal tahun" nilai={formatRupiahRingkas(th.bersih)} nada={th.bersih < 0 ? "bahaya" : "baik"} ikon="uang" />
            <Angka label="Kas dan bank" nilai={formatRupiahRingkas(uangKas)} ket="Menurut pembukuan" ikon="uang" />
            <Angka label="Total aset" nilai={formatRupiahRingkas(nr.totalAset)} ikon="uang" />
          </>
        }
      />
      <div className="space-y-5">
        <Tab aktif={lihat} item={(Object.keys(LIHAT) as Lihat[]).map((id) => ({ id, label: LIHAT[id], href: `/kantor/keuangan?tab=buku&lihat=${id}&bulan=${bulan}` }))} />
        {!saldoAwal && (
          <p className="rounded-xl bg-lembut-waspada px-4 py-3 text-label text-teks">
            Saldo awal belum diisi, jadi neraca belum lengkap. <span className="ml-1 inline-block align-middle"><Kelola jenis="jurnal_manual" label="Isi saldo awal" tetap={{ jenis: "saldo_awal", tanggal: mulai, keterangan: `Saldo awal ${namaBulan(mulai.slice(0, 7))}` }} /></span>
          </p>
        )}
        {b.berubah.length > 0 && <Berubah b={b} />}
        {lihat !== "tutup" && (
        <Bagian>
          <PilihBulan dasar={dasar + (aq ? `&akun=${encodeURIComponent(aq)}` : "")} bulan={bulan} status={<Lencana nada={tertutup ? "baik" : "netral"}>{tertutup ? "Sudah ditutup" : "Belum ditutup"}</Lencana>} />
        </Bagian>
        )}
        {sebelumMulai ? (
          <Bagian><Kosong>Bulan ini sebelum pembukuan dimulai.</Kosong></Bagian>
        ) : lihat === "laporan" ? (
          <>
            <LabaRugi lr={lr} th={th} />
            <Neraca nr={nr} z={z} />
            <Periksa b={b} bulan={bulan} />
          </>
        ) : lihat === "besar" ? (
          <BukuBesar b={b} akun={akunSah(aq) ? aq : "bank"} a={a} z={z} bulan={bulan} />
        ) : lihat === "saldo" ? (
          <NeracaSaldo b={b} a={a} z={z} bulan={bulan} />
        ) : lihat === "jurnal" ? (
          <Jurnal b={b} a={a} z={z} />
        ) : lihat === "aset" ? (
          <Aset b={b} bulan={bulan} />
        ) : (
          <Tutup b={b} kini={kini} direktur={punyaGlobal(ctx, ["direktur"])} aturForm={aturForm} saldoAwalId={saldoAwal?.id as string | undefined} />
        )}
      </div>
    </>
  );
}

function Berubah({ b }: { b: Buku }) {
  return (
    <Bagian judul="Data bulan tertutup berubah" keterangan="Laporan tetap memakai angka saat ditutup. Catat selisihnya sebagai jurnal penyesuaian di bulan berjalan, atau minta direktur membuka kembali bulannya.">
      <Tabel kepala={["Bulan", "Bukti", "Akun", "Selisih"]} kanan={[3]}>
        {b.berubah.flatMap((x) => x.beda.slice(0, 20).map((d, i) => (
          <tr key={`${x.bulan}${d.bukti}${d.akun}${i}`}>
            <Sel>{namaBulan(x.bulan)}</Sel>
            <Sel>{d.bukti}</Sel>
            <Sel>{AKUN[d.akun]?.[1] ?? d.akun}</Sel>
            <Sel kanan>{rp(d.beda)}</Sel>
          </tr>
        )))}
      </Tabel>
    </Bagian>
  );
}

function LabaRugi({ lr, th }: { lr: ReturnType<typeof labaRugi>; th: ReturnType<typeof labaRugi> }) {
  const seksi = (judul: string, k: "pendapatan" | "langsung" | "usaha" | "pendapatanLain" | "bebanLain" | "pajak") => {
    const akun = DAFTAR_AKUN.filter((x) => [...lr[k], ...th[k]].some((v) => v.akun === x));
    const nilai = (d: BarisLaporan[], x: Akun) => d.find((v) => v.akun === x)?.nilai ?? 0;
    return akun.length ? [<BarisLap key={k} nama={judul} seksi />, ...akun.map((x) => <BarisLap key={x} nama={AKUN[x][1]} nilai={nilai(lr[k], x)} nilai2={nilai(th[k], x)} />)] : [];
  };
  return (
    <Bagian judul="Laba rugi">
      <div className="hidden justify-end gap-4 text-[11px] font-semibold tracking-wide text-samar uppercase sm:flex">
        <span className="w-36 text-right">Bulan ini</span>
        <span className="w-36 text-right">Sejak awal tahun</span>
      </div>
      {seksi("Pendapatan", "pendapatan")}
      {seksi("Biaya langsung proyek", "langsung")}
      <BarisLap kuat nama="Laba kotor" nilai={lr.kotor} nilai2={th.kotor} />
      {seksi("Beban usaha", "usaha")}
      <BarisLap kuat nama="Laba usaha" nilai={lr.usahaBersih} nilai2={th.usahaBersih} />
      {seksi("Pendapatan lain", "pendapatanLain")}
      {seksi("Beban lain", "bebanLain")}
      {seksi("Pajak penghasilan", "pajak")}
      <BarisLap kuat nama="Laba bersih" nilai={lr.bersih} nilai2={th.bersih} />
    </Bagian>
  );
}

function Neraca({ nr, z }: { nr: ReturnType<typeof neraca>; z: string }) {
  const isi = (x: BarisLaporan[]) => x.map((v) => <BarisLap key={v.akun} nama={AKUN[v.akun][1]} nilai={v.nilai} />);
  return (
    <Bagian judul={`Neraca per ${formatTanggalPendek(z)}`} aksi={<Lencana nada={nr.selisih === 0 ? "baik" : "bahaya"}>{nr.selisih === 0 ? "Seimbang" : `Selisih ${rp(nr.selisih)}`}</Lencana>}>
      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
        <div>
          {nr.lancar.length > 0 && <BarisLap nama="Aset lancar" seksi />}
          {isi(nr.lancar)}
          {nr.tetap.length > 0 && <BarisLap nama="Aset tetap" seksi />}
          {isi(nr.tetap)}
          <BarisLap kuat nama="Total aset" nilai={nr.totalAset} />
        </div>
        <div>
          {nr.kewajiban.length > 0 && <BarisLap nama="Kewajiban" seksi />}
          {isi(nr.kewajiban)}
          <BarisLap nama="Modal" seksi />
          {isi(nr.modal)}
          <BarisLap nama="Laba tahun berjalan" nilai={nr.berjalan} />
          <BarisLap kuat nama="Total kewajiban dan modal" nilai={nr.totalKewajiban + nr.totalModal} />
        </div>
      </div>
    </Bagian>
  );
}

function Periksa({ b, bulan }: { b: Buku; bulan: string }) {
  const p = periksaBuku(b, bulan);
  const baris: { judul: string; isi: string; href: string; nada: "peringatan" | "netral" }[] = [
    ...(p.bankPerlu ? [{ judul: `${p.bankPerlu} mutasi bank belum dipasangkan`, isi: "Sementara dihitung sebagai kliring. Pilih kegunaannya di Mutasi bank.", href: "/kantor/keuangan?tab=bank", nada: "peringatan" as const }] : []),
    ...(p.kliring ? [{ judul: `Kliring masih ${rp(p.kliring)}`, isi: "Pembayaran di panel dan di mutasi bank belum bertemu semua, misalnya gaji yang belum terlihat di mutasi.", href: `/kantor/keuangan?tab=buku&lihat=besar&akun=kliring&bulan=${bulan}`, nada: "netral" as const }] : []),
    ...p.klien.map((x) => ({ judul: `${x.nomor} · ${x.pihak}`, isi: `Sudah lunas, tetapi mutasi bank dan potongan pajaknya berbeda ${rp(x.sisa)} dari tagihan.`, href: "/kantor/keuangan?tab=bank", nada: "peringatan" as const })),
    ...p.vendor.map((x) => ({ judul: `${x.nomor} · ${x.pihak}`, isi: `Sudah lunas, tetapi mutasi bank dan potongan pajaknya berbeda ${rp(x.sisa)} dari tagihan vendor.`, href: "/kantor/keuangan?tab=bank", nada: "peringatan" as const })),
  ];
  return (
    <Bagian judul="Perlu diperiksa" keterangan="Bereskan sebelum menutup bulan agar laporannya benar.">
      {baris.length === 0 ? (
        <Kosong>Tidak ada yang perlu dibereskan.</Kosong>
      ) : (
        <ul className="divide-y divide-garis">
          {baris.slice(0, 40).map((x) => (
            <li key={x.judul} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-label font-medium text-teks">{x.judul}</p>
                <p className="text-label text-samar">{x.isi}</p>
              </div>
              <Link prefetch={false} href={x.href} className="text-label font-medium text-aksen hover:underline">Buka</Link>
            </li>
          ))}
        </ul>
      )}
    </Bagian>
  );
}

function BukuBesar({ b, akun, a, z, bulan }: { b: Buku; akun: Akun; a: string; z: string; bulan: string }) {
  const bb = bukuBesar(b.jurnal, akun, a, z);
  const dipakai = new Set(b.jurnal.map((x) => x.akun));
  return (
    <Bagian judul={labelAkun(akun)} keterangan="Saldo dalam kurung berarti kredit.">
      <form action="/kantor/keuangan" className="mb-4 flex flex-wrap items-end gap-2">
        <input type="hidden" name="tab" value="buku" />
        <input type="hidden" name="lihat" value="besar" />
        <input type="hidden" name="bulan" value={bulan} />
        <label className="min-w-0 flex-1 space-y-1 sm:max-w-sm">
          <span className="block text-label text-teks-2">Akun</span>
          <select name="akun" key={akun} defaultValue={akun} className="h-10 w-full rounded-lg border border-garis bg-kartu px-3 text-isi">
            {DAFTAR_AKUN.filter((x) => dipakai.has(x) || x === akun).map((x) => <option key={x} value={x}>{labelAkun(x)}</option>)}
          </select>
        </label>
        <button type="submit" className="tombol tombol-kedua !min-h-10 !px-3.5 text-label">Tampilkan</button>
      </form>
      <Tabel kepala={["Tanggal", "Keterangan", "Debit", "Kredit", "Saldo"]} kanan={[2, 3, 4]} ringkas={4}>
        <tr>
          <Sel>{formatTanggalPendek(a)}</Sel>
          <Sel>Saldo awal</Sel>
          <Sel kanan>–</Sel>
          <Sel kanan>–</Sel>
          <Sel kanan>{rp(bb.awal)}</Sel>
        </tr>
        {bb.baris.map((x, i) => (
          <tr key={i}>
            <Sel>{formatTanggalPendek(x.tanggal)}</Sel>
            <Sel>{x.keterangan}<Sub>{x.bukti}</Sub></Sel>
            <Sel kanan>{x.debit ? formatRupiah(x.debit) : "–"}</Sel>
            <Sel kanan>{x.kredit ? formatRupiah(x.kredit) : "–"}</Sel>
            <Sel kanan>{rp(x.saldo)}</Sel>
          </tr>
        ))}
      </Tabel>
    </Bagian>
  );
}

function NeracaSaldo({ b, a, z, bulan }: { b: Buku; a: string; z: string; bulan: string }) {
  const ns = neracaSaldo(b.jurnal, a, z);
  const d = ns.reduce((s, x) => s + x.debit, 0);
  const k = ns.reduce((s, x) => s + x.kredit, 0);
  return (
    <Bagian judul="Neraca saldo" keterangan="Saldo dalam kurung berarti kredit." aksi={<Lencana nada={d === k ? "baik" : "bahaya"}>{d === k ? "Seimbang" : "Tidak seimbang"}</Lencana>}>
      {ns.length === 0 ? <Kosong>Belum ada transaksi.</Kosong> : (
        <Tabel kepala={["Akun", "Saldo awal", "Debit", "Kredit", "Saldo akhir"]} kanan={[1, 2, 3, 4]} ringkas={4}>
          {ns.map((x) => (
            <tr key={x.akun}>
              <Sel><Link prefetch={false} href={`/kantor/keuangan?tab=buku&lihat=besar&akun=${x.akun}&bulan=${bulan}`} className="text-aksen hover:underline">{AKUN[x.akun][1]}</Link><Sub>{AKUN[x.akun][0]}</Sub></Sel>
              <Sel kanan>{rp(x.awal)}</Sel>
              <Sel kanan>{formatRupiah(x.debit)}</Sel>
              <Sel kanan>{formatRupiah(x.kredit)}</Sel>
              <Sel kanan>{rp(x.akhir)}</Sel>
            </tr>
          ))}
          <tr className="font-semibold">
            <Sel>Jumlah</Sel>
            <Sel kanan>–</Sel>
            <Sel kanan>{formatRupiah(d)}</Sel>
            <Sel kanan>{formatRupiah(k)}</Sel>
            <Sel kanan>–</Sel>
          </tr>
        </Tabel>
      )}
    </Bagian>
  );
}

function Jurnal({ b, a, z }: { b: Buku; a: string; z: string }) {
  const j = b.jurnal.filter((x) => x.tanggal >= a && x.tanggal <= z);
  const manual = b.data.manual.filter((m) => String(m.tanggal) >= a && String(m.tanggal) <= z);
  return (
    <>
      {manual.length > 0 && (
        <Bagian judul="Jurnal manual">
          <Tabel kepala={["Tanggal", "Keterangan", "Nilai", ""]} kanan={[2]}>
            {manual.map((m) => (
              <tr key={m.id as string}>
                <Sel>{formatTanggalPendek(m.tanggal as string)}</Sel>
                <Sel>{m.keterangan as string}<Sub>{m.bukti as string}</Sub></Sel>
                <Sel kanan>{formatRupiah(((m.baris ?? []) as { debit?: number }[]).reduce((s, x) => s + Number(x.debit ?? 0), 0))}</Sel>
                <Sel kanan><Kelola jenis="jurnal_manual" id={m.id as string} terkunci={b.tertutup.includes(String(m.tanggal).slice(0, 7))} /></Sel>
              </tr>
            ))}
          </Tabel>
        </Bagian>
      )}
      <Bagian judul="Semua jurnal" keterangan={`${j.length} baris`}>
        {j.length === 0 ? <Kosong>Belum ada transaksi di bulan ini.</Kosong> : (
          <Tabel kepala={["Tanggal", "Keterangan", "Akun", "Debit", "Kredit"]} kanan={[3, 4]}>
            {j.slice(0, 400).map((x, i) => (
              <tr key={i}>
                <Sel>{formatTanggalPendek(x.tanggal)}</Sel>
                <Sel>{x.keterangan}<Sub>{x.bukti}</Sub></Sel>
                <Sel>{AKUN[x.akun][1]}</Sel>
                <Sel kanan>{x.debit ? formatRupiah(x.debit) : "–"}</Sel>
                <Sel kanan>{x.kredit ? formatRupiah(x.kredit) : "–"}</Sel>
              </tr>
            ))}
          </Tabel>
        )}
        {j.length > 400 && <p className="pt-3 text-label text-samar">Ditampilkan 400 baris pertama. Semuanya ada di berkas Laporan lengkap.</p>}
      </Bagian>
    </>
  );
}

function Aset({ b, bulan }: { b: Buku; bulan: string }) {
  const aset = [...b.data.aset].sort((x, y) => String(y.tanggal).localeCompare(String(x.tanggal)));
  const terkunci = (t: unknown) => b.tertutup.some((x) => x >= String(t).slice(0, 7));
  return (
    <Bagian judul="Aset tetap" keterangan="Penyusutan garis lurus dihitung otomatis tiap bulan. Aset yang dibeli sebelum pembukuan dimulai otomatis masuk saldo awal, jadi jangan diisi lagi di sana." aksi={<Kelola jenis="aset_tetap" label="Tambah aset" utama />}>
      {aset.length === 0 ? <Kosong>Belum ada aset. Catat alat uji, kendaraan, dan inventaris kantor.</Kosong> : (
        <Tabel kepala={["Aset", "Tanggal beli", "Harga beli", "Nilai sekarang", ""]} kanan={[2, 3]} ringkas={3}>
          {aset.map((x) => (
            <tr key={x.id as string}>
              <Sel>{x.nama as string}<Sub>{AKUN[x.kelompok as Akun][1]}{x.dilepas ? ` · dilepas ${formatTanggalPendek(x.dilepas as string)}` : ""}</Sub></Sel>
              <Sel>{formatTanggalPendek(x.tanggal as string)}</Sel>
              <Sel kanan>{formatRupiah(Number(x.nilai))}</Sel>
              <Sel kanan>{formatRupiah(x.dilepas ? 0 : Number(x.nilai) - akumulasi(x, bulan))}</Sel>
              <Sel kanan>
                <span className="inline-flex flex-wrap justify-end gap-2">
                  {!x.dilepas && <TombolAksi aksi="aset_lepas" payload={{ id: x.id }} label="Dilepas" alasan={{ label: "Tanggal dijual atau dihapus", tipe: "tanggal", wajib: true }} kunciAlasan="tanggal" />}
                  {Boolean(x.dilepas) && !b.tertutup.includes(String(x.dilepas).slice(0, 7)) && <TombolAksi aksi="aset_lepas" payload={{ id: x.id, tanggal: null }} label="Batal dilepas" />}
                  <Kelola jenis="aset_tetap" id={x.id as string} terkunci={terkunci(x.tanggal)} />
                </span>
              </Sel>
            </tr>
          ))}
        </Tabel>
      )}
    </Bagian>
  );
}

function Tutup({ b, kini, direktur, aturForm, saldoAwalId }: { b: Buku; kini: string; direktur: boolean; aturForm: React.ReactNode; saldoAwalId?: string }) {
  const akhir = b.tertutup.at(-1);
  const giliran = akhir ? geserBulan(akhir, 1) : b.atur.mulai!.slice(0, 7);
  return (
    <>
      <Bagian judul="Tutup buku" keterangan="Setelah ditutup, angka bulan itu tidak berubah lagi walau data panelnya diubah. Tutup setelah laporannya diperiksa dan pajaknya dilaporkan.">
        {giliran < kini ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-label text-teks">Berikutnya: <strong className="font-semibold">{namaBulan(giliran)}</strong></p>
            <TombolAksi aksi="buku_tutup" payload={{ bulan: giliran }} label={`Tutup ${namaBulan(giliran)}`} varian="utama" tahan />
          </div>
        ) : (
          <Kosong>Semua bulan yang sudah berakhir sudah ditutup.</Kosong>
        )}
        {akhir && (
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-garis pt-4">
            <p className="text-label text-teks">Terakhir ditutup: <strong className="font-semibold">{namaBulan(akhir)}</strong></p>
            {direktur ? <TombolAksi aksi="buku_buka" payload={{ bulan: akhir }} label="Buka kembali" alasan={{ label: "Alasan membuka kembali", wajib: true }} /> : <span className="text-label text-samar">Hanya direktur yang bisa membuka kembali.</span>}
          </div>
        )}
      </Bagian>
      <Bagian judul="Saldo awal" keterangan={`Posisi per 1 ${namaBulan(b.atur.mulai!.slice(0, 7))}: kas dan bank, piutang, hutang, pinjaman, dan modal. Selisihnya otomatis menjadi laba ditahan.`}>
        {saldoAwalId ? <Kelola jenis="jurnal_manual" id={saldoAwalId} label="Ubah saldo awal" terkunci={b.tertutup.length > 0} /> : <Kelola jenis="jurnal_manual" label="Isi saldo awal" utama tetap={{ jenis: "saldo_awal", tanggal: b.atur.mulai!, keterangan: `Saldo awal ${namaBulan(b.atur.mulai!.slice(0, 7))}` }} />}
      </Bagian>
      {b.tertutup.length === 0 && <Bagian judul="Bulan mulai">{aturForm}</Bagian>}
    </>
  );
}
