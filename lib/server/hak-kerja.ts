import { berkontrak, bulanGaji, hitungKompensasi, hitungThr, selisihHari } from "@/lib/hak-kerja";
import type { KlienCloudflare } from "@/lib/cloudflare/client";
import { hariIniWib } from "@/lib/server/buku";
import { GalatApi } from "@/lib/server/konteks";

type R = Record<string, unknown>;
const n = (v: unknown) => Number(v ?? 0);

export interface HakTercatat { id: string; bulan: string; nominal: number; terkunci: boolean; sampai: string }
export interface BarisKontrak { id: string; nama: string; status: string; mulai: string | null; sampai: string; sisa: number; masa: number; upah: number; nominal: number; bulan: string; lebihLimaTahun: boolean; tercatat: HakTercatat | null }
export interface BarisThr { id: string; nama: string; mulai: string | null; masa: number; upah: number; nominal: number; alasan: string | null; tercatat: HakTercatat | null }

async function baca(q: PromiseLike<{ data: unknown; error: { message?: string } | null }>): Promise<R[]> {
  const { data, error } = await q;
  // Sebagian data hilang bisa membuat hak karyawan salah hitung, jadi lebih baik berhenti.
  if (error) throw new GalatApi(500, "Data karyawan gagal dimuat. Coba lagi.", "galat_server");
  return (data ?? []) as R[];
}

/** Hak kompensasi akhir kontrak dan THR semua karyawan. `hariRaya` kosong berarti THR tidak dihitung. */
export async function muatHak(db: KlienCloudflare, hariRaya: string | null) {
  const hariIni = hariIniWib();
  const [emp, komp, periode, hak, profil] = await Promise.all([
    baca(db.from("employees").select("id, nama, status_kontrak, mulai_kerja, kontrak_mulai, kontrak_sampai, berhenti, aktif, cuti_tahun").eq("jenis", "internal").neq("status_kontrak", "eksternal").order("nama")),
    baca(db.from("salary_components").select("employee_id, skema, gaji_pokok, tunjangan_jabatan")),
    baca(db.from("payroll_periods").select("id, bulan, status").order("bulan", { ascending: false })),
    baca(db.from("hak_gaji").select("*").order("sampai", { ascending: false })),
    baca(db.from("profil_perusahaan").select("payroll_mulai_tanggal")),
  ]);
  const mulaiTanggal = n(profil[0]?.payroll_mulai_tanggal) || 1;
  const kunci = new Set(periode.filter((p) => p.status === "dikunci").map((p) => String(p.bulan)));
  const catat = (h: R | undefined): HakTercatat | null => (h ? { id: String(h.id), bulan: String(h.bulan).slice(0, 7), nominal: n(h.nominal), terkunci: kunci.has(String(h.bulan)), sampai: String(h.sampai) } : null);
  const sc = new Map(komp.map((k) => [k.employee_id, k]));
  const bulanPer = new Map(periode.map((p) => [p.id, String(p.bulan).slice(0, 7)]));
  const harian = emp.filter((e) => sc.get(e.id)?.skema === "harian").map((e) => String(e.id));
  const upahBulan = new Map<string, { bulan: string; upah: number }[]>();
  if (harian.length)
    for (const l of await baca(db.from("payroll_lines").select("employee_id, period_id, gaji_pokok").in("employee_id", harian))) {
      if (n(l.gaji_pokok) <= 0) continue;
      const k = String(l.employee_id);
      upahBulan.set(k, [...(upahBulan.get(k) ?? []), { bulan: bulanPer.get(l.period_id) ?? "", upah: n(l.gaji_pokok) }]);
    }
  /** Upah sebulan: gaji pokok dan tunjangan jabatan, atau rata-rata paling lama 12 bulan terakhir bagi pekerja harian. */
  const upah = (id: string, sampai: string) => {
    const k = sc.get(id);
    if (!k) return 0;
    if (k.skema !== "harian") return n(k.gaji_pokok) + n(k.tunjangan_jabatan);
    const x = (upahBulan.get(id) ?? []).filter((b) => b.bulan <= sampai.slice(0, 7)).sort((a, b) => b.bulan.localeCompare(a.bulan)).slice(0, 12);
    return x.length ? Math.round(x.reduce((s, b) => s + b.upah, 0) / x.length) : 0;
  };

  const kontrak: BarisKontrak[] = [];
  const thr: BarisThr[] = [];
  for (const e of emp) {
    const id = String(e.id);
    const berhenti = (e.berhenti as string | null) ?? null;
    const punya = hak.filter((h) => h.employee_id === id);
    const akhir = [e.kontrak_sampai as string | null, berhenti].filter(Boolean).sort()[0] as string | undefined;
    if (berkontrak(e.status_kontrak) && akhir) {
      const mulai = ((e.kontrak_mulai ?? e.mulai_kerja) as string | null) ?? null;
      const tercatat = catat(punya.find((h) => h.jenis === "kompensasi" && h.sampai === akhir));
      const sisa = selisihHari(hariIni, akhir);
      if (e.aktif || tercatat || sisa > -90) {
        const u = upah(id, akhir);
        const h = mulai ? hitungKompensasi(u, mulai, akhir) : { masa: 0, nominal: 0 };
        kontrak.push({
          id, nama: String(e.nama), status: String(e.status_kontrak), mulai, sampai: akhir, sisa, ...h, upah: u, bulan: bulanGaji(akhir, mulaiTanggal), tercatat,
          lebihLimaTahun: Boolean(e.mulai_kerja && selisihHari(String(e.mulai_kerja), akhir) > 5 * 365.25),
        });
      }
    }
    if (hariRaya && e.aktif) {
      const mulai = (e.mulai_kerja as string | null) ?? null;
      const u = upah(id, hariRaya);
      const h = mulai ? hitungThr(u, mulai, hariRaya) : { masa: 0, nominal: 0 };
      // Satu kali setahun: karyawan yang sudah menerima THR untuk hari raya lain tidak ditawari lagi.
      const dekat = punya.find((x) => x.jenis === "thr" && Math.abs(selisihHari(String(x.sampai), hariRaya)) < 300);
      const alasan = !mulai
        ? "Tanggal mulai kerja belum diisi"
        : akhir && akhir < hariRaya
          ? "Kontrak berakhir sebelum hari raya"
          : h.masa < 1
            ? "Masa kerja belum satu bulan"
            : u <= 0
              ? sc.get(id)?.skema === "harian" ? "Belum ada rekap upah" : "Komponen gaji belum diisi"
              : null;
      thr.push({ id, nama: String(e.nama), mulai, ...h, upah: u, alasan, tercatat: catat(dekat) });
    }
  }
  kontrak.sort((a, b) => a.sampai.localeCompare(b.sampai));
  return { hariIni, kontrak, thr, kunci, mulaiTanggal, karyawan: emp };
}
