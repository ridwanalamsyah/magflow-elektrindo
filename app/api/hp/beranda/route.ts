import { NextResponse } from "next/server";
import { ambilCuaca } from "@/lib/cuaca";
import { formatRupiah } from "@/lib/format";
import { normalisasiKolom } from "@/lib/kontrak/uji";
import { hitungWaktuSalat, tanggalLokal } from "@/lib/salat";
import { VERSI_APLIKASI } from "@/lib/versi-aplikasi";
import { bacaKonteks, punyaPeran, tangani, wajibInternal } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

type Baris = Record<string, unknown>;
const s = (v: unknown) => (v == null ? null : String(v));

/**
 * GET /api/hp/beranda — seluruh data yang dibutuhkan Aplikasi Android untuk satu karyawan.
 * Semua bacaan lewat client ber-JWT pengguna (Row Level Security berlaku); client
 * service role hanya dipakai untuk peta kehadiran tim di site penugasannya sendiri.
 */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req, { wajibPerangkat: true });
  wajibInternal(ctx);
  const { sb, admin, pegawai } = ctx;
  const saya = pegawai.id;

  // Penugasan aktif → site hari ini
  const { data: tugas } = await sb
    .from("assignments")
    .select("site_id, shift, tanggal_mulai, tanggal_selesai, sites(id, nama, lat, lng, radius_m, zona_waktu, jam_masuk, jam_pulang, project_id, projects(id, kode, nama, klien))")
    .eq("employee_id", saya)
    .order("tanggal_mulai", { ascending: false });

  const hariIniJkt = tanggalLokal("Asia/Jakarta");
  const tugasAktif = (tugas ?? []).filter(
    (t) => String(t.tanggal_mulai) <= hariIniJkt && (!t.tanggal_selesai || String(t.tanggal_selesai) >= hariIniJkt),
  );
  const t0 = tugasAktif[0] as Baris | undefined;
  const st = (t0?.sites ?? null) as Baris | null;
  const pr = (st?.projects ?? null) as Baris | null;
  const zona = (st?.zona_waktu as string) ?? "Asia/Jakarta";
  const hariIni = tanggalLokal(zona);
  const awalHari = new Date(`${hariIni}T00:00:00${zona === "Asia/Jayapura" ? "+09:00" : zona === "Asia/Makassar" ? "+08:00" : "+07:00"}`);
  const awalBulan = new Date(`${hariIni.slice(0, 8)}01T00:00:00+07:00`);

  const site = st
    ? {
        id: st.id as string,
        nama: st.nama as string,
        projectId: (pr?.id as string) ?? null,
        projectKode: (pr?.kode as string) ?? null,
        projectNama: (pr?.nama as string) ?? null,
        klien: (pr?.klien as string) ?? null,
        lat: Number(st.lat),
        lng: Number(st.lng),
        radiusM: Number(st.radius_m),
        zonaWaktu: zona,
        jamMasuk: String(st.jam_masuk ?? "07:30").slice(0, 5),
        jamPulang: String(st.jam_pulang ?? "16:30").slice(0, 5),
        shift: String(t0?.shift ?? "pagi"),
      }
    : null;

  const siteId = site?.id ?? "00000000-0000-0000-0000-000000000000";
  const projectId = site?.projectId ?? "00000000-0000-0000-0000-000000000000";
  const lead = site ? punyaPeran(ctx, ["site_lead", "pm", "hse", "direktur"], site.projectId) : false;
  const hse = site ? punyaPeran(ctx, ["hse"], site.projectId) : false;

  const [
    cuaca,
    absenSaya,
    absenBulan,
    laporanSaya,
    reqSaya,
    rbSaya,
    notif,
    alat,
    tpl,
    ujiSaya,
    padam,
    temuan,
    izin,
    sert,
    wajah,
    ftw,
    tbm,
    slipPeriode,
    timSite,
    hadirSite,
    kasbonSaya,
    danaSite,
    pengumuman,
    minta,
  ] = await Promise.all([
    site ? ambilCuaca(site.lat, site.lng) : Promise.resolve(null),
    sb.from("attendance").select("id, jenis, waktu_server, status, dalam_area").eq("employee_id", saya).gte("waktu_server", awalHari.toISOString()).order("waktu_server"),
    sb.from("attendance").select("waktu_server").eq("employee_id", saya).eq("jenis", "masuk").gte("waktu_server", awalBulan.toISOString()),
    sb.from("daily_reports").select("id, tanggal, status, alasan, progres_persen, uraian").eq("employee_id", saya).order("tanggal", { ascending: false }).limit(20),
    sb.from("requests").select("id, jenis, mulai, selesai, jam, alasan, status, created_at").eq("employee_id", saya).order("created_at", { ascending: false }).limit(30),
    sb.from("reimbursements").select("id, kategori, tanggal, nominal, keterangan, status").eq("employee_id", saya).order("created_at", { ascending: false }).limit(30),
    sb.from("notifications").select("id, kategori, judul, isi, tautan, dibaca, created_at").eq("employee_id", saya).order("created_at", { ascending: false }).limit(50),
    sb.from("equipment_assets").select("id, kode_aset, nama, kalibrasi_sampai, status, lokasi, dipegang_oleh").eq("arsip", 0).order("kode_aset"),
    sb.from("test_templates").select("id, nama, deskripsi, batas_galat, kolom").eq("status", "aktif").order("nama"),
    sb.from("test_records").select("kode_verif, judul, lulus, tanggal").eq("teknisi_id", saya).order("created_at", { ascending: false }).limit(20),
    site ? sb.from("outage_windows").select("*").eq("site_id", siteId).eq("siap_energize", false).order("batas_padam") : Promise.resolve({ data: [] }),
    site ? sb.from("quality_findings").select("id, nomor, kategori, judul, lokasi_bay, penanggung_jawab, batas_waktu, status").eq("project_id", projectId).order("batas_waktu") : Promise.resolve({ data: [] }),
    site ? sb.from("work_permits").select("id, nomor, jenis, pemasang_id, mulai, status").eq("site_id", siteId).eq("status", "aktif") : Promise.resolve({ data: [] }),
    sb.from("certificates").select("jenis, nomor, berlaku_sampai").eq("employee_id", saya).order("berlaku_sampai"),
    sb.from("face_templates").select("sudut, embedding").eq("employee_id", saya),
    site ? sb.from("fit_to_work_checks").select("id").eq("employee_id", saya).eq("site_id", siteId).eq("tanggal", hariIni).maybeSingle() : Promise.resolve({ data: null }),
    site ? sb.from("toolbox_meetings").select("id, topik").eq("site_id", siteId).eq("tanggal", hariIni).maybeSingle() : Promise.resolve({ data: null }),
    sb.from("payroll_periods").select("id, bulan, status").eq("status", "dikunci").order("bulan", { ascending: false }).limit(6),
    site ? admin.from("assignments").select("employee_id, employees(id, nama, jabatan)").eq("site_id", siteId).lte("tanggal_mulai", hariIni).or(`tanggal_selesai.is.null,tanggal_selesai.gte.${hariIni}`) : Promise.resolve({ data: [] }),
    site ? admin.from("attendance").select("employee_id, jenis, waktu_server, lat, lng, dalam_area").eq("site_id", siteId).gte("waktu_server", awalHari.toISOString()).order("waktu_server") : Promise.resolve({ data: [] }),
    sb.from("kasbon").select("id, tanggal, nominal, tenor_bulan, cicilan, alasan, status, catatan_penyetuju").eq("employee_id", saya).order("created_at", { ascending: false }).limit(20),
    site && lead
      ? sb.from("dana_operasional").select("id, tanggal, keperluan, rincian, nominal, status, catatan_penyetuju, realisasi, diajukan_oleh").eq("site_id", siteId).order("created_at", { ascending: false }).limit(30)
      : Promise.resolve({ data: [] }),
    sb.from("announcements").select("id, judul, isi, penting, project_id, sampai, created_at").order("created_at", { ascending: false }).limit(20),
    sb.from("material_requests").select("id, nomor, dibutuhkan, barang, status, alasan, created_at").eq("diminta_oleh", saya).order("created_at", { ascending: false }).limit(20),
  ]);
  const kasbonSisa = new Map<string, number>();
  await Promise.all(
    ((kasbonSaya.data ?? []) as Baris[])
      .filter((k) => k.status === "disetujui")
      .map(async (k) => {
        const { data } = await sb.rpc("kasbon_sisa", { k: k.id as string });
        kasbonSisa.set(k.id as string, Number(data ?? 0));
      }),
  );

  // Slip gaji: baris payroll dirinya untuk periode yang sudah dikunci (RLS: hanya miliknya).
  const periodeIds = (slipPeriode.data ?? []).map((p) => p.id as string);
  const { data: slipBaris } = periodeIds.length
    ? await sb.from("payroll_lines").select("*").eq("employee_id", saya).in("period_id", periodeIds)
    : { data: [] as Baris[] };

  // Tim & peta kehadiran site hari ini
  const namaTim = new Map<string, { nama: string; jabatan: string | null }>();
  for (const a of (timSite.data ?? []) as Baris[]) {
    const e = a.employees as Baris | null;
    if (e) namaTim.set(e.id as string, { nama: e.nama as string, jabatan: (e.jabatan as string) ?? null });
  }
  const masukTim = new Map<string, Baris>();
  const pulangTim = new Set<string>();
  for (const a of (hadirSite.data ?? []) as Baris[]) {
    const id = a.employee_id as string;
    if (a.jenis === "masuk" && !masukTim.has(id)) masukTim.set(id, a);
    if (a.jenis === "pulang") pulangTim.add(id);
  }
  const tim = [...namaTim.entries()].map(([id, v]) => {
    const m = masukTim.get(id);
    return {
      employeeId: id,
      nama: v.nama,
      jabatan: v.jabatan,
      jamMasuk: m ? (m.waktu_server as string) : null,
      sudahPulang: pulangTim.has(id),
      lat: m && m.dalam_area ? Number(m.lat) : null,
      lng: m && m.dalam_area ? Number(m.lng) : null,
      dalamArea: m ? Boolean(m.dalam_area) : false,
    };
  });

  // Persetujuan yang menunggu saya (site lead / PM / HR / direktur)
  const persetujuan: Baris[] = [];
  let laporanTim: Baris[] = [];
  if (lead || punyaPeran(ctx, ["hr", "direktur", "finance"])) {
    const timIds = [...namaTim.keys()].filter((id) => id !== saya);
    const [rq, att, rb, lap] = await Promise.all([
      sb.from("requests").select("id, employee_id, jenis, mulai, selesai, jam, alasan, created_at, employees(nama)").eq("status", "menunggu").neq("employee_id", saya).order("created_at").limit(200),
      site ? sb.from("attendance").select("id, employee_id, jenis, waktu_server, jarak_m, alasan_luar_area, employees(nama)").eq("site_id", siteId).eq("status", "menunggu").order("waktu_server").limit(200) : Promise.resolve({ data: [] }),
      sb.from("reimbursements").select("id, employee_id, kategori, tanggal, nominal, keterangan, struk_url, employees(nama)").eq("status", "menunggu").neq("employee_id", saya).order("created_at").limit(200),
      site && lead ? sb.from("daily_reports").select("id, employee_id, tanggal, progres_persen, uraian, foto_sebelum, foto_progres, foto_sesudah, employees(nama)").eq("site_id", siteId).eq("status", "dikirim").in("employee_id", timIds.length ? timIds : [saya]).order("tanggal", { ascending: false }).limit(200) : Promise.resolve({ data: [] }),
    ]);
    const nm = (r: Baris) => ((r.employees as Baris | null)?.nama as string) ?? "Karyawan";
    for (const r of (rq.data ?? []) as Baris[]) {
      persetujuan.push({
        objek: "requests", id: r.id, jenis: r.jenis, pemohon: nm(r),
        ringkasan: `${r.jenis === "sppd" ? "SPPD" : String(r.jenis).charAt(0).toUpperCase() + String(r.jenis).slice(1)}${r.jam ? ` ${r.jam} jam` : ""}`,
        detail: r.alasan ?? "", mulai: r.mulai, selesai: r.selesai, waktu: r.created_at,
      });
    }
    for (const r of (att.data ?? []) as Baris[]) {
      persetujuan.push({
        objek: "attendance", id: r.id, jenis: "absen_luar_area", pemohon: nm(r),
        ringkasan: `Absen ${r.jenis} di luar area (${Math.round(Number(r.jarak_m ?? 0))} m)`,
        detail: r.alasan_luar_area ?? "", mulai: r.waktu_server, selesai: null, waktu: r.waktu_server,
      });
    }
    for (const r of (rb.data ?? []) as Baris[]) {
      persetujuan.push({
        objek: "reimbursements", id: r.id, jenis: "reimburse", pemohon: nm(r),
        ringkasan: `Reimburse ${r.kategori} Rp${Number(r.nominal).toLocaleString("id-ID")}`,
        detail: r.keterangan ?? "", mulai: r.tanggal, selesai: null, waktu: r.tanggal, berkas: r.struk_url,
      });
    }
    laporanTim = ((lap.data ?? []) as Baris[]).map((r) => ({
      id: r.id, pemohon: nm(r), tanggal: r.tanggal, progresPersen: r.progres_persen, uraian: r.uraian,
      fotoSebelum: r.foto_sebelum, fotoProgres: r.foto_progres, fotoSesudah: r.foto_sesudah,
    }));
  }

  const masukSaya = ((absenSaya.data ?? []) as Baris[]).find((a) => a.jenis === "masuk");
  const pulangSaya = ((absenSaya.data ?? []) as Baris[]).find((a) => a.jenis === "pulang");
  const lemburBulan = ((reqSaya.data ?? []) as Baris[])
    .filter((r) => r.jenis === "lembur" && r.status === "disetujui" && String(r.mulai) >= awalBulan.toISOString().slice(0, 10))
    .reduce((n, r) => n + Number(r.jam ?? 0), 0);
  const hariMasukBulan = new Set(((absenBulan.data ?? []) as Baris[]).map((a) => String(a.waktu_server).slice(0, 10))).size;
  const laporanHariIni = ((laporanSaya.data ?? []) as Baris[]).find((l) => l.tanggal === hariIni) ?? null;

  const namaPemasang = new Map<string, string>([[saya, pegawai.nama], ...[...namaTim.entries()].map(([k, v]) => [k, v.nama] as [string, string])]);

  const tanggalSite = (iso: unknown) => new Date(String(iso)).toLocaleDateString("sv-SE", { timeZone: zona });

  return NextResponse.json({
    ok: true,
    aplikasi: VERSI_APLIKASI,
    waktuServer: new Date().toISOString(),
    profil: {
      id: saya,
      nama: pegawai.nama,
      nik: pegawai.nik,
      jabatan: pegawai.jabatan,
      noHp: pegawai.no_hp,
      email: pegawai.email,
      sisaCuti: pegawai.sisa_cuti ?? 0,
      pdpDisetujui: Boolean(pegawai.persetujuan_pdp_at),
      peran: [...new Set(ctx.peran.map((p) => p.role))],
      siteLead: lead,
      hse,
      wajahTerdaftar: ((wajah.data ?? []) as Baris[]).map((w) => w.sudut as string),
      wajah: ((wajah.data ?? []) as Baris[]).map((w) => ({ sudut: w.sudut as string, embedding: (w.embedding as number[]) ?? [] })),
    },
    site,
    cuaca,
    salat: site ? hitungWaktuSalat(hariIni, site.lat, site.lng, zona) : null,
    tim,
    absenHariIni: {
      masuk: s(masukSaya?.waktu_server),
      statusMasuk: s(masukSaya?.status),
      pulang: s(pulangSaya?.waktu_server),
    },
    fitToWorkHariIni: Boolean(ftw.data),
    tbmHariIni: tbm.data ? { id: (tbm.data as Baris).id, topik: (tbm.data as Baris).topik } : null,
    laporanHariIni: laporanHariIni
      ? { id: laporanHariIni.id, status: laporanHariIni.status, alasan: laporanHariIni.alasan }
      : null,
    laporanDikembalikan: ((laporanSaya.data ?? []) as Baris[])
      .filter((l) => l.status === "dikembalikan")
      .map((l) => ({ id: l.id, tanggal: l.tanggal, alasan: l.alasan, progresPersen: l.progres_persen, uraian: l.uraian })),
    laporanSaya: ((laporanSaya.data ?? []) as Baris[]).map((l) => ({
      id: l.id, tanggal: l.tanggal, status: l.status, alasan: l.alasan, progresPersen: l.progres_persen,
    })),
    laporanTim,
    persetujuan,
    pengajuanSaya: reqSaya.data ?? [],
    reimburseSaya: rbSaya.data ?? [],
    notifikasi: notif.data ?? [],
    alat: ((alat.data ?? []) as Baris[]).map((a) => ({
      id: a.id,
      kode: a.kode_aset,
      nama: a.nama,
      kalibrasiSampai: a.kalibrasi_sampai,
      kalibrasiLewat: String(a.kalibrasi_sampai) < hariIni,
      status: a.status,
      lokasi: a.lokasi,
      dipegangSaya: a.dipegang_oleh === saya,
    })),
    templateUji: ((tpl.data ?? []) as Baris[]).map((t) => ({
      id: t.id,
      nama: t.nama,
      deskripsi: t.deskripsi,
      kolom: normalisasiKolom(t.kolom, Number(t.batas_galat ?? 0.5)),
    })),
    ujiSaya: ujiSaya.data ?? [],
    padam: ((padam.data ?? []) as Baris[]).map((p) => ({
      id: p.id,
      nomorIzin: p.nomor_izin,
      batasPadam: p.batas_padam,
      cek1: p.cek_orang_1,
      cek2: p.cek_orang_2,
    })),
    temuan: ((temuan.data ?? []) as Baris[]).map((q) => ({
      id: q.id, nomor: q.nomor, kategori: q.kategori, judul: q.judul, lokasiBay: q.lokasi_bay,
      penanggungJawab: q.penanggung_jawab, batasWaktu: q.batas_waktu, status: q.status,
    })),
    izinKerjaAktif: ((izin.data ?? []) as Baris[]).map((w) => ({
      id: w.id, nomor: w.nomor, jenis: w.jenis, pemasangId: w.pemasang_id,
      pemasangNama: namaPemasang.get(w.pemasang_id as string) ?? "Rekan kerja", mulai: w.mulai,
    })),
    jadwal: ((tugas ?? []) as Baris[]).slice(0, 10).map((t) => {
      const si = t.sites as Baris | null;
      return {
        siteNama: si?.nama ?? "-",
        mulai: t.tanggal_mulai,
        selesai: t.tanggal_selesai,
        shift: t.shift,
        jamMasuk: String(si?.jam_masuk ?? "07:30").slice(0, 5),
        jamPulang: String(si?.jam_pulang ?? "16:30").slice(0, 5),
      };
    }),
    ringkasanBulan: {
      hariMasuk: hariMasukBulan,
      lemburJam: lemburBulan,
      sisaCuti: pegawai.sisa_cuti ?? 0,
      laporanTerkirim: ((laporanSaya.data ?? []) as Baris[]).filter((l) => String(l.tanggal) >= hariIni.slice(0, 8) + "01").length,
    },
    sertifikat: ((sert.data ?? []) as Baris[]).map((c) => ({
      jenis: c.jenis, nomor: c.nomor, berlakuSampai: c.berlaku_sampai,
      berlaku: !c.berlaku_sampai || String(c.berlaku_sampai) >= hariIni,
    })),
    slip: ((slipBaris ?? []) as Baris[]).map((b) => ({
      bulan: (slipPeriode.data ?? []).find((p) => p.id === b.period_id)?.bulan,
      hariMasuk: b.hari_masuk, hariDiSite: b.hari_di_site, lemburJam: Number(b.lembur_jam), hariSppd: b.hari_sppd,
      gajiPokok: b.gaji_pokok, tunjangan: b.tunjangan, lembur: b.lembur, sppd: b.sppd,
      potonganBpjs: b.potongan_bpjs, pph21: b.pph21, potonganLain: b.potongan_lain, bersih: b.bersih,
      uangMakan: b.uang_makan ?? 0, transport: b.transport ?? 0, bonus: b.bonus ?? 0, potonganKasbon: b.potongan_kasbon ?? 0, catatan: [Number(b.thr) ? `Bonus termasuk THR ${formatRupiah(Number(b.thr))}` : "", Number(b.kompensasi) ? `Bonus termasuk kompensasi kontrak ${formatRupiah(Number(b.kompensasi))}` : "", b.catatan].filter(Boolean).join(". ") || null,
    })),
    kasbonSaya: ((kasbonSaya.data ?? []) as Baris[]).map((k) => ({
      id: k.id, tanggal: k.tanggal, nominal: k.nominal, tenor: k.tenor_bulan, cicilan: k.cicilan, alasan: k.alasan,
      status: k.status, catatan: k.catatan_penyetuju ?? null, sisa: kasbonSisa.get(k.id as string) ?? null,
    })),
    danaSite: ((danaSite.data ?? []) as Baris[]).map((x) => ({
      id: x.id, tanggal: x.tanggal, keperluan: x.keperluan, nominal: x.nominal, status: x.status,
      catatan: x.catatan_penyetuju ?? null, realisasi: x.realisasi ?? null, milikSaya: x.diajukan_oleh === saya,
      jumlahRincian: Array.isArray(x.rincian) ? (x.rincian as unknown[]).length : 0,
    })),
    pengumuman: ((pengumuman.data ?? []) as Baris[])
      .filter((p) => (!p.sampai || String(p.sampai) >= hariIni) && (!p.project_id || p.project_id === site?.projectId))
      .slice(0, 5)
      .map((p) => ({ id: p.id, judul: p.judul, isi: p.isi, penting: Boolean(p.penting), tanggal: tanggalSite(p.created_at) })),
    permintaanBarang: ((minta.data ?? []) as Baris[]).map((m) => ({
      id: m.id, nomor: m.nomor, tanggal: tanggalSite(m.created_at), dibutuhkan: m.dibutuhkan ?? null, status: m.status, alasan: m.alasan ?? null,
      barang: Array.isArray(m.barang) ? m.barang : [],
    })),
    bisaAjukanDana: site ? punyaPeran(ctx, ["site_lead", "pm", "direktur"], site.projectId) : false,
  });
});
