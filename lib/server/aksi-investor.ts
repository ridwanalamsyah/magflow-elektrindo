import { randomUUID } from "node:crypto";
import { z } from "zod";
import { ambilBinding } from "@/lib/cloudflare/env";
import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import { kabari, penerimaProyek } from "@/lib/server/aksi-hp";
import { cekBatasLajuPersisten } from "@/lib/server/batas-laju";
import { galatDb, GalatApi, punyaPeranGlobal, wajibInternal, type Konteks } from "@/lib/server/konteks";

/**
 * Tindakan Portal Investor dan pencatatannya di panel. Finance atau direktur mencatat, hanya direktur yang
 * memutuskan, dan investor hanya bisa bertanya serta menjawab usulan pindah modal miliknya.
 *
 * Batas uang (penempatan tidak melebihi setoran, pindah tidak melebihi posisi) dicek di dalam satu pernyataan
 * SQL bersama penyimpanannya, sehingga dua permintaan bersamaan tidak bisa sama-sama lolos.
 */

const uuid = z.string().uuid();
const teks = (n: number) => z.string().trim().min(1).max(n);
const opsi = (n: number) => z.string().trim().max(n).optional().nullable();
const tanggal = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((t) => !Number.isNaN(Date.parse(t)), "Tanggal tidak valid.");
const rupiah = z.number().int().min(1, "Isi nominalnya.").max(1_000_000_000_000);
/** Proyek tujuan modal, atau "umum" untuk perusahaan. */
const tempat = z.union([uuid, z.literal("umum")]);
const persen = z
  .union([z.number(), z.string()])
  .optional()
  .nullable()
  .transform((v) => (v === null || v === undefined || v === "" ? null : Number(String(v).replace(",", "."))))
  .refine((v) => v === null || (v > 0 && v <= 100), "Persen harus antara 0 dan 100.");

const perjanjian = {
  nomorPerjanjian: teks(80),
  tanggalPerjanjian: tanggal,
  skema: z.enum(["laba_proyek", "tetap_tahunan", "lainnya"]),
  persen,
  periode: z.enum(["bulanan", "triwulan", "semester", "tahunan", "akhir_proyek"]),
  ketentuan: opsi(1500),
};
const putusan = z.object({ id: uuid, setuju: z.boolean(), alasan: opsi(300) });

export const SKEMA_INVESTOR = {
  investor_buat: z.object({ nama: teks(120), noHp: z.string().trim().regex(/^\+?\d{9,15}$/, "Nomor HP tidak valid"), email: z.string().trim().email("Email tidak valid").max(160), ...perjanjian }),
  investor_ubah: z.object({ id: uuid, ...perjanjian }),
  investor_aktif: z.object({ id: uuid, aktif: z.boolean() }),
  investor_setoran: z.object({ investorId: uuid, tanggal, nominal: rupiah, keterangan: opsi(300) }),
  investor_setoran_putus: putusan,
  investor_setoran_batal: z.object({ id: uuid, alasan: teks(300) }),
  investor_tempatkan: z.object({ investorId: uuid, tempat, tanggal, nominal: rupiah, keterangan: opsi(300) }),
  investor_tempatkan_putus: putusan,
  investor_pindah: z.object({ investorId: uuid, dari: tempat, ke: tempat, nominal: rupiah, keterangan: teks(500) }),
  investor_pindah_putus: putusan,
  investor_pindah_batal: z.object({ id: uuid }),
  investor_bagi: z.object({ investorId: uuid, tempat, periode: teks(80), nominal: rupiah, pajak: z.number().int().min(0).optional(), jadwal: tanggal, keterangan: opsi(300) }),
  investor_bagi_putus: putusan,
  investor_bagi_bayar: z.object({ id: uuid, tanggal }),
  investor_jawab: z.object({ id: uuid, jawab: teks(3000) }),
  investor_kabar: z.object({ judul: teks(160), isi: teks(2000), projectId: uuid.optional().nullable(), investorId: uuid.optional().nullable() }),
  investor_kabar_hapus: z.object({ id: uuid }),
  investor_pakai: z.object({ tanggal, kelompok: z.enum(["material", "alat", "upah", "operasional", "kantor", "lainnya"]), uraian: teks(200), nominal: rupiah }),
  investor_pakai_hapus: z.object({ id: uuid }),
  investor_nilai: z.object({ projectId: uuid, tampil: z.boolean() }),
  // Dari Portal Investor
  investor_tanya: z.object({ tanya: z.string().trim().min(5, "Tulis pertanyaannya sedikit lebih lengkap.").max(1500), projectId: uuid.optional().nullable() }),
  investor_pindah_jawab: z.object({ id: uuid, setuju: z.boolean(), nama: z.string().trim().min(3, "Tulis nama lengkap Anda.").max(120), catatan: opsi(500) }),
} as const;

export type AksiInvestor = keyof typeof SKEMA_INVESTOR;
type D<A extends AksiInvestor> = z.output<(typeof SKEMA_INVESTOR)[A]>;
type Baris = Record<string, unknown>;

const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
const pid = (t: string) => (t === "umum" ? null : t);

async function ambil(ctx: Konteks, tabel: string, id: string, kolom = "*"): Promise<Baris> {
  const { data } = await ctx.admin.from(tabel).select(kolom).eq("id", id).maybeSingle();
  if (!data) throw new GalatApi(404, "Data tidak ditemukan.", "tidak_ada");
  return data as unknown as Baris;
}
async function audit(ctx: Konteks, aksi: string, tabel: string, data: unknown) {
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi, tabel, data_baru: data });
}
async function jalankanSql(sql: string, ...p: unknown[]): Promise<number> {
  const { db } = await ambilBinding();
  const r = await db.prepare(sql).bind(...p).run();
  return Number(r.meta?.changes ?? 0);
}
/** Ubah status hanya bila masih di status lama; dua orang tidak bisa memutuskan hal yang sama. */
async function ubahBila(ctx: Konteks, tabel: string, id: string, lama: string[], nilai: Baris) {
  const { data, error } = await ctx.admin.from(tabel).update(nilai).eq("id", id).in("status", lama).select("id");
  if (error) galatDb(error, "Perubahan gagal disimpan.");
  if (!data?.length) throw new GalatApi(409, "Data sudah diubah. Muat ulang halaman.", "sudah_diputuskan");
}
async function namaTempat(ctx: Konteks, project: string | null): Promise<string> {
  if (!project) return "perusahaan secara umum";
  return String((await ambil(ctx, "projects", project, "nama")).nama);
}
/** Kabar ke akun investor. */
async function kabariInvestor(ctx: Konteks, investorId: string, judul: string, isi: string, bagian: string, kategori: "persetujuan" | "sistem" = "sistem") {
  const i = await ambil(ctx, "investors", investorId, "employee_id");
  await kabari(ctx, [i.employee_id as string], kategori, judul, isi, `/investor#${bagian}`);
}
const kabariKantor = async (ctx: Konteks, peran: ("finance" | "direktur")[], judul: string, isi: string, tautan: string) =>
  kabari(ctx, await penerimaProyek(ctx.admin, null, peran), "persetujuan", judul, isi, tautan);

/** Investor yang sedang masuk, atau null bila akun ini bukan investor. */
export async function investorMasuk(ctx: Konteks): Promise<string | null> {
  if (ctx.pegawai.jenis !== "klien") return null;
  const { data } = await ctx.admin.from("investors").select("id").eq("employee_id", ctx.pegawai.id).maybeSingle();
  return (data?.id as string) ?? null;
}

/** Akun investor hanya boleh diatur direktur: kata sandinya dipakai untuk menyetujui pemindahan modal. */
export async function jagaAkunInvestor(ctx: Konteks, employeeId: string) {
  if (punyaPeranGlobal(ctx, ["direktur"])) return;
  const { data } = await ctx.admin.from("investors").select("id").eq("employee_id", employeeId).maybeSingle();
  if (data) throw new GalatApi(403, "Akun investor hanya bisa diatur direktur.", "tanpa_hak");
}

/** Saldo yang belum ditempatkan: setoran disetujui dikurangi penempatan yang disetujui dan yang masih menunggu. */
const SQL_SISA = `((SELECT COALESCE(SUM(nominal), 0) FROM investor_deposits WHERE investor_id = ?1 AND status = 'disetujui')
  - (SELECT COALESCE(SUM(nominal), 0) FROM investor_allocations WHERE investor_id = ?1 AND status IN ('menunggu', 'disetujui')))`;
/** Modal yang sedang berada di satu tempat; `tempat` adalah parameter SQL (NULL = perusahaan). */
const sqlPosisi = (inv: string, tempat: string) => `((SELECT COALESCE(SUM(nominal), 0) FROM investor_allocations WHERE investor_id = ${inv} AND status = 'disetujui' AND project_id IS ${tempat})
  + (SELECT COALESCE(SUM(nominal), 0) FROM investor_moves WHERE investor_id = ${inv} AND status = 'selesai' AND ke_project IS ${tempat})
  - (SELECT COALESCE(SUM(nominal), 0) FROM investor_moves WHERE investor_id = ${inv} AND status = 'selesai' AND dari_project IS ${tempat}))`;

/** Modal umum semua investor yang belum dipakai perusahaan. */
const SQL_SISA_UMUM = `((SELECT COALESCE(SUM(nominal), 0) FROM investor_allocations WHERE status = 'disetujui' AND project_id IS NULL)
  + (SELECT COALESCE(SUM(nominal), 0) FROM investor_moves WHERE status = 'selesai' AND ke_project IS NULL)
  - (SELECT COALESCE(SUM(nominal), 0) FROM investor_moves WHERE status = 'selesai' AND dari_project IS NULL)
  - (SELECT COALESCE(SUM(nominal), 0) FROM investor_fund_use))`;

function periksaPerjanjian(d: { skema: string; persen: number | null; ketentuan?: string | null }) {
  if (d.skema !== "lainnya" && d.persen === null) throw new GalatApi(422, "Isi persen bagi hasilnya.", "isian_tidak_lengkap");
  if (d.skema === "lainnya" && !d.ketentuan) throw new GalatApi(422, "Tulis ketentuan bagi hasilnya.", "isian_tidak_lengkap");
}
const barisPerjanjian = (d: Omit<D<"investor_ubah">, "id">) => ({
  nomor_perjanjian: d.nomorPerjanjian,
  tanggal_perjanjian: d.tanggalPerjanjian,
  skema: d.skema,
  persen: d.skema === "lainnya" ? null : d.persen,
  periode: d.periode,
  ketentuan: d.ketentuan || null,
});

export async function jalankanInvestor(ctx: Konteks, aksi: AksiInvestor, data: unknown): Promise<Record<string, unknown>> {
  if (aksi === "investor_tanya" || aksi === "investor_pindah_jawab") return dariInvestor(ctx, aksi, data);
  wajibInternal(ctx);
  const dir = punyaPeranGlobal(ctx, ["direktur"]);
  if (!dir && !punyaPeranGlobal(ctx, ["finance"])) throw new GalatApi(403, "Anda tidak punya hak untuk tindakan ini.", "tanpa_hak");
  const hanyaDirektur = () => {
    if (!dir) throw new GalatApi(403, "Tindakan ini diputuskan direktur.", "tanpa_hak");
  };
  const kini = new Date().toISOString();
  const putus = (d: { setuju: boolean; alasan?: string | null }) => {
    hanyaDirektur();
    if (!d.setuju && !d.alasan) throw new GalatApi(422, "Tulis alasan penolakannya.", "isian_tidak_lengkap");
    return { diputus_oleh: ctx.pegawai.id, diputus_at: kini, alasan: d.alasan || null };
  };
  const halaman = (id: unknown) => `/kantor/investor/${id}`;

  switch (aksi) {
    case "investor_buat": {
      const d = data as D<"investor_buat">;
      periksaPerjanjian(d);
      const hp = d.noHp.startsWith("+") ? d.noHp : d.noHp.startsWith("0") ? `+62${d.noHp.slice(1)}` : `+${d.noHp}`;
      const { data: e, error } = await ctx.admin
        .from("employees")
        .insert({ jenis: "klien", nama: d.nama, no_hp: hp, email: d.email.toLowerCase(), jabatan: "Investor", status_kontrak: "eksternal", sisa_cuti: 0 })
        .select("id")
        .single();
      if (error || !e) {
        if (error?.code === "23505") throw new GalatApi(409, "Email atau nomor HP ini sudah dipakai akun lain.", "duplikat");
        galatDb(error, "Data investor gagal disimpan.");
      }
      const { data: i, error: e2 } = await ctx.admin.from("investors").insert({ employee_id: e!.id, ...barisPerjanjian(d) }).select("id").single();
      if (e2 || !i) {
        await ctx.admin.from("employees").delete().eq("id", e!.id as string);
        if (e2?.code === "23505") throw new GalatApi(409, "Nomor perjanjian ini sudah dipakai.", "duplikat");
        galatDb(e2, "Data investor gagal disimpan.");
      }
      await audit(ctx, "INVESTOR_BUAT", "investors", { id: i!.id, nama: d.nama, nomor: d.nomorPerjanjian });
      return { id: i!.id };
    }

    case "investor_ubah": {
      const d = data as D<"investor_ubah">;
      hanyaDirektur();
      periksaPerjanjian(d);
      const lama = await ambil(ctx, "investors", d.id);
      const { error } = await ctx.admin.from("investors").update(barisPerjanjian(d)).eq("id", d.id);
      if (error) galatDb(error, "Perjanjian gagal disimpan.");
      await audit(ctx, "INVESTOR_UBAH", "investors", { id: d.id, sebelum: lama, sesudah: barisPerjanjian(d) });
      await kabariInvestor(ctx, d.id, "Data perjanjian diperbarui", `Perjanjian ${d.nomorPerjanjian} diperbarui. Periksa ketentuannya di bagian Dokumen.`, "dokumen");
      return { id: d.id };
    }

    case "investor_aktif": {
      const d = data as D<"investor_aktif">;
      hanyaDirektur();
      const i = await ambil(ctx, "investors", d.id, "employee_id");
      const { error } = await ctx.admin.from("employees").update({ aktif: d.aktif }).eq("id", i.employee_id as string);
      if (error) galatDb(error, "Perubahan gagal disimpan.");
      if (!d.aktif) {
        const e = await ambil(ctx, "employees", i.employee_id as string, "auth_user_id");
        if (e.auth_user_id) await ctx.admin.auth.admin.signOut(e.auth_user_id as string).catch(() => undefined);
      }
      await audit(ctx, d.aktif ? "INVESTOR_AKTIF" : "INVESTOR_NONAKTIF", "investors", { id: d.id });
      return { id: d.id };
    }

    // ---------------------------------------------------------- setoran
    case "investor_setoran": {
      const d = data as D<"investor_setoran">;
      if (d.tanggal > hariIni()) throw new GalatApi(422, "Tanggal setoran belum terjadi.", "data_tidak_valid");
      await ambil(ctx, "investors", d.investorId, "id");
      const { data: r, error } = await ctx.admin
        .from("investor_deposits")
        .insert({ investor_id: d.investorId, tanggal: d.tanggal, nominal: d.nominal, keterangan: d.keterangan || null, dicatat_oleh: ctx.pegawai.id })
        .select("id")
        .single();
      if (error || !r) galatDb(error, "Setoran gagal disimpan.");
      await audit(ctx, "INVESTOR_SETORAN", "investor_deposits", { id: r!.id, nominal: d.nominal });
      await kabariKantor(ctx, ["direktur"], "Setoran investor menunggu persetujuan", `${formatRupiah(d.nominal)}, diterima ${formatTanggalPendek(d.tanggal)}`, halaman(d.investorId));
      return { id: r!.id };
    }
    case "investor_setoran_putus": {
      const d = data as D<"investor_setoran_putus">;
      const nilai = putus(d);
      const r = await ambil(ctx, "investor_deposits", d.id);
      await ubahBila(ctx, "investor_deposits", d.id, ["menunggu"], { status: d.setuju ? "disetujui" : "ditolak", ...nilai });
      await audit(ctx, d.setuju ? "INVESTOR_SETORAN_SETUJU" : "INVESTOR_SETORAN_TOLAK", "investor_deposits", { id: d.id, alasan: d.alasan });
      if (d.setuju) await kabariInvestor(ctx, r.investor_id as string, "Setoran Anda tercatat", `${formatRupiah(Number(r.nominal))}, diterima ${formatTanggalPendek(r.tanggal as string)}. Tanda terimanya ada di bagian Dokumen.`, "dokumen");
      return { id: d.id };
    }
    case "investor_setoran_batal": {
      const d = data as D<"investor_setoran_batal">;
      hanyaDirektur();
      const r = await ambil(ctx, "investor_deposits", d.id);
      const n = await jalankanSql(
        `UPDATE investor_deposits SET status = 'dibatalkan', alasan = ?3, diputus_oleh = ?4, diputus_at = ?5 WHERE id = ?2 AND status = 'disetujui' AND nominal <= ${SQL_SISA}`,
        r.investor_id, d.id, d.alasan, ctx.pegawai.id, kini,
      );
      if (!n) throw new GalatApi(409, "Setoran ini tidak bisa dibatalkan karena sudah ditempatkan atau sudah berubah.", "konflik");
      await audit(ctx, "INVESTOR_SETORAN_BATAL", "investor_deposits", { id: d.id, alasan: d.alasan });
      await kabariInvestor(ctx, r.investor_id as string, "Catatan setoran dibatalkan", `${formatRupiah(Number(r.nominal))}, tanggal ${formatTanggalPendek(r.tanggal as string)}. Alasan: ${d.alasan}`, "ringkasan");
      return { id: d.id };
    }

    // ------------------------------------------------------- penempatan
    case "investor_tempatkan": {
      const d = data as D<"investor_tempatkan">;
      if (d.tanggal > hariIni()) throw new GalatApi(422, "Tanggal penempatan belum terjadi.", "data_tidak_valid");
      await ambil(ctx, "investors", d.investorId, "id");
      const nama = await namaTempat(ctx, pid(d.tempat));
      const id = randomUUID();
      const n = await jalankanSql(
        `INSERT INTO investor_allocations (id, investor_id, project_id, tanggal, nominal, keterangan, dicatat_oleh) SELECT ?2, ?1, ?3, ?4, ?5, ?6, ?7 WHERE ${SQL_SISA} >= ?5`,
        d.investorId, id, pid(d.tempat), d.tanggal, d.nominal, d.keterangan || null, ctx.pegawai.id,
      );
      if (!n) throw new GalatApi(422, "Nominalnya melebihi setoran yang belum ditempatkan.", "melebihi_setoran");
      await audit(ctx, "INVESTOR_TEMPATKAN", "investor_allocations", { id, nominal: d.nominal, proyek: pid(d.tempat) });
      await kabariKantor(ctx, ["direktur"], "Penempatan modal menunggu persetujuan", `${formatRupiah(d.nominal)} untuk ${nama}`, halaman(d.investorId));
      return { id };
    }
    case "investor_tempatkan_putus": {
      const d = data as D<"investor_tempatkan_putus">;
      const nilai = putus(d);
      const r = await ambil(ctx, "investor_allocations", d.id);
      await ubahBila(ctx, "investor_allocations", d.id, ["menunggu"], { status: d.setuju ? "disetujui" : "ditolak", ...nilai });
      await audit(ctx, d.setuju ? "INVESTOR_TEMPAT_SETUJU" : "INVESTOR_TEMPAT_TOLAK", "investor_allocations", { id: d.id, alasan: d.alasan });
      if (d.setuju) await kabariInvestor(ctx, r.investor_id as string, "Modal Anda sudah ditempatkan", `${formatRupiah(Number(r.nominal))} untuk ${await namaTempat(ctx, r.project_id as string | null)}.`, "ringkasan");
      return { id: d.id };
    }

    // ----------------------------------------------------------- pindah
    case "investor_pindah": {
      const d = data as D<"investor_pindah">;
      if (d.dari === d.ke) throw new GalatApi(422, "Pilih tujuan yang berbeda dari asalnya.", "data_tidak_valid");
      await ambil(ctx, "investors", d.investorId, "id");
      const [asal, tujuan] = await Promise.all([namaTempat(ctx, pid(d.dari)), namaTempat(ctx, pid(d.ke))]);
      const id = randomUUID();
      const n = await jalankanSql(
        `INSERT INTO investor_moves (id, investor_id, dari_project, ke_project, nominal, keterangan, dicatat_oleh)
         SELECT ?2, ?1, ?3, ?4, ?5, ?6, ?7 WHERE ${sqlPosisi("?1", "?3")}
           - (SELECT COALESCE(SUM(nominal), 0) FROM investor_moves WHERE investor_id = ?1 AND dari_project IS ?3 AND status IN ('menunggu_direktur', 'menunggu_investor')) >= ?5
           AND (?3 IS NOT NULL OR ${SQL_SISA_UMUM} >= ?5)`,
        d.investorId, id, pid(d.dari), pid(d.ke), d.nominal, d.keterangan, ctx.pegawai.id,
      );
      if (!n) throw new GalatApi(422, `Nominalnya melebihi modal investor ini di ${asal}${d.dari === "umum" ? " yang belum dipakai" : ""}.`, "melebihi_posisi");
      await audit(ctx, "INVESTOR_PINDAH", "investor_moves", { id, ...d });
      await kabariKantor(ctx, ["direktur"], "Usulan pindah modal menunggu persetujuan", `${formatRupiah(d.nominal)} dari ${asal} ke ${tujuan}`, halaman(d.investorId));
      return { id };
    }
    case "investor_pindah_putus": {
      const d = data as D<"investor_pindah_putus">;
      const nilai = putus(d);
      const r = await ambil(ctx, "investor_moves", d.id);
      await ubahBila(ctx, "investor_moves", d.id, ["menunggu_direktur"], { status: d.setuju ? "menunggu_investor" : "ditolak_direktur", ...nilai });
      await audit(ctx, d.setuju ? "INVESTOR_PINDAH_SETUJU" : "INVESTOR_PINDAH_TOLAK", "investor_moves", { id: d.id, alasan: d.alasan });
      if (d.setuju) {
        const [asal, tujuan] = await Promise.all([namaTempat(ctx, r.dari_project as string | null), namaTempat(ctx, r.ke_project as string | null)]);
        await kabariInvestor(ctx, r.investor_id as string, "Persetujuan Anda diperlukan", `Usulan memindahkan ${formatRupiah(Number(r.nominal))} dari ${asal} ke ${tujuan}. Modal tidak dipindah sebelum Anda setuju.`, "persetujuan", "persetujuan");
      }
      return { id: d.id };
    }
    case "investor_pindah_batal": {
      const d = data as D<"investor_pindah_batal">;
      const r = await ambil(ctx, "investor_moves", d.id);
      if (!dir && r.status !== "menunggu_direktur") throw new GalatApi(403, "Usulan yang sudah disetujui dibatalkan direktur.", "tanpa_hak");
      await ubahBila(ctx, "investor_moves", d.id, [r.status as string].filter((s) => s.startsWith("menunggu")), { status: "dibatalkan" });
      await audit(ctx, "INVESTOR_PINDAH_BATAL", "investor_moves", { id: d.id });
      if (r.status === "menunggu_investor") await kabariInvestor(ctx, r.investor_id as string, "Usulan pindah modal dibatalkan", `Usulan memindahkan ${formatRupiah(Number(r.nominal))} dibatalkan. Modal Anda tetap di tempat semula.`, "ringkasan");
      return { id: d.id };
    }

    // ------------------------------------------------------- bagi hasil
    case "investor_bagi": {
      const d = data as D<"investor_bagi">;
      if ((d.pajak ?? 0) >= d.nominal) throw new GalatApi(422, "Potongan pajak harus lebih kecil dari bagi hasilnya.", "data_tidak_valid");
      await ambil(ctx, "investors", d.investorId, "id");
      if (d.tempat !== "umum") await ambil(ctx, "projects", d.tempat, "id");
      const { data: r, error } = await ctx.admin
        .from("investor_payouts")
        .insert({ investor_id: d.investorId, project_id: pid(d.tempat), periode: d.periode, nominal: d.nominal, pajak: d.pajak ?? 0, jadwal: d.jadwal, keterangan: d.keterangan || null, dicatat_oleh: ctx.pegawai.id })
        .select("id")
        .single();
      if (error || !r) galatDb(error, "Bagi hasil gagal disimpan.");
      await audit(ctx, "INVESTOR_BAGI", "investor_payouts", { id: r!.id, ...d });
      await kabariKantor(ctx, ["direktur"], "Bagi hasil investor menunggu persetujuan", `${formatRupiah(d.nominal)} untuk ${d.periode}, dibayar ${formatTanggalPendek(d.jadwal)}`, halaman(d.investorId));
      return { id: r!.id };
    }
    case "investor_bagi_putus": {
      const d = data as D<"investor_bagi_putus">;
      const nilai = putus(d);
      const r = await ambil(ctx, "investor_payouts", d.id);
      await ubahBila(ctx, "investor_payouts", d.id, ["menunggu"], { status: d.setuju ? "terjadwal" : "ditolak", ...nilai });
      await audit(ctx, d.setuju ? "INVESTOR_BAGI_SETUJU" : "INVESTOR_BAGI_TOLAK", "investor_payouts", { id: d.id, alasan: d.alasan });
      if (d.setuju) await kabariInvestor(ctx, r.investor_id as string, "Bagi hasil dijadwalkan", `${r.periode}, dibayar ${formatTanggalPendek(r.jadwal as string)}.`, "hasil");
      return { id: d.id };
    }
    case "investor_bagi_bayar": {
      const d = data as D<"investor_bagi_bayar">;
      if (d.tanggal > hariIni()) throw new GalatApi(422, "Tanggal transfer belum terjadi.", "data_tidak_valid");
      const r = await ambil(ctx, "investor_payouts", d.id);
      await ubahBila(ctx, "investor_payouts", d.id, ["terjadwal"], { status: "dibayar", dibayar_tanggal: d.tanggal });
      await audit(ctx, "INVESTOR_BAGI_BAYAR", "investor_payouts", d);
      await kabariInvestor(ctx, r.investor_id as string, "Bagi hasil sudah dikirim", `${formatRupiah(Number(r.nominal) - Number(r.pajak))} untuk ${r.periode}, ditransfer ${formatTanggalPendek(d.tanggal)}.`, "hasil");
      return { id: d.id };
    }

    // ---------------------------------------------- pertanyaan dan kabar
    case "investor_jawab": {
      const d = data as D<"investor_jawab">;
      const r = await ambil(ctx, "investor_questions", d.id);
      const { data: ubah, error } = await ctx.admin.from("investor_questions").update({ jawab: d.jawab, dijawab_oleh: ctx.pegawai.id, dijawab_at: kini }).eq("id", d.id).is("jawab", null).select("id");
      if (error) galatDb(error, "Jawaban gagal disimpan.");
      if (!ubah?.length) throw new GalatApi(409, "Pertanyaan ini sudah dijawab.", "sudah_diputuskan");
      await audit(ctx, "INVESTOR_JAWAB", "investor_questions", { id: d.id });
      await kabariInvestor(ctx, r.investor_id as string, "Pertanyaan Anda sudah dijawab", d.jawab.slice(0, 160), "tanya");
      return { id: d.id };
    }
    case "investor_kabar": {
      const d = data as D<"investor_kabar">;
      if (d.projectId) await ambil(ctx, "projects", d.projectId, "id");
      const { data: r, error } = await ctx.admin
        .from("investor_news")
        .insert({ judul: d.judul, isi: d.isi, project_id: d.projectId || null, investor_id: d.investorId || null, dibuat_oleh: ctx.pegawai.id })
        .select("id")
        .single();
      if (error || !r) galatDb(error, "Kabar gagal disimpan.");
      const { db } = await ambilBinding();
      const tujuan = d.investorId
        ? [d.investorId]
        : d.projectId
          ? (await db.prepare(`SELECT id FROM investors i WHERE ${sqlPosisi("i.id", "?1")} > 0`).bind(d.projectId).all<{ id: string }>()).results.map((x) => x.id)
          : (((await ctx.admin.from("investors").select("id")).data ?? []) as { id: string }[]).map((x) => x.id);
      await Promise.all(tujuan.map((id) => kabariInvestor(ctx, id, d.judul, d.isi.slice(0, 200), "kabar")));
      await audit(ctx, "INVESTOR_KABAR", "investor_news", { id: r!.id, penerima: tujuan.length });
      return { id: r!.id, penerima: tujuan.length };
    }
    case "investor_kabar_hapus": {
      const d = data as D<"investor_kabar_hapus">;
      const lama = await ambil(ctx, "investor_news", d.id);
      const { error } = await ctx.admin.from("investor_news").delete().eq("id", d.id);
      if (error) galatDb(error, "Kabar gagal dihapus.");
      await audit(ctx, "INVESTOR_KABAR_HAPUS", "investor_news", lama);
      return { id: d.id };
    }

    // ---------------------------------------------- pemakaian dana umum
    case "investor_pakai": {
      const d = data as D<"investor_pakai">;
      if (d.tanggal > hariIni()) throw new GalatApi(422, "Tanggal pemakaian belum terjadi.", "data_tidak_valid");
      const id = randomUUID();
      const n = await jalankanSql(
        `INSERT INTO investor_fund_use (id, tanggal, kelompok, uraian, nominal, dibuat_oleh) SELECT ?1, ?2, ?3, ?4, ?5, ?6
         WHERE ${SQL_SISA_UMUM} >= ?5`,
        id, d.tanggal, d.kelompok, d.uraian, d.nominal, ctx.pegawai.id,
      );
      if (!n) throw new GalatApi(422, "Nominalnya melebihi sisa modal umum.", "melebihi_posisi");
      await audit(ctx, "INVESTOR_PAKAI", "investor_fund_use", { id, ...d });
      return { id };
    }
    case "investor_pakai_hapus": {
      const d = data as D<"investor_pakai_hapus">;
      hanyaDirektur();
      const lama = await ambil(ctx, "investor_fund_use", d.id);
      const { error } = await ctx.admin.from("investor_fund_use").delete().eq("id", d.id);
      if (error) galatDb(error, "Catatan gagal dihapus.");
      await audit(ctx, "INVESTOR_PAKAI_HAPUS", "investor_fund_use", lama);
      return { id: d.id };
    }
    case "investor_nilai": {
      const d = data as D<"investor_nilai">;
      hanyaDirektur();
      await ambil(ctx, "projects", d.projectId, "id");
      const { error } = d.tampil
        ? await ctx.admin.from("investor_project_hidden").delete().eq("project_id", d.projectId)
        : await ctx.admin.from("investor_project_hidden").insert({ project_id: d.projectId, diatur_oleh: ctx.pegawai.id });
      if (error && error.code !== "23505") galatDb(error, "Perubahan gagal disimpan.");
      await audit(ctx, d.tampil ? "INVESTOR_NILAI_TAMPIL" : "INVESTOR_NILAI_SEMBUNYI", "projects", { id: d.projectId });
      return { id: d.projectId };
    }
  }
  throw new GalatApi(400, "Tindakan tidak dikenal.", "aksi_tidak_dikenal");
}

/** Tindakan dari Portal Investor. Investor diambil dari sesi, tidak pernah dari isian. */
async function dariInvestor(ctx: Konteks, aksi: "investor_tanya" | "investor_pindah_jawab", data: unknown): Promise<Record<string, unknown>> {
  const saya = await investorMasuk(ctx);
  if (!saya) throw new GalatApi(403, "Tindakan ini hanya untuk akun investor.", "tanpa_hak");

  if (aksi === "investor_tanya") {
    const d = data as D<"investor_tanya">;
    if (!(await cekBatasLajuPersisten(`investor-tanya:${saya}`, 10))) throw new GalatApi(429, "Terlalu banyak pertanyaan sekaligus. Tunggu 10 menit.", "terlalu_sering");
    if (d.projectId) {
      const { db } = await ambilBinding();
      const p = await db.prepare(`SELECT ${sqlPosisi("?1", "?2")} AS n`).bind(saya, d.projectId).first<{ n: number }>();
      if (!p || Number(p.n) <= 0) throw new GalatApi(404, "Proyek tidak ditemukan.", "tidak_ada");
    }
    const { data: r, error } = await ctx.admin.from("investor_questions").insert({ investor_id: saya, project_id: d.projectId || null, tanya: d.tanya }).select("id").single();
    if (error || !r) galatDb(error, "Pertanyaan gagal dikirim.");
    await kabariKantor(ctx, ["finance", "direktur"], "Pertanyaan dari investor", `${ctx.pegawai.nama}: ${d.tanya.slice(0, 160)}`, "/kantor/investor?tab=tanya");
    return { id: r!.id };
  }

  const d = data as D<"investor_pindah_jawab">;
  if (!d.setuju && !d.catatan) throw new GalatApi(422, "Tulis alasan Anda tidak setuju.", "isian_tidak_lengkap");
  const { data: r } = await ctx.admin.from("investor_moves").select("id, status, nominal, dari_project").eq("id", d.id).eq("investor_id", saya).maybeSingle();
  if (!r || r.status === "menunggu_direktur" || r.status === "ditolak_direktur") throw new GalatApi(404, "Usulan tidak ditemukan.", "tidak_ada");
  if (r.status !== "menunggu_investor") throw new GalatApi(409, "Usulan ini sudah dijawab atau dibatalkan.", "sudah_diputuskan");
  const n = await jalankanSql(
    `UPDATE investor_moves SET status = ?3, investor_nama = ?4, investor_catatan = ?5, investor_at = ?6
     WHERE id = ?2 AND investor_id = ?1 AND status = 'menunggu_investor' AND (?3 <> 'selesai' OR (${sqlPosisi("?1", "?7")} >= nominal AND (?7 IS NOT NULL OR ${SQL_SISA_UMUM} >= nominal)))`,
    saya, d.id, d.setuju ? "selesai" : "ditolak_investor", d.nama, d.catatan || null, new Date().toISOString(), r.dari_project ?? null,
  );
  if (!n) throw new GalatApi(409, "Usulan ini sudah berubah. Muat ulang halaman.", "konflik");
  await audit(ctx, d.setuju ? "INVESTOR_SETUJU_PINDAH" : "INVESTOR_TOLAK_PINDAH", "investor_moves", { id: d.id, nama: d.nama, nominal: r.nominal });
  await kabariKantor(ctx, ["finance", "direktur"], d.setuju ? "Investor menyetujui pindah modal" : "Investor menolak pindah modal", `${ctx.pegawai.nama}: ${formatRupiah(Number(r.nominal))}${d.catatan ? `. ${d.catatan}` : ""}`, `/kantor/investor/${saya}`);
  return { id: d.id };
}
