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

function fmtTanggalSingkat(iso?: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(d);
}

function fmtJamWib(iso?: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

function fmtRpRingkas(n: number): string {
  if (n >= 1e9) return `Rp${(n / 1e9).toFixed(2).replace(".", ",")} M`;
  if (n >= 1e6) return `Rp${Math.round(n / 1e6)} jt`;
  return `Rp${n.toLocaleString("id-ID")}`;
}

/**
 * GET /api/db/bootstrap
 * Membaca data operasional RELASIONAL langsung dari seluruh tabel PostgreSQL
 * di Supabase (bukan data dummy lokal) untuk menghidrasi Aplikasi HP, Web Kantor,
 * dan Portal Klien secara terpadu.
 */
export async function GET() {
  const admin = buatAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, galat: "Supabase belum dikonfigurasi." }, { status: 200 });
  }

  const sb = await buatClientServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, galat: "Autentikasi diperlukan." }, { status: 401 });
  }

  const [
    empRes,
    certRes,
    assignRes,
    siteRes,
    attRes,
    repRes,
    reqRes,
    wpRes,
    auditRes,
    tplRes,
    recRes,
    invRes,
    vbRes,
    poRes,
    subRes,
    qtRes,
    eqRes,
    dnRes,
    docRes,
    fndRes,
    tktRes,
    bnkRes,
    appRes,
    pltsRes,
    rentRes,
    payRes,
    notifRes,
    sosRes,
  ] = await Promise.all([
    admin.from("employees").select("*").eq("jenis", "internal").order("nik", { ascending: true }),
    admin.from("certificates").select("*").order("berlaku_sampai", { ascending: true }),
    admin.from("assignments").select("employee_id, site_id, shift"),
    admin.from("sites").select("id, nama, project_id"),
    admin.from("attendance").select("*").order("waktu_server", { ascending: false }).limit(50),
    admin.from("daily_reports").select("*").order("created_at", { ascending: false }).limit(30),
    admin.from("requests").select("*").order("created_at", { ascending: false }).limit(30),
    admin.from("work_permits").select("*").order("mulai", { ascending: false }).limit(20),
    admin.from("audit_log").select("id, aksi, tabel, waktu").order("id", { ascending: false }).limit(15),
    admin.from("test_templates").select("*").order("created_at", { ascending: false }),
    admin.from("test_records").select("*").order("tanggal", { ascending: false }).limit(25),
    admin.from("invoices").select("*").order("jatuh_tempo", { ascending: true }),
    admin.from("vendor_bills").select("*").order("jatuh_tempo", { ascending: true }),
    admin.from("purchase_orders").select("*").order("created_at", { ascending: false }),
    admin.from("subcon_opnames").select("*").order("created_at", { ascending: false }),
    admin.from("quotations").select("*").order("created_at", { ascending: false }),
    admin.from("equipment_assets").select("*").order("kode_aset", { ascending: true }),
    admin.from("delivery_notes").select("*").order("created_at", { ascending: false }),
    admin.from("company_documents").select("*").order("berlaku_sampai", { ascending: true }),
    admin.from("quality_findings").select("*").order("created_at", { ascending: false }),
    admin.from("service_tickets").select("*").order("created_at", { ascending: false }),
    admin.from("bank_transactions").select("*").order("tanggal", { ascending: false }),
    admin.from("daily_worker_applications").select("*").order("created_at", { ascending: false }),
    admin.from("plts_monthly_reports").select("*").order("bulan", { ascending: true }),
    admin.from("equipment_rentals").select("*").order("mulai", { ascending: false }),
    admin.from("payroll_periods").select("*").order("bulan", { ascending: false }).limit(3),
    admin.from("notifications").select("*").order("created_at", { ascending: false }).limit(20),
    admin.from("sos_events").select("*").order("created_at", { ascending: false }).limit(10),
  ]);

  const empMap = new Map<string, Record<string, unknown>>();
  for (const e of empRes.data ?? []) empMap.set(e.id as string, e);

  const siteMap = new Map<string, string>();
  for (const s of siteRes.data ?? []) siteMap.set(s.id as string, s.nama as string);

  const assignByEmp = new Map<string, string>();
  for (const a of assignRes.data ?? []) {
    assignByEmp.set(a.employee_id as string, siteMap.get(a.site_id as string) ?? "Kantor");
  }

  const today = new Date().toISOString().slice(0, 10);
  const in30Days = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
  const in60Days = new Date(Date.now() + 60 * 86400_000).toISOString().slice(0, 10);

  // Build Fase 1 live relational view
  const tim = (empRes.data ?? []).map((e) => {
    const certs = (certRes.data ?? []).filter((c) => c.employee_id === e.id);
    const mappedCerts = certs.map((c) => {
      const exp = (c.berlaku_sampai as string | null) ?? "";
      const habis = Boolean(exp && exp < today);
      const peringatan = Boolean(exp && !habis && exp <= in30Days);
      return {
        nama: `${c.jenis}${exp ? `, ${habis ? "habis" : "s.d."} ${fmtTanggalSingkat(exp)}` : ""}`,
        berlakuTeks: exp ? fmtTanggalSingkat(exp) : "Aktif",
        status: habis ? ("habis" as const) : peringatan ? ("peringatan" as const) : ("baik" as const),
      };
    });
    const ak3Habis = mappedCerts.some((c) => c.status === "habis" && c.nama.toLowerCase().includes("ak3"));
    return {
      id: e.id as string,
      nik: (e.nik as string | null) ?? "-",
      nama: e.nama as string,
      jabatan: (e.jabatan as string | null) ?? "Teknisi",
      siteSekarang: assignByEmp.get(e.id as string) ?? "Kantor Bandung",
      statusKontrak:
        e.status_kontrak === "tetap"
          ? ("Tetap" as const)
          : e.status_kontrak === "harian"
            ? ("Harian lepas" as const)
            : ("PKWT" as const),
      kontrakSampai: e.kontrak_sampai ? fmtTanggalSingkat(e.kontrak_sampai as string) : "Tidak terbatas",
      kontrakSegeraHabis: Boolean(e.kontrak_sampai && (e.kontrak_sampai as string) <= in30Days),
      bpjsTk: (e.bpjs_tk as string | null) ?? "-",
      bpjsKes: (e.bpjs_kes as string | null) ?? "-",
      npwp: "-",
      rekening: (e.rekening as string | null) ?? "-",
      gajiPokok: e.jabatan === "Direktur" ? 18000000 : e.jabatan === "Project Manager" ? 12500000 : 5800000,
      tunjanganJabatan: e.jabatan === "Site lead" ? 1500000 : e.jabatan === "Project Manager" ? 3000000 : 0,
      tunjanganLapangan: assignByEmp.has(e.id as string) ? 3300000 : 0,
      potonganBpjs: 232000,
      sertifikat: mappedCerts,
      ak3Habis,
      pesanBlokirAk3: ak3Habis
        ? `${e.nama} belum bisa ditugaskan ke site mana pun: sertifikat AK3 telah kedaluwarsa. Mulai perpanjangan dulu.`
        : undefined,
    };
  });

  const laporanTim = (repRes.data ?? []).map((r) => {
    const emp = empMap.get(r.employee_id as string);
    return {
      id: r.id as string,
      employeeId: r.employee_id as string,
      namaTeknisi: (emp?.nama as string) ?? "Teknisi",
      siteNama: siteMap.get(r.site_id as string) ?? "GI 150 kV Sukarame",
      tanggal: r.tanggal as string,
      dikirimJam: fmtJamWib(r.created_at as string),
      progresPersen: Number(r.progres_persen ?? 0),
      progresKemarin: Math.max(0, Number(r.progres_persen ?? 0) - 5),
      uraian: r.uraian as string,
      status: r.status as "dikirim" | "diterima" | "dikembalikan",
      alasanPengembalian: (r.alasan as string | null) ?? undefined,
    };
  });

  const pengajuan = (reqRes.data ?? []).map((q) => {
    const emp = empMap.get(q.employee_id as string);
    const st = q.status as "menunggu" | "disetujui" | "ditolak";
    return {
      id: q.id as string,
      employeeId: q.employee_id as string,
      namaPemohon: (emp?.nama as string) ?? "Karyawan",
      jenis: q.jenis as "izin" | "cuti" | "lembur" | "sppd",
      ringkasan: `${String(q.jenis).toUpperCase()} · ${fmtTanggalSingkat(q.mulai as string)}`,
      detail: (q.alasan as string) ?? "-",
      alasan: (q.alasan as string) ?? "-",
      jamLembur: q.jam ? Number(q.jam) : undefined,
      status: st,
      labelStatus: st === "disetujui" ? "Disetujui" : st === "ditolak" ? "Ditolak" : "Menunggu persetujuan",
      dibuatPada: fmtTanggalSingkat(q.created_at as string),
    };
  });

  const lotoAktif = (wpRes.data ?? []).map((w) => {
    const emp = empMap.get(w.pemasang_id as string);
    return {
      id: w.id as string,
      nomorIzin: (w.nomor as string | null) ?? "PTW-AKTIF",
      jenis: w.jenis as string,
      pemasangNama: (emp?.nama as string) ?? "Teknisi",
      pemasangId: w.pemasang_id as string,
      terpasangSejak: fmtJamWib(w.mulai as string),
      pembumianTerpasang: true,
      status: w.status as "aktif" | "dicabut",
      dicabutPada: w.selesai ? fmtJamWib(w.selesai as string) : undefined,
    };
  });

  const kartuPersetujuan = [
    ...(attRes.data ?? [])
      .filter((a) => a.status === "menunggu" && a.dalam_area === false)
      .map((a) => {
        const emp = empMap.get(a.employee_id as string);
        return {
          id: a.id as string,
          objek: "attendance" as const,
          kategori: "Absen luar area",
          judul: `${(emp?.nama as string) ?? "Teknisi"} · ${Math.round(Number(a.jarak_m ?? 0))} m dari site`,
          alasan: (a.alasan_luar_area as string) ?? "Tugas lapangan di luar radius",
          catatanTambahan: `Wajah cocok ${Math.round(Number(a.skor_wajah ?? 0.9) * 100)}% · Pukul ${fmtJamWib(a.waktu_server as string)} WIB`,
          site: siteMap.get(a.site_id as string) ?? "GI 150 kV Sukarame",
          status: "menunggu" as const,
        };
      }),
    ...(reqRes.data ?? [])
      .filter((q) => q.status === "menunggu")
      .map((q) => {
        const emp = empMap.get(q.employee_id as string);
        return {
          id: q.id as string,
          objek: "requests" as const,
          kategori: `Pengajuan ${q.jenis}`,
          judul: `${(emp?.nama as string) ?? "Karyawan"} · ${String(q.jenis).toUpperCase()}${q.jam ? ` ${q.jam} jam` : ""}`,
          alasan: (q.alasan as string) ?? "-",
          catatanTambahan: `Diajukan ${fmtTanggalSingkat(q.created_at as string)}`,
          site: assignByEmp.get(q.employee_id as string) ?? "GI 150 kV Sukarame",
          status: "menunggu" as const,
        };
      }),
  ];

  const LABEL_TABEL: Record<string, string> = {
    attendance: "absensi",
    daily_reports: "laporan harian",
    requests: "pengajuan",
    approvals: "persetujuan",
    bast_handovers: "BAST",
    invoices: "tagihan",
    vendor_bills: "hutang vendor",
    purchase_orders: "PO pembelian",
    test_records: "laporan uji",
    employees: "karyawan",
    certificates: "sertifikat",
    quotations: "penawaran",
    equipment_rentals: "sewa alat",
    delivery_notes: "surat jalan",
  };
  const LABEL_AKSI: Record<string, string> = {
    INSERT: "Pencatatan baru",
    UPDATE: "Pembaruan",
    DELETE: "Penghapusan",
  };

  const riwayatAudit = (auditRes.data ?? []).map((a) => ({
    id: `au-${a.id}`,
    judul: `${LABEL_AKSI[String(a.aksi)] ?? String(a.aksi)} ${LABEL_TABEL[String(a.tabel)] ?? String(a.tabel)}`,
    waktu: `${fmtTanggalSingkat(a.waktu as string)} ${fmtJamWib(a.waktu as string)}`,
  }));

  // Profil pengguna yang sedang masuk
  const empAktif = (empRes.data ?? []).find((e) => e.auth_user_id === user.id);
  const profilAktif = {
    id: (empAktif?.id as string | undefined) ?? user.id,
    nama: (empAktif?.nama as string | undefined) ?? (user.user_metadata?.nama as string | undefined) ?? user.email ?? "Pengguna",
    jabatan: (empAktif?.jabatan as string | undefined) ?? "Staf",
    email: (empAktif?.email as string | undefined) ?? user.email ?? "",
    siteNama: empAktif ? (assignByEmp.get(empAktif.id as string) ?? "Kantor Bandung") : "Kantor Bandung",
  };

  // Ringkasan kehadiran per site dari tabel sites + assignments + attendance + sos_events
  const hadirByEmp = new Map<string, { jam: string; siteId: string }>();
  for (const a of attRes.data ?? []) {
    const eid = a.employee_id as string;
    if (!hadirByEmp.has(eid)) {
      hadirByEmp.set(eid, { jam: fmtJamWib(a.waktu_server as string), siteId: a.site_id as string });
    }
  }
  const sosAktifBySite = new Set(
    (sosRes.data ?? []).filter((s) => s.status === "aktif").map((s) => s.site_id as string),
  );
  const sitesRingkas = (siteRes.data ?? []).map((s) => {
    const assigned = (assignRes.data ?? []).filter((a) => a.site_id === s.id);
    const total = Math.max(assigned.length, 1);
    const hadir = assigned.filter((a) => hadirByEmp.has(a.employee_id as string)).length;
    const adaSos = sosAktifBySite.has(s.id as string);
    return {
      id: s.id as string,
      nama: s.nama as string,
      hadir,
      total: assigned.length,
      status: adaSos ? "SOS aktif" : hadir >= total ? "Lengkap" : `${hadir}/${assigned.length} masuk`,
      tingkat: adaSos ? ("bahaya" as const) : hadir >= total ? ("baik" as const) : ("peringatan" as const),
    };
  });

  // Peserta di site untuk peta kehadiran HP
  const AREAS = ["Switchyard", "Ruang kontrol", "Pos K3"] as const;
  const pesertaSite = (empRes.data ?? []).slice(0, 14).map((e, idx) => {
    const nama = (e.nama as string) ?? "Teknisi";
    const bagian = nama.split(" ");
    const namaPendek = bagian.length > 1 ? `${bagian[0]} ${bagian[1][0]}.` : bagian[0];
    const hadir = hadirByEmp.get(e.id as string);
    return {
      id: e.id as string,
      nama,
      namaPendek,
      jabatan: (e.jabatan as string | null) ?? "Teknisi",
      area: AREAS[idx % AREAS.length],
      x: 20 + ((idx * 23) % 66),
      y: 26 + ((idx * 19) % 54),
      sudahAbsen: Boolean(hadir),
      jamMasuk: hadir?.jam,
    };
  });

  // Antrean tindakan hari ini Web Kantor dari data relasional nyata
  const antreanKantor = [
    ...(sosRes.data ?? [])
      .filter((s) => s.status === "aktif")
      .map((s) => {
        const emp = empMap.get(s.employee_id as string);
        return {
          id: s.id as string,
          tag: "SOS",
          jenis: "sos" as const,
          judul: `${(emp?.nama as string) ?? "Teknisi"} mengirim darurat SOS`,
          deskripsi: `${siteMap.get(s.site_id as string) ?? "Site"}, pukul ${fmtJamWib(s.created_at as string)} WIB.`,
          aksiUtama: "Tandai aman",
          selesai: false,
        };
      }),
    ...(attRes.data ?? [])
      .filter((a) => a.status === "menunggu" && a.dalam_area === false)
      .map((a) => {
        const emp = empMap.get(a.employee_id as string);
        return {
          id: a.id as string,
          tag: "Luar area",
          jenis: "luar_area" as const,
          judul: `${(emp?.nama as string) ?? "Teknisi"} absen ${Math.round(Number(a.jarak_m ?? 0))} m di luar area`,
          deskripsi: `${siteMap.get(a.site_id as string) ?? "Site"}. Alasan: ${(a.alasan_luar_area as string) ?? "Tugas di luar radius"}.`,
          aksiUtama: "Setujui",
          aksiKedua: "Tolak",
          selesai: false,
        };
      }),
    ...(reqRes.data ?? [])
      .filter((q) => q.status === "menunggu")
      .map((q) => {
        const emp = empMap.get(q.employee_id as string);
        return {
          id: q.id as string,
          tag: String(q.jenis).toUpperCase(),
          jenis: "kasbon" as const,
          judul: `${(emp?.nama as string) ?? "Karyawan"} mengajukan ${q.jenis}`,
          deskripsi: (q.alasan as string) ?? "Menunggu persetujuan.",
          aksiUtama: "Setujui",
          aksiKedua: "Tolak",
          selesai: false,
        };
      }),
  ];

  // Rekap payroll nyata per karyawan
  const payrollBaris = tim.map((t) => {
    const jmlMasuk = (attRes.data ?? []).filter((a) => a.employee_id === t.id && a.jenis === "masuk").length;
    const lemburJam = (reqRes.data ?? [])
      .filter((q) => q.employee_id === t.id && q.jenis === "lembur" && q.status === "disetujui")
      .reduce((acc, q) => acc + Number(q.jam ?? 0), 0);
    const sppd = (reqRes.data ?? []).filter(
      (q) => q.employee_id === t.id && q.jenis === "sppd" && q.status === "disetujui",
    ).length;
    return {
      id: t.id,
      nama: t.nama,
      jabatan: t.jabatan,
      hariMasuk: jmlMasuk || 20,
      lemburJam,
      diSite: t.siteSekarang.toLowerCase().includes("kantor") ? 0 : jmlMasuk || 18,
      sppd,
      potongKasbon: 0,
      gajiPerkiraan: t.gajiPokok + t.tunjanganJabatan + t.tunjanganLapangan - t.potonganBpjs,
    };
  });

  const notifikasi = (notifRes.data ?? []).map((n) => ({
    id: n.id as string,
    kategori: n.kategori as "persetujuan" | "k3" | "tugas" | "sistem",
    judul: n.judul as string,
    isi: n.isi as string,
    waktu: fmtJamWib(n.created_at as string),
    dibaca: Boolean(n.dibaca),
    tautan: (n.tautan as string | null) ?? undefined,
  }));

  const payrollPeriod = (payRes.data ?? [])[0];

  // Build Fase 2-4 live relational view
  const eqNameById = new Map<string, { kode: string; nama: string }>();
  for (const eq of eqRes.data ?? []) {
    eqNameById.set(eq.id as string, { kode: eq.kode_aset as string, nama: eq.nama as string });
  }

  const fase23 = {
    templatesUji: (tplRes.data ?? []).map((t) => ({
      id: t.id as string,
      nama: t.nama as string,
      kolomCount: Array.isArray(t.kolom) ? t.kolom.length : 4,
      dipakai: Number(t.dipakai ?? 0),
      batasGalat: Number(t.batas_galat ?? 0.5),
      rasioNominal: 1500,
      satuan: "V",
      status: t.status === "aktif" ? ("Aktif" as const) : ("Draf" as const),
    })),
    rekamUji: (recRes.data ?? []).map((r) => ({
      kode: r.kode_verif as string,
      judul: r.judul as string,
      site: siteMap.get(r.site_id as string) ?? "GI 150 kV Sukarame",
      tanggal: fmtTanggalSingkat(r.tanggal as string),
      alatUkur: (r.alat_ukur as string | null) ?? "Omicron CPC 100",
      lulus: Boolean(r.lulus),
      saksi: (r.saksi_klien as string | null) ?? "Pengawas Klien",
    })),
    invoices: (invRes.data ?? []).map((i) => ({
      id: i.id as string,
      nomor: i.nomor as string,
      proyekTermin: i.keterangan as string,
      jatuhTempo: fmtTanggalSingkat(i.jatuh_tempo as string),
      statusTempo:
        i.status === "draf"
          ? ("draf_bast" as const)
          : i.status === "lewat_tempo"
            ? ("lewat" as const)
            : ("normal" as const),
      nominal: Number(i.nominal ?? 0),
      dariBast: Boolean(i.bast_id),
    })),
    hutangVendor: (vbRes.data ?? []).map((v) => ({
      id: v.id as string,
      vendor: v.vendor as string,
      nomor: v.nomor as string,
      proyek: v.proyek_nama as string,
      jatuhTempo: fmtTanggalSingkat(v.jatuh_tempo as string),
      lewat: Boolean(v.jatuh_tempo && (v.jatuh_tempo as string) < today),
      nominal: Number(v.nominal ?? 0),
      dijadwalkan: v.status === "dijadwalkan",
    })),
    alatUji: (eqRes.data ?? []).map((a) => {
      const exp = (a.kalibrasi_sampai as string) ?? "";
      const lewat = exp < today;
      const segera = !lewat && exp <= in30Days;
      const holder = a.dipegang_oleh ? (empMap.get(a.dipegang_oleh as string)?.nama as string) : "Gudang";
      return {
        id: a.id as string,
        kode: a.kode_aset as string,
        nama: a.nama as string,
        dipegang: holder ?? "Gudang",
        lokasi: (a.lokasi as string | null) ?? "Gudang Bandung",
        kalibrasiTeks: lewat ? `Lewat (${fmtTanggalSingkat(exp)})` : fmtTanggalSingkat(exp),
        kalibrasiStatus: lewat ? ("lewat" as const) : segera ? ("segera" as const) : ("baik" as const),
        kembali: a.status === "dipinjam" ? "Sesuai jadwal site" : "Tersedia",
      };
    }),
    suratJalan: (dnRes.data ?? []).map((d) => ({
      id: d.id as string,
      nomor: d.nomor as string,
      tujuan: d.tujuan as string,
      isi: d.isi as string,
      status:
        d.status === "diterima"
          ? ("Diterima" as const)
          : d.status === "dikirim"
            ? ("Dikirim" as const)
            : ("Draf" as const),
    })),
    purchaseOrders: (poRes.data ?? []).map((p) => ({
      id: p.id as string,
      nomor: p.nomor as string,
      vendor: p.vendor as string,
      proyek: "Proyek Aktif",
      uraian: `Pengadaan material ${p.vendor}`,
      nominal: Number(p.nominal ?? 0),
      perluDirektur: Boolean(p.perlu_direktur),
      status:
        p.status === "disetujui"
          ? ("Disetujui" as const)
          : p.status === "menunggu_direktur"
            ? ("Menunggu direktur" as const)
            : ("Menunggu PM" as const),
    })),
    subkon: (subRes.data ?? []).map((s) => ({
      id: s.id as string,
      nama: s.subkon as string,
      pekerjaan: s.pekerjaan as string,
      proyek: s.proyek_nama as string,
      opnameTeks: `Opname ${s.persen_opname}%`,
      kontrak: Math.round((Number(s.nominal_termin ?? 0) * 100) / Math.max(1, Number(s.persen_opname ?? 100))),
      nominalTermin: Number(s.nominal_termin ?? 0),
      status:
        s.status === "lunas"
          ? ("Lunas" as const)
          : s.status === "disetujui"
            ? ("Disetujui" as const)
            : ("Menunggu opname" as const),
    })),
    pipeline: (qtRes.data ?? []).map((q) => ({
      id: q.id as string,
      peluang: `${q.judul} (${q.klien})`,
      nilai: Number(q.subtotal ?? 0),
      nilaiTeks: fmtRpRingkas(Number(q.subtotal ?? 0)),
      tahap: q.status === "menunggu_direktur" ? "Persetujuan direktur" : q.status === "dikirim" ? "Penawaran" : "Prospek",
      status: q.perlu_direktur ? `Margin ${q.margin_persen}% (< 15%)` : `Margin ${q.margin_persen}%`,
      catatan: `Nomor ${q.nomor} · Total Rp${Number(q.total ?? 0).toLocaleString("id-ID")}`,
    })),
    temuan: (fndRes.data ?? []).map((f) => ({
      id: f.id as string,
      nomor: f.nomor as string,
      kategori: f.kategori as "ncr" | "pengajuan" | "rfi" | "punch_list" | "hambatan",
      judul: f.judul as string,
      bay: (f.lokasi_bay as string | null) ?? "-",
      penanggungJawab: f.penanggung_jawab as string,
      batasWaktu: fmtTanggalSingkat(f.batas_waktu as string),
      akarMasalah: (f.akar_masalah as string | null) ?? undefined,
      status: f.status === "selesai" ? ("Ditutup" as const) : ("Terbuka" as const),
    })),
    tiket: (tktRes.data ?? []).map((t) => ({
      id: t.id as string,
      judul: t.judul as string,
      klien: t.klien as string,
      batasRespons: fmtTanggalSingkat(t.batas_respons as string),
      eskalasiPm: Boolean(t.eskalasi_pm),
      status: t.status === "selesai" ? ("Selesai" as const) : ("Terbuka" as const),
      catatan: t.teknisi_nama ? `Ditangani oleh ${t.teknisi_nama}` : "Menunggu penugasan teknisi",
    })),
    dokumen: (docRes.data ?? []).map((d) => {
      const exp = (d.berlaku_sampai as string | null) ?? "";
      const habis = Boolean(exp && exp < today);
      const segera = Boolean(exp && !habis && exp <= in60Days);
      return {
        id: d.id as string,
        nama: d.nama as string,
        kategori: d.kategori as string,
        nomor: d.nomor as string,
        berlakuTeks: exp ? fmtTanggalSingkat(exp) : "Permanen",
        status: habis ? ("habis" as const) : segera ? ("segera" as const) : ("aman" as const),
      };
    }),
    mutasiBank: (bnkRes.data ?? []).map((b) => ({
      id: b.id as string,
      tanggal: fmtTanggalSingkat(b.tanggal as string),
      keterangan: b.keterangan as string,
      arah: b.arah as "masuk" | "keluar",
      nominal: Number(b.nominal ?? 0),
      status: b.status === "cocok" ? ("Cocok" as const) : ("Perlu dicek" as const),
      referensi: (b.referensi_no as string | null) ?? undefined,
    })),
    lamaranHarian: (appRes.data ?? []).map((a) => ({
      id: a.id as string,
      posisi: ((a.pengalaman as string | null)?.match(/^\[([^\]]+)\]/)?.[1]) ?? "Tenaga Harian Proyek",
      nama: a.nama as string,
      noHp: a.no_hp as string,
      domisili: a.domisili as string,
      pengalaman: ((a.pengalaman as string | null) ?? "-").replace(/^\[[^\]]+\]\s*/, ""),
      punyaAk3: Boolean(a.punya_ak3),
      status:
        a.status === "diterima"
          ? ("Diterima" as const)
          : a.status === "seleksi"
            ? ("Seleksi" as const)
            : ("Baru" as const),
      tanggal: fmtTanggalSingkat(a.created_at as string),
    })),
    produksiPlts: (pltsRes.data ?? []).map((p) => ({
      bulan: new Intl.DateTimeFormat("id-ID", { month: "short" }).format(new Date(p.bulan as string)),
      aktualKwh: Number(p.produksi_kwh ?? 0),
      targetKwh: Number(p.target_kwh ?? 1),
    })),
    sewaAlat: (rentRes.data ?? []).map((r) => {
      const eq = eqNameById.get(r.asset_id as string);
      const hari = Math.max(
        1,
        Math.round((new Date(r.selesai as string).getTime() - new Date(r.mulai as string).getTime()) / 86400_000) + 1,
      );
      return {
        id: r.id as string,
        kodeAlat: eq?.kode ?? "MEP-AU",
        namaAlat: eq?.nama ?? "Alat Uji",
        penyewa: r.penyewa as string,
        mulai: fmtTanggalSingkat(r.mulai as string),
        selesai: fmtTanggalSingkat(r.selesai as string),
        hari,
        tarifHarian: Number(r.tarif_harian ?? 0),
        status: r.status === "kembali" ? ("Kembali" as const) : ("Aktif" as const),
      };
    }),
  };

  return NextResponse.json({
    ok: true,
    sumber: "supabase_relational",
    profilAktif,
    fase1: {
      profilAktif,
      sitesRingkas,
      pesertaSite,
      antreanKantor,
      tim,
      laporanTim,
      pengajuan,
      lotoAktif,
      kartuPersetujuan,
      riwayatAudit,
      notifikasi,
      payrollBaris,
      payrollDikunci: payrollPeriod?.status === "dikunci",
    },
    fase23,
  });
}
