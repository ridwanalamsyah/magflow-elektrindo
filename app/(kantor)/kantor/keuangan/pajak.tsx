import Link from "next/link";
import { FormAksi } from "@/components/kantor/aksi";
import { Kelola } from "@/components/kantor/kelola";
import { Angka, Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel } from "@/components/kantor/ui";
import { TombolUnduh } from "@/components/kantor/unduh";
import { dipungutPembeli, tanggalBill, tanggalInvoice } from "@/lib/buku";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { hargaInvoice, JENIS_LAPOR, OBJEK, PPH_KLIEN, tenggat, type JenisLapor } from "@/lib/pajak-masa";
import { berkasCoretax, bulanSebelum, hariIniWib, muatBuku, muatPajakMasa, muatPajakTahunan, type Buku, type PajakMasa } from "@/lib/server/buku";
import type { konteksKantor } from "@/lib/server/kantor";
import { bacaBulan, PilihBulan } from "./buku";

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;
const LIHAT = { bulanan: "Bulanan", tahunan: "PPh badan", atur: "Pengaturan" } as const;
type Lihat = keyof typeof LIHAT;
const n = (v: unknown) => Number(v ?? 0) || 0;

export async function Pajak({ ctx, lihat: l, bulan: bq, tahun: tq }: { ctx: Ctx; lihat?: string; bulan?: string; tahun?: string }) {
  const lihat: Lihat = l && Object.hasOwn(LIHAT, l) ? (l as Lihat) : "bulanan";
  const hari = hariIniWib();
  const bulan = bacaBulan(bq, bulanSebelum());
  const tahun = tq && /^20\d{2}$/.test(tq) && tq <= hari.slice(0, 4) ? tq : hari.slice(0, 4);
  const b = await muatBuku(ctx.admin, lihat === "tahunan" ? `${tahun}-12` : bulan);
  const tab = <Tab aktif={lihat} item={(Object.keys(LIHAT) as Lihat[]).map((id) => ({ id, label: LIHAT[id], href: `/kantor/keuangan?tab=pajak&lihat=${id}${id === "bulanan" ? `&bulan=${bulan}` : ""}` }))} />;
  const ingat = b.atur.pphKlien === "belum" && lihat !== "atur" && (
    <p className="rounded-xl bg-lembut-waspada px-4 py-3 text-label text-teks">
      Jenis PPh yang dipotong klien belum dipastikan. Tanyakan ke konsultan pajak, lalu pilih di{" "}
      <Link prefetch={false} href="/kantor/keuangan?tab=pajak&lihat=atur" className="font-medium text-aksen hover:underline">Pengaturan</Link>.
    </p>
  );

  if (lihat === "atur")
    return (
      <>
        <Kepala judul="Pajak" keterangan="Pilihan ini menentukan cara pajak dihitung di pembukuan dan rekap bulanan." />
        <div className="space-y-5">
          {tab}
          <Bagian judul="Pengaturan pajak" keterangan="Pastikan bersama konsultan pajak. NPWP perusahaan diatur di Kop dan tanda tangan.">
            <FormAksi
              aksi="pajak_atur"
              tombol="Simpan pengaturan"
              berhasil="Pengaturan pajak tersimpan"
              isian={[
                { nama: "pkp", label: "Pengusaha Kena Pajak (PKP)", tipe: "pilih", wajib: true, bawaan: b.atur.pkp ? "ya" : "tidak", opsi: [{ nilai: "ya", label: "Ya, memungut PPN" }, { nilai: "tidak", label: "Bukan PKP" }] },
                { nama: "pphKlien", label: "PPh yang dipotong klien", tipe: "pilih", wajib: true, bawaan: b.atur.pphKlien, opsi: Object.entries(PPH_KLIEN).map(([nilai, x]) => ({ nilai, label: x.label })), petunjuk: "PPh final berlaku bila perusahaan punya izin atau sertifikat jasa konstruksi." },
                { nama: "ppnAwal", label: "PPN lebih bayar sebelum pembukuan dimulai", tipe: "rupiah", bawaan: String(b.atur.ppnAwal) },
                { nama: "nitku", label: "NITKU", bawaan: b.atur.nitku ?? "", petunjuk: "22 angka. Kosongkan bila hanya ada kantor pusat." },
              ]}
            />
          </Bagian>
        </div>
      </>
    );

  if (lihat === "tahunan") {
    const t = await muatPajakTahunan(ctx.admin, b, tahun);
    const { masukan: m, hasil: h } = t;
    const mulai = Number((b.atur.mulai ?? hari).slice(0, 4));
    const tahunan = Array.from({ length: Math.max(1, Number(hari.slice(0, 4)) - mulai + 1) }, (_, i) => String(Number(hari.slice(0, 4)) - i)).slice(0, 6);
    const baris: [string, number, boolean?][] = [
      ["Laba sebelum pajak menurut pembukuan", m.labaSebelumPajak],
      ["Laba dari pekerjaan yang sudah kena PPh final (perkiraan sebanding omzet)", -h.labaFinal],
      ["Denda dan sanksi pajak", m.dendaPajak],
      ["Koreksi fiskal positif", m.koreksiPositif],
      ["Koreksi fiskal negatif", -m.koreksiNegatif],
      ["Laba fiskal", h.fiskal, true],
      ["Kompensasi rugi tahun sebelumnya", -m.kompensasiRugi],
      ["Penghasilan kena pajak", h.pkp, true],
      ["Bagian dengan tarif 11% (Pasal 31E)", h.fasilitas],
      ["Bagian dengan tarif 22%", h.pkp - h.fasilitas],
      ["PPh badan terutang", h.pajak, true],
      ["PPh 23 dipotong klien", -m.kreditPph23],
      ["PPh 25 sudah disetor", -m.kreditPph25],
      [h.kurang < 0 ? "Lebih bayar" : "Kurang bayar", Math.abs(h.kurang), true],
      ["Perkiraan PPh 25 per bulan tahun berikutnya", h.angsuran25],
    ];
    return (
      <>
        <Kepala judul="Pajak" keterangan="Kertas kerja PPh badan tahunan. Angka ini perkiraan dan wajib diperiksa konsultan pajak sebelum dilaporkan." aksi={<TombolUnduh href={`/api/kantor/ekspor/pajak_tahunan?tahun=${tahun}`} label="Kertas kerja" />} />
        <div className="space-y-5">
          {tab}
          {ingat}
          <Bagian
            judul={`PPh badan ${tahun}`}
            aksi={tahunan.length > 1 ? <span className="flex gap-2">{tahunan.map((x) => <Link key={x} prefetch={false} scroll={false} href={`/kantor/keuangan?tab=pajak&lihat=tahunan&tahun=${x}`} aria-current={x === tahun ? "true" : undefined} className={`rounded-lg px-3 py-1.5 text-label ${x === tahun ? "bg-lembut font-medium text-aksen" : "bg-latar text-teks-2"}`}>{x}</Link>)}</span> : undefined}
          >
            {!b.atur.mulai ? (
              <Kosong>Atur dulu bulan mulai di Pembukuan.</Kosong>
            ) : (
              baris.map(([nama, nilai, kuat]) => (
                <div key={nama} className={`flex items-baseline justify-between gap-4 py-1.5 text-label ${kuat ? "border-t border-garis font-semibold text-teks" : "text-teks-2"}`}>
                  <span className="min-w-0">{nama}</span>
                  <span className="shrink-0 tabular-nums">{nilai < 0 ? `(${formatRupiah(-nilai)})` : formatRupiah(nilai)}</span>
                </div>
              ))
            )}
          </Bagian>
          <Bagian judul="Koreksi dan angsuran" keterangan="Koreksi positif: biaya yang tidak boleh dikurangkan, misalnya sumbangan atau jamuan tanpa daftar nominatif. Koreksi negatif: penghasilan yang sudah kena pajak final, misalnya bunga bank.">
            <FormAksi
              key={tahun}
              aksi="pajak_tahunan_simpan"
              tetap={{ tahun: Number(tahun) }}
              tombol="Simpan"
              berhasil="Kertas kerja tersimpan"
              isian={[
                { nama: "koreksiPositif", label: "Koreksi positif", tipe: "rupiah", bawaan: String(m.koreksiPositif) },
                { nama: "koreksiNegatif", label: "Koreksi negatif", tipe: "rupiah", bawaan: String(m.koreksiNegatif) },
                { nama: "kompensasiRugi", label: "Kompensasi rugi tahun sebelumnya", tipe: "rupiah", bawaan: String(m.kompensasiRugi) },
                { nama: "pph25", label: `Angsuran PPh 25 per bulan di ${tahun}`, tipe: "rupiah", bawaan: String(t.pph25), petunjuk: "Dari SPT tahunan sebelumnya." },
                { nama: "catatan", label: "Catatan", tipe: "panjang", bawaan: t.catatan ?? "" },
              ]}
            />
          </Bagian>
        </div>
      </>
    );
  }

  const p = await muatPajakMasa(ctx.admin, b, bulan);
  const memotong = p.memotong.reduce((s, x) => s + n(x.nilai), 0);
  const nilai: Record<JenisLapor, number> = { ppn: p.ppn.bayar, pph21: p.pph21.total, unifikasi: memotong, pph25: p.pph25 };
  return (
    <>
      <Kepala
        judul="Pajak"
        keterangan="Rekap pajak bulanan dari data panel, lengkap dengan berkas untuk diimpor ke Coretax. Periksa dengan konsultan pajak sebelum dilaporkan."
        aksi={<TombolUnduh href={`/api/kantor/ekspor/pajak?bulan=${bulan}`} label="Rekap bulan ini" />}
        angka={
          <>
            <Angka label="PPN disetor" nilai={formatRupiahRingkas(nilai.ppn)} ket={p.ppn.lebih ? `Lebih bayar ${formatRupiahRingkas(p.ppn.lebih)}` : undefined} ikon="uang" />
            <Angka label="PPh 21" nilai={formatRupiahRingkas(nilai.pph21)} ikon="uang" />
            <Angka label="PPh 23 dan 4(2)" nilai={formatRupiahRingkas(nilai.unifikasi)} ket="Dipotong dari vendor" ikon="uang" />
            <Angka label="Dipotong klien" nilai={formatRupiahRingkas(p.dipotong.reduce((s, x) => s + n(x.nilai), 0))} ikon="uang" />
          </>
        }
      />
      <div className="space-y-5">
        {tab}
        {ingat}
        <Bagian><PilihBulan dasar="/kantor/keuangan?tab=pajak&lihat=bulanan" bulan={bulan} /></Bagian>
        <Kewajiban p={p} nilai={nilai} bulan={bulan} hari={hari} pkp={b.atur.pkp} />
        <Coretax b={b} p={p} bulan={bulan} />
        <Ppn p={p} />
        <Potongan b={b} p={p} bulan={bulan} hari={hari} />
      </div>
    </>
  );
}

function Kewajiban({ p, nilai, bulan, hari, pkp }: { p: PajakMasa; nilai: Record<JenisLapor, number>; bulan: string; hari: string; pkp: boolean }) {
  const jenis = (Object.keys(JENIS_LAPOR) as JenisLapor[]).filter((j) => (j === "ppn" ? pkp : j === "pph25" ? nilai.pph25 > 0 : true));
  const catat = (j: JenisLapor) => p.lapor.find((x) => x.jenis === j);
  return (
    <Bagian judul="Setor dan lapor" keterangan="Tenggat yang jatuh di Sabtu atau Minggu digeser ke Senin. Libur nasional belum dihitung.">
      <Tabel kepala={["Pajak", "Nilai", "Setor paling lambat", "Lapor paling lambat", "Status"]} kanan={[1]}>
        {jenis.map((j) => {
          const t = tenggat(bulan, j);
          const c = catat(j);
          const setor = nilai[j] === 0 || c?.setor_tanggal;
          const lapor = !t.lapor || c?.lapor_tanggal;
          const batas = !setor ? t.setor : !lapor ? t.lapor! : null;
          return (
            <tr key={j}>
              <Sel>{JENIS_LAPOR[j]}{c?.ntpn ? <Sub>NTPN {c.ntpn as string}</Sub> : null}</Sel>
              <Sel kanan>{formatRupiah(nilai[j])}</Sel>
              <Sel>{formatTanggalPendek(t.setor)}{c?.setor_tanggal ? <Sub>Disetor {formatTanggalPendek(c.setor_tanggal as string)}{c.setor_nominal ? ` · ${formatRupiah(n(c.setor_nominal))}` : ""}</Sub> : null}</Sel>
              <Sel>{t.lapor ? formatTanggalPendek(t.lapor) : "Tidak perlu"}{c?.lapor_tanggal ? <Sub>Dilaporkan {formatTanggalPendek(c.lapor_tanggal as string)}</Sub> : null}</Sel>
              <Sel><Lencana nada={!batas ? "baik" : batas < hari ? "bahaya" : "peringatan"}>{!batas ? "Selesai" : !setor ? (batas < hari ? "Terlambat setor" : "Belum disetor") : batas < hari ? "Terlambat lapor" : "Belum dilaporkan"}</Lencana></Sel>
            </tr>
          );
        })}
      </Tabel>
      <div className="mt-4">
        <FormAksi
          aksi="pajak_lapor_simpan"
          tetap={{ masa: bulan }}
          bisaTutup="Catat setor atau lapor"
          tombol="Simpan"
          berhasil="Catatan setor dan lapor tersimpan"
          isian={[
            { nama: "jenis", label: "Pajak", tipe: "pilih", wajib: true, opsi: jenis.map((j) => ({ nilai: j, label: JENIS_LAPOR[j] })), petunjuk: "Mengisi ulang akan menggantikan catatan sebelumnya." },
            { nama: "setorTanggal", label: "Tanggal setor", tipe: "tanggal" },
            { nama: "setorNominal", label: "Nilai disetor", tipe: "rupiah" },
            { nama: "ntpn", label: "NTPN", petunjuk: "16 huruf atau angka di bukti setor" },
            { nama: "laporTanggal", label: "Tanggal lapor", tipe: "tanggal" },
            { nama: "nomorBukti", label: "Nomor bukti lapor" },
          ]}
        />
      </div>
    </Bagian>
  );
}

function Coretax({ b, p, bulan }: { b: Buku; p: PajakMasa; bulan: string }) {
  const berkas = [
    { id: "faktur", nama: "Faktur pajak keluaran", ket: "Tagihan ber-PPN yang nomor fakturnya belum diisi", kosong: "Tidak ada tagihan yang perlu dibuatkan faktur." },
    { id: "unifikasi", nama: "Bukti potong PPh 23 dan PPh 4(2)", ket: "Pajak yang Anda potong dari vendor", kosong: "Tidak ada potongan vendor bulan ini." },
    { id: "pph21", nama: "Bukti potong PPh 21 pegawai", ket: "Pegawai bergaji bulanan", kosong: p.pph21.orang.length ? "Tidak ada bukti potong bulanan untuk bulan ini." : "Payroll bulan ini belum direkap." },
    { id: "bp21", nama: "Bukti potong PPh 21 pekerja harian (BP21)", ket: "Pekerja berupah harian", kosong: "Tidak ada upah harian bulan ini." },
    { id: "bpa1", nama: "Bukti potong tahunan (BPA1)", ket: "Desember, atau bulan terakhir karyawan yang berhenti", kosong: "Dibuat di masa Desember, atau di bulan terakhir karyawan yang berhenti." },
  ] as const;
  return (
    <Bagian judul="Berkas untuk Coretax" keterangan="Unduh berkas XML, lalu buka menu yang sesuai di Coretax dan pilih Impor Data. Periksa hasilnya di sana sebelum menandatangani. Coba dengan satu berkas dulu saat pertama kali.">
      <div className="divide-y divide-garis">
        {berkas.map((x) => {
          const h = berkasCoretax(b, p, x.id);
          return (
            <div key={x.id} className="space-y-2 py-3.5 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-label font-medium text-teks">{x.nama}</p>
                  <p className="text-label text-samar">{h.jumlah ? `${h.jumlah} dokumen siap diimpor` : h.masalah.length ? x.ket : x.kosong}</p>
                </div>
                {h.jumlah > 0 && <TombolUnduh href={`/api/kantor/pajak/${x.id}?masa=${bulan}`} label="Unduh XML" />}
              </div>
              {h.masalah.length > 0 && (
                <ul className="space-y-1 rounded-lg bg-latar px-3.5 py-2.5 text-label text-teks-2">
                  {h.masalah.slice(0, 12).map((m) => <li key={m.dokumen + m.pesan}><span className="font-medium text-teks">{m.dokumen}</span>: {m.pesan}</li>)}
                  {h.masalah.length > 12 && <li>dan {h.masalah.length - 12} lainnya</li>}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </Bagian>
  );
}

function Ppn({ p }: { p: PajakMasa }) {
  if (!p.keluaran.length && !p.masukan.length && !p.ppn.kompensasi) return null;
  const baris: [string, number][] = [["PPN keluaran", p.ppn.keluaran], ["Dipungut dan disetor pembeli", -p.ppn.dipungut], ["PPN masukan yang dikreditkan", -p.ppn.masukan], ["Lebih bayar bulan sebelumnya", -p.ppn.kompensasi]];
  return (
    <Bagian judul="PPN">
      <div className="mb-5 max-w-lg">
        {baris.filter(([, x]) => x).map(([k, x]) => <p key={k} className="flex justify-between gap-4 py-1 text-label text-teks-2"><span>{k}</span><span className="tabular-nums">{x < 0 ? `(${formatRupiah(-x)})` : formatRupiah(x)}</span></p>)}
        <p className="mt-1 flex justify-between gap-4 border-t border-garis pt-2 text-label font-semibold text-teks"><span>{p.ppn.lebih ? "Lebih bayar, dipakai bulan berikutnya" : "Harus disetor"}</span><span className="tabular-nums">{formatRupiah(p.ppn.lebih || p.ppn.bayar)}</span></p>
      </div>
      <Tabel kepala={["Dokumen", "Lawan transaksi", "Nomor faktur", "Harga", "PPN"]} kanan={[3, 4]}>
        {p.keluaran.map((i) => (
          <tr key={i.id as string}>
            <Sel>{i.nomor as string}<Sub>Keluaran · {formatTanggalPendek(tanggalInvoice(i))}{dipungutPembeli(i) ? " · dipungut pembeli" : ""}</Sub></Sel>
            <Sel>{i.klien as string}</Sel>
            <Sel>{(i.nomor_faktur as string) || <span className="text-samar">Belum diisi</span>}</Sel>
            <Sel kanan>{formatRupiah(hargaInvoice(i))}</Sel>
            <Sel kanan>{formatRupiah(n(i.ppn))}</Sel>
          </tr>
        ))}
        {p.masukan.map((v) => (
          <tr key={v.id as string}>
            <Sel>{v.nomor as string}<Sub>Masukan · {formatTanggalPendek((v.tanggal_faktur as string) ?? tanggalBill(v))}{n(v.ppn_kredit) ? "" : " · tidak dikreditkan"}</Sub></Sel>
            <Sel>{v.vendor as string}</Sel>
            <Sel>{(v.nomor_faktur as string) || <span className="text-samar">Belum diisi</span>}</Sel>
            <Sel kanan>{formatRupiah(hargaInvoice(v))}</Sel>
            <Sel kanan>{formatRupiah(n(v.ppn))}</Sel>
          </tr>
        ))}
      </Tabel>
    </Bagian>
  );
}

function Potongan({ b, p, bulan, hari }: { b: Buku; p: PajakMasa; bulan: string; hari: string }) {
  const sudah = new Set(b.data.potong.map((x) => x.invoice_id ?? x.bill_id));
  const bill = b.data.bills.filter((v) => !sudah.has(v.id)).sort((x, y) => tanggalBill(y).localeCompare(tanggalBill(x))).slice(0, 200);
  const inv = b.data.invoices.filter((i) => !sudah.has(i.id)).sort((x, y) => tanggalInvoice(y).localeCompare(tanggalInvoice(x))).slice(0, 200);
  const bawaanKlien = PPH_KLIEN[b.atur.pphKlien].jenis ? b.atur.pphKlien : undefined;
  const tgl = hari.startsWith(bulan) ? hari : undefined;
  const daftar = (x: PajakMasa["dipotong"], kosong: string) =>
    x.length === 0 ? <Kosong>{kosong}</Kosong> : (
      <Tabel kepala={["Dokumen", "Pajak", "Dasar", "PPh", "Nomor bukti", ""]} kanan={[2, 3]}>
        {x.map((r) => (
          <tr key={r.id as string}>
            <Sel>{r.dokumen as string}<Sub>{r.lawan as string} · {formatTanggalPendek(r.tanggal as string)}</Sub></Sel>
            <Sel>{r.jenis === "pph23" ? "PPh 23" : "PPh 4(2) final"}<Sub>{String(r.tarif).replace(".", ",")}%{r.kode_objek ? ` · ${r.kode_objek}` : ""}</Sub></Sel>
            <Sel kanan>{formatRupiah(n(r.dpp))}</Sel>
            <Sel kanan>{formatRupiah(n(r.nilai))}</Sel>
            <Sel>{(r.nomor_bukti as string) || <span className="text-samar">Belum ada</span>}</Sel>
            <Sel kanan><Kelola jenis="pajak_potong" id={r.id as string} /></Sel>
          </tr>
        ))}
      </Tabel>
    );
  return (
    <>
      <Bagian judul="Dipotong dari vendor" keterangan="PPh yang Anda potong saat membayar jasa atau sewa, lalu disetor atas nama vendor.">
        {daftar(p.memotong, "Belum ada potongan bulan ini.")}
        {bill.length > 0 && (
          <div className="mt-4">
            <FormAksi
              aksi="potong_vendor" bisaTutup="Potong pajak vendor" tombol="Simpan potongan" berhasil="Potongan tersimpan"
              isian={[
                { nama: "billId", label: "Tagihan vendor", tipe: "pilih", wajib: true, lebar: "penuh", opsi: bill.map((v) => ({ nilai: v.id as string, label: `${v.nomor} · ${v.vendor} · ${formatRupiah(n(v.nominal))}` })) },
                { nama: "kode", label: "Objek pajak", tipe: "pilih", wajib: true, lebar: "penuh", opsi: OBJEK.map(([kode, nama, tarif]) => ({ nilai: kode, label: `${nama}, ${String(tarif).replace(".", ",")}% (${kode})` })) },
                { nama: "tanggal", label: "Tanggal potong", tipe: "tanggal", wajib: true, bawaan: tgl },
                { nama: "nomorBukti", label: "Nomor bukti potong", petunjuk: "Terisi setelah dibuat di Coretax" },
              ]}
            />
          </div>
        )}
      </Bagian>
      <Bagian judul="Dipotong klien" keterangan="PPh yang dipotong klien dari pembayaran tagihan. Minta bukti potongnya, karena PPh 23 mengurangi PPh badan Anda.">
        {daftar(p.dipotong, "Belum ada potongan bulan ini.")}
        {b.atur.mulai && p.belumDicatat.length > 0 && (
          <p className="mt-3 text-label text-teks-2">
            {p.belumDicatat.length} tagihan lunas belum dicatat potongan pajaknya: {p.belumDicatat.slice(0, 5).map((x) => x.nomor).join(", ")}{p.belumDicatat.length > 5 ? ", dan lainnya" : ""}.
          </p>
        )}
        {inv.length > 0 && (
          <div className="mt-4">
            <FormAksi
              aksi="potong_klien" bisaTutup="Catat potongan klien" tombol="Simpan potongan" berhasil="Potongan tersimpan"
              isian={[
                { nama: "invoiceId", label: "Tagihan", tipe: "pilih", wajib: true, lebar: "penuh", opsi: inv.map((i) => ({ nilai: i.id as string, label: `${i.nomor} · ${i.klien} · ${formatRupiah(n(i.nominal))}` })) },
                { nama: "jenis", label: "Pajak", tipe: "pilih", wajib: true, bawaan: bawaanKlien, opsi: (["pph23", "final_175", "final_265", "final_400"] as const).map((k) => ({ nilai: k, label: PPH_KLIEN[k].label })) },
                { nama: "tanggal", label: "Tanggal dibayar", tipe: "tanggal", wajib: true, bawaan: tgl },
                { nama: "nomorBukti", label: "Nomor bukti potong" },
                { nama: "tanggalBukti", label: "Tanggal bukti potong", tipe: "tanggal" },
              ]}
            />
          </div>
        )}
      </Bagian>
    </>
  );
}
