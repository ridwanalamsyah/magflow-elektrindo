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
  po_putuskan: z.object({ id: uuid, keputusan: z.enum(["disetujui", "ditolak"]) }),
  penawaran_status: z.object({ id: uuid, status: z.enum(["menunggu_direktur", "dikirim", "menang", "kalah", "draf"]) }),
  invoice_status: z.object({ id: uuid, status: z.enum(["terkirim", "lunas"]) }),
  hutang_status: z.object({ id: uuid, status: z.enum(["dijadwalkan", "lunas"]) }),
  tiket_tangani: z.object({ id: uuid, status: z.enum(["ditangani", "selesai"]), teknisiNama: z.string().trim().max(120).optional() }),
  insiden_status: z.object({ id: uuid, status: z.enum(["diselidiki", "ditutup"]), tindakan: z.string().trim().max(1000).optional() }),
  sos_status: z.object({ id: uuid, status: z.enum(["ditangani", "selesai"]) }),
  sewa_kembali: z.object({ id: uuid }),
  itp_status: z.object({ id: uuid, status: z.enum(["menunggu_saksi", "lulus", "gagal"]) }),
  pelamar_status: z.object({ id: uuid, status: z.enum(["seleksi", "diterima", "ditolak"]) }),
  lowongan_aktif: z.object({ id: uuid, aktif: z.boolean() }),
  peran_tambah: z.object({
    employeeId: uuid,
    role: z.enum(["direktur", "hr", "finance", "pm", "hse", "site_lead", "teknisi", "klien"]),
    projectId: uuid.nullable(),
  }),
  peran_hapus: z.object({ id: uuid }),
  karyawan_tambah: z.object({
    jenis: z.enum(["internal", "klien"]),
    nama: teks(120),
    noHp: z.string().trim().regex(/^\+?\d{9,15}$/, "Nomor HP tidak valid"),
    email: z.string().trim().email().max(160).optional(),
    nik: z.string().trim().max(40).optional(),
    jabatan: z.string().trim().max(120).optional(),
    statusKontrak: z.enum(["tetap", "pkwt", "harian", "eksternal"]),
  }),
  karyawan_aktif: z.object({ id: uuid, aktif: z.boolean() }),
  penugasan_tambah: z.object({ employeeId: uuid, siteId: uuid, mulai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
  penugasan_akhiri: z.object({ id: uuid }),
  proyek_buat: z.object({
    kode: z.string().trim().min(3).max(40),
    nama: teks(200),
    klien: teks(160),
    nilaiKontrak: z.number().int().min(0),
    mulai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    selesai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  }),
  proyek_status: z.object({ id: uuid, status: z.enum(["rencana", "berjalan", "ditunda", "selesai"]) }),
  site_buat: z.object({
    projectId: uuid,
    nama: teks(160),
    lat: z.coerce.number().min(-11).max(6.5),
    lng: z.coerce.number().min(94).max(141.5),
    radius: z.number().int().min(30).max(2000),
    zona: z.enum(["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"]),
    jamMasuk: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    jamPulang: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  }),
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

    case "po_putuskan": {
      const d = data as D<"po_putuskan">;
      const po = await ambil(ctx, "purchase_orders", d.id, "id, nomor, status, project_id, dibuat_oleh");
      if (po.status === "menunggu_direktur") wajibPeran(ctx, ["direktur"]);
      else if (po.status === "menunggu") wajibPeran(ctx, ["finance", "direktur"]);
      else throw new GalatApi(409, "PO ini sudah diputuskan.", "sudah_diputuskan");
      await ubahBila(ctx, "purchase_orders", d.id, po.status as string, { status: d.keputusan });
      await catatAudit(ctx, "PO_" + d.keputusan.toUpperCase(), "purchase_orders", { id: d.id, nomor: po.nomor });
      if (po.dibuat_oleh) await kabari(ctx, [po.dibuat_oleh as string], "persetujuan", `PO ${d.keputusan}`, `${po.nomor} ${d.keputusan} oleh ${ctx.pegawai.nama}.`);
      return { id: d.id };
    }

    case "penawaran_status": {
      const d = data as D<"penawaran_status">;
      const q = await ambil(ctx, "quotations", d.id, "id, nomor, status, perlu_direktur");
      const dari = q.status as string;
      const boleh: Record<string, string[]> = {
        draf: ["menunggu_direktur", "dikirim"],
        menunggu_direktur: ["dikirim", "draf"],
        dikirim: ["menang", "kalah"],
      };
      if (!boleh[dari]?.includes(d.status)) throw new GalatApi(409, "Status penawaran tidak bisa diubah ke tahap itu.", "status_tidak_valid");
      if (dari === "menunggu_direktur") wajibPeran(ctx, ["direktur"]);
      else wajibPeran(ctx, ["pm", "finance", "direktur"]);
      if (dari === "draf" && d.status === "dikirim" && q.perlu_direktur) {
        throw new GalatApi(409, "Penawaran ini perlu persetujuan direktur sebelum dikirim.", "perlu_direktur");
      }
      await ubahBila(ctx, "quotations", d.id, dari, { status: d.status });
      await catatAudit(ctx, "PENAWARAN_" + d.status.toUpperCase(), "quotations", { id: d.id, nomor: q.nomor });
      return { id: d.id };
    }

    case "invoice_status": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"invoice_status">;
      const inv = await ambil(ctx, "invoices", d.id, "id, nomor, status");
      const dari = d.status === "terkirim" ? ["draf"] : ["terkirim", "lewat_tempo"];
      if (!dari.includes(inv.status as string)) throw new GalatApi(409, "Status tagihan sudah berubah. Muat ulang halaman.", "status_tidak_valid");
      await ubahBila(ctx, "invoices", d.id, inv.status as string, { status: d.status });
      await catatAudit(ctx, "INVOICE_" + d.status.toUpperCase(), "invoices", { id: d.id, nomor: inv.nomor });
      return { id: d.id };
    }

    case "hutang_status": {
      wajibPeran(ctx, ["finance", "direktur"]);
      const d = data as D<"hutang_status">;
      const vb = await ambil(ctx, "vendor_bills", d.id, "id, nomor, status");
      const dari = d.status === "dijadwalkan" ? ["terbuka"] : ["terbuka", "dijadwalkan"];
      if (!dari.includes(vb.status as string)) throw new GalatApi(409, "Status hutang sudah berubah. Muat ulang halaman.", "status_tidak_valid");
      await ubahBila(ctx, "vendor_bills", d.id, vb.status as string, { status: d.status });
      await catatAudit(ctx, "HUTANG_" + d.status.toUpperCase(), "vendor_bills", { id: d.id, nomor: vb.nomor });
      return { id: d.id };
    }

    case "tiket_tangani": {
      const d = data as D<"tiket_tangani">;
      const t = await ambil(ctx, "service_tickets", d.id, "id, status, project_id, dibuat_oleh, judul");
      wajibPeran(ctx, ["pm", "direktur"], (t.project_id as string) ?? undefined);
      const dari = d.status === "ditangani" ? ["terbuka"] : ["terbuka", "ditangani"];
      if (!dari.includes(t.status as string)) throw new GalatApi(409, "Tiket sudah diperbarui orang lain.", "status_tidak_valid");
      if (d.status === "ditangani" && !d.teknisiNama) throw new GalatApi(422, "Pilih teknisi yang menangani.", "isian_tidak_lengkap");
      await ubahBila(ctx, "service_tickets", d.id, t.status as string, {
        status: d.status,
        ...(d.teknisiNama ? { teknisi_nama: d.teknisiNama } : {}),
      });
      if (t.dibuat_oleh) {
        await kabari(ctx, [t.dibuat_oleh as string], "tugas", d.status === "selesai" ? "Tiket selesai" : "Tiket ditangani",
          d.status === "selesai" ? `${t.judul} sudah selesai ditangani.` : `${t.judul} ditangani ${d.teknisiNama}.`,
          t.project_id ? `/portal?proyek=${t.project_id}` : undefined);
      }
      return { id: d.id };
    }

    case "insiden_status": {
      wajibPeran(ctx, ["hse", "direktur"]);
      const d = data as D<"insiden_status">;
      const i = await ambil(ctx, "incidents", d.id, "id, status");
      const dari = d.status === "diselidiki" ? ["dilaporkan", "draf"] : ["dilaporkan", "diselidiki"];
      if (!dari.includes(i.status as string)) throw new GalatApi(409, "Status insiden sudah berubah.", "status_tidak_valid");
      if (d.status === "ditutup" && !d.tindakan) throw new GalatApi(422, "Tuliskan tindakan perbaikan sebelum menutup.", "isian_tidak_lengkap");
      await ubahBila(ctx, "incidents", d.id, i.status as string, {
        status: d.status,
        ...(d.tindakan ? { tindakan_diambil: d.tindakan } : {}),
        ...(d.status === "ditutup" ? { ditutup_oleh: ctx.pegawai.id } : {}),
      });
      await catatAudit(ctx, "INSIDEN_" + d.status.toUpperCase(), "incidents", { id: d.id });
      return { id: d.id };
    }

    case "sos_status": {
      wajibPeran(ctx, ["hse", "pm", "site_lead", "direktur"]);
      const d = data as D<"sos_status">;
      const s0 = await ambil(ctx, "sos_events", d.id, "id, status, employee_id");
      const dari = d.status === "ditangani" ? ["terkirim"] : ["terkirim", "ditangani"];
      if (!dari.includes(s0.status as string)) throw new GalatApi(409, "Status SOS sudah berubah.", "status_tidak_valid");
      await ubahBila(ctx, "sos_events", d.id, s0.status as string, { status: d.status });
      await kabari(ctx, [s0.employee_id as string], "k3", d.status === "ditangani" ? "SOS ditangani" : "SOS selesai", `Ditindaklanjuti oleh ${ctx.pegawai.nama}.`);
      return { id: d.id };
    }

    case "sewa_kembali": {
      wajibPeran(ctx, ["pm", "finance", "direktur"]);
      const d = data as D<"sewa_kembali">;
      await ambil(ctx, "equipment_rentals", d.id, "id");
      await ubahBila(ctx, "equipment_rentals", d.id, "aktif", { status: "kembali" });
      return { id: d.id };
    }

    case "itp_status": {
      const d = data as D<"itp_status">;
      const it = await ambil(ctx, "itp_items", d.id, "id, project_id, status");
      wajibPeran(ctx, ["pm", "site_lead", "direktur"], it.project_id as string);
      const { error } = await ctx.admin.from("itp_items").update({ status: d.status }).eq("id", d.id);
      if (error) galatDb(error, "Status ITP gagal disimpan.");
      return { id: d.id };
    }

    case "pelamar_status": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"pelamar_status">;
      await ambil(ctx, "daily_worker_applications", d.id, "id");
      const { error } = await ctx.admin.from("daily_worker_applications").update({ status: d.status }).eq("id", d.id);
      if (error) galatDb(error, "Status pelamar gagal disimpan.");
      return { id: d.id };
    }

    case "lowongan_aktif": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"lowongan_aktif">;
      const { error } = await ctx.admin.from("job_openings").update({ aktif: d.aktif }).eq("id", d.id);
      if (error) galatDb(error, "Lowongan gagal diperbarui.");
      return { id: d.id };
    }

    case "peran_tambah": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"peran_tambah">;
      if (d.role === "direktur") wajibPeran(ctx, ["direktur"]);
      const butuhProyek = ["pm", "site_lead", "teknisi", "klien"].includes(d.role);
      if (butuhProyek && !d.projectId) throw new GalatApi(422, "Pilih proyek untuk peran ini.", "isian_tidak_lengkap");
      const e = await ambil(ctx, "employees", d.employeeId, "id, jenis, nama");
      if ((d.role === "klien") !== (e.jenis === "klien")) {
        throw new GalatApi(422, d.role === "klien" ? "Peran klien hanya untuk akun klien." : "Akun klien hanya dapat diberi peran klien.", "peran_tidak_cocok");
      }
      const { data: r, error } = await ctx.admin
        .from("user_roles")
        .insert({ employee_id: d.employeeId, role: d.role, project_id: butuhProyek ? d.projectId : null })
        .select("id")
        .single();
      if (error || !r) galatDb(error, "Peran gagal ditambahkan.");
      await catatAudit(ctx, "PERAN_TAMBAH", "user_roles", { employee_id: d.employeeId, role: d.role, project_id: d.projectId });
      return { id: r.id };
    }

    case "peran_hapus": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"peran_hapus">;
      const r = await ambil(ctx, "user_roles", d.id, "id, role, employee_id, project_id");
      if (r.role === "direktur") {
        wajibPeran(ctx, ["direktur"]);
        const { count } = await ctx.admin.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "direktur");
        if ((count ?? 0) <= 1) throw new GalatApi(409, "Peran direktur terakhir tidak dapat dicabut.", "direktur_terakhir");
      }
      if (r.employee_id === ctx.pegawai.id && ["hr", "direktur"].includes(r.role as string)) {
        throw new GalatApi(409, "Anda tidak dapat mencabut hak kelola akses milik sendiri.", "peran_sendiri");
      }
      const { error } = await ctx.admin.from("user_roles").delete().eq("id", d.id);
      if (error) galatDb(error, "Peran gagal dicabut.");
      await catatAudit(ctx, "PERAN_HAPUS", "user_roles", r);
      return { id: d.id };
    }

    case "karyawan_tambah": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"karyawan_tambah">;
      const hp = d.noHp.startsWith("+") ? d.noHp : d.noHp.startsWith("0") ? `+62${d.noHp.slice(1)}` : `+${d.noHp}`;
      if (d.jenis === "klien" && !d.email) throw new GalatApi(422, "Akun klien wajib memakai email.", "isian_tidak_lengkap");
      const { data: e, error } = await ctx.admin
        .from("employees")
        .insert({
          jenis: d.jenis,
          nama: d.nama,
          no_hp: hp,
          email: d.email?.toLowerCase() ?? null,
          nik: d.nik || null,
          jabatan: d.jabatan || null,
          status_kontrak: d.jenis === "klien" ? "eksternal" : d.statusKontrak,
          sisa_cuti: d.jenis === "klien" ? 0 : 12,
        })
        .select("id")
        .single();
      if (error || !e) galatDb(error, "Data gagal disimpan.");
      await catatAudit(ctx, "KARYAWAN_TAMBAH", "employees", { id: e.id, nama: d.nama, jenis: d.jenis });
      return { id: e.id };
    }

    case "karyawan_aktif": {
      wajibPeran(ctx, ["hr", "direktur"]);
      const d = data as D<"karyawan_aktif">;
      if (d.id === ctx.pegawai.id) throw new GalatApi(409, "Anda tidak dapat menonaktifkan akun sendiri.", "akun_sendiri");
      const e = await ambil(ctx, "employees", d.id, "id, auth_user_id");
      const { error } = await ctx.admin.from("employees").update({ aktif: d.aktif }).eq("id", d.id);
      if (error) galatDb(error, "Status akun gagal diubah.");
      if (!d.aktif) {
        await ctx.admin.from("devices").update({ aktif: false, status: "nonaktif" }).eq("employee_id", d.id).eq("aktif", true);
        if (e.auth_user_id) await ctx.admin.auth.admin.signOut(e.auth_user_id as string).catch(() => undefined);
      }
      await catatAudit(ctx, d.aktif ? "AKUN_AKTIFKAN" : "AKUN_NONAKTIFKAN", "employees", { id: d.id });
      return { id: d.id };
    }

    case "penugasan_tambah": {
      const d = data as D<"penugasan_tambah">;
      const st = await ambil(ctx, "sites", d.siteId, "id, project_id, nama");
      wajibPeran(ctx, ["pm", "hr", "direktur"], st.project_id as string);
      const { data: ada } = await ctx.admin
        .from("assignments")
        .select("id")
        .eq("employee_id", d.employeeId)
        .eq("site_id", d.siteId)
        .is("tanggal_selesai", null)
        .maybeSingle();
      if (ada) throw new GalatApi(409, "Karyawan ini sudah ditugaskan di site tersebut.", "duplikat");
      const { data: a, error } = await ctx.admin
        .from("assignments")
        .insert({ employee_id: d.employeeId, site_id: d.siteId, tanggal_mulai: d.mulai })
        .select("id")
        .single();
      if (error || !a) galatDb(error, "Penugasan gagal disimpan.");
      await kabari(ctx, [d.employeeId], "tugas", "Penugasan baru", `Anda ditugaskan di ${st.nama} mulai ${d.mulai}.`);
      return { id: a.id };
    }

    case "penugasan_akhiri": {
      const d = data as D<"penugasan_akhiri">;
      const a = await ambil(ctx, "assignments", d.id, "id, site_id, sites(project_id)");
      const pid = (a.sites as { project_id?: string } | null)?.project_id;
      wajibPeran(ctx, ["pm", "hr", "direktur"], pid);
      const { error } = await ctx.admin
        .from("assignments")
        .update({ tanggal_selesai: new Date().toISOString().slice(0, 10) })
        .eq("id", d.id);
      if (error) galatDb(error, "Penugasan gagal diakhiri.");
      return { id: d.id };
    }

    case "proyek_buat": {
      wajibPeran(ctx, ["direktur"]);
      const d = data as D<"proyek_buat">;
      if (d.mulai && d.selesai && d.selesai < d.mulai) throw new GalatApi(422, "Tanggal selesai sebelum tanggal mulai.", "data_tidak_valid");
      const { data: pr, error } = await ctx.admin
        .from("projects")
        .insert({ kode: d.kode.toUpperCase(), nama: d.nama, klien: d.klien, nilai_kontrak: d.nilaiKontrak, mulai: d.mulai ?? null, selesai: d.selesai ?? null, status: "rencana" })
        .select("id, kode")
        .single();
      if (error || !pr) galatDb(error, "Proyek gagal dibuat.");
      await catatAudit(ctx, "PROYEK_BUAT", "projects", pr);
      return { id: pr.id, nomor: pr.kode };
    }

    case "proyek_status": {
      const d = data as D<"proyek_status">;
      wajibPeran(ctx, ["pm", "direktur"], d.id);
      const { error } = await ctx.admin.from("projects").update({ status: d.status }).eq("id", d.id);
      if (error) galatDb(error, "Status proyek gagal diubah.");
      await catatAudit(ctx, "PROYEK_STATUS", "projects", d);
      return { id: d.id };
    }

    case "site_buat": {
      const d = data as D<"site_buat">;
      wajibPeran(ctx, ["pm", "direktur"], d.projectId);
      const { data: st, error } = await ctx.admin
        .from("sites")
        .insert({
          project_id: d.projectId,
          nama: d.nama,
          lat: d.lat,
          lng: d.lng,
          radius_m: d.radius,
          zona_waktu: d.zona,
          ...(d.jamMasuk ? { jam_masuk: d.jamMasuk } : {}),
          ...(d.jamPulang ? { jam_pulang: d.jamPulang } : {}),
        })
        .select("id")
        .single();
      if (error || !st) galatDb(error, "Site gagal dibuat.");
      await catatAudit(ctx, "SITE_BUAT", "sites", { id: st.id, ...d });
      return { id: st.id };
    }
  }
}

type Baris = Record<string, unknown>;

async function ambil(ctx: Konteks, tabel: string, id: string, kolom: string): Promise<Baris> {
  const { data } = await ctx.admin.from(tabel).select(kolom).eq("id", id).maybeSingle();
  if (!data) throw new GalatApi(404, "Data tidak ditemukan.", "tidak_ada");
  return data as unknown as Baris;
}

/** Update bersyarat status lama: mencegah dua orang memutuskan hal yang sama. */
async function ubahBila(ctx: Konteks, tabel: string, id: string, statusLama: string, nilai: Baris) {
  const { data, error } = await ctx.admin.from(tabel).update(nilai).eq("id", id).eq("status", statusLama).select("id");
  if (error) galatDb(error, "Perubahan gagal disimpan.");
  if (!data?.length) throw new GalatApi(409, "Data sudah diubah orang lain. Muat ulang halaman.", "sudah_diputuskan");
}

async function catatAudit(ctx: Konteks, aksi: string, tabel: string, dataBaru: unknown) {
  await ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi, tabel, data_baru: dataBaru });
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
