import type { KlienCloudflare } from "@/lib/cloudflare/client";
import { GalatApi } from "@/lib/server/konteks";
import { A4, ABU, ABU_MUDA, Hal, HIJAU, kaki, kopInvoice, siapkan, type Profil } from "@/lib/server/pdf-tagihan";
import { rupiahDokumen, tanggalSurat, terbilangRupiah } from "@/lib/tagihan";

export interface SiteSlip {
  nama: string;
  hari: number;
  upah: number;
  uang_makan: number;
  transport: number;
  tunjangan_site: number;
  lembur_jam: number;
  lembur: number;
}

export interface BarisSlip {
  employee_id: string;
  nama: string;
  nik: string | null;
  jabatan: string | null;
  status_kontrak: string | null;
  rekening: string | null;
  skema: "bulanan" | "harian";
  hari_masuk: number;
  lembur_jam: number;
  hari_sppd: number;
  gaji_pokok: number;
  tunjangan: number;
  uang_makan: number;
  transport: number;
  lembur: number;
  sppd: number;
  bonus: number;
  thr: number;
  kompensasi: number;
  potongan_bpjs: number;
  bpjs_jht: number;
  bpjs_jp: number;
  bpjs_kes: number;
  bpjs_perusahaan: number;
  pph21: number;
  potongan_lain: number;
  potongan_kasbon: number;
  bersih: number;
  catatan: string | null;
  site: SiteSlip[];
}

export interface DataSlip {
  profil: Profil;
  bulan: string; // YYYY-MM
  mulai: string;
  sampai: string; // eksklusif
  status: string;
  baris: BarisSlip[];
}

const n = (v: unknown) => Number(v ?? 0);

/** Muat data slip satu periode; `employeeId` membatasi ke satu karyawan. */
export async function muatSlip(admin: KlienCloudflare, bulan: string, employeeId?: string): Promise<DataSlip> {
  const [{ data: profil }, { data: per }] = await Promise.all([
    admin.from("profil_perusahaan").select("*").maybeSingle(),
    admin.from("payroll_periods").select("id, status, mulai, sampai").eq("bulan", `${bulan}-01`).maybeSingle(),
  ]);
  if (!profil) throw new GalatApi(500, "Profil perusahaan belum diisi.", "data_tidak_lengkap");
  if (!per) throw new GalatApi(404, "Periode ini belum direkap.", "tidak_ada");
  let q = admin
    .from("payroll_lines")
    .select(
      "id, employee_id, hari_masuk, lembur_jam, hari_sppd, gaji_pokok, tunjangan, uang_makan, transport, lembur, sppd, bonus, thr, kompensasi, potongan_bpjs, bpjs_jht, bpjs_jp, bpjs_kes, bpjs_jht_p, bpjs_jp_p, bpjs_kes_p, bpjs_jkk_p, bpjs_jkm_p, pph21, potongan_lain, potongan_kasbon, bersih, catatan, employees!payroll_lines_employee_id_fkey(nama, nik, jabatan, status_kontrak, rekening)",
    )
    .eq("period_id", per.id);
  if (employeeId) q = q.eq("employee_id", employeeId);
  const { data: lines } = await q;
  if (!lines?.length) throw new GalatApi(404, "Tidak ada baris gaji untuk periode ini.", "tidak_ada");
  const ids = lines.map((l) => l.id as string);
  const empIds = lines.map((l) => l.employee_id as string);
  const [{ data: rinci }, { data: sites }, { data: komp }] = await Promise.all([
    admin.from("payroll_line_sites").select("line_id, site_id, hari, upah, uang_makan, transport, tunjangan_site, lembur_jam, lembur").in("line_id", ids),
    admin.from("sites").select("id, nama"),
    admin.from("salary_components").select("employee_id, skema").in("employee_id", empIds),
  ]);
  const namaSite = new Map((sites ?? []).map((s) => [s.id as string, s.nama as string]));
  const skema = new Map((komp ?? []).map((k) => [k.employee_id as string, k.skema as "bulanan" | "harian"]));
  const awal = (per.mulai as string) ?? `${bulan}-01`;
  const akhir = (per.sampai as string) ?? new Date(Date.UTC(Number(bulan.slice(0, 4)), Number(bulan.slice(5, 7)), 1)).toISOString().slice(0, 10);

  const baris: BarisSlip[] = lines.map((l) => {
    const e = l.employees as unknown as { nama: string; nik: string | null; jabatan: string | null; status_kontrak: string | null; rekening: string | null };
    return {
      employee_id: l.employee_id as string,
      nama: e?.nama ?? "Karyawan",
      nik: e?.nik ?? null,
      jabatan: e?.jabatan ?? null,
      status_kontrak: e?.status_kontrak ?? null,
      rekening: e?.rekening ?? null,
      skema: skema.get(l.employee_id as string) ?? "bulanan",
      hari_masuk: n(l.hari_masuk),
      lembur_jam: n(l.lembur_jam),
      hari_sppd: n(l.hari_sppd),
      gaji_pokok: n(l.gaji_pokok),
      tunjangan: n(l.tunjangan),
      uang_makan: n(l.uang_makan),
      transport: n(l.transport),
      lembur: n(l.lembur),
      sppd: n(l.sppd),
      bonus: n(l.bonus) - n(l.thr) - n(l.kompensasi),
      thr: n(l.thr),
      kompensasi: n(l.kompensasi),
      potongan_bpjs: n(l.potongan_bpjs),
      bpjs_jht: n(l.bpjs_jht),
      bpjs_jp: n(l.bpjs_jp),
      bpjs_kes: n(l.bpjs_kes),
      bpjs_perusahaan: n(l.bpjs_jht_p) + n(l.bpjs_jp_p) + n(l.bpjs_kes_p) + n(l.bpjs_jkk_p) + n(l.bpjs_jkm_p),
      pph21: n(l.pph21),
      potongan_lain: n(l.potongan_lain),
      potongan_kasbon: n(l.potongan_kasbon),
      bersih: n(l.bersih),
      catatan: (l.catatan as string) ?? null,
      site: (rinci ?? [])
        .filter((r) => r.line_id === l.id)
        .map((r) => ({
          nama: r.site_id ? (namaSite.get(r.site_id as string) ?? "Site") : "Tanpa site",
          hari: n(r.hari),
          upah: n(r.upah),
          uang_makan: n(r.uang_makan),
          transport: n(r.transport),
          tunjangan_site: n(r.tunjangan_site),
          lembur_jam: n(r.lembur_jam),
          lembur: n(r.lembur),
        }))
        .sort((a, b) => b.hari - a.hari),
    };
  });
  baris.sort((a, b) => a.nama.localeCompare(b.nama));
  return { profil: profil as unknown as Profil, bulan, mulai: awal, sampai: akhir, status: per.status as string, baris };
}

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const labelBulan = (b: string) => `${BULAN[Number(b.slice(5, 7)) - 1]} ${b.slice(0, 4)}`;
const kemarin = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
const rp = (v: number) => rupiahDokumen(v).replace(/,00$/, "");
const STATUS_KONTRAK: Record<string, string> = { tetap: "Karyawan tetap", pkwt: "PKWT", harian: "Harian", eksternal: "Eksternal" };

/** Slip gaji dengan bentuk yang sama seperti invoice perusahaan: kotak bergaris, total abu-abu, bersih hijau. */
function halSlip(h: Hal, d: DataSlip, b: BarisSlip) {
  const W = h.p.getWidth();
  const L = 24;
  const R = W - 22;
  const tebal = 1.1;
  const u = 8.6;
  const tb = { size: u, font: h.f.tebal };
  const muat = (s: string, w: number) => {
    let x = s;
    while (x.length > 1 && h.lebar(x, u) > w) x = `${x.slice(0, -2)}…`;
    return x;
  };
  let y = kopInvoice(h, d);

  h.kotak(L, y, R - L, 60, { tebal });
  h.t("SLIP GAJI", W / 2, y + 27, { size: 11, font: h.f.tebal, tengah: true, garisBawah: true });
  h.t(`PERIODE ${labelBulan(d.bulan).toUpperCase()}  (${tanggalSurat(d.mulai)} s/d ${tanggalSurat(kemarin(d.sampai))})`, W / 2, y + 45, { size: 8, font: h.f.tebal, tengah: true });
  y += 60;

  // Data karyawan
  const data: [string, string][][] = [
    [
      ["Nama", b.nama],
      ["NIK", b.nik ?? "-"],
      ["Jabatan", b.jabatan ?? "-"],
    ],
    [
      ["Status", `${STATUS_KONTRAK[b.status_kontrak ?? ""] ?? "-"}, gaji ${b.skema}`],
      ["Kehadiran", `${b.hari_masuk} hari${b.lembur_jam ? `, lembur ${b.lembur_jam} jam` : ""}${b.hari_sppd ? `, dinas ${b.hari_sppd} hari` : ""}`],
      ["Rekening", b.rekening ?? "-"],
    ],
  ];
  const tengah = (L + R) / 2;
  const rb = 15;
  h.kotak(L, y, R - L, rb * 3, { tebal });
  h.garis(tengah, y, tengah, y + rb * 3);
  data.forEach((isi, k) => {
    const x = k ? tengah : L;
    isi.forEach(([a, v], i) => {
      if (i) h.garis(x, y + i * rb, k ? R : tengah, y + i * rb, 0.5);
      h.t(a, x + 6, y + i * rb + 10.8, tb);
      h.t(`:  ${muat(v, tengah - L - 74)}`, x + 62, y + i * rb + 10.8, { size: u });
    });
  });
  y += rb * 3;

  // Rincian per site
  if (b.site.length) {
    const c = [L, L + 178, L + 214, L + 284, L + 352, L + 418, L + 484, R];
    const kepala = ["SITE", "HARI", "UPAH", "UANG MAKAN", "TRANSPORT", "TUNJ. SITE", "LEMBUR"];
    h.kotak(L, y, R - L, 18, { tebal });
    kepala.forEach((j, i) => h.t(j, (c[i] + c[i + 1]) / 2, y + 12, { size: 8, font: h.f.tebal, tengah: true }));
    const y0 = y;
    y += 18;
    b.site.forEach((s, n) => {
      if (n) h.garis(L, y, R, y, 0.35, ABU);
      const sel = [s.hari ? String(s.hari) : "-", rp(s.upah), rp(s.uang_makan), rp(s.transport), rp(s.tunjangan_site), s.lembur ? rp(s.lembur) : "-"];
      h.t(muat(s.nama, c[1] - c[0] - 8), L + 4, y + 11, { size: u });
      sel.forEach((v, i) => h.t(v, c[i + 2] - 4, y + 11, { size: u, kanan: true }));
      y += rb;
    });
    h.kotak(L, y0, R - L, y - y0, { tebal });
    for (const x of c.slice(1, -1)) h.garis(x, y0, x, y, 0.5);
  }

  // Pendapatan & potongan
  const tunjSite = b.site.reduce((x, s) => x + s.tunjangan_site, 0);
  const pendapatan: [string, number][] = [
    [b.skema === "harian" ? "Upah harian" : "Gaji pokok", b.gaji_pokok],
    ["Tunjangan jabatan", b.tunjangan - tunjSite],
    ["Tunjangan site", tunjSite],
    ["Uang makan", b.uang_makan],
    ["Transport", b.transport],
    ["Lembur", b.lembur],
    ["Perjalanan dinas", b.sppd],
    ["Tunjangan Hari Raya", b.thr],
    ["Kompensasi akhir kontrak", b.kompensasi],
    ["Bonus / penyesuaian", b.bonus],
    ["Pengembalian PPh 21", Math.max(0, -b.pph21)],
  ].filter(([, v], i) => i === 0 || v) as [string, number][];
  const potongan: [string, number][] = [
    ["BPJS Jaminan Hari Tua (2%)", b.bpjs_jht],
    ["BPJS Jaminan Pensiun (1%)", b.bpjs_jp],
    ["BPJS Kesehatan (1%)", b.bpjs_kes],
    ["BPJS karyawan", b.potongan_bpjs - b.bpjs_jht - b.bpjs_jp - b.bpjs_kes],
    ["PPh 21", Math.max(0, b.pph21)],
    ["Cicilan kasbon", b.potongan_kasbon],
    ["Potongan lain", b.potongan_lain],
  ].filter(([, v]) => v) as [string, number][];
  const nBaris = Math.max(pendapatan.length, potongan.length, 4);
  const tinggi = 18 + nBaris * rb + 6;
  h.kotak(L, y, R - L, 18, { tebal });
  h.kotak(L, y, R - L, tinggi, { tebal });
  h.kotak(L, y + tinggi, R - L, rb, { isi: ABU_MUDA, tebal });
  h.garis(tengah, y, tengah, y + tinggi + rb);
  ([["PENDAPATAN", pendapatan, L, tengah], ["POTONGAN", potongan, tengah, R]] as [string, [string, number][], number, number][]).forEach(([judul, isi, x1, x2]) => {
    h.t(judul, (x1 + x2) / 2, y + 12, { size: 8, font: h.f.tebal, tengah: true });
    if (!isi.length) h.t("Tidak ada", x1 + 6, y + 31, { size: u, warna: ABU });
    isi.forEach(([k, v], i) => {
      h.t(k, x1 + 6, y + 31 + i * rb, { size: u });
      h.t(rp(v), x2 - 5, y + 31 + i * rb, { size: u, kanan: true });
    });
    h.t(`TOTAL ${judul}`, x1 + 6, y + tinggi + 10.8, tb);
    h.t(rp(isi.reduce((n, [, v]) => n + v, 0)), x2 - 5, y + tinggi + 10.8, { ...tb, kanan: true });
  });
  y += tinggi + rb;

  // Gaji bersih
  h.kotak(L, y, R - L, 22, { isi: HIJAU, tebal });
  h.t("GAJI BERSIH DITERIMA", L + 6, y + 14.6, { size: 10, font: h.f.tebal });
  h.t(rp(b.bersih), R - 5, y + 15, { size: 12, font: h.f.tebal, kanan: true });
  y += 22;
  h.t(b.bersih >= 0 ? `(${terbilangRupiah(b.bersih)})` : "Minus: periksa potongan", L + 6, y + 14, { size: 8.6, font: h.f.tebalMiring });
  y += 26;
  if (b.bpjs_perusahaan) {
    h.t(`Iuran BPJS yang dibayar perusahaan untuk Anda bulan ini: ${rp(b.bpjs_perusahaan)}. Tidak dipotong dari gaji.`, L + 6, y, { size: 8, warna: ABU });
    y += 14;
  }
  if (b.catatan) {
    y = h.bungkus(`Catatan: ${b.catatan}`, L + 6, y + 2, R - L - 12, { size: u, warna: ABU }) + 6;
  }

  // Tanda tangan
  y += 10;
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  h.t(`${d.profil.kota_surat}, ${tanggalSurat(hariIni)}`, R - 90, y, { ...tb, tengah: true });
  y += 14;
  h.t("Diterima oleh,", L + 110, y, { ...tb, tengah: true });
  h.t("Disetujui oleh,", R - 90, y, { ...tb, tengah: true });
  y += 60;
  h.t(b.nama, L + 110, y, { ...tb, tengah: true });
  h.garis(L + 24, y + 4, L + 196, y + 4);
  h.garis(R - 176, y + 4, R - 4, y + 4);
  h.t(d.profil.penandatangan_nama ?? "HRD", R - 90, y, { ...tb, tengah: true });
  h.t((d.profil.penandatangan_jabatan ?? "").toUpperCase(), R - 90, y + 15, { size: 8, font: h.f.tebal, tengah: true });

  h.t("Slip ini rahasia dan hanya untuk karyawan yang bersangkutan.", W / 2, h.h - 60, { size: 7.5, tengah: true, warna: ABU });
  if (d.status !== "dikunci") h.t("DRAF - periode belum dikunci", W / 2, h.h - 72, { size: 8, font: h.f.tebal, tengah: true, warna: ABU });
  kaki(h, d);
}

export async function buatSlip(d: DataSlip): Promise<Uint8Array> {
  const { pdf, f } = await siapkan();
  pdf.setTitle(`Slip gaji ${labelBulan(d.bulan)}${d.baris.length === 1 ? ` - ${d.baris[0].nama}` : ""}`);
  pdf.setAuthor(d.profil.nama);
  for (const b of d.baris) halSlip(new Hal(pdf.addPage(A4), f), d, b);
  return pdf.save();
}
