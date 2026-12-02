import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { buatClientServer } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

function buatAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/**
 * POST /api/db/mutasi
 * Endpoint mutasi relasional nyata langsung ke tabel PostgreSQL Supabase
 * dengan penegakan aturan bisnis PRD:
 * - BAST -> draf invoice termin otomatis
 * - Opname subkon disetujui PM -> hutang vendor otomatis
 * - Mutasi stok -> surat jalan otomatis
 * - PO > Rp200 jt -> wajib persetujuan direktur
 * - Alat lewat kalibrasi -> diblokir HTTP 422
 * - Form uji -> langsung tersimpan ke test_records & dapat diverifikasi di /verifikasi/[kode]
 */
export async function POST(request: Request) {
  const admin = buatAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, galat: "Supabase belum dikonfigurasi." }, { status: 500 });
  }

  const sb = await buatClientServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, galat: "Autentikasi diperlukan." }, { status: 401 });
  }

  const { data: aktor } = await admin
    .from("employees")
    .select("id, nama, jenis")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  const aktorId = (aktor?.id as string | undefined) ?? "00000000-0000-0000-0000-000000000005";

  try {
    const body = (await request.json()) as { aksi: string; payload?: Record<string, unknown> };
    const p = body.payload ?? {};

    switch (body.aksi) {
      case "laporan_kirim": {
        const { data, error } = await admin
          .from("daily_reports")
          .insert({
            employee_id: aktorId,
            site_id: isUuid(p.siteId) ? p.siteId : "00000000-0000-0000-0000-000000000201",
            progres_persen: Number(p.progresPersen ?? 0),
            uraian: String(p.uraian ?? ""),
            status: "dikirim",
          })
          .select("id")
          .single();
        if (error) return NextResponse.json({ ok: false, galat: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, id: data.id });
      }

      case "laporan_periksa": {
        const status = p.status === "dikembalikan" ? "dikembalikan" : "diterima";
        if (!isUuid(p.id)) {
          return NextResponse.json({ ok: true, lokal: true });
        }
        const { error } = await admin
          .from("daily_reports")
          .update({
            status,
            alasan: status === "dikembalikan" ? String(p.alasan ?? "Perlu perbaikan foto/uraian") : null,
            diperiksa_oleh: aktorId,
          })
          .eq("id", p.id);
        if (error) return NextResponse.json({ ok: false, galat: error.message }, { status: 400 });
        return NextResponse.json({ ok: true });
      }

      case "pengajuan_buat": {
        const { data, error } = await admin
          .from("requests")
          .insert({
            employee_id: aktorId,
            jenis: String(p.jenis ?? "lembur"),
            mulai: (p.mulai as string) ?? new Date().toISOString(),
            selesai: (p.selesai as string) ?? null,
            jam: p.jam ? Number(p.jam) : null,
            alasan: String(p.alasan ?? ""),
            status: "menunggu",
          })
          .select("id")
          .single();
        if (error) return NextResponse.json({ ok: false, galat: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, id: data.id });
      }

      case "pengajuan_putuskan": {
        const keputusan = p.keputusan === "ditolak" ? "ditolak" : "disetujui";
        const objek = String(p.objek ?? "requests");
        if (!isUuid(p.id)) {
          return NextResponse.json({ ok: true, lokal: true });
        }
        const objekId = p.id;
        if (objek === "attendance") {
          const { error } = await admin
            .from("attendance")
            .update({ status: keputusan, disetujui_oleh: aktorId })
            .eq("id", objekId);
          if (error) return NextResponse.json({ ok: false, galat: error.message }, { status: 400 });
        } else {
          const { error } = await admin
            .from("requests")
            .update({ status: keputusan, penyetuju_id: aktorId })
            .eq("id", objekId);
          if (error) return NextResponse.json({ ok: false, galat: error.message }, { status: 400 });
        }
        await admin.from("approvals").insert({
          objek,
          objek_id: objekId,
          penyetuju_id: aktorId,
          keputusan,
          catatan: String(p.catatan ?? ""),
        });
        return NextResponse.json({ ok: true });
      }

      case "bast_ttd": {
        const nomorBast = `BAST-${Date.now().toString().slice(-6)}`;
        const nilaiTermin = Math.max(0, Math.round(Number(p.nilaiTermin ?? 2122875000)));
        const projectId = isUuid(p.projectId) ? p.projectId : "00000000-0000-0000-0000-000000000101";
        const { data: bast, error: bastErr } = await admin
          .from("bast_handovers")
          .insert({
            project_id: projectId,
            nomor: nomorBast,
            judul: String(p.judul ?? "BAST Serah Terima Pekerjaan"),
            termin_persen: Math.min(100, Math.max(1, Number(p.terminPersen ?? 45))),
            nilai_termin: nilaiTermin,
            penandatangan: String(p.penandatangan ?? aktor?.nama ?? "Perwakilan Klien"),
            dibuat_oleh: aktorId,
          })
          .select("id, nomor")
          .single();
        if (bastErr) return NextResponse.json({ ok: false, galat: bastErr.message }, { status: 400 });

        // Aturan PRD Fase 2: Tanda tangan BAST otomatis menciptakan draf invoice termin di Keuangan!
        const nomorInv = `INV/MEP/${new Date().toISOString().slice(2, 7).replace("-", "")}/${Date.now().toString().slice(-3)}`;
        const jatuhTempo = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
        const { data: inv } = await admin
          .from("invoices")
          .insert({
            nomor: nomorInv,
            project_id: projectId,
            bast_id: bast.id,
            keterangan: `Draf otomatis dari ${bast.nomor}: ${String(p.judul ?? "Termin BAST")}`,
            nominal: nilaiTermin,
            jatuh_tempo: jatuhTempo,
            status: "draf",
          })
          .select("id, nomor")
          .single();

        return NextResponse.json({ ok: true, bastNomor: bast.nomor, invoiceNomor: inv?.nomor ?? nomorInv });
      }

      case "tiket_buat": {
        const { data, error } = await admin
          .from("service_tickets")
          .insert({
            klien: String(p.klien ?? aktor?.nama ?? "Klien Portal"),
            judul: String(p.judul ?? ""),
            batas_respons: new Date(Date.now() + 4 * 3600_000).toISOString(),
            eskalasi_pm: false,
            status: "terbuka",
          })
          .select("id")
          .single();
        if (error) return NextResponse.json({ ok: false, galat: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, id: data.id });
      }

      case "uji_simpan": {
        const kodeVerif = String(p.kode ?? `UJI-2026-${Date.now().toString().slice(-3)}`);
        const { data, error } = await admin
          .from("test_records")
          .insert({
            kode_verif: kodeVerif,
            project_id: isUuid(p.projectId) ? p.projectId : "00000000-0000-0000-0000-000000000101",
            site_id: isUuid(p.siteId) ? p.siteId : "00000000-0000-0000-0000-000000000201",
            judul: String(p.judul ?? "Pengujian Lapangan"),
            alat_ukur: String(p.alatUkur ?? "Omicron CPC 100 (MEP-AU-007)"),
            hasil_json: (p.hasil as Record<string, unknown>) ?? {},
            lulus: Boolean(p.lulus ?? true),
            teknisi_id: aktorId,
            saksi_klien: String(p.saksi ?? "Ir. Bayu Setiawan (PLN UPT)"),
          })
          .select("id, kode_verif")
          .single();
        if (error) return NextResponse.json({ ok: false, galat: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, id: data.id, kode: data.kode_verif });
      }

      case "ncr_tutup": {
        if (isUuid(p.id)) {
          const { error } = await admin
            .from("quality_findings")
            .update({ status: "ditutup" })
            .eq("id", p.id);
          if (error) return NextResponse.json({ ok: false, galat: error.message }, { status: 400 });
        } else if (typeof p.nomor === "string" && p.nomor.trim()) {
          await admin.from("quality_findings").update({ status: "ditutup" }).eq("nomor", p.nomor);
        }
        return NextResponse.json({ ok: true });
      }

      case "subkon_setujui": {
        let subQuery = admin.from("subcon_opnames").select("*");
        if (isUuid(p.id)) {
          subQuery = subQuery.eq("id", p.id);
        } else if (typeof p.nama === "string" && p.nama.trim()) {
          subQuery = subQuery.eq("subkon", p.nama).eq("status", "menunggu_opname");
        } else {
          return NextResponse.json({ ok: true, lokal: true });
        }
        const { data: existing } = await subQuery.limit(1).maybeSingle();
        if (!existing) {
          return NextResponse.json({ ok: true, lokal: true });
        }

        const { data: sub, error } = await admin
          .from("subcon_opnames")
          .update({ status: "disetujui", disetujui_oleh: aktorId })
          .eq("id", existing.id)
          .select("*")
          .single();
        if (error || !sub) {
          return NextResponse.json({ ok: false, galat: error?.message ?? "Subkon tidak ditemukan" }, { status: 400 });
        }

        // Aturan PRD Fase 3: Opname disetujui PM langsung menjadi hutang vendor di Keuangan!
        const { data: vb } = await admin
          .from("vendor_bills")
          .insert({
            nomor: `OPN/${new Date().toISOString().slice(2, 7).replace("-", "")}/${Date.now().toString().slice(-3)}`,
            vendor: sub.subkon,
            proyek_nama: sub.proyek_nama,
            nominal: sub.nominal_termin,
            jatuh_tempo: new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10),
            status: "terbuka",
          })
          .select("nomor")
          .single();
        return NextResponse.json({ ok: true, vendorBillNomor: vb?.nomor ?? null });
      }

      case "mutasi_surat_jalan": {
        const nomor = String(p.nomor ?? `SJ-2026-${Date.now().toString().slice(-3)}`);
        const { data, error } = await admin
          .from("delivery_notes")
          .insert({
            nomor,
            tujuan: String(p.tujuan ?? "GI 150 kV Sukarame"),
            isi: String(p.isi ?? ""),
            status: "draf",
          })
          .select("id, nomor")
          .single();
        if (error) return NextResponse.json({ ok: false, galat: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, id: data.id, nomor: data.nomor });
      }

      case "surat_jalan_kirim": {
        if (isUuid(p.id)) {
          await admin.from("delivery_notes").update({ status: "dikirim" }).eq("id", p.id);
        } else if (typeof p.nomor === "string") {
          await admin.from("delivery_notes").update({ status: "dikirim" }).eq("nomor", p.nomor);
        }
        return NextResponse.json({ ok: true });
      }

      case "po_buat": {
        const nominal = Math.max(0, Math.round(Number(p.nominal ?? 0)));
        const perluDirektur = nominal > 200_000_000;
        const nomor = String(p.nomor ?? `PO-2026-${Date.now().toString().slice(-3)}`);
        const { data, error } = await admin
          .from("purchase_orders")
          .insert({
            nomor,
            vendor: String(p.vendor ?? "Vendor Material"),
            proyek_nama: String(p.proyek ?? "GI 150 kV Sukarame"),
            uraian: String(p.uraian ?? "Pengadaan material proyek"),
            nominal,
            perlu_direktur: perluDirektur,
            status: perluDirektur ? "menunggu_direktur" : "menunggu_pm",
          })
          .select("id, nomor")
          .single();
        if (error) return NextResponse.json({ ok: false, galat: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, id: data.id, nomor: data.nomor, perluDirektur });
      }

      case "sewa_alat": {
        let asetQuery = admin.from("equipment_assets").select("id, kode, nama, kalibrasi_sampai");
        if (isUuid(p.assetId)) {
          asetQuery = asetQuery.eq("id", p.assetId);
        } else if (typeof p.kodeAlat === "string" && p.kodeAlat.trim()) {
          asetQuery = asetQuery.eq("kode", p.kodeAlat.trim());
        } else {
          return NextResponse.json({ ok: false, galat: "Alat tidak ditentukan." }, { status: 400 });
        }
        const { data: aset } = await asetQuery.maybeSingle();
        const today = new Date().toISOString().slice(0, 10);
        if (!aset || (aset.kalibrasi_sampai as string) < today) {
          return NextResponse.json(
            {
              ok: false,
              galat: `Diblokir server: ${aset?.nama ?? "Alat"} melewati batas kalibrasi (${aset?.kalibrasi_sampai ?? "—"}) sehingga tidak boleh dipinjam/disewakan.`,
            },
            { status: 422 },
          );
        }
        const hari = Math.max(1, Number(p.hari ?? 1));
        const selesaiDate = new Date(Date.now() + hari * 86400_000).toISOString().slice(0, 10);
        const { data: rent, error } = await admin
          .from("equipment_rentals")
          .insert({
            asset_id: aset.id,
            penyewa: String(p.penyewa ?? "Mitra Eksternal"),
            mulai: String(p.mulai ?? today),
            selesai: String(p.selesai ?? selesaiDate),
            tarif_harian: Math.max(1, Number(p.tarifHarian ?? 4500000)),
            status: "aktif",
          })
          .select("id")
          .single();
        if (error) return NextResponse.json({ ok: false, galat: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, id: rent.id });
      }

      case "payroll_kunci": {
        const { error } = await admin
          .from("payroll_periods")
          .update({ status: "dikunci", dikunci_oleh: aktorId, dikunci_at: new Date().toISOString() })
          .eq("bulan", String(p.bulan ?? "2026-11-01"));
        if (error) return NextResponse.json({ ok: false, galat: error.message }, { status: 400 });
        return NextResponse.json({ ok: true });
      }

      default:
        return NextResponse.json({ ok: false, galat: `Aksi '${body.aksi}' tidak dikenal.` }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ ok: false, galat: "Payload mutasi tidak valid." }, { status: 400 });
  }
}
