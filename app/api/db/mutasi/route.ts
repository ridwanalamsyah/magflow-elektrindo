import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { kabari, PENANGAN, penerimaProyek } from "@/lib/server/aksi-hp";
import {
  bacaKonteks,
  galatDb,
  GalatApi,
  punyaPeran,
  tangani,
  wajibInternal,
  wajibPeran,
  type Konteks,
} from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

const uuid = z.string().uuid();
const teks = (n: number) => z.string().trim().min(1).max(n);

const SKEMA = {
  pengajuan_putuskan: z.object({
    objek: z.enum(["requests", "attendance", "reimbursements", "devices"]),
    id: uuid,
    keputusan: z.enum(["disetujui", "ditolak"]),
    catatan: z.string().trim().max(300).optional(),
  }),
  laporan_periksa: z.object({
    id: uuid,
    keputusan: z.enum(["diterima", "dikembalikan"]),
    alasan: z.string().trim().max(300).optional(),
  }),
  bast_ajukan: z.object({
    projectId: uuid,
    judul: teks(200),
    terminPersen: z.number().int().min(1).max(100),
  }),
  bast_tandatangani: z.object({
    id: uuid,
    penandatangan: teks(120),
    ttdDataUrl: z.string().startsWith("data:image/png;base64,").max(400_000),
  }),
  tiket_buat: z.object({ projectId: uuid, judul: teks(300) }),
  ncr_tutup: z.object({ id: uuid }),
  subkon_setujui: z.object({ id: uuid }),
  mutasi_surat_jalan: z.object({ tujuan: teks(160), isi: teks(1000) }),
  surat_jalan_kirim: z.object({ id: uuid }),
  po_buat: z.object({
    vendor: teks(160),
    projectId: uuid,
    uraian: teks(500),
    nominal: z.number().int().min(1),
  }),
  sewa_alat: z.object({
    assetId: uuid,
    penyewa: teks(160),
    mulai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    hari: z.number().int().min(1).max(365),
    tarifHarian: z.number().int().min(1),
  }),
  payroll_rekap: z.object({ bulan: z.string().regex(/^\d{4}-\d{2}-01$/) }),
  payroll_kunci: z.object({ bulan: z.string().regex(/^\d{4}-\d{2}-01$/) }),
} as const;

type Aksi = keyof typeof SKEMA;
type D<A extends Aksi> = z.infer<(typeof SKEMA)[A]>;

async function jalankan(ctx: Konteks, aksi: Aksi, data: unknown): Promise<Record<string, unknown>> {
  switch (aksi) {
    case "pengajuan_putuskan":
      wajibInternal(ctx);
      return PENANGAN.putuskan(ctx, data as D<"pengajuan_putuskan">);

    case "laporan_periksa": {
      wajibInternal(ctx);
      const d = data as D<"laporan_periksa">;
      if (d.keputusan === "dikembalikan" && !d.alasan) throw new GalatApi(422, "Alasan wajib diisi.", "isian_tidak_lengkap");
      return PENANGAN.laporan_periksa(ctx, d);
    }

    case "bast_ajukan": {
      // PM/site lead/direktur mengajukan BAST; klien menandatangani di Portal Klien.
      wajibInternal(ctx);
      const d = data as D<"bast_ajukan">;
      wajibPeran(ctx, ["pm", "site_lead", "direktur"], d.projectId);
      const { data: pr } = await ctx.admin.from("projects").select("id, nama, nilai_kontrak").eq("id", d.projectId).maybeSingle();
      if (!pr) throw new GalatApi(404, "Proyek tidak ditemukan.", "tidak_ada");
      const { data: sudah } = await ctx.admin
        .from("bast_handovers")
        .select("termin_persen")
        .eq("project_id", d.projectId);
      const total = (sudah ?? []).reduce((n, b) => n + Number(b.termin_persen ?? 0), 0);
      if (total + d.terminPersen > 100) {
        throw new GalatApi(422, `Termin melebihi 100%. Sisa termin proyek ini ${100 - total}%.`, "termin_lebih");
      }
      const { data: no, error: noErr } = await ctx.admin.rpc("nomor_dokumen", { p_awalan: "BAST" });
      if (noErr || !no) throw new GalatApi(500, "Nomor dokumen gagal dibuat.", "galat_server");
      const nilai = Math.round((Number(pr.nilai_kontrak ?? 0) * d.terminPersen) / 100);
      const { data: bast, error } = await ctx.admin
        .from("bast_handovers")
        .insert({
          project_id: pr.id,
          nomor: no,
          judul: d.judul,
          termin_persen: d.terminPersen,
          nilai_termin: nilai,
          status: "menunggu_ttd",
          dibuat_oleh: ctx.pegawai.id,
        })
        .select("id, nomor")
        .single();
      if (error || !bast) galatDb(error, "BAST gagal diajukan.");
      const klien = await penerimaProyek(ctx.admin, pr.id, ["klien"]);
      await kabari(ctx, klien, "persetujuan", "BAST menunggu tanda tangan", `${bast.nomor} · ${d.judul} (${d.terminPersen}%)`, `/portal?proyek=${pr.id}`);
      return { id: bast.id, bastNomor: bast.nomor, nilaiTermin: nilai };
    }

    case "bast_tandatangani": {
      const d = data as D<"bast_tandatangani">;
      const { data: b } = await ctx.admin
        .from("bast_handovers")
        .select("id, nomor, judul, project_id, status, nilai_termin")
        .eq("id", d.id)
        .maybeSingle();
      if (!b) throw new GalatApi(404, "BAST tidak ditemukan.", "tidak_ada");
      if (!punyaPeran(ctx, ["klien", "direktur"], b.project_id as string)) {
        throw new GalatApi(403, "BAST ini ditandatangani oleh perwakilan klien proyek.", "tanpa_hak");
      }
      if (b.status !== "menunggu_ttd") throw new GalatApi(409, "BAST ini sudah ditandatangani.", "sudah_diputuskan");
      const png = Buffer.from(d.ttdDataUrl.split(",")[1], "base64");
      if (png.length < 200) throw new GalatApi(422, "Tanda tangan masih kosong.", "isian_tidak_lengkap");
      const path = `bast/${ctx.pegawai.id}/${randomUUID()}.png`;
      const { error: upErr } = await ctx.admin.storage.from("fieldops-media").upload(path, png, { contentType: "image/png" });
      if (upErr) throw new GalatApi(500, "Tanda tangan gagal disimpan.", "simpan_gagal");
      const { data: r, error } = await ctx.admin
        .from("bast_handovers")
        .update({ status: "ditandatangani", penandatangan: d.penandatangan, tanda_tangan_url: path })
        .eq("id", b.id)
        .eq("status", "menunggu_ttd")
        .select("id");
      if (error) galatDb(error, "BAST gagal ditandatangani.");
      if (!r?.length) throw new GalatApi(409, "BAST ini sudah ditandatangani.", "sudah_diputuskan");
      const { data: inv } = await ctx.admin.from("invoices").select("nomor").eq("bast_id", b.id).maybeSingle();
      const ke = await penerimaProyek(ctx.admin, b.project_id as string, ["pm", "finance", "direktur"]);
      await kabari(ctx, ke, "tugas", "BAST ditandatangani klien", `${b.nomor} → ${inv?.nomor ?? "draf invoice"} Rp${Number(b.nilai_termin).toLocaleString("id-ID")}`, "/kantor/keuangan");
      return { bastNomor: b.nomor, invoiceNomor: inv?.nomor ?? null };
    }

    case "tiket_buat": {
      const d = data as D<"tiket_buat">;
      if (!punyaPeran(ctx, ["klien", "pm", "direktur"], d.projectId)) {
        throw new GalatApi(403, "Anda bukan pihak pada proyek ini.", "tanpa_hak");
      }
      const { data: pr } = await ctx.admin.from("projects").select("klien").eq("id", d.projectId).single();
      const { data: t, error } = await ctx.admin
        .from("service_tickets")
        .insert({
          project_id: d.projectId,
          klien: (pr?.klien as string) ?? ctx.pegawai.nama,
          judul: d.judul,
          batas_respons: new Date(Date.now() + 4 * 3600_000).toISOString(),
          dibuat_oleh: ctx.pegawai.id,
        })
        .select("id, batas_respons")
        .single();
      if (error || !t) galatDb(error, "Tiket gagal dibuat.");
      const ke = await penerimaProyek(ctx.admin, d.projectId, ["pm"]);
      await kabari(ctx, ke, "tugas", "Tiket layanan baru", `${(pr?.klien as string) ?? ctx.pegawai.nama}: ${d.judul}`, "/kantor/proyek");
      return { id: t.id, batasRespons: t.batas_respons };
    }

    case "ncr_tutup": {
      wajibInternal(ctx);
      const d = data as D<"ncr_tutup">;
      const { data: r, error } = await ctx.sb.from("quality_findings").update({ status: "selesai" }).eq("id", d.id).select("id");
      if (error) galatDb(error, "Temuan gagal ditutup.");
      if (!r?.length) throw new GalatApi(404, "Temuan tidak ditemukan.", "tidak_ada");
      return { id: d.id };
    }

    case "subkon_setujui": {
      wajibPeran(ctx, ["pm", "direktur"]);
      const d = data as D<"subkon_setujui">;
      const { data: r, error } = await ctx.sb
        .from("subcon_opnames")
        .update({ status: "disetujui", disetujui_oleh: ctx.pegawai.id })
        .eq("id", d.id)
        .eq("status", "menunggu")
        .select("subkon, nominal_termin");
      if (error) galatDb(error, "Opname gagal disetujui.");
      if (!r?.length) throw new GalatApi(409, "Opname sudah diputuskan.", "sudah_diputuskan");
      const { data: vb } = await ctx.sb
        .from("vendor_bills")
        .select("nomor")
        .eq("vendor", r[0].subkon)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return { vendorBillNomor: vb?.nomor ?? null };
    }

    case "mutasi_surat_jalan": {
      wajibInternal(ctx);
      const d = data as D<"mutasi_surat_jalan">;
      const { data: m, error } = await ctx.sb
        .from("stock_mutations")
        .insert({ tujuan: d.tujuan, isi_barang: d.isi, dibuat_oleh: ctx.pegawai.id })
        .select("id")
        .single();
      if (error || !m) galatDb(error, "Mutasi gagal dicatat.");
      const { data: sj } = await ctx.sb.from("delivery_notes").select("id, nomor").eq("mutation_id", m.id).maybeSingle();
      return { id: sj?.id ?? null, nomor: sj?.nomor ?? null };
    }

    case "surat_jalan_kirim": {
      wajibInternal(ctx);
      const d = data as D<"surat_jalan_kirim">;
      const { error } = await ctx.sb.from("delivery_notes").update({ status: "dikirim" }).eq("id", d.id);
      if (error) galatDb(error, "Surat jalan gagal diperbarui.");
      return { id: d.id };
    }

    case "po_buat": {
      const d = data as D<"po_buat">;
      wajibPeran(ctx, ["pm", "finance", "direktur"], d.projectId);
      const perluDirektur = d.nominal > 200_000_000;
      const { data: no } = await ctx.admin.rpc("nomor_dokumen", { p_awalan: "PO" });
      const { data: po, error } = await ctx.sb
        .from("purchase_orders")
        .insert({
          nomor: no,
          vendor: d.vendor,
          project_id: d.projectId,
          uraian: d.uraian,
          nominal: d.nominal,
          status: perluDirektur ? "menunggu_direktur" : "menunggu",
          dibuat_oleh: ctx.pegawai.id,
        })
        .select("id, nomor")
        .single();
      if (error || !po) galatDb(error, "PO gagal dibuat.");
      return { id: po.id, nomor: po.nomor, perluDirektur };
    }

    case "sewa_alat": {
      wajibPeran(ctx, ["pm", "finance", "direktur"]);
      const d = data as D<"sewa_alat">;
      const selesai = new Date(Date.parse(d.mulai) + (d.hari - 1) * 86_400_000).toISOString().slice(0, 10);
      const { data: r, error } = await ctx.sb
        .from("equipment_rentals")
        .insert({ asset_id: d.assetId, penyewa: d.penyewa, mulai: d.mulai, selesai, tarif_harian: d.tarifHarian, status: "aktif" })
        .select("id")
        .single();
      if (error || !r) galatDb(error, "Sewa alat gagal dicatat.");
      return { id: r.id };
    }

    case "payroll_rekap": {
      wajibPeran(ctx, ["hr", "finance", "direktur"]);
      const d = data as D<"payroll_rekap">;
      const { data: n, error } = await ctx.sb.rpc("rekap_payroll", { p_bulan: d.bulan });
      if (error) galatDb(error, "Rekap payroll gagal.");
      return { jumlahKaryawan: n };
    }

    case "payroll_kunci": {
      wajibPeran(ctx, ["hr", "finance", "direktur"]);
      const d = data as D<"payroll_kunci">;
      const { data: r, error } = await ctx.sb
        .from("payroll_periods")
        .update({ status: "dikunci", dikunci_oleh: ctx.pegawai.id, dikunci_at: new Date().toISOString() })
        .eq("bulan", d.bulan)
        .eq("status", "direkap")
        .select("id");
      if (error) galatDb(error, "Payroll gagal dikunci.");
      if (!r?.length) throw new GalatApi(409, "Rekap periode ini dulu sebelum dikunci, atau periode sudah terkunci.", "belum_direkap");
      return { bulan: d.bulan };
    }
  }
}

/** POST /api/db/mutasi — tindakan Panel Kantor & Portal Klien, divalidasi & dicek peran. */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  const body = (await req.json().catch(() => null)) as { aksi?: string; payload?: unknown } | null;
  const aksi = body?.aksi as Aksi | undefined;
  if (!aksi || !(aksi in SKEMA)) throw new GalatApi(400, "Tindakan tidak dikenal.", "aksi_tidak_dikenal");
  const parsed = SKEMA[aksi].safeParse(body?.payload);
  if (!parsed.success) {
    const isu = parsed.error.issues[0];
    throw new GalatApi(422, `Isian belum lengkap: ${isu.path.join(".") || "data"}.`, "data_tidak_valid");
  }
  const hasil = await jalankan(ctx, aksi, parsed.data);
  return NextResponse.json({ ok: true, ...hasil });
});
