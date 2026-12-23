import { NextResponse } from "next/server";
import { z } from "zod";
import { WILAYAH_PSH } from "@/components/situs/data";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { hitungPlts } from "@/lib/plts";
import { cekBatasLajuPersisten, ipDari } from "@/lib/server/batas-laju";
import { buatDokumenResmi, responsPdf } from "@/lib/server/pdf-dokumen";
import type { Profil } from "@/lib/server/pdf-tagihan";

const angka = (min: number, maks: number) => z.coerce.number().finite().min(min).max(maks);
const Masukan = z.object({
  kwh: angka(0.1, 200_000),
  tarif: angka(1, 20_000),
  atap: angka(0, 1_000_000),
  wp: angka(100, 1_000),
  psh: angka(1, 8),
  eff: angka(1, 99),
  buffer: angka(0, 100),
  harga: angka(0, 200),
  eskalasi: angka(0, 50),
  siang: angka(1, 100).default(100),
  sistem: z.enum(["ongrid", "hybrid", "offgrid"]),
});

const n = (v: number, d = 0) => v.toLocaleString("id-ID", { maximumFractionDigits: d });
const rp = (v: number) => `Rp${n(Math.round(v))}`;
const SISTEM = { ongrid: "On-grid (tanpa baterai)", hybrid: "Hybrid (dengan baterai cadangan)", offgrid: "Off-grid (mandiri tanpa PLN)" };

/** GET /api/pdf/plts: hasil kalkulator PLTS berkop perusahaan. Dihitung ulang di server dari isian pengunjung. */
export async function GET(req: Request) {
  if (!(await cekBatasLajuPersisten(`pdf-plts:${ipDari(req)}`, 20, 60 * 60_000))) {
    return NextResponse.json({ galat: "Terlalu sering mengunduh. Coba lagi nanti." }, { status: 429 });
  }
  const p = Masukan.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!p.success) return NextResponse.json({ galat: "Isian kalkulator tidak valid." }, { status: 422 });
  const m = p.data;
  const h = hitungPlts({ kwhHari: m.kwh, tarif: m.tarif, luasAtap: m.atap, wp: m.wp, psh: m.psh, effPct: m.eff, bufferPct: m.buffer, hargaKwpJuta: m.harga, eskalasiPct: m.eskalasi, siangPct: m.siang });
  const { data: profil } = await (await buatKlienAdmin()).from("profil_perusahaan").select("*").maybeSingle();
  if (!profil) return NextResponse.json({ galat: "Layanan belum siap." }, { status: 503 });

  let kumulatif = -h.biayaInvestasi;
  const tahunan = h.hematPerTahun.map((v, i) => {
    kumulatif += v;
    return [String(i + 1), rp(v), kumulatif < 0 ? `-${rp(-kumulatif)}` : rp(kumulatif)];
  });
  const isi = await buatDokumenResmi({
    profil: profil as unknown as Profil,
    judul: "Perkiraan PLTS",
    tanggal: new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10),
    blok: [
      {
        tipe: "ringkasan",
        item: [
          { label: "Kapasitas", nilai: `${n(h.kwpActual, 1)} kWp` },
          { label: "Hemat per bulan", nilai: rp(h.hematTahun1 / 12) },
          { label: "Balik modal", nilai: h.breakeven ? `${n(h.breakeven, 1)} tahun` : "Lebih dari 10 tahun" },
        ],
      },
      { tipe: "judul", teks: "Isian Anda" },
      {
        tipe: "kv",
        baris: [
          ["Pemakaian listrik", `${n(m.kwh, 1)} kWh per hari`],
          ["Tarif listrik", `${rp(m.tarif)} per kWh`],
          ["Lokasi", WILAYAH_PSH.find((w) => w.psh === m.psh)?.labelId ?? `${n(m.psh, 1)} jam matahari per hari`],
          ["Luas atap", m.atap ? `${n(m.atap)} m2` : "Belum diisi"],
          ["Jenis sistem", SISTEM[m.sistem]],
          ...(m.siang < 100 ? ([["Dipakai siang hari", `${n(m.siang)}% dari pemakaian`]] as [string, string][]) : []),
        ],
      },
      { tipe: "judul", teks: "Hasil perhitungan" },
      {
        tipe: "kv",
        baris: [
          ["Jumlah panel", `${n(h.nPanel)} panel, masing-masing ${n(m.wp)} Wp`],
          ["Produksi listrik", `${n(h.produksiBersih, 1)} kWh per hari`],
          ["Kebutuhan terpenuhi", `${n(h.coveragePct)}%`],
          ["Perkiraan investasi", `${rp(h.biayaInvestasi)} (${n(m.harga, 1)} juta per kWp)`],
          ["Emisi yang dihindari", `${n(h.co2Ton, 1)} ton CO2 per tahun`],
          ...(h.roofWarning ? ([["Catatan atap", `Atap memuat sekitar ${n(h.maxPanelByRoof)} panel, kebutuhan ${n(h.nPanel)} panel. Perlu dibahas saat survei.`]] as [string, string][]) : []),
        ],
      },
      { tipe: "judul", teks: "Hemat selama 10 tahun" },
      {
        tipe: "tabel",
        kolom: [
          { judul: "Tahun", lebar: 1, tengah: true },
          { judul: "Hemat", lebar: 3, kanan: true },
          { judul: "Posisi modal", lebar: 3, kanan: true },
        ],
        baris: tahunan,
        total: [{ label: "Total hemat 10 tahun", nilai: rp(h.totalHemat), tebal: true }],
      },
      { tipe: "paragraf", kecil: true, abu: true, teks: `Perkiraan awal, bukan penawaran harga. Dihitung dengan efisiensi sistem ${n(m.eff)}%, cadangan ${n(m.buffer)}%, dan kenaikan tarif ${n(m.eskalasi, 1)}% per tahun, belum termasuk biaya perawatan dan penggantian alat. Angka final mengikuti survei lokasi.` },
    ],
  });
  return responsPdf(isi, "Perkiraan-PLTS-Magflow.pdf", true);
}
