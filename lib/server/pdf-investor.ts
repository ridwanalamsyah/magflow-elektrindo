import { formatRupiah } from "@/lib/format";
import { kalimatBagiHasil } from "@/lib/investor";
import { GalatApi, type Konteks } from "@/lib/server/konteks";
import { muatProfil } from "@/lib/server/dokumen-resmi";
import { hariIniWib, muatInvestor, type DataInvestor } from "@/lib/server/investor";
import type { Blok, Dokumen } from "@/lib/server/pdf-dokumen";
import { LABEL_STATUS_PROYEK } from "@/lib/server/proyek";
import { unduhBerkas } from "@/lib/server/tagihan-data";
import { rupiahDokumen, tanggalSurat, terbilangRupiah } from "@/lib/tagihan";

/** Laporan bulanan, rekap tahunan, dan tanda terima setoran untuk investor. Isinya dari muatInvestor yang sudah disaring. */

const tgl = (t: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${t.slice(0, 10)}T00:00:00Z`));
const TAGIHAN: Record<string, string> = { terkirim: "Menunggu pembayaran", lunas: "Lunas", lewat_tempo: "Lewat jatuh tempo" };
const rp = (v: number | null) => (v === null ? "-" : formatRupiah(v));

const pihak = (d: DataInvestor): Blok => ({
  tipe: "kv",
  lebarLabel: 105,
  baris: [
    ["Investor", d.nama],
    ["Perjanjian", `${d.perjanjian.nomor}, ${tanggalSurat(d.perjanjian.tanggal)}`],
    ["Bagi hasil", kalimatBagiHasil(d.perjanjian)],
  ],
});

const kolomBagi = [
  { judul: "Periode", lebar: 0.24 },
  { judul: "Sumber", lebar: 0.26 },
  { judul: "Dibayar", lebar: 0.14 },
  { judul: "Jumlah", lebar: 0.13, kanan: true },
  { judul: "Pajak", lebar: 0.1, kanan: true },
  { judul: "Diterima", lebar: 0.13, kanan: true },
];
function tabelBagi(baris: DataInvestor["bagiHasil"], kosong: string): Blok {
  const jumlah = (f: (b: DataInvestor["bagiHasil"][number]) => number) => baris.reduce((a, b) => a + f(b), 0);
  return {
    tipe: "tabel",
    kolom: kolomBagi,
    baris: baris.map((b) => [b.periode, b.proyek, b.dibayar ? tgl(b.dibayar) : "-", rp(b.nominal), rp(b.pajak), rp(b.nominal - b.pajak)]),
    kosong,
    total: baris.length
      ? [
          { label: "Jumlah bagi hasil", nilai: rp(jumlah((b) => b.nominal)) },
          { label: "Potongan pajak", nilai: rp(jumlah((b) => b.pajak)) },
          { label: "Diterima investor", nilai: rp(jumlah((b) => b.nominal - b.pajak)), tebal: true },
        ]
      : undefined,
  };
}

export async function pdfInvestor(ctx: Konteks, investorId: string, jenis: string, q: URLSearchParams): Promise<{ dok: Dokumen; berkas: string }> {
  const { profil, ttd } = await muatProfil(ctx);
  const hari = hariIniWib();
  const dasar = { profil, ttdPerusahaan: ttd, tanggal: hari };
  const sah = [{ peran: "Hormat kami,", instansi: profil.nama, nama: profil.penandatangan_nama ?? "", jabatan: profil.penandatangan_jabatan ?? undefined, perusahaan: true }];

  if (jenis === "bulanan") {
    const bulan = q.get("bulan") ?? hari.slice(0, 7);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan) || bulan > hari.slice(0, 7)) throw new GalatApi(400, "Bulan tidak valid.", "data_tidak_valid");
    const [th, bl] = bulan.split("-").map(Number);
    const akhir = new Date(Date.UTC(th, bl, 0)).toISOString().slice(0, 10);
    const d = await muatInvestor(ctx, investorId, { sampai: akhir });
    const nama = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${bulan}-01T00:00:00Z`));
    const blok: Blok[] = [
      pihak(d),
      {
        tipe: "ringkasan",
        item: [
          { label: "Modal disetor", nilai: rp(d.totalSetoran) },
          { label: "Di proyek", nilai: rp(d.proyek.reduce((a, p) => a + p.modal, 0)) },
          { label: "Di perusahaan", nilai: rp(d.modalUmum) },
          { label: "Bagi hasil dibayar", nilai: rp(d.sudahDibayar) },
        ],
      },
    ];
    if (d.perhatian.length) {
      blok.push({ tipe: "judul", teks: "Perlu diketahui" });
      for (const x of d.perhatian) blok.push({ tipe: "paragraf", teks: `${x.proyek}: ${x.judul.toLowerCase()}. ${x.isi}` });
    }
    for (const p of d.proyek) {
      blok.push(
        { tipe: "judul", teks: p.nama },
        {
          tipe: "kv",
          lebarLabel: 105,
          baris: [
            ["Modal Anda", rp(p.modal)],
            ["Status", LABEL_STATUS_PROYEK[p.status] ?? p.status],
            ["Progres", p.progres === null ? "Belum ada laporan lapangan" : `${p.progres}% (laporan ${tgl(p.progresPada!)})`],
            ...(p.jadwal ? ([["Rencana jadwal", `${p.jadwal.rencana}% sampai ${tgl(d.sampai)}`]] as [string, string][]) : []),
            ...(p.tampilNilai
              ? ([
                  ["Nilai kontrak", rp(p.kontrak)],
                  ["Laba menurut rencana", rp(p.labaRencana)],
                  ["Perkiraan laba sekarang", rp(p.labaSekarang)],
                  ...(p.bagianSekarang !== null ? [["Perkiraan bagian Anda", rp(p.bagianSekarang)]] : []),
                ] as [string, string][])
              : []),
          ],
        },
        {
          tipe: "tabel",
          kolom: [
            { judul: "Kelompok biaya", lebar: 0.34 },
            { judul: "Rencana", lebar: 0.22, kanan: true },
            { judul: "Terpakai", lebar: 0.22, kanan: true },
            { judul: "Terhadap rencana", lebar: 0.22, kanan: true },
          ],
          baris: p.biaya.map((b) => [b.label, rp(b.rencana), rp(b.terpakai), b.rencana ? `${Math.round((b.terpakai / b.rencana) * 100)}%` : "-"]),
          kosong: "Belum ada biaya yang tercatat.",
          total: p.biaya.length ? [{ label: "Total rencana", nilai: rp(p.rencanaBiaya) }, { label: "Total terpakai", nilai: rp(p.terpakai), tebal: true }] : undefined,
        },
      );
      if (p.tagihan.length)
        blok.push({
          tipe: "tabel",
          kolom: [
            { judul: "Pembayaran klien", lebar: 0.28 },
            { judul: "Jatuh tempo", lebar: 0.22 },
            { judul: "Nominal", lebar: 0.24, kanan: true },
            { judul: "Status saat dicetak", lebar: 0.26 },
          ],
          baris: p.tagihan.map((t) => [t.nama, tgl(t.jatuhTempo), rp(t.nominal), TAGIHAN[t.status] ?? t.status]),
        });
      const gambar = (await Promise.all(p.foto.filter((f) => f.tanggal.startsWith(bulan)).slice(0, 3).map((f) => unduhBerkas(ctx.admin, f.path).catch(() => null)))).filter((x): x is Uint8Array => !!x);
      if (gambar.length) blok.push({ tipe: "foto", gambar, keterangan: `Foto lapangan ${nama}` });
    }
    blok.push(
      { tipe: "judul", teks: `Bagi hasil yang dibayar pada ${nama}` },
      tabelBagi(d.bagiHasil.filter((b) => b.status === "dibayar" && b.dibayar?.startsWith(bulan)), "Tidak ada pembayaran bagi hasil bulan ini."),
    );
    return {
      berkas: `Laporan-Investor-${bulan}`,
      dok: {
        ...dasar,
        judul: "Laporan Bulanan Investor",
        subjudul: nama,
        blok,
        penanda: sah,
        catatanAkhir: "Perkiraan laba dihitung dari nilai kontrak dikurangi biaya, dengan angka terbesar antara rencana dan yang sudah terpakai pada tiap kelompok. Perkiraan bukan jaminan; bagi hasil mengikuti perjanjian.",
      },
    };
  }

  if (jenis === "tahunan") {
    const tahun = q.get("tahun") ?? hari.slice(0, 4);
    if (!/^20\d{2}$/.test(tahun) || tahun > hari.slice(0, 4)) throw new GalatApi(400, "Tahun tidak valid.", "data_tidak_valid");
    const [awal, d] = await Promise.all([muatInvestor(ctx, investorId, { sampai: `${Number(tahun) - 1}-12-31` }), muatInvestor(ctx, investorId, { sampai: `${tahun}-12-31` })]);
    const setoran = d.setoran.filter((x) => x.tanggal.startsWith(tahun)).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    const pindah = d.pindah.filter((x) => x.status === "selesai" && x.investorAt?.startsWith(tahun));
    return {
      berkas: `Rekap-Investor-${tahun}`,
      dok: {
        ...dasar,
        judul: "Rekap Tahunan Investor",
        subjudul: tahun === hari.slice(0, 4) ? `Tahun ${tahun}, sampai ${tgl(hari)}` : `Tahun ${tahun}`,
        blok: [
          pihak(d),
          {
            tipe: "ringkasan",
            item: [
              { label: `Modal awal ${tahun}`, nilai: rp(awal.totalSetoran) },
              { label: "Setoran tahun ini", nilai: rp(setoran.reduce((a, x) => a + x.nominal, 0)) },
              { label: tahun === hari.slice(0, 4) ? "Modal saat ini" : `Modal akhir ${tahun}`, nilai: rp(d.totalSetoran) },
            ],
          },
          { tipe: "judul", teks: "Setoran modal" },
          {
            tipe: "tabel",
            kolom: [{ judul: "Tanggal", lebar: 0.25 }, { judul: "Keterangan", lebar: 0.45 }, { judul: "Nominal", lebar: 0.3, kanan: true }],
            baris: setoran.map((x) => [tgl(x.tanggal), x.keterangan ?? "Setoran modal", rp(x.nominal)]),
            kosong: "Tidak ada setoran pada tahun ini.",
          },
          { tipe: "judul", teks: "Penempatan modal" },
          {
            tipe: "tabel",
            kolom: [{ judul: "Tempat", lebar: 0.7 }, { judul: "Modal", lebar: 0.3, kanan: true }],
            baris: [
              ...d.proyek.map((p) => [p.nama, rp(p.modal)]),
              ...(d.modalUmum ? [["Perusahaan secara umum", rp(d.modalUmum)]] : []),
              ...(d.belumDitempatkan ? [["Belum ditempatkan", rp(d.belumDitempatkan)]] : []),
            ],
            kosong: "Belum ada modal yang ditempatkan.",
          },
          ...(pindah.length
            ? ([
                { tipe: "judul", teks: "Pemindahan modal yang disetujui investor" },
                {
                  tipe: "tabel",
                  kolom: [{ judul: "Disetujui", lebar: 0.18 }, { judul: "Dari", lebar: 0.3 }, { judul: "Ke", lebar: 0.3 }, { judul: "Nominal", lebar: 0.22, kanan: true }],
                  baris: pindah.map((x) => [tgl(x.investorAt!), x.dari, x.ke, rp(x.nominal)]),
                },
              ] as Blok[])
            : []),
          { tipe: "judul", teks: "Bagi hasil yang diterima" },
          tabelBagi(d.bagiHasil.filter((b) => b.status === "dibayar" && b.dibayar?.startsWith(tahun)).sort((a, b) => a.dibayar!.localeCompare(b.dibayar!)), "Tidak ada bagi hasil yang dibayar pada tahun ini."),
        ],
        penanda: sah,
        catatanAkhir: "Rekap ini dibuat dari catatan perusahaan sebagai arsip investor. Untuk pelaporan pajak, cocokkan dengan bukti potong yang diterbitkan.",
      },
    };
  }

  if (jenis === "setoran") {
    const d = await muatInvestor(ctx, investorId);
    const x = d.setoran.find((y) => y.id === q.get("id"));
    if (!x) throw new GalatApi(404, "Setoran tidak ditemukan.", "tidak_ada");
    return {
      berkas: `Tanda-Terima-Setoran-${x.tanggal}`,
      dok: {
        ...dasar,
        judul: "Tanda Terima Setoran Modal",
        nomor: `${d.perjanjian.nomor} / ${x.id.slice(0, 8).toUpperCase()}`,
        blok: [
          pihak(d),
          {
            tipe: "kv",
            lebarLabel: 105,
            baris: [
              ["Diterima tanggal", tanggalSurat(x.tanggal)],
              ["Nominal", rupiahDokumen(x.nominal)],
              ["Terbilang", terbilangRupiah(x.nominal)],
              ["Keterangan", x.keterangan ?? "Setoran modal"],
            ],
          },
          { tipe: "paragraf", teks: `${profil.nama} telah menerima setoran modal tersebut. Hak dan kewajiban kedua pihak mengikuti perjanjian nomor ${d.perjanjian.nomor}.` },
        ],
        penanda: sah,
      },
    };
  }
  throw new GalatApi(404, "Jenis dokumen tidak dikenal.", "tidak_ada");
}
