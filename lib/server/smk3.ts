import type { KlienCloudflare } from "@/lib/cloudflare/client";

/**
 * Peta bukti SMK3 (PP 50/2012, 12 elemen) dari data yang sudah tercatat di sistem.
 * Setiap butir menghitung rekaman satu tahun kalender, sehingga auditor bisa menelusuri
 * dari elemen ke halaman sumber lalu ke Excel lampiran.
 */
export interface ButirBukti {
  label: string;
  jumlah: number;
  href: string;
  /** Butir yang wajib ada; 0 berarti celah yang perlu ditutup sebelum audit. */
  wajib?: boolean;
}
export interface ElemenSmk3 {
  no: number;
  judul: string;
  butir: ButirBukti[];
}

type Hitung = { tabel: string; kolom?: string; saring?: [string, string, unknown][]; tahunan?: boolean };

export async function muatBuktiSmk3(db: KlienCloudflare, tahun: number): Promise<ElemenSmk3[]> {
  const awal = `${tahun}-01-01`;
  const akhir = `${tahun + 1}-01-01`;
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

  const hitung = async ({ tabel, kolom = "created_at", saring = [], tahunan = true }: Hitung) => {
    let q = db.from(tabel).select("id", { count: "exact", head: true });
    if (tahunan) q = q.gte(kolom, awal).lt(kolom, akhir);
    for (const [k, op, v] of saring) {
      if (op === "eq") q = q.eq(k, v);
      else if (op === "gte") q = q.gte(k, v as string);
      else if (op === "lt") q = q.lt(k, v as string);
      else if (op === "in") q = q.in(k, v as string[]);
    }
    const { count } = await q;
    return count ?? 0;
  };

  const [
    pengumuman,
    risiko,
    itp,
    dokumen,
    dokumenHabis,
    po,
    permintaan,
    izin,
    ftw,
    toolbox,
    padam,
    inspeksi,
    alatAktif,
    alatHabis,
    insiden,
    insidenTutup,
    temuan,
    sos,
    serahAlat,
    suratJalan,
    laporan,
    ringkasan,
    pelatihanSelesai,
    pelatihanRencana,
    sertAktif,
    sertHabis,
  ] = await Promise.all([
    hitung({ tabel: "announcements" }),
    hitung({ tabel: "project_risks" }),
    hitung({ tabel: "itp_items", tahunan: false }),
    hitung({ tabel: "company_documents", tahunan: false }),
    hitung({ tabel: "company_documents", tahunan: false, saring: [["berlaku_sampai", "lt", hariIni]] }),
    hitung({ tabel: "purchase_orders" }),
    hitung({ tabel: "material_requests" }),
    hitung({ tabel: "work_permits", kolom: "mulai" }),
    hitung({ tabel: "fit_to_work_checks" }),
    hitung({ tabel: "toolbox_meetings" }),
    hitung({ tabel: "outage_windows", kolom: "batas_padam" }),
    hitung({ tabel: "inspections" }),
    hitung({ tabel: "equipment_assets", tahunan: false, saring: [["arsip", "eq", 0], ["kalibrasi_sampai", "gte", hariIni]] }),
    hitung({ tabel: "equipment_assets", tahunan: false, saring: [["arsip", "eq", 0], ["kalibrasi_sampai", "lt", hariIni]] }),
    hitung({ tabel: "incidents" }),
    hitung({ tabel: "incidents", saring: [["status", "eq", "ditutup"]] }),
    hitung({ tabel: "quality_findings" }),
    hitung({ tabel: "sos_events", kolom: "waktu" }),
    hitung({ tabel: "equipment_handovers", kolom: "waktu" }),
    hitung({ tabel: "delivery_notes" }),
    hitung({ tabel: "daily_reports" }),
    hitung({ tabel: "daily_summaries", kolom: "tanggal" }),
    hitung({ tabel: "trainings", saring: [["status", "eq", "selesai"]] }),
    hitung({ tabel: "trainings", tahunan: false, saring: [["status", "in", ["direncanakan", "terjadwal"]]] }),
    hitung({ tabel: "certificates", tahunan: false, saring: [["berlaku_sampai", "gte", hariIni]] }),
    hitung({ tabel: "certificates", tahunan: false, saring: [["berlaku_sampai", "lt", hariIni]] }),
  ]);

  return [
    { no: 1, judul: "Pembangunan dan pemeliharaan komitmen", butir: [{ label: "Pengumuman & komunikasi K3 ke pekerja", jumlah: pengumuman, href: "/kantor/tim?tab=pengumuman", wajib: true }] },
    { no: 2, judul: "Pembuatan dan pendokumentasian rencana K3", butir: [{ label: "Register risiko proyek (identifikasi bahaya)", jumlah: risiko, href: "/kantor/proyek", wajib: true }] },
    { no: 3, judul: "Pengendalian perancangan dan peninjauan kontrak", butir: [{ label: "Butir ITP (rencana inspeksi & uji)", jumlah: itp, href: "/kantor/proyek" }] },
    {
      no: 4,
      judul: "Pengendalian dokumen",
      butir: [
        { label: "Dokumen perusahaan terkendali", jumlah: dokumen, href: "/kantor/dokumen", wajib: true },
        { label: "Dokumen sudah kedaluwarsa (perlu diperbarui)", jumlah: dokumenHabis, href: "/kantor/dokumen" },
      ],
    },
    {
      no: 5,
      judul: "Pembelian dan pengendalian produk",
      butir: [
        { label: "Purchase order", jumlah: po, href: "/kantor/keuangan?tab=po" },
        { label: "Permintaan barang + banding vendor", jumlah: permintaan, href: "/kantor/gudang?tab=permintaan" },
      ],
    },
    {
      no: 6,
      judul: "Keamanan bekerja berdasarkan SMK3",
      butir: [
        { label: "Izin kerja (PTW)", jumlah: izin, href: "/kantor/k3?tab=izin", wajib: true },
        { label: "Cek fit-to-work harian", jumlah: ftw, href: "/kantor/k3?tab=harian", wajib: true },
        { label: "Safety talk / toolbox meeting", jumlah: toolbox, href: "/kantor/k3?tab=harian", wajib: true },
        { label: "Jendela padam & LOTO", jumlah: padam, href: "/kantor/k3?tab=izin" },
      ],
    },
    {
      no: 7,
      judul: "Standar pemantauan",
      butir: [
        { label: "Inspeksi K3 lapangan", jumlah: inspeksi, href: "/kantor/k3?tab=harian", wajib: true },
        { label: "Alat ukur dengan kalibrasi berlaku", jumlah: alatAktif, href: "/kantor/gudang" },
        { label: "Alat ukur kalibrasi habis", jumlah: alatHabis, href: "/kantor/gudang" },
      ],
    },
    {
      no: 8,
      judul: "Pelaporan dan perbaikan kekurangan",
      butir: [
        { label: "Laporan insiden / nearmiss", jumlah: insiden, href: "/kantor/k3" },
        { label: "Insiden ditutup dengan tindakan", jumlah: insidenTutup, href: "/kantor/k3" },
        { label: "Temuan mutu (NCR)", jumlah: temuan, href: "/kantor/proyek" },
        { label: "Panggilan SOS", jumlah: sos, href: "/kantor/k3" },
      ],
    },
    {
      no: 9,
      judul: "Pengelolaan material dan perpindahannya",
      butir: [
        { label: "Serah terima alat (pindai QR)", jumlah: serahAlat, href: "/kantor/gudang" },
        { label: "Surat jalan", jumlah: suratJalan, href: "/kantor/gudang?tab=surat" },
      ],
    },
    {
      no: 10,
      judul: "Pengumpulan dan penggunaan data",
      butir: [
        { label: "Laporan harian lapangan", jumlah: laporan, href: "/kantor/proyek", wajib: true },
        { label: "Ringkasan harian manajemen", jumlah: ringkasan, href: "/kantor" },
      ],
    },
    { no: 11, judul: "Pemeriksaan SMK3", butir: [{ label: "Inspeksi terdokumentasi (bahan audit internal)", jumlah: inspeksi, href: "/kantor/k3?tab=harian", wajib: true }] },
    {
      no: 12,
      judul: "Pengembangan keterampilan dan kemampuan",
      butir: [
        { label: "Pelatihan selesai", jumlah: pelatihanSelesai, href: "/kantor/tim?tab=pelatihan", wajib: true },
        { label: "Pelatihan direncanakan/terjadwal", jumlah: pelatihanRencana, href: "/kantor/tim?tab=pelatihan" },
        { label: "Sertifikat kompetensi berlaku", jumlah: sertAktif, href: "/kantor/tim", wajib: true },
        { label: "Sertifikat kompetensi habis", jumlah: sertHabis, href: "/kantor/tim" },
      ],
    },
  ];
}
