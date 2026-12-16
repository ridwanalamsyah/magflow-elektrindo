import type { KlienCloudflare } from "@/lib/cloudflare/client";
import { rgb } from "pdf-lib";
import { GalatApi } from "@/lib/server/konteks";
import { A4, ABU, ABU_MUDA, Hal, kaki, kopSurat, siapkan, type Profil } from "@/lib/server/pdf-tagihan";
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
  potongan_bpjs: number;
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
      "id, employee_id, hari_masuk, lembur_jam, hari_sppd, gaji_pokok, tunjangan, uang_makan, transport, lembur, sppd, bonus, potongan_bpjs, pph21, potongan_lain, potongan_kasbon, bersih, catatan, employees!payroll_lines_employee_id_fkey(nama, nik, jabatan, status_kontrak, rekening)",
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
      bonus: n(l.bonus),
      potongan_bpjs: n(l.potongan_bpjs),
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

function halSlip(h: Hal, d: DataSlip, b: BarisSlip) {
  const W = h.p.getWidth();
  const L = 48;
  const R = W - 48;
  let y = kopSurat(h, d);

  h.t("SLIP GAJI", W / 2, y + 6, { size: 14, font: h.f.tebal, tengah: true });
  h.t(`Periode ${labelBulan(d.bulan)}  ·  ${tanggalSurat(d.mulai)} s/d ${tanggalSurat(kemarin(d.sampai))}`, W / 2, y + 22, { size: 9, tengah: true, warna: ABU });
  y += 44;

  // Data karyawan
  const kiri: [string, string][] = [
    ["Nama", b.nama],
    ["NIK", b.nik ?? "-"],
    ["Jabatan", b.jabatan ?? "-"],
  ];
  const kanan: [string, string][] = [
    ["Status", `${STATUS_KONTRAK[b.status_kontrak ?? ""] ?? "-"} · gaji ${b.skema}`],
    ["Kehadiran", `${b.hari_masuk} hari${b.lembur_jam ? ` · lembur ${b.lembur_jam} jam` : ""}${b.hari_sppd ? ` · dinas ${b.hari_sppd} hari` : ""}`],
    ["Rekening", b.rekening ?? "-"],
  ];
  h.kotak(L, y - 4, R - L, 52, { isi: rgb(0.97, 0.97, 0.98), garis: ABU_MUDA });
  kiri.forEach(([k, v], i) => {
    h.t(k, L + 10, y + 10 + i * 14, { size: 8.5, warna: ABU });
    h.t(v, L + 62, y + 10 + i * 14, { size: 9, font: i === 0 ? h.f.tebal : h.f.reg });
  });
  kanan.forEach(([k, v], i) => {
    h.t(k, L + 270, y + 10 + i * 14, { size: 8.5, warna: ABU });
    h.t(v, L + 330, y + 10 + i * 14, { size: 9 });
  });
  y += 66;

  // Rincian per site
  if (b.site.length) {
    h.t("Rincian per site", L, y, { size: 9.5, font: h.f.tebal });
    y += 8;
    const kanan = [L + 205, L + 275, L + 340, L + 400, L + 460, R];
    const judul = ["Site", "Hari", "Upah", "Uang makan", "Transport", "Tunj. site", "Lembur"];
    h.kotak(L, y, R - L, 16, { isi: ABU_MUDA, garis: null });
    judul.forEach((j, i) => (i === 0 ? h.t(j, L + 4, y + 11, { size: 8, font: h.f.tebal }) : h.t(j, kanan[i - 1] - 4, y + 11, { size: 8, font: h.f.tebal, kanan: true })));
    y += 16;
    for (const s of b.site) {
      const sel = [s.hari ? String(s.hari) : "-", rp(s.upah), rp(s.uang_makan), rp(s.transport), rp(s.tunjangan_site), s.lembur ? `${rp(s.lembur)}` : "-"];
      const nama = s.nama.length > 34 ? `${s.nama.slice(0, 33)}…` : s.nama;
      h.t(nama, L + 4, y + 11, { size: 8.5 });
      sel.forEach((v, i) => h.t(v, kanan[i] - 4, y + 11, { size: 8.5, kanan: true }));
      h.garis(L, y + 16, R, y + 16, 0.4, ABU_MUDA);
      y += 16;
    }
    y += 14;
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
    ["Bonus / penyesuaian", b.bonus],
  ].filter(([, v], i) => i === 0 || v) as [string, number][];
  const potongan: [string, number][] = [
    ["BPJS karyawan", b.potongan_bpjs],
    ["PPh 21", b.pph21],
    ["Cicilan kasbon", b.potongan_kasbon],
    ["Potongan lain", b.potongan_lain],
  ].filter(([, v]) => v) as [string, number][];
  const totP = pendapatan.reduce((x, [, v]) => x + v, 0);
  const totQ = potongan.reduce((x, [, v]) => x + v, 0);

  const kolom = (judul: string, isi: [string, number][], total: number, x: number, w: number) => {
    let yy = y;
    h.kotak(x, yy, w, 18, { isi: ABU_MUDA, garis: null });
    h.t(judul, x + 6, yy + 12.5, { size: 9, font: h.f.tebal });
    yy += 18;
    if (!isi.length) {
      h.t("Tidak ada", x + 6, yy + 13, { size: 8.5, warna: ABU });
      yy += 18;
    }
    for (const [k, v] of isi) {
      h.t(k, x + 6, yy + 13, { size: 9 });
      h.t(rp(v), x + w - 6, yy + 13, { size: 9, kanan: true });
      yy += 18;
    }
    return { yy, total, x, w };
  };
  const wKol = (R - L - 16) / 2;
  const a = kolom("Pendapatan", pendapatan, totP, L, wKol);
  const c = kolom("Potongan", potongan, totQ, L + wKol + 16, wKol);
  const yTot = Math.max(a.yy, c.yy) + 2;
  for (const k of [a, c]) {
    h.garis(k.x, yTot, k.x + k.w, yTot, 0.8);
    h.t(k === a ? "Total pendapatan" : "Total potongan", k.x + 6, yTot + 14, { size: 9, font: h.f.tebal });
    h.t(rp(k.total), k.x + k.w - 6, yTot + 14, { size: 9, font: h.f.tebal, kanan: true });
  }
  y = yTot + 34;

  // Gaji bersih
  h.kotak(L, y, R - L, 40, { isi: rgb(0.9, 0.95, 1), garis: rgb(0.02, 0.29, 0.64), tebal: 1 });
  h.t("GAJI BERSIH DITERIMA", L + 12, y + 17, { size: 10, font: h.f.tebal });
  h.t(rp(b.bersih), R - 12, y + 18, { size: 14, font: h.f.tebal, kanan: true });
  h.t(b.bersih >= 0 ? terbilangRupiah(b.bersih) : "Minus: periksa potongan", L + 12, y + 32, { size: 8, font: h.f.miring, warna: ABU });
  y += 56;
  if (b.catatan) {
    h.t(`Catatan: ${b.catatan}`, L, y, { size: 8.5, warna: ABU });
    y += 16;
  }

  // Tanda tangan
  y += 10;
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  h.t(`${d.profil.kota_surat}, ${tanggalSurat(hariIni)}`, R - 90, y, { size: 9, tengah: true });
  y += 14;
  h.t("Diterima oleh,", L + 90, y, { size: 9, tengah: true });
  h.t("Disetujui oleh,", R - 90, y, { size: 9, tengah: true });
  y += 60;
  h.t(b.nama, L + 90, y, { size: 9, font: h.f.tebal, tengah: true, garisBawah: true });
  h.t(d.profil.penandatangan_nama ?? "HRD", R - 90, y, { size: 9, font: h.f.tebal, tengah: true, garisBawah: true });
  h.t(d.profil.penandatangan_jabatan ?? "", R - 90, y + 12, { size: 8.5, tengah: true });

  h.t("Slip ini rahasia dan hanya untuk karyawan yang bersangkutan.", W / 2, h.h - 50, { size: 7.5, tengah: true, warna: ABU });
  if (d.status !== "dikunci") h.t("DRAF - periode belum dikunci", W / 2, h.h - 60, { size: 8, font: h.f.tebal, tengah: true, warna: rgb(0.71, 0.19, 0.16) });
  kaki(h, d);
}

export async function buatSlip(d: DataSlip): Promise<Uint8Array> {
  const { pdf, f } = await siapkan();
  pdf.setTitle(`Slip gaji ${labelBulan(d.bulan)}${d.baris.length === 1 ? ` - ${d.baris[0].nama}` : ""}`);
  pdf.setAuthor(d.profil.nama);
  for (const b of d.baris) halSlip(new Hal(pdf.addPage(A4), f), d, b);
  return pdf.save();
}
