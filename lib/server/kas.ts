import type { KlienCloudflare } from "@/lib/cloudflare/client";
import { dipungutPembeli, geserBulan, saldoAkun } from "@/lib/buku";
import { geserHari, HARI_RAYA } from "@/lib/hak-kerja";
import { susunKas, susunMingguKas, type ButirKas } from "@/lib/kas";
import { hargaInvoice, JENIS_LAPOR, nilaiPotong, PPH_KLIEN, tenggat, type JenisLapor } from "@/lib/pajak-masa";
import { hariIniWib, muatBuku, muatPajakMasa } from "@/lib/server/buku";
import { muatPengingatErp } from "@/lib/server/pengingat-erp";
import { muatHak } from "@/lib/server/hak-kerja";

type R = Record<string, unknown>;
const n = (v: unknown) => Number(v ?? 0) || 0;
const GAJI = ["bersih", "potongan_bpjs", "bpjs_jht_p", "bpjs_jp_p", "bpjs_kes_p", "bpjs_jkk_p", "bpjs_jkm_p"];
const jml = (p: R | undefined, kolom: string[]) => ((p?.payroll_lines ?? []) as R[]).reduce((s, l) => s + kolom.reduce((x, k) => x + n(l[k]), 0), 0);
const rata = (x: number[]) => (x.length ? Math.round(x.reduce((a, b) => a + b, 0) / x.length) : 0);

/**
 * Perkiraan kas bulan ini dan dua bulan berikutnya. `saldo` diketik pengguna; bila kosong dipakai saldo bank
 * dan kas kecil di pembukuan.
 */
export async function muatPerkiraanKas(db: KlienCloudflare, saldo: number | null) {
  const hariIni = hariIniWib();
  const kini = hariIni.slice(0, 7);
  const raya = HARI_RAYA.find((h) => h.tanggal >= hariIni) ?? null;
  const [b, hak] = await Promise.all([muatBuku(db, kini), muatHak(db, raya?.tanggal ?? null)]);
  const d = b.data;

  const bayar = new Map<string, number>();
  for (const t of d.bank) if (t.referensi_no) bayar.set(`${t.arah}|${t.referensi_no}`, (bayar.get(`${t.arah}|${t.referensi_no}`) ?? 0) + n(t.nominal));
  const potong = new Map<unknown, number>();
  for (const p of d.potong) potong.set(p.invoice_id ?? p.bill_id, (potong.get(p.invoice_id ?? p.bill_id) ?? 0) + n(p.nilai));

  const butir: ButirKas[] = [];
  // Jatuh tempo dan tagihan yang belum lunas; potongan pajak klien tidak ikut masuk rekening.
  const [{ data: tempoInv }, { data: tempoBill }] = await Promise.all([
    db.from("invoices").select("id, jatuh_tempo").in("status", ["terkirim", "lewat_tempo"]),
    db.from("vendor_bills").select("id, jatuh_tempo").in("status", ["terbuka", "dijadwalkan"]),
  ]);
  const tInv = new Map((tempoInv ?? []).map((x) => [x.id as string, String(x.jatuh_tempo).slice(0, 10)]));
  const tBill = new Map((tempoBill ?? []).map((x) => [x.id as string, String(x.jatuh_tempo).slice(0, 10)]));
  const tarif = PPH_KLIEN[b.atur.pphKlien].tarif;
  for (const i of d.invoices) {
    const tanggal = tInv.get(String(i.id));
    if (!tanggal) continue;
    const nilai = n(i.nominal) - (dipungutPembeli(i) ? n(i.ppn) : 0) - (potong.get(i.id) ?? nilaiPotong(hargaInvoice(i), tarif)) - (bayar.get(`masuk|${i.nomor}`) ?? 0);
    butir.push({ jenis: "tagihan", label: `${i.klien} · ${i.nomor}${bayar.has(`masuk|${i.nomor}`) ? ", sisa tagihan" : ""}`, tanggal, nilai });
  }
  for (const v of d.bills) {
    const tanggal = tBill.get(String(v.id));
    if (!tanggal) continue;
    butir.push({ jenis: "hutang", label: `${v.vendor} · ${v.nomor}${bayar.has(`keluar|${v.nomor}`) ? ", sisa tagihan" : ""}`, tanggal, nilai: n(v.nominal) - (potong.get(v.id) ?? 0) - (bayar.get(`keluar|${v.nomor}`) ?? 0) });
  }

  // Retensi yang belum ditagih: ditagih saat masa pemeliharaan selesai, dibayar sekitar sebulan kemudian.
  for (const r of (await muatPengingatErp(db.db)).retensi) butir.push({ jenis: "tagihan", label: `Retensi ${r.klien} · ${r.nomorPo}`, tanggal: geserHari(r.sampai > hariIni ? r.sampai : hariIni, 30), nilai: r.nilai, perkiraan: true });

  // Gaji memakai rekap bulannya bila sudah ada, selain itu rata-rata tiga rekap terakhir tanpa THR dan bonus.
  const rekap = d.payroll.filter((p) => p.status !== "draf" && jml(p, GAJI) > 0).sort((x, y) => String(y.bulan).localeCompare(String(x.bulan)));
  const { data: komponen } = rekap.length ? { data: [] } : await db.from("salary_components").select("gaji_pokok, tunjangan_jabatan, employees(aktif)").eq("skema", "bulanan");
  // Belum pernah ada rekap: pakai gaji tetap yang sudah diisi di komponen gaji.
  const dariKomponen = ((komponen ?? []) as R[]).filter((k) => (k.employees as R | null)?.aktif).reduce((s, k) => s + n(k.gaji_pokok) + n(k.tunjangan_jabatan), 0);
  const rataGaji = !rekap.length ? dariKomponen : rata(rekap.slice(0, 3).map((p) => Math.max(0, jml(p, GAJI) - jml(p, ["bonus"]))));
  const rataPph = rata(rekap.slice(0, 3).map((p) => jml(p, ["pph21"])));
  for (let i = 0; i < 3; i++) {
    const bulan = geserBulan(kini, i);
    const p = rekap.find((x) => String(x.bulan).startsWith(bulan));
    // Rekap bulan ini yang sudah dikunci dan lewat tanggal gajian dianggap sudah ditransfer.
    if (i === 0 && p?.status === "dikunci" && hariIni > `${bulan}-25`) continue;
    const nilai = p ? jml(p, GAJI) : rataGaji;
    butir.push({ jenis: "gaji", label: "Gaji dan BPJS", tanggal: `${bulan}-25`, nilai, perkiraan: !p });
  }

  // THR dan kompensasi kontrak yang belum masuk rekap mana pun.
  if (raya) {
    const thr = hak.thr.filter((t) => !t.tercatat && !t.alasan).reduce((s, t) => s + t.nominal, 0);
    butir.push({ jenis: "hak", label: `THR ${raya.nama}`, tanggal: geserHari(raya.tanggal, -7), nilai: thr, perkiraan: true });
  }
  for (const k of hak.kontrak) if (!k.tercatat && k.sisa >= -31) butir.push({ jenis: "hak", label: `Kompensasi kontrak ${k.nama}`, tanggal: k.sampai, nilai: k.nominal, perkiraan: true });

  // Pajak satu bulan disetor bulan berikutnya: masa bulan lalu, bulan ini, dan bulan depan.
  const masa = [geserBulan(kini, -1), kini, geserBulan(kini, 1)];
  const [lalu, ini] = await Promise.all([muatPajakMasa(db, b, masa[0]), muatPajakMasa(db, b, masa[1])]);
  masa.forEach((m, i) => {
    const p = [lalu, ini][i];
    const nilai: Record<JenisLapor, [number, boolean]> = {
      ppn: [p?.ppn.bayar ?? 0, i > 0],
      pph21: p && p.pph21.orang.length ? [p.pph21.total, i > 0] : [rataPph, true],
      unifikasi: [p?.memotong.reduce((s, x) => s + n(x.nilai), 0) ?? 0, i > 0],
      pph25: [p?.pph25 ?? ini.pph25, false],
    };
    for (const j of Object.keys(nilai) as JenisLapor[]) {
      if (p?.lapor.some((l) => l.jenis === j && l.setor_tanggal)) continue;
      butir.push({ jenis: "pajak", label: `${JENIS_LAPOR[j]} masa ${m.slice(5)}/${m.slice(0, 4)}`, tanggal: tenggat(m, j).setor, nilai: nilai[j][0], perkiraan: nilai[j][1] });
    }
  });

  const saldoBuku = b.atur.mulai ? (() => { const s = saldoAkun(b.jurnal.filter((x) => x.tanggal <= hariIni)); return n(s.bank) + n(s.kasKecil); })() : null;
  const { data: draf } = await db.from("invoices").select("nominal").eq("status", "draf").is("batal_at", null);
  return {
    hariIni,
    saldo: saldo ?? saldoBuku ?? 0,
    sumberSaldo: saldo !== null ? ("ketik" as const) : saldoBuku !== null ? ("buku" as const) : ("kosong" as const),
    bulan: susunKas(hariIni, saldo ?? saldoBuku ?? 0, butir),
    minggu: susunMingguKas(hariIni, saldo ?? saldoBuku ?? 0, butir),
    draf: { jumlah: (draf ?? []).length, nilai: (draf ?? []).reduce((s, x) => s + n(x.nominal), 0) },
  };
}
