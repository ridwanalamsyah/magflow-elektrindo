import { formatTanggalPendek } from "@/lib/format";
import type { KlienCloudflare } from "@/lib/cloudflare/client";
import { BUTIR_PADAM, hitungLemburJam, namaInsiden, type AksiHp, type DataAksi } from "@/lib/kontrak/hp";
import { nilaiUji, normalisasiKolom } from "@/lib/kontrak/uji";
import { tanggalLokal } from "@/lib/salat";
import { buatPermintaan } from "@/lib/server/aksi-lanjutan";
import { galatDb, GalatApi, jagaAkunDirektur, punyaPeran, type Konteks } from "@/lib/server/konteks";
import type { Peran } from "@/lib/peran";
import { kirimWa, konfigWa } from "@/lib/server/wa";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type Hasil = Record<string, unknown>;
type Baris = Record<string, unknown>;
const OFFSET: Record<string, string> = { "Asia/Jakarta": "+07:00", "Asia/Makassar": "+08:00", "Asia/Jayapura": "+09:00" };

/* ----------------------------------------------------------------- bantu */

function fotoMilik(ctx: Konteks, paths: (string | undefined)[]) {
  for (const p of paths) {
    if (p && p.split("/")[1] !== ctx.pegawai.id) {
      throw new GalatApi(403, "Foto bukan milik akun ini.", "foto_bukan_milik");
    }
  }
}

async function siteSaya(ctx: Konteks, siteId: string) {
  const { data } = await ctx.sb
    .from("sites")
    .select("id, nama, project_id, zona_waktu, lat, lng, radius_m")
    .eq("id", siteId)
    .maybeSingle();
  if (!data) throw new GalatApi(403, "Anda tidak ditugaskan di site ini.", "bukan_site_anda");
  return data as { id: string; nama: string; project_id: string; zona_waktu: string };
}

/** Empat karakter acak tanpa huruf yang mudah tertukar (0/O, 1/I). */
function akhiranAcak(): string {
  const huruf = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const b = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(b, (x) => huruf[x % huruf.length]).join("");
}

export async function penerimaProyek(admin: KlienCloudflare, projectId: string | null, peran: Peran[]): Promise<string[]> {
  let q = admin.from("user_roles").select("employee_id, project_id").in("role", peran);
  q = projectId ? q.or(`project_id.is.null,project_id.eq.${projectId}`) : q.is("project_id", null);
  const { data } = await q;
  return [...new Set((data ?? []).map((r) => r.employee_id as string))];
}

/**
 * Penyetuju untuk pengajuan seseorang: tidak termasuk orang itu sendiri. Bila tidak ada
 * (misalnya site lead yang absen di luar area di proyek tanpa PM), pakai HR dan direktur.
 */
export async function penyetujuUntuk(ctx: Konteks, projectId: string | null, peran: Peran[]): Promise<string[]> {
  const utama = (await penerimaProyek(ctx.admin, projectId, peran)).filter((id) => id !== ctx.pegawai.id);
  if (utama.length) return utama;
  return (await penerimaProyek(ctx.admin, null, ["hr", "direktur"])).filter((id) => id !== ctx.pegawai.id);
}

export async function kabari(
  ctx: Konteks,
  ke: string[],
  kategori: "persetujuan" | "k3" | "tugas" | "sistem",
  judul: string,
  isi: string,
  tautan?: string,
) {
  const tujuan = ke.filter((id) => id !== ctx.pegawai.id);
  if (!tujuan.length) return;
  await ctx.admin
    .from("notifications")
    .insert(tujuan.map((employee_id) => ({ employee_id, kategori, judul, isi, tautan: tautan ?? null })));
}

async function nomor(ctx: Konteks, awalan: string): Promise<string> {
  const { data, error } = await ctx.admin.rpc("nomor_dokumen", { p_awalan: awalan });
  if (error || !data) throw new GalatApi(500, "Nomor dokumen gagal dibuat.", "galat_server");
  return data as string;
}

/* ----------------------------------------------------------------- aksi */

type Penangan<A extends AksiHp> = (ctx: Konteks, d: DataAksi<A>) => Promise<Hasil>;

const absen: Penangan<"absen"> = async (ctx, d) => {
  const site = await siteSaya(ctx, d.siteId);
  fotoMilik(ctx, [d.fotoPath]);
  if (d.jenis === "masuk" && !d.apd.every((a) => a.ok)) {
    throw new GalatApi(422, "APD belum lengkap. Lengkapi dulu sebelum absen masuk.", "apd_kurang");
  }
  const zona = site.zona_waktu ?? "Asia/Jakarta";
  const hari = tanggalLokal(zona, new Date(d.offline ? d.waktuHp : Date.now()));
  const awal = `${hari}T00:00:00${OFFSET[zona] ?? "+07:00"}`;

  const { data: hariIni } = await ctx.sb
    .from("attendance")
    .select("id, jenis, waktu_server, waktu_hp, offline")
    .eq("employee_id", ctx.pegawai.id)
    .gte("waktu_server", awal)
    .order("waktu_server");
  const masuk = (hariIni ?? []).find((a) => a.jenis === "masuk");
  if ((hariIni ?? []).some((a) => a.jenis === d.jenis)) {
    throw new GalatApi(409, `Absen ${d.jenis} hari ini sudah tercatat.`, "duplikat");
  }
  if (d.jenis === "pulang" && !masuk) {
    throw new GalatApi(422, "Belum ada absen masuk hari ini.", "belum_masuk");
  }

  const { data: att, error } = await ctx.sb
    .from("attendance")
    .insert({
      employee_id: ctx.pegawai.id,
      site_id: site.id,
      jenis: d.jenis,
      waktu_hp: d.waktuHp,
      lat: d.lat,
      lng: d.lng,
      akurasi: d.akurasi,
      wajah_cocok: d.wajahCocok,
      skor_wajah: d.skorWajah,
      foto_url: d.fotoPath ?? null,
      apd_ok: d.apd.every((a) => a.ok),
      alasan_luar_area: d.alasanLuarArea || null,
      offline: d.offline,
    })
    .select("id, status, dalam_area, jarak_m, waktu_server, perlu_periksa_hr")
    .single();
  if (error || !att) galatDb(error, "Absen gagal disimpan.");

  await ctx.sb.from("apd_checks").insert(d.apd.map((a) => ({ attendance_id: att.id, item: a.item, ok: a.ok })));

  if (att.status === "menunggu") {
    const lead = await penyetujuUntuk(ctx, site.project_id, ["site_lead", "pm"]);
    await kabari(ctx, lead, "persetujuan", "Absen di luar area", `${ctx.pegawai.nama} absen ${d.jenis} ${Math.round(Number(att.jarak_m ?? 0))} m dari ${site.nama}: ${d.alasanLuarArea ?? "-"}`);
  }
  if (!d.wajahCocok) {
    const hr = await penerimaProyek(ctx.admin, null, ["hr"]);
    await kabari(ctx, hr, "persetujuan", "Wajah perlu diperiksa", `Absen ${d.jenis} ${ctx.pegawai.nama} tidak cocok setelah ${d.percobaanWajah} kali pindai.`);
  }

  // Lembur dihitung otomatis dari jam absen (masuk resmi → pulang resmi, offline memakai jam HP).
  let lemburJam = 0;
  if (d.jenis === "pulang" && masuk) {
    const jamMasuk = masuk.offline && masuk.waktu_hp ? String(masuk.waktu_hp) : String(masuk.waktu_server);
    const jamPulang = d.offline ? d.waktuHp : String(att.waktu_server);
    lemburJam = hitungLemburJam(jamMasuk, jamPulang);
    if (lemburJam > 0) {
      await ctx.sb.from("requests").insert({
        employee_id: ctx.pegawai.id,
        jenis: "lembur",
        mulai: jamMasuk,
        selesai: jamPulang,
        jam: lemburJam,
        alasan: `Otomatis dari absen ${site.nama}`,
        status: "menunggu",
      });
    }
  }

  return {
    id: att.id,
    status: att.status,
    dalamArea: att.dalam_area,
    jarakM: Math.round(Number(att.jarak_m ?? 0)),
    waktuServer: att.waktu_server,
    perluPeriksaHr: att.perlu_periksa_hr,
    lemburJam,
  };
};

const anomali_lokasi: Penangan<"anomali_lokasi"> = async (ctx, d) => {
  const { error } = await ctx.sb.from("location_anomalies").insert({
    employee_id: ctx.pegawai.id,
    site_id: d.siteId ?? null,
    alasan: d.alasan,
    lat: d.lat ?? null,
    lng: d.lng ?? null,
    akurasi: d.akurasi ?? null,
    detail: d.detail ?? null,
  });
  if (error) galatDb(error, "Catatan lokasi gagal disimpan.");
  return {};
};

const fit_to_work: Penangan<"fit_to_work"> = async (ctx, d) => {
  const site = await siteSaya(ctx, d.siteId);
  const { error } = await ctx.sb.from("fit_to_work_checks").insert({
    employee_id: ctx.pegawai.id,
    site_id: site.id,
    tanggal: tanggalLokal(site.zona_waktu),
    tidur_cukup: d.tidurCukup,
    tidak_sakit: d.tidakSakit,
    tidak_obat_kantuk: d.tidakObatKantuk,
    siap_ketinggian: d.siapKetinggian,
  });
  if (error) galatDb(error, "Fit to work gagal disimpan.");
  const perhatian = !(d.tidurCukup && d.tidakSakit && d.tidakObatKantuk && d.siapKetinggian);
  if (perhatian) {
    const hse = await penerimaProyek(ctx.admin, site.project_id, ["hse", "site_lead"]);
    const butir = [
      !d.tidurCukup && "kurang tidur",
      !d.tidakSakit && "sedang sakit",
      !d.tidakObatKantuk && "minum obat kantuk",
      !d.siapKetinggian && "tidak siap kerja di ketinggian",
    ].filter(Boolean).join(", ");
    await kabari(ctx, hse, "k3", "Fit to work perlu perhatian", `${ctx.pegawai.nama} di ${site.nama}: ${butir}.`);
  }
  return { perluPerhatianHse: perhatian };
};

const tbm: Penangan<"tbm"> = async (ctx, d) => {
  const site = await siteSaya(ctx, d.siteId);
  if (!punyaPeran(ctx, ["hse", "site_lead", "direktur"], site.project_id)) {
    throw new GalatApi(403, "Rapat pagi dipimpin HSE atau site lead.", "tanpa_hak");
  }
  fotoMilik(ctx, [d.fotoPath]);
  const hari = tanggalLokal(site.zona_waktu);
  const { data: hadir } = await ctx.admin
    .from("attendance")
    .select("employee_id")
    .eq("site_id", site.id)
    .eq("jenis", "masuk")
    .gte("waktu_server", `${hari}T00:00:00${OFFSET[site.zona_waktu] ?? "+07:00"}`);
  const sudah = new Set((hadir ?? []).map((h) => h.employee_id as string));
  const belum = d.peserta.filter((p) => !sudah.has(p));
  if (belum.length) {
    throw new GalatApi(422, `${belum.length} peserta belum absen masuk dan tidak bisa dicentang.`, "peserta_belum_absen");
  }
  const { data, error } = await ctx.sb
    .from("toolbox_meetings")
    .insert({
      site_id: site.id,
      tanggal: hari,
      topik: d.topik,
      pemimpin_id: ctx.pegawai.id,
      peserta: d.peserta,
      foto_url: d.fotoPath,
      nomor_izin: d.nomorIzin ?? null,
      loto_terpasang: d.lotoTerpasang,
      pembumian_terpasang: d.pembumianTerpasang,
    })
    .select("id")
    .single();
  if (error || !data) galatDb(error, "Rapat pagi gagal disimpan.");
  return { id: data.id };
};

const izin_kerja_pasang: Penangan<"izin_kerja_pasang"> = async (ctx, d) => {
  const site = await siteSaya(ctx, d.siteId);
  const { data, error } = await ctx.sb
    .from("work_permits")
    .insert({ site_id: site.id, jenis: d.jenis, nomor: d.nomor || (await nomor(ctx, "PTW")), pemasang_id: ctx.pegawai.id })
    .select("id, nomor")
    .single();
  if (error || !data) galatDb(error, "Izin kerja gagal disimpan.");
  return { id: data.id, nomor: data.nomor };
};

const izin_kerja_cabut: Penangan<"izin_kerja_cabut"> = async (ctx, d) => {
  const { data: wp } = await ctx.sb.from("work_permits").select("id, pemasang_id, status").eq("id", d.id).maybeSingle();
  if (!wp) throw new GalatApi(404, "Izin kerja tidak ditemukan.", "tidak_ada");
  if (wp.pemasang_id !== ctx.pegawai.id) {
    throw new GalatApi(403, "Hanya pemasang gembok yang boleh menandai dicabut.", "bukan_pemasang");
  }
  if (wp.status !== "aktif") return { id: wp.id };
  const { error } = await ctx.sb
    .from("work_permits")
    .update({ status: "dicabut", selesai: new Date().toISOString() })
    .eq("id", d.id);
  if (error) galatDb(error, "Izin kerja gagal dicabut.");
  return { id: wp.id };
};

/** SOS juga dikirim lewat WhatsApp karena notifikasi aplikasi baru terlihat saat aplikasi dibuka. */
async function waDarurat(ctx: Konteks, penerima: string[], pesan: string): Promise<number> {
  if (!penerima.length) return 0;
  const { env } = await getCloudflareContext({ async: true });
  const konfig = konfigWa(env as unknown as Record<string, unknown>);
  if (!konfig) return 0;
  const { data } = await ctx.admin.from("employees").select("no_hp").in("id", penerima).eq("aktif", true);
  return kirimWa(konfig, (data ?? []).map((e) => e.no_hp as string), pesan);
}

const sos: Penangan<"sos"> = async (ctx, d) => {
  let projectId: string | null = null;
  let namaSite = "lokasi kerja";
  if (d.siteId) {
    const site = await siteSaya(ctx, d.siteId);
    projectId = site.project_id;
    namaSite = site.nama;
  }
  const penerima = (await penerimaProyek(ctx.admin, projectId, ["hse", "site_lead", "pm", "direktur"])).filter(
    (id) => id !== ctx.pegawai.id,
  );
  const { data, error } = await ctx.sb
    .from("sos_events")
    .insert({
      employee_id: ctx.pegawai.id,
      site_id: d.siteId ?? null,
      jenis: d.jenis,
      lat: d.lat ?? null,
      lng: d.lng ?? null,
      penerima,
    })
    .select("id")
    .single();
  if (error || !data) galatDb(error, "SOS gagal dikirim.");
  const peta = d.lat != null && d.lng != null ? ` Lokasi: https://maps.google.com/?q=${d.lat},${d.lng}` : "";
  const isi = `${d.jenis.replace("_", " ")} di ${namaSite}. Hubungi ${ctx.pegawai.no_hp}.${peta}`;
  await kabari(ctx, penerima, "k3", `SOS: ${ctx.pegawai.nama}`, isi);
  const lewatWa = await waDarurat(ctx, penerima, `*SOS dari ${ctx.pegawai.nama}*\n${isi}\n\nSegera hubungi dan pastikan kondisinya. Pesan otomatis dari aplikasi Magflow.`);
  return { id: data.id, penerima: penerima.length, whatsapp: lewatWa };
};

const sos_batal: Penangan<"sos_batal"> = async (ctx, d) => {
  const { data, error } = await ctx.sb
    .from("sos_events")
    .update({ status: "dibatalkan" })
    .eq("id", d.id)
    .eq("employee_id", ctx.pegawai.id)
    .eq("status", "terkirim")
    .select("id, penerima");
  if (error) galatDb(error, "SOS gagal dibatalkan.");
  if (data?.length) {
    const ke = (data[0].penerima as string[]) ?? [];
    await kabari(ctx, ke, "k3", `SOS dibatalkan: ${ctx.pegawai.nama}`, "Pengirim membatalkan sinyal darurat.");
    await waDarurat(ctx, ke, `SOS dari ${ctx.pegawai.nama} dibatalkan oleh pengirimnya.`);
  }
  return { dibatalkan: Boolean(data?.length) };
};

const insiden: Penangan<"insiden"> = async (ctx, d) => {
  const site = await siteSaya(ctx, d.siteId);
  fotoMilik(ctx, d.fotoPaths);
  const { data, error } = await ctx.sb
    .from("incidents")
    .insert({
      site_id: site.id,
      jenis: d.jenis,
      cedera: d.cedera,
      kronologi: d.kronologi,
      tindakan_diambil: d.tindakan ?? null,
      foto_url: d.fotoPaths,
      pelapor_id: ctx.pegawai.id,
      status: "dilaporkan",
    })
    .select("id")
    .single();
  if (error || !data) galatDb(error, "Laporan insiden gagal disimpan.");
  const hse = await penerimaProyek(ctx.admin, site.project_id, ["hse", "pm"]);
  await kabari(
    ctx, hse, "k3",
    d.cedera ? "Insiden dengan cedera" : "Laporan insiden",
    `${site.nama}: ${namaInsiden(d.jenis).toLowerCase()}.${d.cedera ? " Wajib dilaporkan ke Disnaker dalam 2×24 jam." : ""}`,
    "/kantor/k3",
  );
  return { id: data.id };
};

const inspeksi: Penangan<"inspeksi"> = async (ctx, d) => {
  const site = await siteSaya(ctx, d.siteId);
  fotoMilik(ctx, d.fotoPaths);
  const { data, error } = await ctx.sb
    .from("inspections")
    .insert({ site_id: site.id, jenis: d.jenis, butir: d.butir, catatan: d.catatan ?? null, foto_url: d.fotoPaths, petugas_id: ctx.pegawai.id })
    .select("id")
    .single();
  if (error || !data) galatDb(error, "Inspeksi gagal disimpan.");
  const gagal = d.butir.filter((b) => !b.ok);
  if (gagal.length) {
    const hse = await penerimaProyek(ctx.admin, site.project_id, ["hse"]);
    await kabari(ctx, hse, "k3", "Temuan inspeksi", `${site.nama}: ${gagal.map((b) => b.butir).join(", ")}`);
  }
  return { id: data.id };
};

const laporan: Penangan<"laporan"> = async (ctx, d) => {
  const site = await siteSaya(ctx, d.siteId);
  fotoMilik(ctx, [...d.fotoSebelum, ...d.fotoProgres, ...d.fotoSesudah]);
  const isi = {
    progres_persen: d.progresPersen,
    uraian: d.uraian,
    foto_sebelum: d.fotoSebelum,
    foto_progres: d.fotoProgres,
    foto_sesudah: d.fotoSesudah,
  };
  const { data: ada } = await ctx.sb
    .from("daily_reports")
    .select("id, status")
    .eq("employee_id", ctx.pegawai.id)
    .eq("site_id", site.id)
    .eq("tanggal", d.tanggal)
    .maybeSingle();
  let id: string;
  if (ada) {
    if (ada.status !== "dikembalikan") throw new GalatApi(409, "Laporan tanggal ini sudah terkirim.", "duplikat");
    const { error } = await ctx.sb
      .from("daily_reports")
      .update({ ...isi, status: "dikirim", alasan: null })
      .eq("id", ada.id);
    if (error) galatDb(error, "Laporan gagal dikirim ulang.");
    id = ada.id as string;
  } else {
    const { data, error } = await ctx.sb
      .from("daily_reports")
      .insert({ ...isi, employee_id: ctx.pegawai.id, site_id: site.id, tanggal: d.tanggal, status: "dikirim" })
      .select("id")
      .single();
    if (error || !data) galatDb(error, "Laporan gagal dikirim.");
    id = data.id as string;
  }
  return { id };
};

const laporan_periksa: Penangan<"laporan_periksa"> = async (ctx, d) => {
  const { data, error } = await ctx.sb
    .from("daily_reports")
    .update({
      status: d.keputusan,
      alasan: d.keputusan === "dikembalikan" ? d.alasan : null,
      diperiksa_oleh: ctx.pegawai.id,
    })
    .eq("id", d.id)
    .select("id, employee_id, tanggal");
  if (error) galatDb(error, "Pemeriksaan gagal disimpan.");
  if (!data?.length) throw new GalatApi(403, "Anda tidak berwenang memeriksa laporan ini.", "tanpa_hak");
  const r = data[0];
  await kabari(
    ctx, [r.employee_id as string], "tugas",
    d.keputusan === "diterima" ? "Laporan diterima" : "Laporan dikembalikan",
    d.keputusan === "diterima" ? `Laporan ${r.tanggal} diterima.` : `Laporan ${r.tanggal}: ${d.alasan}`,
  );
  return { id: r.id };
};

const absen_tim: Penangan<"absen_tim"> = async (ctx, d) => {
  const site = await siteSaya(ctx, d.siteId);
  if (!punyaPeran(ctx, ["site_lead", "direktur"], site.project_id)) {
    throw new GalatApi(403, "Absen tim hanya untuk site lead.", "tanpa_hak");
  }
  const { data: tugas } = await ctx.admin.from("assignments").select("employee_id").eq("site_id", site.id);
  const timSite = new Set((tugas ?? []).map((t) => t.employee_id as string));
  if (d.pesertaIds.some((p) => !timSite.has(p))) {
    throw new GalatApi(422, "Ada peserta yang tidak ditugaskan di site ini.", "bukan_tim");
  }
  const { data: batch, error } = await ctx.sb
    .from("team_attendance_batches")
    .insert({
      site_id: site.id,
      site_lead_id: ctx.pegawai.id,
      jenis: d.jenis,
      peserta_ids: d.pesertaIds,
      waktu_hp: d.waktuHp,
      lat: d.lat ?? null,
      lng: d.lng ?? null,
    })
    .select("id")
    .single();
  if (error || !batch) galatDb(error, "Absen tim gagal disimpan.");
  if (d.jenis === "masuk") {
    await ctx.admin.from("attendance").insert(
      d.pesertaIds.map((pid) => ({
        employee_id: pid,
        site_id: site.id,
        jenis: "masuk",
        waktu_hp: d.waktuHp,
        lat: d.lat ?? null,
        lng: d.lng ?? null,
        offline: true,
        apd_ok: false,
        perlu_periksa_hr: true,
        alasan_luar_area: `Diabsenkan ${ctx.pegawai.nama} (site lead) saat sinyal lemah`,
      })),
    );
  }
  return { id: batch.id, jumlah: d.pesertaIds.length };
};

const timesheet: Penangan<"timesheet"> = async (ctx, d) => {
  const site = await siteSaya(ctx, d.siteId);
  fotoMilik(ctx, [d.ttdPath]);
  const { data, error } = await ctx.sb
    .from("timesheets")
    .insert({
      site_id: site.id,
      tanggal: d.tanggal,
      uraian: d.uraian,
      jam_mulai: d.jamMulai,
      jam_selesai: d.jamSelesai,
      jumlah_personel: d.jumlahPersonel,
      pengawas_nama: d.pengawasNama,
      ttd_url: d.ttdPath,
      dibuat_oleh: ctx.pegawai.id,
    })
    .select("id")
    .single();
  if (error || !data) galatDb(error, "Timesheet gagal disimpan.");
  return { id: data.id };
};

const AWALAN_TEMUAN: Record<string, string> = { ncr: "NCR", punch_list: "PL", rfi: "RFI", hambatan: "HMB" };

const temuan: Penangan<"temuan"> = async (ctx, d) => {
  const { data, error } = await ctx.sb
    .from("quality_findings")
    .insert({
      project_id: d.projectId,
      nomor: await nomor(ctx, AWALAN_TEMUAN[d.kategori]),
      kategori: d.kategori,
      judul: d.judul,
      lokasi_bay: d.lokasiBay ?? null,
      penanggung_jawab: d.penanggungJawab,
      batas_waktu: d.batasWaktu,
    })
    .select("id, nomor")
    .single();
  if (error || !data) galatDb(error, "Temuan gagal disimpan.");
  return { id: data.id, nomor: data.nomor };
};

const temuan_selesai: Penangan<"temuan_selesai"> = async (ctx, d) => {
  const { data, error } = await ctx.sb.from("quality_findings").update({ status: "selesai" }).eq("id", d.id).select("id");
  if (error) galatDb(error, "Temuan gagal ditutup.");
  if (!data?.length) throw new GalatApi(404, "Temuan tidak ditemukan.", "tidak_ada");
  return { id: d.id };
};

/** Jumlah hari cuti termasuk hari pertama dan terakhir; akhir hari boleh tersimpan sebagai 23.59. */
export const hitungHariCuti = (mulai: string, selesai: string) => Math.floor((Date.parse(selesai) - Date.parse(mulai)) / 86_400_000) + 1;

const pengajuan: Penangan<"pengajuan"> = async (ctx, d) => {
  let jam: number | null = null;
  let mulai = `${d.mulai}T00:00:00+07:00`;
  let selesai = d.selesai ? `${d.selesai}T23:59:59+07:00` : null;

  if (d.jenis === "lembur") {
    const { data: abs } = await ctx.sb
      .from("attendance")
      .select("jenis, waktu_server, waktu_hp, offline")
      .eq("employee_id", ctx.pegawai.id)
      .gte("waktu_server", `${d.mulai}T00:00:00+07:00`)
      .lte("waktu_server", `${d.mulai}T23:59:59+07:00`);
    const m = abs?.find((a) => a.jenis === "masuk");
    const p = abs?.find((a) => a.jenis === "pulang");
    if (!m || !p) throw new GalatApi(422, "Lembur dihitung dari absen: absen masuk dan pulang tanggal itu belum lengkap.", "absen_belum_lengkap");
    const jm = m.offline && m.waktu_hp ? String(m.waktu_hp) : String(m.waktu_server);
    const jp = p.offline && p.waktu_hp ? String(p.waktu_hp) : String(p.waktu_server);
    jam = hitungLemburJam(jm, jp);
    if (jam <= 0) throw new GalatApi(422, "Jam kerja tanggal itu belum melewati jam normal.", "tanpa_lembur");
    mulai = jm;
    selesai = jp;
  }
  if (d.jenis === "cuti") {
    const hari = hitungHariCuti(d.mulai, d.selesai ?? d.mulai);
    if (hari > (ctx.pegawai.sisa_cuti ?? 0)) {
      throw new GalatApi(422, `Sisa cuti ${ctx.pegawai.sisa_cuti ?? 0} hari, pengajuan ${hari} hari.`, "cuti_kurang");
    }
  }
  const { data, error } = await ctx.sb
    .from("requests")
    .insert({ employee_id: ctx.pegawai.id, jenis: d.jenis, mulai, selesai, jam, alasan: d.alasan, status: "menunggu" })
    .select("id")
    .single();
  if (error || !data) galatDb(error, "Pengajuan gagal dikirim.");

  const { data: tugas } = await ctx.admin
    .from("assignments")
    .select("sites(project_id)")
    .eq("employee_id", ctx.pegawai.id)
    .is("tanggal_selesai", null)
    .limit(1)
    .maybeSingle();
  const projectId = ((tugas?.sites as unknown as Baris | null)?.project_id as string) ?? null;
  const penyetuju = await penyetujuUntuk(ctx, projectId, d.jenis === "cuti" ? ["hr", "site_lead"] : ["site_lead", "pm"]);
  await kabari(ctx, penyetuju, "persetujuan", `Pengajuan ${d.jenis}`, `${ctx.pegawai.nama}: ${d.alasan}${jam ? ` (${jam} jam)` : ""}`);
  return { id: data.id, jam };
};

const pengajuan_batal: Penangan<"pengajuan_batal"> = async (ctx, d) => {
  const { data, error } = await ctx.sb
    .from("requests")
    .update({ status: "dibatalkan" })
    .eq("id", d.id)
    .eq("employee_id", ctx.pegawai.id)
    .eq("status", "menunggu")
    .select("id");
  if (error) galatDb(error, "Pengajuan gagal dibatalkan.");
  if (!data?.length) throw new GalatApi(409, "Pengajuan sudah diputuskan.", "sudah_diputuskan");
  return { id: d.id };
};

const putuskan: Penangan<"putuskan"> = async (ctx, d) => {
  if (d.objek === "devices") {
    const { data: hp } = await ctx.admin.from("devices").select("employee_id").eq("id", d.id).maybeSingle();
    if (hp) await jagaAkunDirektur(ctx, hp.employee_id as string);
    const { error } = await ctx.sb.rpc("setujui_pindah_hp", {
      p_device_row_id: d.id,
      p_setuju: d.keputusan === "disetujui",
      p_catatan: d.catatan ?? null,
    });
    if (error) galatDb(error, "Keputusan pindah HP gagal disimpan.");
    return { id: d.id };
  }
  const { data: milik } = await ctx.admin.from(d.objek).select("employee_id").eq("id", d.id).maybeSingle();
  if (milik?.employee_id === ctx.pegawai.id && !punyaPeran(ctx, ["direktur"])) {
    throw new GalatApi(403, "Pengajuan Anda sendiri diputuskan oleh atasan lain.", "tanpa_hak");
  }
  const kolomPenyetuju = d.objek === "attendance" ? "disetujui_oleh" : "penyetuju_id";
  const { data, error } = await ctx.sb
    .from(d.objek)
    .update({ status: d.keputusan, [kolomPenyetuju]: ctx.pegawai.id })
    .eq("id", d.id)
    .eq("status", "menunggu")
    .select("id, employee_id");
  if (error) galatDb(error, "Keputusan gagal disimpan.");
  if (!data?.length) throw new GalatApi(409, "Sudah diputuskan atau Anda tidak berwenang.", "sudah_diputuskan");
  const { error: apErr } = await ctx.sb.from("approvals").insert({
    objek: d.objek,
    objek_id: d.id,
    penyetuju_id: ctx.pegawai.id,
    keputusan: d.keputusan,
    catatan: d.catatan ?? null,
  });
  if (apErr) galatDb(apErr, "Riwayat persetujuan gagal dicatat.");

  if (d.objek === "requests" && d.keputusan === "disetujui") {
    const { data: rq } = await ctx.admin.from("requests").select("jenis, mulai, selesai, employee_id").eq("id", d.id).single();
    if (rq?.jenis === "cuti") {
      const hari = hitungHariCuti(String(rq.mulai), String(rq.selesai ?? rq.mulai));
      const { data: e } = await ctx.admin.from("employees").select("sisa_cuti").eq("id", rq.employee_id).single();
      await ctx.admin.from("employees").update({ sisa_cuti: Math.max(0, Number(e?.sisa_cuti ?? 0) - hari) }).eq("id", rq.employee_id);
    }
  }
  const label = { requests: "Pengajuan", attendance: "Absen luar area", reimbursements: "Reimburse" }[d.objek];
  await kabari(ctx, [data[0].employee_id as string], "persetujuan", `${label} ${d.keputusan}`, d.catatan ?? `Diputuskan oleh ${ctx.pegawai.nama}.`);
  return { id: d.id };
};

const reimburse: Penangan<"reimburse"> = async (ctx, d) => {
  fotoMilik(ctx, [d.strukPath]);
  const { data, error } = await ctx.sb
    .from("reimbursements")
    .insert({
      employee_id: ctx.pegawai.id,
      project_id: d.projectId ?? null,
      kategori: d.kategori,
      tanggal: d.tanggal,
      nominal: d.nominal,
      keterangan: d.keterangan,
      struk_url: d.strukPath,
    })
    .select("id")
    .single();
  if (error || !data) galatDb(error, "Reimburse gagal dikirim.");
  return { id: data.id };
};

const kasbon: Penangan<"kasbon"> = async (ctx, d) => {
  const { data, error } = await ctx.sb
    .from("kasbon")
    .insert({
      employee_id: ctx.pegawai.id,
      tanggal: tanggalLokal("Asia/Jakarta"),
      nominal: d.nominal,
      tenor_bulan: d.tenor,
      cicilan: Math.ceil(d.nominal / d.tenor),
      alasan: d.alasan,
      dibuat_oleh: ctx.pegawai.id,
    })
    .select("id")
    .single();
  if (error || !data) galatDb(error, "Kasbon gagal diajukan.");
  const ke = (await penerimaProyek(ctx.admin, null, ["hr", "finance"])).filter((id) => id !== ctx.pegawai.id);
  await kabari(ctx, ke, "persetujuan", "Pengajuan kasbon", `${ctx.pegawai.nama} mengajukan kasbon Rp${d.nominal.toLocaleString("id-ID")} (${d.tenor} bulan).`, "/kantor/payroll?tab=kasbon");
  return { id: data.id };
};

const kasbon_batal: Penangan<"kasbon_batal"> = async (ctx, d) => {
  const { data, error } = await ctx.sb.from("kasbon").update({ status: "dibatalkan" }).eq("id", d.id).eq("employee_id", ctx.pegawai.id).eq("status", "menunggu").select("id");
  if (error) galatDb(error, "Kasbon gagal dibatalkan.");
  if (!data?.length) throw new GalatApi(409, "Kasbon sudah diputuskan, tidak bisa dibatalkan.", "sudah_diputuskan");
  return { id: d.id };
};

const dana_site: Penangan<"dana_site"> = async (ctx, d) => {
  const site = await siteSaya(ctx, d.siteId);
  if (!punyaPeran(ctx, ["site_lead", "pm", "direktur"], site.project_id)) {
    throw new GalatApi(403, "Dana operasional diajukan oleh site lead atau PM.", "tanpa_hak");
  }
  const nominal = Math.round(d.rincian.reduce((n, r) => n + r.qty * r.harga, 0));
  if (nominal < 1) throw new GalatApi(422, "Nominal dana nol.", "data_tidak_valid");
  const { data, error } = await ctx.sb
    .from("dana_operasional")
    .insert({
      site_id: site.id,
      diajukan_oleh: ctx.pegawai.id,
      tanggal: d.tanggal ?? tanggalLokal(site.zona_waktu),
      keperluan: d.keperluan,
      rincian: d.rincian,
      nominal,
    })
    .select("id")
    .single();
  if (error || !data) galatDb(error, "Pengajuan dana gagal dikirim.");
  const ke = await penyetujuUntuk(ctx, site.project_id, ["pm", "finance"]);
  await kabari(ctx, ke, "persetujuan", `Dana operasional ${site.nama}`, `${ctx.pegawai.nama}: ${d.keperluan} (Rp${nominal.toLocaleString("id-ID")}).`, "/kantor/dana");
  return { id: data.id, nominal };
};

const permintaan_barang: Penangan<"permintaan_barang"> = async (ctx, d) => {
  const site = await siteSaya(ctx, d.siteId);
  if (!punyaPeran(ctx, ["teknisi", "site_lead", "hse", "pm", "direktur"], site.project_id)) {
    // Karyawan yang ditugaskan di site ini boleh meminta barang walau perannya belum diisi.
    const { data: tugas } = await ctx.admin.from("assignments").select("id").eq("employee_id", ctx.pegawai.id).eq("site_id", d.siteId).is("tanggal_selesai", null).limit(1);
    if (!tugas?.length) throw new GalatApi(403, "Anda tidak terlibat di proyek ini.", "tanpa_hak");
  }
  return buatPermintaan(ctx, { projectId: site.project_id, siteId: site.id, dibutuhkan: d.dibutuhkan ?? null, barang: d.barang, catatan: d.catatan ?? null });
};

const uji: Penangan<"uji"> = async (ctx, d) => {
  const site = await siteSaya(ctx, d.siteId);
  const { data: tpl } = await ctx.sb
    .from("test_templates")
    .select("id, nama, batas_galat, kolom, dipakai")
    .eq("id", d.templateId)
    .eq("status", "aktif")
    .maybeSingle();
  if (!tpl) throw new GalatApi(404, "Template uji tidak aktif.", "tidak_ada");
  const { data: alat } = await ctx.sb
    .from("equipment_assets")
    .select("kode_aset, nama, kalibrasi_sampai")
    .eq("kode_aset", d.alatKode)
    .maybeSingle();
  if (!alat) throw new GalatApi(404, "Alat ukur tidak terdaftar.", "alat_tidak_ada");
  if (String(alat.kalibrasi_sampai) < tanggalLokal(site.zona_waktu)) {
    throw new GalatApi(422, `${alat.nama} lewat kalibrasi (${alat.kalibrasi_sampai}). Hasil uji tidak sah.`, "kalibrasi_lewat");
  }
  const kolom = normalisasiKolom(tpl.kolom, Number(tpl.batas_galat ?? 0.5));
  const nilai = nilaiUji(kolom, d.nilai);
  if (!nilai.lengkap) throw new GalatApi(422, "Semua butir pengukuran wajib diisi.", "belum_lengkap");

  // Akhiran acak: kode di QR publik tidak bisa ditebak dengan menaikkan nomor urut.
  const kode = `${(await nomor(ctx, "UJI")).replaceAll("/", "-")}-${akhiranAcak()}`;
  const { error } = await ctx.sb.from("test_records").insert({
    kode_verif: kode,
    template_id: tpl.id,
    project_id: site.project_id,
    site_id: site.id,
    judul: `${tpl.nama} — ${site.nama}`,
    alat_ukur: `${alat.nama} (${alat.kode_aset} · kalibrasi s.d. ${formatTanggalPendek(String(alat.kalibrasi_sampai))})`,
    hasil_json: { versi: 2, hasil: nilai.hasil },
    lulus: nilai.lulus,
    teknisi_id: ctx.pegawai.id,
    saksi_klien: d.saksi,
  });
  if (error) galatDb(error, "Hasil uji gagal disimpan.");
  await ctx.admin.from("test_templates").update({ dipakai: Number(tpl.dipakai ?? 0) + 1 }).eq("id", tpl.id);
  const pemeriksa = await penerimaProyek(ctx.admin, site.project_id as string, ["pm"]);
  await kabari(ctx, pemeriksa, "tugas", "Laporan uji perlu diperiksa", `${tpl.nama} di ${site.nama}: ${nilai.lulus ? "lulus" : "tidak lulus"}. Klien melihatnya setelah Anda bagikan.`, `/kantor/proyek/${site.project_id}?tab=mutu`);
  return { kode, lulus: nilai.lulus, hasil: nilai.hasil };
};

async function asetDariKode(ctx: Konteks, kode: string) {
  const { data } = await ctx.sb
    .from("equipment_assets")
    .select("id, kode_aset, nama, kalibrasi_sampai, status, dipegang_oleh")
    .eq("kode_aset", kode.trim().toUpperCase())
    .maybeSingle();
  if (!data) throw new GalatApi(404, `Alat dengan kode ${kode} tidak terdaftar.`, "alat_tidak_ada");
  return data;
}

const alat_pinjam: Penangan<"alat_pinjam"> = async (ctx, d) => {
  const a = await asetDariKode(ctx, d.kode);
  if (String(a.kalibrasi_sampai) < tanggalLokal("Asia/Jakarta")) {
    throw new GalatApi(422, `${a.nama} lewat kalibrasi (${a.kalibrasi_sampai}) dan diblokir untuk dipinjam.`, "kalibrasi_lewat");
  }
  if (a.status === "dipinjam" && a.dipegang_oleh !== ctx.pegawai.id) {
    throw new GalatApi(409, `${a.nama} sedang dipinjam rekan lain.`, "sedang_dipinjam");
  }
  if (a.status === "kalibrasi") throw new GalatApi(409, `${a.nama} sedang dikalibrasi.`, "sedang_kalibrasi");
  const { error } = await ctx.sb
    .from("equipment_assets")
    .update({ status: "dipinjam", dipegang_oleh: ctx.pegawai.id })
    .eq("id", a.id);
  if (error) galatDb(error, "Peminjaman gagal dicatat.");
  await ctx.sb.from("equipment_handovers").insert({ asset_id: a.id, employee_id: ctx.pegawai.id, arah: "pinjam" });
  return { kode: a.kode_aset, nama: a.nama, kalibrasiSampai: a.kalibrasi_sampai };
};

const alat_kembali: Penangan<"alat_kembali"> = async (ctx, d) => {
  const a = await asetDariKode(ctx, d.kode);
  fotoMilik(ctx, [d.fotoPath]);
  if (a.dipegang_oleh !== ctx.pegawai.id) throw new GalatApi(409, `${a.nama} tidak tercatat dipinjam oleh Anda.`, "bukan_peminjam");
  const { error } = await ctx.sb
    .from("equipment_assets")
    .update({ status: d.kondisi === "baik" ? "tersedia" : "kalibrasi", dipegang_oleh: null })
    .eq("id", a.id);
  if (error) galatDb(error, "Pengembalian gagal dicatat.");
  await ctx.sb.from("equipment_handovers").insert({
    asset_id: a.id, employee_id: ctx.pegawai.id, arah: "kembali", kondisi: d.kondisi, foto_url: d.fotoPath,
  });
  return { kode: a.kode_aset };
};

interface Cek { employeeId: string; nama: string; butir: string[]; waktu: string }
const cekLengkap = (c: unknown): c is Cek =>
  !!c && typeof c === "object" && !Array.isArray(c) && BUTIR_PADAM.every((b) => (c as Cek).butir?.includes(b));

const padam_cek: Penangan<"padam_cek"> = async (ctx, d) => {
  const { data: w } = await ctx.sb.from("outage_windows").select("*").eq("id", d.id).maybeSingle();
  if (!w) throw new GalatApi(404, "Jendela padam tidak ditemukan.", "tidak_ada");
  if (w.siap_energize) throw new GalatApi(409, "Sudah dilaporkan siap energize.", "sudah_selesai");
  const cek: Cek = { employeeId: ctx.pegawai.id, nama: ctx.pegawai.nama, butir: d.butir, waktu: new Date().toISOString() };
  const c1 = w.cek_orang_1 as Cek | [];
  const c2 = w.cek_orang_2 as Cek | [];
  const id1 = !Array.isArray(c1) ? c1.employeeId : null;
  const id2 = !Array.isArray(c2) ? c2.employeeId : null;
  const kolom = !id1 || id1 === ctx.pegawai.id ? "cek_orang_1" : !id2 || id2 === ctx.pegawai.id ? "cek_orang_2" : null;
  if (!kolom) throw new GalatApi(409, "Dua orang sudah mencentang.", "sudah_dua_orang");
  const { error } = await ctx.sb.from("outage_windows").update({ [kolom]: cek }).eq("id", d.id);
  if (error) galatDb(error, "Cek gagal disimpan.");
  return { kolom };
};

const padam_siap: Penangan<"padam_siap"> = async (ctx, d) => {
  const { data: w } = await ctx.sb.from("outage_windows").select("*, sites(nama, project_id)").eq("id", d.id).maybeSingle();
  if (!w) throw new GalatApi(404, "Jendela padam tidak ditemukan.", "tidak_ada");
  const c1 = w.cek_orang_1, c2 = w.cek_orang_2;
  if (!cekLengkap(c1) || !cekLengkap(c2) || c1.employeeId === c2.employeeId) {
    throw new GalatApi(422, "Lapor siap energize butuh dua orang berbeda yang mencentang semua butir.", "cek_belum_lengkap");
  }
  if (![c1.employeeId, c2.employeeId].includes(ctx.pegawai.id)) {
    throw new GalatApi(403, "Yang melapor harus salah satu dari dua pemeriksa.", "tanpa_hak");
  }
  const { error } = await ctx.sb
    .from("outage_windows")
    .update({ siap_energize: true, dilaporkan_at: new Date().toISOString() })
    .eq("id", d.id);
  if (error) galatDb(error, "Laporan siap energize gagal.");
  const st = w.sites as Baris | null;
  const ke = await penerimaProyek(ctx.admin, (st?.project_id as string) ?? null, ["pm", "hse", "site_lead"]);
  await kabari(ctx, ke, "k3", "Siap energize", `${st?.nama ?? "Site"} (${w.nomor_izin}) siap energize. Diperiksa ${c1.nama} & ${c2.nama}.`);
  return { id: d.id };
};

const bast: Penangan<"bast"> = async (ctx, d) => {
  if (!punyaPeran(ctx, ["pm", "site_lead", "direktur"], d.projectId)) {
    throw new GalatApi(403, "BAST dibuat PM atau site lead proyek.", "tanpa_hak");
  }
  fotoMilik(ctx, [d.ttdPath]);
  const { data: pr } = await ctx.sb.from("projects").select("id, nilai_kontrak").eq("id", d.projectId).maybeSingle();
  if (!pr) throw new GalatApi(404, "Proyek tidak ditemukan.", "tidak_ada");
  const nilaiTermin = Math.round((Number(pr.nilai_kontrak ?? 0) * d.terminPersen) / 100);
  const { data, error } = await ctx.sb
    .from("bast_handovers")
    .insert({
      project_id: pr.id,
      nomor: await nomor(ctx, "BAST"),
      judul: d.judul,
      termin_persen: d.terminPersen,
      nilai_termin: nilaiTermin,
      penandatangan: d.penandatangan,
      tanda_tangan_url: d.ttdPath,
      dibuat_oleh: ctx.pegawai.id,
    })
    .select("id, nomor")
    .single();
  if (error || !data) galatDb(error, "BAST gagal disimpan.");
  const { data: inv } = await ctx.admin.from("invoices").select("nomor").eq("bast_id", data.id).maybeSingle();
  const fin = await penyetujuUntuk(ctx, null, ["finance"]);
  await kabari(ctx, fin, "tugas", "Draf invoice dari BAST", `${data.nomor} → ${inv?.nomor ?? "invoice"} Rp${nilaiTermin.toLocaleString("id-ID")}`, "/kantor/keuangan");
  return { nomor: data.nomor, invoice: inv?.nomor ?? null, nilaiTermin };
};

const survei: Penangan<"survei"> = async (ctx, d) => {
  fotoMilik(ctx, d.fotoPaths);
  const { data, error } = await ctx.sb
    .from("roof_surveys")
    .insert({
      nama_lokasi: d.namaLokasi,
      klien: d.klien ?? null,
      lat: d.lat ?? null,
      lng: d.lng ?? null,
      luas_atap_m2: d.luasAtapM2,
      jenis_atap: d.jenisAtap,
      orientasi: d.orientasi,
      kemiringan_deg: d.kemiringanDeg,
      catatan: d.catatan ?? null,
      foto_url: d.fotoPaths,
      surveyor_id: ctx.pegawai.id,
    })
    .select("id")
    .single();
  if (error || !data) galatDb(error, "Survei gagal disimpan.");
  return { id: data.id };
};

const notif_baca: Penangan<"notif_baca"> = async (ctx, d) => {
  let q = ctx.sb.from("notifications").update({ dibaca: true }).eq("employee_id", ctx.pegawai.id);
  if (!d.semua) {
    if (!d.id) throw new GalatApi(400, "Notifikasi tidak ditentukan.", "isian_tidak_lengkap");
    q = q.eq("id", d.id);
  }
  const { error } = await q;
  if (error) galatDb(error, "Notifikasi gagal diperbarui.");
  return {};
};

const pdp: Penangan<"pdp"> = async (ctx, d) => {
  const { data, error } = await ctx.sb.rpc("atur_persetujuan_pdp", { p_setuju: d.setuju });
  if (error) galatDb(error, "Persetujuan gagal disimpan.");
  return { waktu: data };
};

const wajah_daftar: Penangan<"wajah_daftar"> = async (ctx, d) => {
  if (!ctx.pegawai.persetujuan_pdp_at) {
    throw new GalatApi(422, "Setujui pemakaian data wajah (UU PDP) terlebih dahulu.", "pdp_belum");
  }
  const { error } = await ctx.sb
    .from("face_templates")
    .upsert(
      { employee_id: ctx.pegawai.id, sudut: d.sudut, embedding: d.embedding, versi: "kontur-v1", dibuat: new Date().toISOString() },
      { onConflict: "employee_id,sudut" },
    );
  if (error) galatDb(error, "Data wajah gagal disimpan.");
  return { sudut: d.sudut };
};

export const PENANGAN: { [A in AksiHp]: Penangan<A> } = {
  absen, anomali_lokasi, fit_to_work, tbm, izin_kerja_pasang, izin_kerja_cabut, sos, sos_batal, insiden,
  inspeksi, laporan, laporan_periksa, absen_tim, timesheet, temuan, temuan_selesai, pengajuan,
  pengajuan_batal, putuskan, reimburse, uji, alat_pinjam, alat_kembali, padam_cek, padam_siap, bast,
  survei, notif_baca, pdp, wajah_daftar, kasbon, kasbon_batal, dana_site, permintaan_barang,
};
