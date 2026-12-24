import { z } from "zod";
import { zTanggal } from "@/lib/tanggal-sah";
import { geserHari, masaKerja } from "@/lib/hak-kerja";
import { hariIniWib } from "@/lib/server/buku";
import { muatHak } from "@/lib/server/hak-kerja";
import { galatDb, GalatApi, punyaPeranGlobal, wajibInternal, type Konteks } from "@/lib/server/konteks";

/** THR, kompensasi akhir kontrak, gaji sebelum memakai panel, dan jatah cuti. Khusus HR dan direktur pusat. */

const uuid = z.guid();
const tanggal = zTanggal;
const bulan = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/, "Bulan tidak valid");
const uang = z.number().int().min(0).max(100_000_000_000);
const bulanKe = z.coerce.number().int().min(1).max(11);

export const SKEMA_HAK = {
  hak_kompensasi: z.object({ employeeId: uuid, bulan }),
  hak_thr: z.object({ employeeId: uuid.optional(), hariRaya: tanggal, bulan }),
  hak_batal: z.object({ id: uuid }),
  gaji_awal_simpan: z.object({
    employeeId: uuid, tahun: z.coerce.number().int().min(2024).max(2100), mulaiBulan: bulanKe, sampaiBulan: bulanKe,
    gaji: uang, lain: uang.optional(), bonus: uang.optional(), asuransi: uang.optional(), iuran: uang.optional(), pajak: uang.optional(),
  }).refine((d) => d.sampaiBulan >= d.mulaiBulan, "Bulan selesai mendahului bulan mulai."),
  gaji_awal_hapus: z.object({ employeeId: uuid, tahun: z.number().int() }),
  cuti_jatah: z.object({ tahun: z.number().int().min(2024).max(2100), sisa: z.enum(["hangus", "bawa"]) }),
} as const;
export type AksiHak = keyof typeof SKEMA_HAK;
type D<A extends AksiHak> = z.output<(typeof SKEMA_HAK)[A]>;

const n = (v: unknown) => Number(v ?? 0);
const audit = (ctx: Konteks, aksi: string, tabel: string, data: unknown) => ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi, tabel, data_baru: data });

async function wajibTerbuka(ctx: Konteks, bln: string) {
  const { data } = await ctx.admin.from("payroll_periods").select("id, status").eq("bulan", `${bln}-01`).maybeSingle();
  if (data?.status === "dikunci") throw new GalatApi(409, "Payroll bulan itu sudah dikunci. Pilih bulan lain.", "terkunci");
  return data?.id as string | undefined;
}

/** Periode yang sudah direkap langsung ikut berubah; yang belum akan mengambilnya saat direkap. */
async function terapkan(ctx: Konteks, employeeId: string, bln: string, periodId: string | undefined) {
  if (!periodId) return;
  const [{ data: l }, { data: hak }] = await Promise.all([
    ctx.admin.from("payroll_lines").select("*").eq("period_id", periodId).eq("employee_id", employeeId).maybeSingle(),
    ctx.admin.from("hak_gaji").select("jenis, nominal").eq("employee_id", employeeId).eq("bulan", `${bln}-01`),
  ]);
  if (!l) return;
  const jumlah = (j: string) => (hak ?? []).filter((h) => h.jenis === j).reduce((s, h) => s + n(h.nominal), 0);
  const thr = jumlah("thr");
  const kompensasi = jumlah("kompensasi");
  const beda = thr + kompensasi - n(l.thr) - n(l.kompensasi);
  const { error } = await ctx.admin.from("payroll_lines").update({ thr, kompensasi, bonus: n(l.bonus) + beda, bersih: n(l.bersih) + beda }).eq("id", l.id);
  if (error) galatDb(error, "Baris gaji gagal diperbarui.");
  const { error: ePph } = await ctx.admin.rpc("hitung_ulang_pph", { p_line: l.id });
  if (ePph) galatDb(ePph, "PPh 21 gagal dihitung.");
}

async function catat(ctx: Konteks, periodId: string | undefined, h: { employeeId: string; jenis: "thr" | "kompensasi"; bulan: string; mulai: string; sampai: string; masa: number; upah: number; nominal: number }) {
  const { error } = await ctx.admin.from("hak_gaji").insert({ employee_id: h.employeeId, jenis: h.jenis, bulan: `${h.bulan}-01`, mulai: h.mulai, sampai: h.sampai, masa: h.masa, upah: h.upah, nominal: h.nominal, dibuat_oleh: ctx.pegawai.id });
  if (error?.code === "23505") throw new GalatApi(409, "Sudah pernah dimasukkan ke payroll.", "duplikat");
  if (error) galatDb(error, "Gagal disimpan.");
  await terapkan(ctx, h.employeeId, h.bulan, periodId);
}

export async function jalankanHak(ctx: Konteks, aksi: AksiHak, data: unknown): Promise<Record<string, unknown>> {
  wajibInternal(ctx);
  if (!punyaPeranGlobal(ctx, ["hr", "direktur"])) throw new GalatApi(403, "Anda tidak punya hak untuk tindakan ini.", "tanpa_hak");
  switch (aksi) {
    case "hak_kompensasi": {
      const d = data as D<"hak_kompensasi">;
      const pid = await wajibTerbuka(ctx, d.bulan);
      const k = (await muatHak(ctx.admin, null)).kontrak.find((x) => x.id === d.employeeId);
      if (!k) throw new GalatApi(404, "Karyawan ini tidak punya kontrak dengan tanggal berakhir.", "tidak_ada");
      if (k.tercatat) throw new GalatApi(409, "Kompensasi kontrak ini sudah dimasukkan ke payroll.", "duplikat");
      if (!k.mulai) throw new GalatApi(422, "Isi tanggal mulai kontrak dulu di data karyawan.", "isian_tidak_lengkap");
      if (k.nominal <= 0) throw new GalatApi(422, k.masa ? "Upah karyawan ini belum tercatat." : "Masa kerja belum satu bulan, jadi belum ada kompensasi.", "data_tidak_valid");
      await catat(ctx, pid, { employeeId: k.id, jenis: "kompensasi", bulan: d.bulan, mulai: k.mulai, sampai: k.sampai, masa: k.masa, upah: k.upah, nominal: k.nominal });
      await audit(ctx, "KOMPENSASI_KONTRAK", "hak_gaji", { employee_id: k.id, bulan: d.bulan, nominal: k.nominal });
      return { nominal: k.nominal };
    }

    case "hak_thr": {
      const d = data as D<"hak_thr">;
      const pid = await wajibTerbuka(ctx, d.bulan);
      const semua = (await muatHak(ctx.admin, d.hariRaya)).thr;
      const pilih = d.employeeId ? semua.filter((x) => x.id === d.employeeId) : semua.filter((x) => !x.alasan && !x.tercatat);
      if (!pilih.length) throw new GalatApi(404, d.employeeId ? "Karyawan tidak ditemukan." : "Tidak ada THR yang perlu dimasukkan.", "tidak_ada");
      if (pilih[0].tercatat) throw new GalatApi(409, "THR karyawan ini sudah dimasukkan ke payroll.", "duplikat");
      if (pilih[0].alasan) throw new GalatApi(422, `${pilih[0].alasan}.`, "data_tidak_valid");
      for (const t of pilih) await catat(ctx, pid, { employeeId: t.id, jenis: "thr", bulan: d.bulan, mulai: t.mulai!, sampai: d.hariRaya, masa: t.masa, upah: t.upah, nominal: t.nominal });
      await audit(ctx, "THR", "hak_gaji", { hari_raya: d.hariRaya, bulan: d.bulan, orang: pilih.length, total: pilih.reduce((s, t) => s + t.nominal, 0) });
      return { jumlah: pilih.length };
    }

    case "hak_batal": {
      const d = data as D<"hak_batal">;
      const { data: h } = await ctx.admin.from("hak_gaji").select("*").eq("id", d.id).maybeSingle();
      if (!h) throw new GalatApi(404, "Data tidak ditemukan.", "tidak_ada");
      const bln = String(h.bulan).slice(0, 7);
      const { data: per } = await ctx.admin.from("payroll_periods").select("id, status").eq("bulan", h.bulan).maybeSingle();
      if (per?.status === "dikunci") throw new GalatApi(409, "Payroll bulan itu sudah dikunci, jadi tidak bisa dibatalkan.", "terkunci");
      const { error } = await ctx.admin.from("hak_gaji").delete().eq("id", d.id);
      if (error) galatDb(error, "Gagal dibatalkan.");
      await terapkan(ctx, String(h.employee_id), bln, per?.id as string | undefined);
      await audit(ctx, "HAK_BATAL", "hak_gaji", { employee_id: h.employee_id, jenis: h.jenis, bulan: bln, nominal: h.nominal });
      return {};
    }

    case "gaji_awal_simpan": {
      const d = data as D<"gaji_awal_simpan">;
      const { data: e } = await ctx.admin.from("employees").select("id, jenis").eq("id", d.employeeId).maybeSingle();
      if (e?.jenis !== "internal") throw new GalatApi(404, "Karyawan tidak ditemukan.", "tidak_ada");
      const { error } = await ctx.admin.from("gaji_awal").upsert(
        { employee_id: d.employeeId, tahun: d.tahun, mulai_bulan: d.mulaiBulan, sampai_bulan: d.sampaiBulan, gaji: d.gaji, lain: d.lain ?? 0, bonus: d.bonus ?? 0, asuransi: d.asuransi ?? 0, iuran: d.iuran ?? 0, pajak: d.pajak ?? 0 },
        { onConflict: "employee_id,tahun" },
      );
      if (error) galatDb(error, "Gagal disimpan.");
      await audit(ctx, "GAJI_AWAL", "gaji_awal", d);
      return {};
    }

    case "gaji_awal_hapus": {
      const d = data as D<"gaji_awal_hapus">;
      const { error } = await ctx.admin.from("gaji_awal").delete().eq("employee_id", d.employeeId).eq("tahun", d.tahun);
      if (error) galatDb(error, "Gagal dihapus.");
      await audit(ctx, "GAJI_AWAL_HAPUS", "gaji_awal", d);
      return {};
    }

    case "cuti_jatah": {
      const d = data as D<"cuti_jatah">;
      const hariIni = hariIniWib();
      if (d.tahun > Number(hariIni.slice(0, 4))) throw new GalatApi(422, `Jatah ${d.tahun} bisa diberikan mulai 1 Januari ${d.tahun}.`, "data_tidak_valid");
      const { data: emp, error } = await ctx.admin.from("employees").select("id, mulai_kerja, sisa_cuti, cuti_tahun").eq("jenis", "internal").eq("aktif", true).in("status_kontrak", ["tetap", "pkwt"]);
      if (error) galatDb(error, "Data karyawan gagal dimuat.");
      // Hak cuti tahunan lahir setelah bekerja 12 bulan terus menerus.
      const berhak = (emp ?? []).filter((e) => n(e.cuti_tahun) < d.tahun && e.mulai_kerja && masaKerja(String(e.mulai_kerja), geserHari(hariIni, 1)).bulan >= 12);
      if (!berhak.length) throw new GalatApi(409, "Tidak ada karyawan yang perlu diberi jatah. Pastikan tanggal mulai kerja sudah diisi.", "tidak_ada");
      for (const e of berhak) {
        const { error: eu } = await ctx.admin.from("employees").update({ sisa_cuti: 12 + (d.sisa === "bawa" ? n(e.sisa_cuti) : 0), cuti_tahun: d.tahun }).eq("id", e.id);
        if (eu) galatDb(eu, "Jatah cuti gagal disimpan.");
      }
      await audit(ctx, "CUTI_JATAH", "employees", { ...d, orang: berhak.length });
      return { jumlah: berhak.length };
    }
  }
}
