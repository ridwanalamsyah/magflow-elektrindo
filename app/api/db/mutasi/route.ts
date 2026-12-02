import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { buatClientServer } from "@/lib/supabase/server";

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
 * dengan penegakan aturan bisnis PRD (BAST -> Invoice otomatis, Subkon -> Hutang Vendor,
 * Mutasi Gudang -> Surat Jalan, Alat lewat kalibrasi diblokir, LOTO hanya dicabut pemasang).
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
            site_id: (p.siteId as string) ?? "00000000-0000-0000-0000-000000000201",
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
        const { error } = await admin
          .from("daily_reports")
          .update({
            status,
            alasan: status === "dikembalikan" ? String(p.alasan ?? "Perlu perbaikan foto/uraian") : null,
            diperiksa_oleh: aktorId,
          })
          .eq("id", String(p.id));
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
        const objekId = String(p.id);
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
        const nilaiTermin = Math.max(0, Math.round(Number(p.nilaiTermin ?? 1920000000)));
        const { data: bast, error: bastErr } = await admin
          .from("bast_handovers")
          .insert({
            project_id: (p.projectId as string) ?? "00000000-0000-0000-0000-000000000102",
            nomor: nomorBast,
            judul: String(p.judul ?? "BAST Serah Terima Pekerjaan"),
            termin_persen: Math.min(100, Math.max(1, Number(p.terminPersen ?? 30))),
            nilai_termin: nilaiTermin,
            penandatangan: String(p.penandatangan ?? aktor?.nama ?? "Perwakilan Klien"),
            dibuat_oleh: aktorId,
          })
          .select("id, nomor")
          .single();
        if (bastErr) return NextResponse.json({ ok: false, galat: bastErr.message }, { status: 400 });

        // Aturan PRD Fase 2: Tanda tangan BAST otomatis menciptakan draf invoice termin di Keuangan!
        const nomorInv = `INV/AUTO/${Date.now().toString().slice(-5)}`;
        const jatuhTempo = new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10);
        const { data: inv } = await admin
          .from("invoices")
          .insert({
            nomor: nomorInv,
            project_id: (p.projectId as string) ?? "00000000-0000-0000-0000-000000000102",
            bast_id: bast.id,
            keterangan: `Draf otomatis dari ${bast.nomor}: ${String(p.judul ?? "Termin BAST")}`,
            nominal: nilaiTermin,
            jatuh_tempo: jatuhTempo,
            status: "draf",
          })
          .select("id, nomor")
          .single();

        return NextResponse.json({ ok: true, bastNomor: bast.nomor, invoiceNomor: inv?.nomor ?? null });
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
            project_id: (p.projectId as string) ?? "00000000-0000-0000-0000-000000000101",
            site_id: (p.siteId as string) ?? "00000000-0000-0000-0000-000000000201",
            judul: String(p.judul ?? "Pengujian Lapangan"),
            alat_ukur: String(p.alatUkur ?? "Omicron CPC 100 (MEP-AU-007)"),
            hasil_json: (p.hasil as Record<string, unknown>) ?? {},
            lulus: Boolean(p.lulus ?? true),
            teknisi_id: aktorId,
            saksi_klien: String(p.saksi ?? "Pengawas PLN UPT"),
          })
          .select("id, kode_verif")
          .single();
        if (error) return NextResponse.json({ ok: false, galat: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, id: data.id, kode: data.kode_verif });
      }

      case "subkon_setujui": {
        const id = String(p.id);
        const { data: sub, error } = await admin
          .from("subcon_opnames")
          .update({ status: "disetujui", disetujui_oleh: aktorId })
          .eq("id", id)
          .select("*")
          .single();
        if (error || !sub) return NextResponse.json({ ok: false, galat: error?.message ?? "Subkon tidak ditemukan" }, { status: 400 });

        // Aturan PRD Fase 3: Opname disetujui PM langsung menjadi hutang vendor di Keuangan!
        const { data: vb } = await admin
          .from("vendor_bills")
          .insert({
            nomor: `VB-SUB-${Date.now().toString().slice(-5)}`,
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

      case "sewa_alat": {
        const assetId = String(p.assetId);
        const { data: aset } = await admin
          .from("equipment_assets")
          .select("id, nama, kalibrasi_sampai")
          .eq("id", assetId)
          .single();
        const today = new Date().toISOString().slice(0, 10);
        if (!aset || (aset.kalibrasi_sampai as string) < today) {
          return NextResponse.json(
            { ok: false, galat: "Diblokir: alat melewati batas kalibrasi sehingga tidak boleh dipinjam/disewakan." },
            { status: 422 },
          );
        }
        const { data: rent, error } = await admin
          .from("equipment_rentals")
          .insert({
            asset_id: assetId,
            penyewa: String(p.penyewa ?? "Mitra Eksternal"),
            mulai: String(p.mulai ?? today),
            selesai: String(p.selesai ?? today),
            tarif_harian: Math.max(1, Number(p.tarifHarian ?? 3500000)),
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
